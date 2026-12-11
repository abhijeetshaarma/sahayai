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

    @Override
    public void collectTrace(
            Map<String, Object> profile,
            String groupLogic,
            boolean negated,
            List<RuleCheckTrace> out
    ) {
        NodeEvaluation ev = evaluate(profile);
        TruthValue effective = negated ? ev.value().not() : ev.value();
        Object actual = profile == null ? null : profile.get(field);
        String label = formatFieldLabel(field);
        String expectedDisplay = formatExpectedValue(field, op, expected);

        String summary;
        String explanation;

        if (effective == TruthValue.UNKNOWN) {
            summary = label + ": Unverified (required: " + operatorPhrase(op, expectedDisplay, negated) + ")";
            explanation = "Provide your " + label.toLowerCase(Locale.ROOT)
                    + " to verify whether it " + (negated ? "avoids: " : "matches: ")
                    + operatorPhrase(op, expectedDisplay, false) + ".";
        } else {
            String actualDisplay = formatFieldValue(field, actual);
            if ("between".equals(op) && effective == TruthValue.TRUE && !negated) {
                summary = label + ": " + actualDisplay + " (within " + expectedDisplay + ")";
            } else if (("in".equals(op) || "eq".equals(op)) && effective == TruthValue.TRUE && !negated) {
                summary = label + ": " + actualDisplay;
            } else if (effective == TruthValue.TRUE) {
                summary = label + ": " + actualDisplay + " " + symbolForOperator(op, negated) + " " + expectedDisplay;
            } else {
                summary = label + ": " + actualDisplay + " (requires " + operatorPhrase(op, expectedDisplay, negated) + ")";
            }

            if (effective == TruthValue.TRUE) {
                explanation = label + " (" + actualDisplay + ") satisfies the rule condition: "
                        + operatorPhrase(op, expectedDisplay, negated) + ".";
            } else {
                explanation = label + " (" + actualDisplay + ") does not meet the rule requirement: "
                        + operatorPhrase(op, expectedDisplay, negated) + ".";
            }
        }

        out.add(new RuleCheckTrace(
                field,
                negated ? "not(" + op + ")" : op,
                expected,
                actual,
                effective,
                summary,
                explanation,
                groupLogic != null ? groupLogic : "DIRECT"
        ));
    }

    private static String formatFieldLabel(String field) {
        return switch (field) {
            case "occupation" -> "Occupation";
            case "state" -> "State Domicile";
            case "age" -> "Age";
            case "annual_income" -> "Family Annual Income";
            case "gender" -> "Gender";
            case "social_category" -> "Social Category";
            case "course_level" -> "Course Level";
            case "notified_institution" -> "Notified Institution Admission";
            case "secc_bpl_eligible" -> "SECC / BPL / Ration Card";
            case "pregnant_lactating" -> "Pregnant / Lactating Mother";
            case "ex_servicemen_dependent" -> "Ex-Servicemen Dependent";
            case "minority_community" -> "Minority Community";
            case "land_acres" -> "Land Holding";
            case "education_level" -> "Completed Education";
            case "residence_type" -> "Residence Area";
            case "owns_pucca_house" -> "Pucca House Ownership";
            case "marital_status" -> "Marital Status";
            case "disability" -> "Certified Disability";
            case "district" -> "District";
            default -> field.replace('_', ' ');
        };
    }

    private static String formatFieldValue(String field, Object val) {
        if (val == null) {
            return "Unverified";
        }
        if ("annual_income".equals(field)) {
            Optional<BigDecimal> num = toBigDecimal(val);
            if (num.isPresent()) {
                return formatCompactInr(num.get());
            }
        }
        if ("land_acres".equals(field)) {
            return val + " acres";
        }
        if (val instanceof Boolean b) {
            return b ? "Yes" : "No";
        }
        return humanizeToken(val.toString());
    }

    private static String humanizeToken(String raw) {
        String clean = raw.trim().replace('_', ' ');
        if (clean.isEmpty()) {
            return clean;
        }
        String low = clean.toLowerCase(Locale.ROOT);
        if (Set.of("sc", "st", "obc", "ews", "iti", "bpl", "nri").contains(low)) {
            return low.toUpperCase(Locale.ROOT);
        }
        if ("higher secondary".equals(low)) {
            return "Higher Secondary";
        }
        if ("diploma iti".equals(low)) {
            return "Diploma / ITI";
        }
        String[] parts = clean.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p.isEmpty()) continue;
            if (sb.length() > 0) sb.append(' ');
            String pl = p.toLowerCase(Locale.ROOT);
            if (Set.of("sc", "st", "obc", "ews", "iti").contains(pl)) {
                sb.append(pl.toUpperCase(Locale.ROOT));
            } else {
                sb.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
            }
        }
        return sb.toString();
    }

    private static String formatCompactInr(BigDecimal amount) {
        long rounded = Math.round(amount.doubleValue());
        if (rounded >= 100000 && (rounded % 10000 == 0 || rounded % 1000 == 999)) {
            double lakhs = (rounded % 1000 == 999 ? rounded + 1 : rounded) / 100000.0;
            String numStr = (lakhs == Math.floor(lakhs))
                    ? String.valueOf((long) lakhs)
                    : String.format(Locale.ROOT, "%.2f", lakhs).replaceAll("0+$", "").replaceAll("\\.$", "");
            return "₹" + numStr + "L";
        }
        return "₹" + String.format(Locale.US, "%,d", rounded);
    }

    private static String formatExpectedValue(String field, String op, Object expected) {
        if (expected == null) {
            return "any";
        }
        if ("between".equals(op) && expected instanceof List<?> bounds && bounds.size() == 2) {
            return "[" + formatFieldValue(field, bounds.get(0)) + ", " + formatFieldValue(field, bounds.get(1)) + "]";
        }
        if (("in".equals(op) || "not_in".equals(op)) && expected instanceof Collection<?> coll) {
            List<String> formatted = coll.stream().map(v -> formatFieldValue(field, v)).toList();
            return "[" + String.join(", ", formatted) + "]";
        }
        return formatFieldValue(field, expected);
    }

    private static String symbolForOperator(String op, boolean negated) {
        if (negated) {
            return switch (op) {
                case "eq" -> "≠";
                case "ne" -> "=";
                case "lt" -> "≥";
                case "lte" -> ">";
                case "gt" -> "≤";
                case "gte" -> "<";
                case "in" -> "not in";
                case "not_in" -> "in";
                case "between" -> "outside";
                default -> "not " + op;
            };
        }
        return switch (op) {
            case "eq" -> "=";
            case "ne" -> "≠";
            case "lt" -> "<";
            case "lte" -> "≤";
            case "gt" -> ">";
            case "gte" -> "≥";
            case "in" -> "in";
            case "not_in" -> "not in";
            case "between" -> "within";
            case "exists" -> "present";
            default -> op;
        };
    }

    private static String operatorPhrase(String op, String expectedDisplay, boolean negated) {
        String base = switch (op) {
            case "eq" -> "= " + expectedDisplay;
            case "ne" -> "≠ " + expectedDisplay;
            case "lt" -> "< " + expectedDisplay;
            case "lte" -> "≤ " + expectedDisplay;
            case "gt" -> "> " + expectedDisplay;
            case "gte" -> "≥ " + expectedDisplay;
            case "in" -> "one of " + expectedDisplay;
            case "not_in" -> "not in " + expectedDisplay;
            case "between" -> "within " + expectedDisplay;
            case "exists" -> "provided";
            default -> op + " " + expectedDisplay;
        };
        return negated ? "NOT (" + base + ")" : base;
    }
}
