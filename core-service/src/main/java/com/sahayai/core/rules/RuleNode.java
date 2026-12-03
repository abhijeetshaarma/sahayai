package com.sahayai.core.rules;

import java.util.Map;

public interface RuleNode {
    NodeEvaluation evaluate(Map<String, Object> profile);
}
