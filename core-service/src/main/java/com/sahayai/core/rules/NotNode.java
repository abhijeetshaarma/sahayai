package com.sahayai.core.rules;

import java.util.List;
import java.util.Map;

public final class NotNode implements RuleNode {

    private final RuleNode child;

    public NotNode(RuleNode child) {
        this.child = child;
    }

    public RuleNode getChild() {
        return child;
    }

    @Override
    public NodeEvaluation evaluate(Map<String, Object> profile) {
        NodeEvaluation ev = child.evaluate(profile);
        TruthValue flipped = ev.value().not();
        return switch (flipped) {
            case TRUE -> new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
            case UNKNOWN -> new NodeEvaluation(TruthValue.UNKNOWN, ev.missingFields(), List.of());
            case FALSE -> new NodeEvaluation(TruthValue.FALSE, List.of(), List.of("Negated condition was satisfied"));
        };
    }

    @Override
    public void collectTrace(
            Map<String, Object> profile,
            String groupLogic,
            boolean negated,
            List<RuleCheckTrace> out
    ) {
        child.collectTrace(profile, "NOT", !negated, out);
    }
}
