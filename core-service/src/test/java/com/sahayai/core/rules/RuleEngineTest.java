package com.sahayai.core.rules;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class RuleEngineTest {

    private final RuleParser parser = new RuleParser();

    private NodeEvaluation eval(Map<String, Object> rule, Map<String, Object> profile) {
        return parser.parse(rule).evaluate(profile);
    }

    // --- 1. eq operator ---
    @Test void eqMatchesCaseInsensitiveString() {
        var r = Map.<String, Object>of("field", "occupation", "op", "eq", "value", "farmer");
        assertThat(eval(r, Map.of("occupation", "Farmer")).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void eqMatchesNumericEqualityAcrossIntAndDouble() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "eq", "value", 5);
        assertThat(eval(r, Map.of("land_acres", 5.0)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void eqReturnsFalseWhenDifferent() {
        var r = Map.<String, Object>of("field", "occupation", "op", "eq", "value", "farmer");
        var ev = eval(r, Map.of("occupation", "student"));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
        assertThat(ev.failedReasons()).hasSize(1);
    }

    @Test void eqReturnsUnknownWhenMissing() {
        var r = Map.<String, Object>of("field", "occupation", "op", "eq", "value", "farmer");
        var ev = eval(r, Map.of());
        assertThat(ev.value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(ev.missingFields()).containsExactly("occupation");
    }

    // --- 2. ne operator ---
    @Test void nePassesWhenDifferent() {
        var r = Map.<String, Object>of("field", "occupation", "op", "ne", "value", "farmer");
        assertThat(eval(r, Map.of("occupation", "salaried")).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void neFailsWhenEqual() {
        var r = Map.<String, Object>of("field", "occupation", "op", "ne", "value", "farmer");
        assertThat(eval(r, Map.of("occupation", "farmer")).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void neReturnsUnknownWhenMissing() {
        var r = Map.<String, Object>of("field", "occupation", "op", "ne", "value", "farmer");
        assertThat(eval(r, Map.of()).value()).isEqualTo(TruthValue.UNKNOWN);
    }

    // --- 3. lt & lte operators ---
    @Test void ltPassesStrictlyBelow() {
        var r = Map.<String, Object>of("field", "annual_income", "op", "lt", "value", 200000);
        assertThat(eval(r, Map.of("annual_income", 199999)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void ltFailsAtExactBoundary() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "lt", "value", 5);
        assertThat(eval(r, Map.of("land_acres", 5)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void ltePassesAtExactBoundary5Acres() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "lte", "value", 5);
        assertThat(eval(r, Map.of("land_acres", 5.0)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void lteFailsAboveBoundary() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "lte", "value", 5);
        assertThat(eval(r, Map.of("land_acres", 5.01)).value()).isEqualTo(TruthValue.FALSE);
    }

    // --- 4. gt & gte operators ---
    @Test void gtPassesStrictlyAbove() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "gt", "value", 0);
        assertThat(eval(r, Map.of("land_acres", 0.5)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void gtFailsAtZeroBoundary() {
        var r = Map.<String, Object>of("field", "land_acres", "op", "gt", "value", 0);
        assertThat(eval(r, Map.of("land_acres", 0)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void gtePassesAtExact60() {
        var r = Map.<String, Object>of("field", "age", "op", "gte", "value", 60);
        assertThat(eval(r, Map.of("age", 60)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void gteFailsAt59() {
        var r = Map.<String, Object>of("field", "age", "op", "gte", "value", 60);
        assertThat(eval(r, Map.of("age", 59)).value()).isEqualTo(TruthValue.FALSE);
    }

    // --- 5. in & not_in operators ---
    @Test void inMatchesElementCaseInsensitively() {
        var r = Map.<String, Object>of("field", "social_category", "op", "in", "value", List.of("SC", "ST"));
        assertThat(eval(r, Map.of("social_category", "sc")).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void inFailsWhenNotPresent() {
        var r = Map.<String, Object>of("field", "social_category", "op", "in", "value", List.of("SC", "ST"));
        assertThat(eval(r, Map.of("social_category", "GENERAL")).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void notInPassesWhenExcluded() {
        var r = Map.<String, Object>of("field", "occupation", "op", "not_in", "value", List.of("salaried", "retired"));
        assertThat(eval(r, Map.of("occupation", "farmer")).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void notInFailsWhenIncluded() {
        var r = Map.<String, Object>of("field", "occupation", "op", "not_in", "value", List.of("salaried", "retired"));
        assertThat(eval(r, Map.of("occupation", "salaried")).value()).isEqualTo(TruthValue.FALSE);
    }

    // --- 6. between operator ---
    @Test void betweenInclusiveLowerAndUpperBounds() {
        var r = Map.<String, Object>of("field", "age", "op", "between", "value", List.of(21, 60));
        assertThat(eval(r, Map.of("age", 21)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(r, Map.of("age", 60)).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void betweenFailsOutsideRange() {
        var r = Map.<String, Object>of("field", "age", "op", "between", "value", List.of(21, 60));
        assertThat(eval(r, Map.of("age", 20)).value()).isEqualTo(TruthValue.FALSE);
        assertThat(eval(r, Map.of("age", 61)).value()).isEqualTo(TruthValue.FALSE);
    }

    // --- 7. exists operator ---
    @Test void existsTrueWhenPresentAndNonBlank() {
        var r = Map.<String, Object>of("field", "district", "op", "exists", "value", true);
        assertThat(eval(r, Map.of("district", "Khordha")).value()).isEqualTo(TruthValue.TRUE);
    }

    @Test void existsFalseWhenMissingOrBlank() {
        var r = Map.<String, Object>of("field", "district", "op", "exists", "value", true);
        assertThat(eval(r, Map.of()).value()).isEqualTo(TruthValue.FALSE);
        assertThat(eval(r, Map.of("district", "   ")).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void existsFalseExpectationPassesWhenMissing() {
        var r = Map.<String, Object>of("field", "district", "op", "exists", "value", false);
        assertThat(eval(r, Map.of()).value()).isEqualTo(TruthValue.TRUE);
    }

    // --- 8. Type mismatch handling ---
    @Test void typeMismatchOnNumericComparisonReturnsFalseSafely() {
        var r = Map.<String, Object>of("field", "age", "op", "gte", "value", 18);
        var ev = eval(r, Map.of("age", "not-a-number"));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
        assertThat(ev.failedReasons().getFirst()).contains("Type mismatch");
    }

    @Test void typeMismatchOnInWithNonCollectionReturnsFalseSafely() {
        var r = Map.<String, Object>of("field", "occupation", "op", "in", "value", "farmer");
        var ev = eval(r, Map.of("occupation", "farmer"));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
        assertThat(ev.failedReasons().getFirst()).contains("expected list");
    }

    @Test void typeMismatchOnBetweenWithBadRangeReturnsFalseSafely() {
        var r = Map.<String, Object>of("field", "age", "op", "between", "value", List.of(18));
        var ev = eval(r, Map.of("age", 25));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void booleanEqualityHandlesTrueAndFalse() {
        var r = Map.<String, Object>of("field", "disability", "op", "eq", "value", true);
        assertThat(eval(r, Map.of("disability", true)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(r, Map.of("disability", false)).value()).isEqualTo(TruthValue.FALSE);
    }

    // --- 9. Kleene 3-valued combinators (all, any, not) ---
    @Test void allFalseOverridesUnknownToFalseWithoutMissingFields() {
        var r = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "lte", "value", 5)
        ));
        var ev = eval(r, Map.of("occupation", "student"));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
        assertThat(ev.missingFields()).isEmpty();
        assertThat(ev.failedReasons()).hasSize(1);
    }

    @Test void allTrueAndUnknownYieldsUnknownWithMissingField() {
        var r = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "lte", "value", 5)
        ));
        var ev = eval(r, Map.of("occupation", "farmer"));
        assertThat(ev.value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(ev.missingFields()).containsExactly("land_acres");
    }

    @Test void anyTrueOverridesUnknownToTrueWithoutMissingFields() {
        var r = Map.<String, Object>of("any", List.of(
                Map.of("field", "annual_income", "op", "lte", "value", 250000),
                Map.of("field", "age", "op", "gte", "value", 70)
        ));
        var ev = eval(r, Map.of("age", 72));
        assertThat(ev.value()).isEqualTo(TruthValue.TRUE);
        assertThat(ev.missingFields()).isEmpty();
    }

    @Test void anyFalseAndUnknownYieldsUnknown() {
        var r = Map.<String, Object>of("any", List.of(
                Map.of("field", "social_category", "op", "in", "value", List.of("SC", "ST")),
                Map.of("field", "annual_income", "op", "lt", "value", 200000)
        ));
        var ev = eval(r, Map.of("social_category", "GENERAL"));
        assertThat(ev.value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(ev.missingFields()).containsExactly("annual_income");
    }

    @Test void anyAllFalseYieldsFalse() {
        var r = Map.<String, Object>of("any", List.of(
                Map.of("field", "social_category", "op", "in", "value", List.of("SC", "ST")),
                Map.of("field", "annual_income", "op", "lt", "value", 200000)
        ));
        var ev = eval(r, Map.of("social_category", "GENERAL", "annual_income", 500000));
        assertThat(ev.value()).isEqualTo(TruthValue.FALSE);
        assertThat(ev.failedReasons()).hasSize(2);
    }

    @Test void notFlipsTrueAndFalseAndPreservesUnknown() {
        var r = Map.<String, Object>of("not", Map.of("field", "occupation", "op", "eq", "value", "salaried"));
        assertThat(eval(r, Map.of("occupation", "farmer")).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(r, Map.of("occupation", "salaried")).value()).isEqualTo(TruthValue.FALSE);
        assertThat(eval(r, Map.of()).value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(eval(r, Map.of()).missingFields()).containsExactly("occupation");
    }

    @Test void emptyAllReturnsTrueAndEmptyAnyReturnsFalse() {
        assertThat(eval(Map.of("all", List.of()), Map.of()).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(Map.of("any", List.of()), Map.of()).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void nullValuesInProfileAreTreatedAsMissing() {
        Map<String, Object> profile = new HashMap<>();
        profile.put("occupation", "farmer");
        profile.put("land_acres", null);
        var r = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "lte", "value", 5)
        ));
        var ev = eval(r, profile);
        assertThat(ev.value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(ev.missingFields()).containsExactly("land_acres");
    }

    // --- 10. Nested tree & hand-verified real scheme regression tests ---
    @Test void nestedFarmerWithIncomeOrCategoryTree() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "lte", "value", 5),
                Map.of("any", List.of(
                        Map.of("field", "social_category", "op", "in", "value", List.of("SC", "ST")),
                        Map.of("field", "annual_income", "op", "lt", "value", 200000)
                ))
        ));
        assertThat(eval(rule, Map.of("occupation", "farmer", "land_acres", 2.0, "social_category", "SC")).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("occupation", "farmer", "land_acres", 2.0, "social_category", "GENERAL", "annual_income", 150000)).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("occupation", "farmer", "land_acres", 2.0, "social_category", "GENERAL", "annual_income", 250000)).value())
                .isEqualTo(TruthValue.FALSE);
        assertThat(eval(rule, Map.of("occupation", "farmer", "land_acres", 2.0)).value())
                .isEqualTo(TruthValue.UNKNOWN);
    }

    @Test void regressionPmKisanEligibleAndNotEligible() {
        var pmKisan = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "gt", "value", 0),
                Map.of("field", "annual_income", "op", "lte", "value", 250000)
        ));
        assertThat(eval(pmKisan, Map.of("occupation", "farmer", "land_acres", 2, "annual_income", 120000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.ELIGIBLE);
        assertThat(eval(pmKisan, Map.of("occupation", "farmer", "land_acres", 0, "annual_income", 120000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.NOT_ELIGIBLE);
    }

    @Test void regressionSubhadraYojanaOdisha() {
        var subhadra = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "gender", "op", "eq", "value", "female"),
                Map.of("field", "age", "op", "between", "value", List.of(21, 60)),
                Map.of("field", "annual_income", "op", "lte", "value", 250000)
        ));
        assertThat(eval(subhadra, Map.of("state", "Odisha", "gender", "female", "age", 34, "annual_income", 150000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.ELIGIBLE);
        assertThat(eval(subhadra, Map.of("state", "Odisha", "gender", "male", "age", 34, "annual_income", 150000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.NOT_ELIGIBLE);
        assertThat(eval(subhadra, Map.of("state", "Odisha", "gender", "female")).missingFields())
                .containsExactlyInAnyOrder("age", "annual_income");
    }

    @Test void regressionNspPostMatricScStudent() {
        var nspSc = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "student"),
                Map.of("field", "social_category", "op", "eq", "value", "SC"),
                Map.of("field", "annual_income", "op", "lte", "value", 250000),
                Map.of("field", "education_level", "op", "in", "value", List.of("higher_secondary", "graduate", "postgraduate", "iti_diploma"))
        ));
        assertThat(eval(nspSc, Map.of("occupation", "student", "social_category", "SC", "annual_income", 180000, "education_level", "graduate")).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(nspSc, Map.of("occupation", "student", "social_category", "OBC", "annual_income", 180000, "education_level", "graduate")).value())
                .isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionAyushmanBharatSeniorOverrideOver70() {
        var pmjay = Map.<String, Object>of("any", List.of(
                Map.of("field", "annual_income", "op", "lte", "value", 250000),
                Map.of("field", "age", "op", "gte", "value", 70)
        ));
        assertThat(eval(pmjay, Map.of("age", 71, "annual_income", 900000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(pmjay, Map.of("age", 40, "annual_income", 200000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(pmjay, Map.of("age", 40, "annual_income", 500000)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionMadhuBabuWidowPensionOdisha() {
        var widow = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "gender", "op", "eq", "value", "female"),
                Map.of("field", "marital_status", "op", "eq", "value", "widowed"),
                Map.of("field", "annual_income", "op", "lte", "value", 120000)
        ));
        assertThat(eval(widow, Map.of("state", "Odisha", "gender", "female", "marital_status", "widowed", "annual_income", 60000)).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(widow, Map.of("state", "Odisha", "gender", "female", "marital_status", "married", "annual_income", 60000)).value())
                .isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionAdipDisabilityHealth() {
        var adip = Map.<String, Object>of("all", List.of(
                Map.of("field", "disability", "op", "eq", "value", true),
                Map.of("field", "annual_income", "op", "lte", "value", 360000)
        ));
        assertThat(eval(adip, Map.of("disability", true, "annual_income", 180000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(adip, Map.of("disability", false, "annual_income", 180000)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionSwayamOdishaYouth() {
        var swayam = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "age", "op", "between", "value", List.of(18, 35)),
                Map.of("field", "occupation", "op", "in", "value", List.of("unemployed", "self_employed")),
                Map.of("field", "annual_income", "op", "lte", "value", 200000)
        ));
        assertThat(eval(swayam, Map.of("state", "Odisha", "age", 26, "occupation", "unemployed", "annual_income", 100000)).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(swayam, Map.of("state", "Odisha", "age", 36, "occupation", "unemployed", "annual_income", 100000)).value())
                .isEqualTo(TruthValue.FALSE);
    }

    // --- 11. Additional boundary & real-scheme regression tests ---
    @Test void regressionCmKisanOdishaBoundary5Acres() {
        var cmKisan = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "occupation", "op", "in", "value", List.of("farmer", "labourer")),
                Map.of("field", "land_acres", "op", "lte", "value", 5),
                Map.of("field", "annual_income", "op", "lte", "value", 200000)
        ));
        assertThat(eval(cmKisan, Map.of("state", "Odisha", "occupation", "farmer", "land_acres", 5, "annual_income", 200000)).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(cmKisan, Map.of("state", "Odisha", "occupation", "farmer", "land_acres", 5.1, "annual_income", 200000)).value())
                .isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionPmKmyFarmerAge18To40Boundaries() {
        var pmKmy = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "age", "op", "between", "value", List.of(18, 40)),
                Map.of("field", "land_acres", "op", "lte", "value", 5)
        ));
        assertThat(eval(pmKmy, Map.of("occupation", "farmer", "age", 18, "land_acres", 2)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(pmKmy, Map.of("occupation", "farmer", "age", 40, "land_acres", 2)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(pmKmy, Map.of("occupation", "farmer", "age", 41, "land_acres", 2)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionPmVishwakarmaArtisan() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "age", "op", "gte", "value", 18),
                Map.of("field", "occupation", "op", "eq", "value", "artisan")
        ));
        assertThat(eval(rule, Map.of("age", 30, "occupation", "artisan")).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("age", 17, "occupation", "artisan")).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionPmayUrbanExcludesFarmers() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "residence_type", "op", "eq", "value", "urban"),
                Map.of("field", "owns_pucca_house", "op", "eq", "value", false),
                Map.of("field", "annual_income", "op", "lte", "value", 600000),
                Map.of("field", "occupation", "op", "ne", "value", "farmer")
        ));
        assertThat(eval(rule, Map.of("residence_type", "urban", "owns_pucca_house", false, "annual_income", 450000, "occupation", "salaried")).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("residence_type", "urban", "owns_pucca_house", false, "annual_income", 450000, "occupation", "farmer")).value())
                .isEqualTo(TruthValue.FALSE);
        assertThat(eval(rule, Map.of("residence_type", "urban", "owns_pucca_house", true, "annual_income", 450000, "occupation", "student")).value())
                .isEqualTo(TruthValue.FALSE);
        var needInfo = eval(rule, Map.of("annual_income", 499999, "occupation", "student"));
        assertThat(needInfo.value().toEligibilityStatus()).isEqualTo(EligibilityStatus.NEED_INFO);
        assertThat(needInfo.missingFields()).containsExactlyInAnyOrder("residence_type", "owns_pucca_house");
    }

    @Test void regressionPmayGraminNeedsRuralAndNoPuccaHouse() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "residence_type", "op", "eq", "value", "rural"),
                Map.of("field", "owns_pucca_house", "op", "eq", "value", false),
                Map.of("field", "annual_income", "op", "lte", "value", 180000),
                Map.of("field", "land_acres", "op", "lte", "value", 2.5)
        ));
        assertThat(eval(rule, Map.of("residence_type", "rural", "owns_pucca_house", false, "annual_income", 120000, "land_acres", 1)).value())
                .isEqualTo(TruthValue.TRUE);
        var needInfo = eval(rule, Map.of("annual_income", 120000, "land_acres", 1));
        assertThat(needInfo.value().toEligibilityStatus()).isEqualTo(EligibilityStatus.NEED_INFO);
        assertThat(needInfo.missingFields()).containsExactlyInAnyOrder("residence_type", "owns_pucca_house");
    }

    @Test void regressionMadhuBabuOldAgeOdisha() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "age", "op", "gte", "value", 60),
                Map.of("field", "annual_income", "op", "lte", "value", 120000)
        ));
        assertThat(eval(rule, Map.of("state", "Odisha", "age", 65, "annual_income", 80000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("state", "Bihar", "age", 65, "annual_income", 80000)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionGbskyOdishaHealth() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "annual_income", "op", "lte", "value", 250000)
        ));
        assertThat(eval(rule, Map.of("state", "odisha", "annual_income", 250000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("state", "odisha")).missingFields()).containsExactly("annual_income");
    }

    @Test void regressionBasundharaLandlessOdisha() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "state", "op", "eq", "value", "Odisha"),
                Map.of("field", "annual_income", "op", "lte", "value", 150000),
                Map.of("field", "land_acres", "op", "lte", "value", 0.1)
        ));
        assertThat(eval(rule, Map.of("state", "Odisha", "annual_income", 90000, "land_acres", 0)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("state", "Odisha", "annual_income", 90000, "land_acres", 1.5)).value()).isEqualTo(TruthValue.FALSE);
    }

    @Test void regressionPmegpEducationAndOccupation() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "age", "op", "gte", "value", 18),
                Map.of("field", "education_level", "op", "in", "value", List.of("secondary", "higher_secondary", "graduate", "postgraduate", "iti_diploma")),
                Map.of("field", "occupation", "op", "in", "value", List.of("unemployed", "self_employed", "artisan"))
        ));
        assertThat(eval(rule, Map.of("age", 24, "education_level", "graduate", "occupation", "unemployed")).value())
                .isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("age", 24, "education_level", "primary", "occupation", "unemployed")).value())
                .isEqualTo(TruthValue.FALSE);
    }

    @Test void deepNotOfAnyDeMorganBehavior() {
        var rule = Map.<String, Object>of("not", Map.of("any", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "salaried"),
                Map.of("field", "annual_income", "op", "gt", "value", 1000000)
        )));
        assertThat(eval(rule, Map.of("occupation", "farmer", "annual_income", 120000)).value()).isEqualTo(TruthValue.TRUE);
        assertThat(eval(rule, Map.of("occupation", "salaried")).value()).isEqualTo(TruthValue.FALSE);
        assertThat(eval(rule, Map.of("occupation", "farmer")).value()).isEqualTo(TruthValue.UNKNOWN);
    }

    @Test void blankStringInProfileTreatedAsMissing() {
        var rule = Map.<String, Object>of("field", "state", "op", "eq", "value", "Odisha");
        var ev = eval(rule, Map.of("state", "   "));
        assertThat(ev.value()).isEqualTo(TruthValue.UNKNOWN);
        assertThat(ev.missingFields()).containsExactly("state");
    }

    @Test void abPmjayNeverMarksUnverifiedLowIncomeStudentEligible() {
        var abRule = Map.<String, Object>of("any", List.of(
                Map.of("all", List.of(
                        Map.of("field", "secc_bpl_eligible", "op", "eq", "value", true),
                        Map.of("field", "annual_income", "op", "lte", "value", 250000)
                )),
                Map.of("field", "age", "op", "gte", "value", 70)
        ));
        RuleNode node = parser.parse(abRule);
        // Student with Rs 1.5L income, no SECC verification, unknown age -> NEED_INFO
        var studentEval = node.evaluate(Map.of("occupation", "student", "annual_income", 150000));
        assertThat(studentEval.value().toEligibilityStatus()).isEqualTo(EligibilityStatus.NEED_INFO);
        assertThat(studentEval.missingFields()).contains("secc_bpl_eligible", "age");

        // Age 72 senior -> ELIGIBLE and trace emits ONLY the 1/1 satisfied branch (zero UNKNOWN leaks)
        var seniorEval = node.evaluate(Map.of("age", 72, "annual_income", 500000));
        assertThat(seniorEval.value().toEligibilityStatus()).isEqualTo(EligibilityStatus.ELIGIBLE);
        var seniorTrace = node.trace(Map.of("age", 72, "annual_income", 500000));
        assertThat(seniorTrace).hasSize(1);
        assertThat(seniorTrace).allMatch(t -> t.status() == TruthValue.TRUE);
    }

    @Test void profileContradictionsDetectStudentVsGraduateAmbiguity() {
        var warnings = com.sahayai.core.profile.ProfileFieldRegistry.detectProfileContradictions(
                Map.of("occupation", "student", "education_level", "graduate")
        );
        assertThat(warnings).hasSize(1);
        assertThat(warnings.getFirst().get("code")).isEqualTo("STUDENT_EDUCATION_AMBIGUITY");

        var resolved = com.sahayai.core.profile.ProfileFieldRegistry.detectProfileContradictions(
                Map.of("occupation", "student", "education_level", "graduate", "course_level", "postgraduate")
        );
        assertThat(resolved).isEmpty();
    }

    @Test
    void expandedCentralAndOdishaRulesEvaluateDeterministically() {
        var kaliaNode = parser.parse(Map.of(
                "all", List.of(
                        Map.of("field", "state", "op", "eq", "value", "Odisha"),
                        Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                        Map.of("field", "age", "op", "between", "value", List.of(18, 70)),
                        Map.of("field", "land_acres", "op", "lte", "value", 5.0),
                        Map.of("field", "annual_income", "op", "lte", "value", 250000)
                )
        ));
        assertThat(kaliaNode.evaluate(Map.of(
                "state", "Odisha", "occupation", "farmer", "age", 42, "land_acres", 2.0, "annual_income", 120000
        )).value().toEligibilityStatus()).isEqualTo(EligibilityStatus.ELIGIBLE);
        assertThat(kaliaNode.evaluate(Map.of(
                "state", "Maharashtra", "occupation", "farmer", "age", 42, "land_acres", 2.0, "annual_income", 120000
        )).value().toEligibilityStatus()).isEqualTo(EligibilityStatus.NOT_ELIGIBLE);

        var nfsaNode = parser.parse(Map.of(
                "all", List.of(
                        Map.of("field", "secc_bpl_eligible", "op", "eq", "value", true),
                        Map.of("field", "annual_income", "op", "lte", "value", 250000)
                )
        ));
        assertThat(nfsaNode.evaluate(Map.of("annual_income", 120000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.NEED_INFO);
        assertThat(nfsaNode.evaluate(Map.of("secc_bpl_eligible", true, "annual_income", 120000)).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.ELIGIBLE);
    }

    @Test
    void allStatesAndFriendlyRuleTracesEvaluateCleanly() {
        var tnPudhumaiNode = parser.parse(Map.of(
                "all", List.of(
                        Map.of("field", "state", "op", "eq", "value", "Tamil Nadu"),
                        Map.of("field", "gender", "op", "eq", "value", "female"),
                        Map.of("field", "occupation", "op", "eq", "value", "student"),
                        Map.of("field", "course_level", "op", "in", "value", List.of("undergraduate", "diploma_iti"))
                )
        ));
        Map<String, Object> tnStudent = Map.of(
                "state", "Tamil Nadu",
                "gender", "female",
                "occupation", "student",
                "course_level", "undergraduate"
        );
        assertThat(tnPudhumaiNode.evaluate(tnStudent).value().toEligibilityStatus())
                .isEqualTo(EligibilityStatus.ELIGIBLE);
        List<RuleCheckTrace> trace = tnPudhumaiNode.trace(tnStudent);
        assertThat(trace).hasSize(4);
        assertThat(trace.get(3).summary()).isEqualTo("Course Level: Undergraduate");
        assertThat(trace).allSatisfy(t -> assertThat(t.summary()).doesNotContain("\u2208").doesNotContain("\u2209"));
    }
}
