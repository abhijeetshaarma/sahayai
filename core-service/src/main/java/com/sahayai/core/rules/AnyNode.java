package com.sahayai.core.rules;

import java.util.*;

public final class AnyNode implements RuleNode {

    private final List<RuleNode> children;

    public AnyNode(List<RuleNode> children) {
        this.children = List.copyOf(children);
    }

    public List<RuleNode> getChildren() {
        return children;
    }

    @Override
    public NodeEvaluation evaluate(Map<String, Object> profile) {
        if (children.isEmpty()) {
            return new NodeEvaluation(TruthValue.FALSE, List.of(), List.of("Empty 'any' rule cannot be satisfied"));
        }

        boolean anyUnknown = false;
        Set<String> missing = new LinkedHashSet<>();
        List<String> reasons = new ArrayList<>();

        for (RuleNode child : children) {
            NodeEvaluation ev = child.evaluate(profile);
            if (ev.value() == TruthValue.TRUE) {
                return new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
            } else if (ev.value() == TruthValue.UNKNOWN) {
                anyUnknown = true;
                missing.addAll(ev.missingFields());
            } else {
                reasons.addAll(ev.failedReasons());
            }
        }

        if (anyUnknown) {
            return new NodeEvaluation(TruthValue.UNKNOWN, List.copyOf(missing), List.of());
        }
        return new NodeEvaluation(TruthValue.FALSE, List.of(), List.copyOf(reasons));
    }

    @Override
    public void collectTrace(
            Map<String, Object> profile,
            String groupLogic,
            boolean negated,
            List<RuleCheckTrace> out
    ) {
        if (!negated) {
            for (RuleNode child : children) {
                if (child.evaluate(profile).value() == TruthValue.TRUE) {
                    child.collectTrace(profile, "ANY_SATISFIED", false, out);
                    return;
                }
            }
        }
        for (RuleNode child : children) {
            child.collectTrace(profile, "ANY", negated, out);
        }
    }
}
