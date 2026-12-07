package com.sahayai.core.rules;

import java.util.*;

public final class AllNode implements RuleNode {

    private final List<RuleNode> children;

    public AllNode(List<RuleNode> children) {
        this.children = List.copyOf(children);
    }

    public List<RuleNode> getChildren() {
        return children;
    }

    @Override
    public NodeEvaluation evaluate(Map<String, Object> profile) {
        if (children.isEmpty()) {
            return new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
        }

        boolean anyUnknown = false;
        Set<String> missing = new LinkedHashSet<>();
        List<String> reasons = new ArrayList<>();

        for (RuleNode child : children) {
            NodeEvaluation ev = child.evaluate(profile);
            if (ev.value() == TruthValue.FALSE) {
                reasons.addAll(ev.failedReasons());
            } else if (ev.value() == TruthValue.UNKNOWN) {
                anyUnknown = true;
                missing.addAll(ev.missingFields());
            }
        }

        if (!reasons.isEmpty()) {
            return new NodeEvaluation(TruthValue.FALSE, List.of(), List.copyOf(reasons));
        }
        if (anyUnknown) {
            return new NodeEvaluation(TruthValue.UNKNOWN, List.copyOf(missing), List.of());
        }
        return new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
    }

    @Override
    public void collectTrace(
            Map<String, Object> profile,
            String groupLogic,
            boolean negated,
            List<RuleCheckTrace> out
    ) {
        for (RuleNode child : children) {
            child.collectTrace(profile, "ALL", negated, out);
        }
    }
}
