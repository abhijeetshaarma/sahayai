package com.sahayai.core.rules;

import java.util.List;

public record NodeEvaluation(
        TruthValue value,
        List<String> missingFields,
        List<String> failedReasons
) {
}
