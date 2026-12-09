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
            "course_level",
            "notified_institution",
            "secc_bpl_eligible",
            "pregnant_lactating",
            "ex_servicemen_dependent",
            "minority_community",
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
    private static final Set<String> BOOLEAN_FIELDS = Set.of(
            "disability",
            "owns_pucca_house",
            "secc_bpl_eligible",
            "notified_institution",
            "pregnant_lactating",
            "ex_servicemen_dependent",
            "minority_community"
    );

    private static final Map<String, Set<String>> ENUM_VALUES = Map.of(
            "gender", Set.of("male", "female", "other"),
            "occupation", Set.of("farmer", "student", "salaried", "self_employed", "unemployed", "labourer", "artisan", "homemaker", "retired"),
            "social_category", Set.of("GENERAL", "OBC", "SC", "ST", "EWS"),
            "marital_status", Set.of("single", "married", "widowed", "divorced"),
            "education_level", Set.of("none", "primary", "secondary", "higher_secondary", "graduate", "postgraduate", "iti_diploma"),
            "course_level", Set.of("school", "higher_secondary", "undergraduate", "postgraduate", "diploma_iti", "phd"),
            "residence_type", Set.of("urban", "rural")
    );

    public static List<Map<String, String>> detectProfileContradictions(Map<String, Object> profile) {
        if (profile == null || profile.isEmpty()) {
            return List.of();
        }
        List<Map<String, String>> warnings = new ArrayList<>();
        String occ = Objects.toString(profile.get("occupation"), "").trim().toLowerCase(Locale.ROOT);
        String edu = Objects.toString(profile.get("education_level"), "").trim().toLowerCase(Locale.ROOT);
        String course = Objects.toString(profile.get("course_level"), "").trim().toLowerCase(Locale.ROOT);
        if ("student".equals(occ) && ("graduate".equals(edu) || "postgraduate".equals(edu)) && (course.isBlank() || "undergraduate".equals(course))) {
            warnings.add(Map.of(
                    "code", "STUDENT_EDUCATION_AMBIGUITY",
                    "field", "course_level",
                    "message", "You noted student status while completed education is set to " + edu + ". Please confirm which course level you are currently pursuing (undergraduate / postgraduate)."
            ));
        }
        Object ageObj = profile.get("age");
        if (ageObj instanceof Number num) {
            int age = num.intValue();
            String marital = Objects.toString(profile.get("marital_status"), "").trim().toLowerCase(Locale.ROOT);
            if (age < 18 && ("widowed".equals(marital) || "married".equals(marital))) {
                warnings.add(Map.of(
                        "code", "AGE_MARITAL_MISMATCH",
                        "field", "age",
                        "message", "Please verify your age (" + age + ") and marital status (" + marital + ")."
                ));
            }
            if (age < 14 && ("salaried".equals(occ) || "retired".equals(occ))) {
                warnings.add(Map.of(
                        "code", "AGE_OCCUPATION_MISMATCH",
                        "field", "occupation",
                        "message", "Please verify age (" + age + ") alongside occupation (" + occ + ")."
                ));
            }
        }
        Object landObj = profile.get("land_acres");
        if ("farmer".equals(occ) && landObj instanceof Number landNum && landNum.doubleValue() == 0.0) {
            warnings.add(Map.of(
                    "code", "LANDLESS_FARMER_NOTE",
                    "field", "land_acres",
                    "message", "You entered 0 acres of agricultural land; landholding farmer grants like PM-KISAN require > 0 acres, while landless labourer schemes remain open."
            ));
        }
        return warnings;
    }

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
