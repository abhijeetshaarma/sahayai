package com.sahayai.core.rules;

import java.math.BigDecimal;
import java.util.*;

public final class ConditionNode implements RuleNode {

    public static final Set<String> SUPPORTED_OPERATORS = Set.of(
            "eq", "ne", "lt", "lte", "gt", "gte", "in", "not_in", "between", "exists"
    );

    private final String field;
    private final String op;
    private final Object expected;

    public ConditionNode(String field, String op, Object expected) {
        this.field = field;
        this.op = op;
        this.expected = expected;
    }

    public String getField() {
        return field;
    }

    public String getOp() {
        return op;
    }

    public Object getExpected() {
        return expected;
    }

    @Override
    public NodeEvaluation evaluate(Map<String, Object> profile) {
        Object actual = profile == null ? null : profile.get(field);
        boolean isPresent = actual != null && !(actual instanceof String s && s.isBlank());

        if ("exists".equals(op)) {
            boolean wantExists = expected == null || Boolean.parseBoolean(expected.toString());
            boolean matched = wantExists == isPresent;
            if (matched) {
                return new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
            }
            String reason = wantExists
                    ? field + " is required to exist"
                    : field + " must not be provided";
            return new NodeEvaluation(TruthValue.FALSE, List.of(), List.of(reason));
        }

        if (!isPresent) {
            return new NodeEvaluation(TruthValue.UNKNOWN, List.of(field), List.of());
        }

        return switch (op) {
            case "eq" -> evalResult(valuesEqual(actual, expected), field + " must equal " + expected + " (got " + actual + ")");
            case "ne" -> evalResult(!valuesEqual(actual, expected), field + " must not equal " + expected);
            case "lt" -> compareNumeric(actual, expected, cmp -> cmp < 0, "<");
            case "lte" -> compareNumeric(actual, expected, cmp -> cmp <= 0, "<=");
            case "gt" -> compareNumeric(actual, expected, cmp -> cmp > 0, ">");
            case "gte" -> compareNumeric(actual, expected, cmp -> cmp >= 0, ">=");
            case "in" -> evalCollection(actual, expected, true);
            case "not_in" -> evalCollection(actual, expected, false);
            case "between" -> evalBetween(actual, expected);
            default -> new NodeEvaluation(TruthValue.FALSE, List.of(), List.of("Unsupported operator: " + op));
        };
    }

    private NodeEvaluation evalResult(boolean passed, String failureReason) {
        return passed
                ? new NodeEvaluation(TruthValue.TRUE, List.of(), List.of())
                : new NodeEvaluation(TruthValue.FALSE, List.of(), List.of(failureReason));
    }

    private NodeEvaluation compareNumeric(
            Object actual,
            Object expected,
            java.util.function.IntPredicate predicate,
            String symbol
    ) {
        Optional<BigDecimal> a = toBigDecimal(actual);
        Optional<BigDecimal> b = toBigDecimal(expected);
        if (a.isEmpty() || b.isEmpty()) {
            return new NodeEvaluation(
                    TruthValue.FALSE,
                    List.of(),
                    List.of("Type mismatch on field '" + field + "' for operator '" + op + "'")
            );
        }
        boolean passed = predicate.test(a.get().compareTo(b.get()));
        return evalResult(passed, field + " must be " + symbol + " " + expected + " (got " + actual + ")");
    }

    private NodeEvaluation evalCollection(Object actual, Object expected, boolean mustContain) {
        if (!(expected instanceof Collection<?> collection)) {
            return new NodeEvaluation(
                    TruthValue.FALSE,
                    List.of(),
                    List.of("Type mismatch: expected list for '" + op + "' on field '" + field + "'")
            );
        }
        boolean contained = collection.stream().anyMatch(item -> valuesEqual(actual, item));
        boolean passed = mustContain == contained;
        String msg = mustContain
                ? field + " must be one of " + collection + " (got " + actual + ")"
                : field + " must not be in " + collection + " (got " + actual + ")";
        return evalResult(passed, msg);
    }

    private NodeEvaluation evalBetween(Object actual, Object expected) {
        if (!(expected instanceof List<?> bounds) || bounds.size() != 2) {
            return new NodeEvaluation(
                    TruthValue.FALSE,
                    List.of(),
                    List.of("Operator 'between' requires a 2-element range on field '" + field + "'")
            );
        }
        Optional<BigDecimal> a = toBigDecimal(actual);
        Optional<BigDecimal> low = toBigDecimal(bounds.get(0));
        Optional<BigDecimal> high = toBigDecimal(bounds.get(1));
        if (a.isEmpty() || low.isEmpty() || high.isEmpty()) {
            return new NodeEvaluation(
                    TruthValue.FALSE,
                    List.of(),
                    List.of("Type mismatch on field '" + field + "' for operator 'between'")
            );
        }
        boolean passed = a.get().compareTo(low.get()) >= 0 && a.get().compareTo(high.get()) <= 0;
        return evalResult(passed, field + " must be between " + bounds.get(0) + " and " + bounds.get(1) + " (got " + actual + ")");
    }

    private static boolean valuesEqual(Object actual, Object expected) {
        if (actual == null || expected == null) {
            return Objects.equals(actual, expected);
        }
        Optional<BigDecimal> numA = toBigDecimal(actual);
        Optional<BigDecimal> numB = toBigDecimal(expected);
        if (numA.isPresent() && numB.isPresent()) {
            return numA.get().compareTo(numB.get()) == 0;
        }
        if (actual instanceof Boolean || expected instanceof Boolean) {
            Optional<Boolean> boolA = toBoolean(actual);
            Optional<Boolean> boolB = toBoolean(expected);
            if (boolA.isPresent() && boolB.isPresent()) {
                return boolA.get().equals(boolB.get());
            }
            return false;
        }
        return actual.toString().trim().equalsIgnoreCase(expected.toString().trim());
    }

    private static Optional<BigDecimal> toBigDecimal(Object val) {
        if (val == null || val instanceof Boolean) {
            return Optional.empty();
        }
        if (val instanceof BigDecimal bd) {
            return Optional.of(bd);
        }
        if (val instanceof Number n) {
            return Optional.of(new BigDecimal(n.toString()));
        }
        if (val instanceof String s) {
            try {
                return Optional.of(new BigDecimal(s.trim()));
            } catch (NumberFormatException ignored) {
                return Optional.empty();
            }
        }
        return Optional.empty();
    }

    private static Optional<Boolean> toBoolean(Object val) {
        if (val instanceof Boolean b) {
            return Optional.of(b);
        }
        if (val instanceof String s) {
            String trimmed = s.trim().toLowerCase(Locale.ROOT);
            if ("true".equals(trimmed)) return Optional.of(Boolean.TRUE);
            if ("false".equals(trimmed)) return Optional.of(Boolean.FALSE);
        }
        return Optional.empty();
    }
}
