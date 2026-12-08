package com.sahayai.core.rules;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class RuleTraceAndBenefitStackerTest {

    private final RuleParser parser = new RuleParser();
    private final BenefitStackerService benefitStackerService = new BenefitStackerService();

    private EvaluationResult evalResult(String slug, String category, String level, String state, EligibilityStatus status) {
        return new EvaluationResult(
                UUID.randomUUID(),
                slug,
                Map.of("en", slug),
                category,
                level,
                state,
                Map.of("en", slug + " benefit"),
                List.of("Aadhaar Card"),
                null,
                null,
                status,
                List.of(),
                List.of(),
                List.of()
        );
    }

    @Test
    void ruleTraceEmitsStructuredChecksAcrossTrueFalseAndUnknown() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "age", "op", "between", "value", List.of(21, 60)),
                Map.of("field", "annual_income", "op", "lte", "value", 250000),
                Map.of("field", "state", "op", "eq", "value", "Maharashtra"),
                Map.of("not", Map.of("field", "occupation", "op", "eq", "value", "salaried"))
        ));

        RuleNode root = parser.parse(rule);
        List<RuleCheckTrace> trace = root.trace(Map.of(
                "age", 32,
                "annual_income", 180000,
                "occupation", "farmer"
        ));

        assertThat(trace).hasSize(4);
        assertThat(trace.get(0).status()).isEqualTo(TruthValue.TRUE);
        assertThat(trace.get(0).summary()).contains("Age: 32").contains("[21, 60]");

        assertThat(trace.get(1).status()).isEqualTo(TruthValue.TRUE);
        assertThat(trace.get(1).summary()).contains("₹1.8L").contains("₹2.5L");

        assertThat(trace.get(2).status()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(trace.get(2).summary()).contains("Unverified").contains("Maharashtra");

        assertThat(trace.get(3).status()).isEqualTo(TruthValue.TRUE);
        assertThat(trace.get(3).operator()).isEqualTo("not(eq)");
    }

    @Test
    void benefitStackerAddsNonConflictingSchemesCleanly() {
        List<EvaluationResult> evals = List.of(
                evalResult("pm-kisan", "farmer", "CENTRAL", null, EligibilityStatus.ELIGIBLE),
                evalResult("mjp-shetkari-maharashtra", "farmer", "STATE", "Maharashtra", EligibilityStatus.ELIGIBLE),
                evalResult("ladki-bahin-maharashtra", "women", "STATE", "Maharashtra", EligibilityStatus.ELIGIBLE),
                evalResult("subhadra-yojana-odisha", "women", "STATE", "Odisha", EligibilityStatus.NOT_ELIGIBLE)
        );

        var stack = benefitStackerService.summarize(evals);
        assertThat(stack.eligibleCount()).isEqualTo(3);
        assertThat(stack.estimatedAnnualDirectCashInr()).isEqualTo(30000L);
        assertThat(stack.conflicts()).isEmpty();
    }

    @Test
    void benefitStackerDetectsAndDeductsMutualExclusions() {
        List<EvaluationResult> evals = List.of(
                evalResult("pm-kisan", "farmer", "CENTRAL", null, EligibilityStatus.ELIGIBLE),
                evalResult("annadata-sukhibhava-ap", "farmer", "STATE", "Andhra Pradesh", EligibilityStatus.ELIGIBLE),
                evalResult("ayushman-bharat-pmjay", "health", "CENTRAL", null, EligibilityStatus.ELIGIBLE),
                evalResult("gbsky-odisha", "health", "STATE", "Odisha", EligibilityStatus.ELIGIBLE),
                evalResult("ignoa-pension", "senior_citizen", "CENTRAL", null, EligibilityStatus.ELIGIBLE),
                evalResult("madhu-babu-old-age-odisha", "senior_citizen", "STATE", "Odisha", EligibilityStatus.ELIGIBLE),
                evalResult("pm-mudra", "business", "CENTRAL", null, EligibilityStatus.ELIGIBLE)
        );

        var stack = benefitStackerService.summarize(evals);
        // Net annual cash = annadata-sukhibhava-ap (20,000, deduplicating pm-kisan 6,000)
        //                 + madhu-babu-old-age-odisha (12,000, deduplicating ignoa 6,000) = 32,000
        assertThat(stack.estimatedAnnualDirectCashInr()).isEqualTo(32000L);
        assertThat(stack.rawAnnualDirectCashBeforeDeductionInr()).isEqualTo(44000L);
        assertThat(stack.estimatedHealthCoverInr()).isEqualTo(500000L);
        assertThat(stack.conflicts()).hasSize(3);
        assertThat(stack.conflicts())
                .extracting(BenefitStackerService.ConflictGroupWarning::groupId)
                .containsExactlyInAnyOrder(
                        "FARMER_PM_KISAN_COMBINED",
                        "HEALTH_HOSPITALIZATION_COVER",
                        "SOCIAL_SECURITY_PENSION"
                );
    }

    @Test
    void estimateForSchemeQuantifiesCashGrantsAndHealthCover() {
        var pmay = benefitStackerService.estimateForScheme("pmay-urban", "housing", Map.of("en", "Housing subsidy"));
        assertThat(pmay.oneTimeGrantInr()).isEqualTo(250000L);
        assertThat(pmay.displayValue()).contains("2.50L");

        var ladki = benefitStackerService.estimateForScheme("ladki-bahin-maharashtra", "women", Map.of("en", "Monthly DBT"));
        assertThat(ladki.annualCashInr()).isEqualTo(18000L);
        assertThat(ladki.displayValue()).contains("18,000");
    }
}
