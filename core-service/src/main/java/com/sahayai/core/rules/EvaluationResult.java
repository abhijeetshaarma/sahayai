package com.sahayai.core.rules;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record EvaluationResult(
        UUID schemeId,
        String slug,
        Map<String, String> name,
        String category,
        String level,
        String state,
        Map<String, String> benefits,
        List<String> documentsRequired,
        String applyUrl,
        String sourceUrl,
        EligibilityStatus status,
        List<String> missingFields,
        List<String> reasons,
        List<RuleCheckTrace> ruleTrace,
        LocalDate deadline,
        Integer verifiedConditions,
        Integer totalConditions,
        Long estimatedBenefitInr,
        String benefitDisplayValue
) {
    public EvaluationResult(
            UUID schemeId,
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            String applyUrl,
            String sourceUrl,
            EligibilityStatus status,
            List<String> missingFields,
            List<String> reasons
    ) {
        this(
                schemeId,
                slug,
                name,
                category,
                level,
                state,
                benefits,
                documentsRequired,
                applyUrl,
                sourceUrl,
                status,
                missingFields,
                reasons,
                List.of(),
                null,
                0,
                0,
                0L,
                null
        );
    }

    public EvaluationResult(
            UUID schemeId,
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            String applyUrl,
            String sourceUrl,
            EligibilityStatus status,
            List<String> missingFields,
            List<String> reasons,
            List<RuleCheckTrace> ruleTrace
    ) {
        this(
                schemeId,
                slug,
                name,
                category,
                level,
                state,
                benefits,
                documentsRequired,
                applyUrl,
                sourceUrl,
                status,
                missingFields,
                reasons,
                ruleTrace,
                null,
                0,
                ruleTrace != null ? ruleTrace.size() : 0,
                0L,
                null
        );
    }

    public EvaluationResult(
            UUID schemeId,
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            String applyUrl,
            String sourceUrl,
            EligibilityStatus status,
            List<String> missingFields,
            List<String> reasons,
            List<RuleCheckTrace> ruleTrace,
            LocalDate deadline
    ) {
        this(
                schemeId,
                slug,
                name,
                category,
                level,
                state,
                benefits,
                documentsRequired,
                applyUrl,
                sourceUrl,
                status,
                missingFields,
                reasons,
                ruleTrace,
                deadline,
                0,
                ruleTrace != null ? ruleTrace.size() : 0,
                0L,
                null
        );
    }
}
