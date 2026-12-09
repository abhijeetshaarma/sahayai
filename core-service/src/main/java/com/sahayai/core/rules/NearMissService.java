package com.sahayai.core.rules;

import java.math.BigDecimal;
import java.util.*;

public final class NearMissService {

    private NearMissService() {
    }

    public record NearMissInsight(
            String slug,
            String schemeName,
            String category,
            String field,
            String currentValue,
            String targetValue,
            String gapSummary,
            String whatIfHint
    ) {
    }

    public static List<NearMissInsight> findNearMisses(List<EvaluationResult> results, int limit) {
        if (results == null || results.isEmpty()) {
            return List.of();
        }
        List<NearMissInsight> insights = new ArrayList<>();
        for (EvaluationResult r : results) {
            if (r.status() != EligibilityStatus.NOT_ELIGIBLE || r.ruleTrace() == null) {
                continue;
            }
            List<RuleCheckTrace> failed = r.ruleTrace().stream()
                    .filter(t -> t.status() == TruthValue.FALSE)
                    .toList();
            boolean anyUnknown = r.ruleTrace().stream().anyMatch(t -> t.status() == TruthValue.UNKNOWN);
            // Focus on crisp single-numeric-barrier counterfactuals
            if (failed.size() != 1 || anyUnknown) {
                continue;
            }
            RuleCheckTrace barrier = failed.getFirst();
            NearMissInsight insight = inspectBarrier(r, barrier);
            if (insight != null) {
                insights.add(insight);
            }
        }
        return insights.stream().limit(Math.max(1, limit)).toList();
    }

    private static NearMissInsight inspectBarrier(EvaluationResult r, RuleCheckTrace barrier) {
        String field = barrier.field();
        String op = barrier.operator();
        Double actual = toDouble(barrier.actualValue());
        if (actual == null) {
            return null;
        }
        String name = r.name() != null ? r.name().getOrDefault("en", r.slug()) : r.slug();

        if ("annual_income".equals(field) && ("lte".equals(op) || "lt".equals(op))) {
            Double cap = toDouble(barrier.expectedValue());
            if (cap != null && actual > cap) {
                double diff = actual - cap;
                double tolerance = Math.max(50000.0, cap * 0.25);
                if (diff <= tolerance) {
                    long diffInr = Math.round(diff);
                    return new NearMissInsight(
                            r.slug(),
                            name,
                            r.category(),
                            field,
                            "₹" + String.format(Locale.US, "%,d", Math.round(actual)),
                            "≤ ₹" + String.format(Locale.US, "%,d", Math.round(cap)),
                            "Missed by ₹" + String.format(Locale.US, "%,d", diffInr) + " above income ceiling",
                            "Verify net vs. gross household income certificate; within ₹" + String.format(Locale.US, "%,d", diffInr) + " of qualifying."
                    );
                }
            }
        }

        if ("age".equals(field) && "gte".equals(op)) {
            Double minAge = toDouble(barrier.expectedValue());
            if (minAge != null && actual < minAge) {
                double diffYears = minAge - actual;
                if (diffYears <= 5.0) {
                    int yrs = (int) Math.ceil(diffYears);
                    return new NearMissInsight(
                            r.slug(),
                            name,
                            r.category(),
                            field,
                            Math.round(actual) + " yrs",
                            "≥ " + Math.round(minAge) + " yrs",
                            "Turn " + Math.round(minAge) + " in " + yrs + " year" + (yrs == 1 ? "" : "s") + " to unlock",
                            "Use What-If Simulator with Age " + Math.round(minAge) + " to preview future eligibility."
                    );
                }
            }
        }

        if ("age".equals(field) && "between".equals(op) && barrier.expectedValue() instanceof List<?> bounds && bounds.size() == 2) {
            Double low = toDouble(bounds.get(0));
            if (low != null && actual < low && (low - actual) <= 3.0) {
                int yrs = (int) Math.ceil(low - actual);
                return new NearMissInsight(
                        r.slug(),
                        name,
                        r.category(),
                        field,
                        Math.round(actual) + " yrs",
                        Math.round(low) + "–" + bounds.get(1) + " yrs",
                        "Eligible in " + yrs + " year" + (yrs == 1 ? "" : "s") + " upon reaching age " + Math.round(low),
                        "Test Age " + Math.round(low) + " in the What-If Simulator."
                );
            }
        }

        if ("land_acres".equals(field) && ("lte".equals(op) || "lt".equals(op))) {
            Double cap = toDouble(barrier.expectedValue());
            if (cap != null && actual > cap && (actual - cap) <= 2.0) {
                double diff = Math.round((actual - cap) * 100.0) / 100.0;
                return new NearMissInsight(
                        r.slug(),
                        name,
                        r.category(),
                        field,
                        actual + " acres",
                        "≤ " + cap + " acres",
                        "Exceeds small-farmer cap by " + diff + " acres",
                        "Check individual vs. joint family land RoR division."
                );
            }
        }

        return null;
    }

    private static Double toDouble(Object v) {
        if (v instanceof BigDecimal bd) {
            return bd.doubleValue();
        }
        if (v instanceof Number n) {
            return n.doubleValue();
        }
        if (v instanceof String s) {
            try {
                return Double.parseDouble(s.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
