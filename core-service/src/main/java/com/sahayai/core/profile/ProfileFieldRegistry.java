package com.sahayai.core.profile;

import com.sahayai.core.registry.IndiaStateRegistry;

import java.util.*;

public final class ProfileFieldRegistry {

    public static final List<String> ORDERED_FIELDS = List.of(
            "occupation",
            "state",
            "age",
            "annual_income",
            "gender",
            "social_category",
            "land_acres",
            "education_level",
            "residence_type",
            "owns_pucca_house",
            "marital_status",
            "disability",
            "district"
    );

    public static final Set<String> ALLOWED_FIELDS = Set.copyOf(ORDERED_FIELDS);

    private static final Set<String> NUMERIC_FIELDS = Set.of("age", "land_acres", "annual_income");
    private static final Set<String> BOOLEAN_FIELDS = Set.of("disability", "owns_pucca_house");

    private static final Map<String, Set<String>> ENUM_VALUES = Map.of(
            "gender", Set.of("male", "female", "other"),
            "occupation", Set.of("farmer", "student", "salaried", "self_employed", "unemployed", "labourer", "artisan", "homemaker", "retired"),
            "social_category", Set.of("GENERAL", "OBC", "SC", "ST", "EWS"),
            "marital_status", Set.of("single", "married", "widowed", "divorced"),
            "education_level", Set.of("none", "primary", "secondary", "higher_secondary", "graduate", "postgraduate", "iti_diploma"),
            "residence_type", Set.of("urban", "rural")
    );

    private ProfileFieldRegistry() {
    }

    public static int priorityOf(String field) {
        int idx = ORDERED_FIELDS.indexOf(field);
        return idx >= 0 ? idx : Integer.MAX_VALUE;
    }

    public static Map<String, Object> validateAndNormalize(Map<String, Object> input) {
        if (input == null) {
            return new LinkedHashMap<>();
        }
        Map<String, Object> normalized = new LinkedHashMap<>();
        for (Map.Entry<String, Object> entry : input.entrySet()) {
            String key = entry.getKey();
            if (!ALLOWED_FIELDS.contains(key)) {
                throw new IllegalArgumentException("Unknown profile field: '" + key + "'. Allowed fields: " + ORDERED_FIELDS);
            }
            Object val = entry.getValue();
            if (val == null) {
                continue;
            }
            if (NUMERIC_FIELDS.contains(key)) {
                normalized.put(key, validateNumeric(key, val));
            } else if (BOOLEAN_FIELDS.contains(key)) {
                normalized.put(key, validateBoolean(key, val));
            } else if ("social_category".equals(key)) {
                String upper = val.toString().trim().toUpperCase(Locale.ROOT);
                if (!ENUM_VALUES.get(key).contains(upper)) {
                    throw new IllegalArgumentException("Invalid value for '" + key + "': " + val + ". Allowed: " + ENUM_VALUES.get(key));
                }
                normalized.put(key, upper);
            } else if (ENUM_VALUES.containsKey(key)) {
                String lower = val.toString().trim().toLowerCase(Locale.ROOT);
                if (!ENUM_VALUES.get(key).contains(lower)) {
                    throw new IllegalArgumentException("Invalid value for '" + key + "': " + val + ". Allowed: " + ENUM_VALUES.get(key));
                }
                normalized.put(key, lower);
            } else {
                String text = "state".equals(key) ? IndiaStateRegistry.normalizeState(val.toString()) : val.toString().trim();
                if (!text.isEmpty()) {
                    normalized.put(key, text);
                }
            }
        }
        return normalized;
    }

    private static Number validateNumeric(String key, Object val) {
        double d;
        if (val instanceof Number num) {
            d = num.doubleValue();
        } else {
            try {
                d = Double.parseDouble(val.toString().trim());
            } catch (NumberFormatException ex) {
                throw new IllegalArgumentException("Field '" + key + "' must be numeric, got: " + val);
            }
        }
        if (d < 0) {
            throw new IllegalArgumentException("Field '" + key + "' cannot be negative: " + d);
        }
        if ("age".equals(key)) {
            if (d > 130) {
                throw new IllegalArgumentException("Field 'age' must be <= 130");
            }
            return (int) Math.round(d);
        }
        return d;
    }

    private static Boolean validateBoolean(String key, Object val) {
        if (val instanceof Boolean b) {
            return b;
        }
        String s = val.toString().trim().toLowerCase(Locale.ROOT);
        if ("true".equals(s) || "yes".equals(s) || "1".equals(s)) {
            return Boolean.TRUE;
        }
        if ("false".equals(s) || "no".equals(s) || "0".equals(s)) {
            return Boolean.FALSE;
        }
        throw new IllegalArgumentException("Field '" + key + "' must be a boolean, got: " + val);
    }
}
