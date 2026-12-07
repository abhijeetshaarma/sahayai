package com.sahayai.core.rules;

public record RuleCheckTrace(
        String field,
        String operator,
        Object expectedValue,
        Object actualValue,
        TruthValue status,
        String summary,
        String explanation,
        String groupLogic
) {
}
