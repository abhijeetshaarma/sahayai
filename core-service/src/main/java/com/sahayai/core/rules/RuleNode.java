package com.sahayai.core.rules;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public interface RuleNode {
    NodeEvaluation evaluate(Map<String, Object> profile);

    default List<RuleCheckTrace> trace(Map<String, Object> profile) {
        List<RuleCheckTrace> out = new ArrayList<>();
        collectTrace(profile != null ? profile : Map.of(), "DIRECT", false, out);
        return List.copyOf(out);
    }

    default void collectTrace(
            Map<String, Object> profile,
            String groupLogic,
            boolean negated,
            List<RuleCheckTrace> out
    ) {
    }
}
