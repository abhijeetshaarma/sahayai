package com.sahayai.core.registry;

import java.util.*;

public final class IndiaStateRegistry {

    public record Jurisdiction(String name, String type) {}

    public static final List<Jurisdiction> ALL_JURISDICTIONS = List.of(
            // 28 States
            new Jurisdiction("Andhra Pradesh", "STATE"),
            new Jurisdiction("Arunachal Pradesh", "STATE"),
            new Jurisdiction("Assam", "STATE"),
            new Jurisdiction("Bihar", "STATE"),
            new Jurisdiction("Chhattisgarh", "STATE"),
            new Jurisdiction("Goa", "STATE"),
            new Jurisdiction("Gujarat", "STATE"),
            new Jurisdiction("Haryana", "STATE"),
            new Jurisdiction("Himachal Pradesh", "STATE"),
            new Jurisdiction("Jharkhand", "STATE"),
            new Jurisdiction("Karnataka", "STATE"),
            new Jurisdiction("Kerala", "STATE"),
            new Jurisdiction("Madhya Pradesh", "STATE"),
            new Jurisdiction("Maharashtra", "STATE"),
            new Jurisdiction("Manipur", "STATE"),
            new Jurisdiction("Meghalaya", "STATE"),
            new Jurisdiction("Mizoram", "STATE"),
            new Jurisdiction("Nagaland", "STATE"),
            new Jurisdiction("Odisha", "STATE"),
            new Jurisdiction("Punjab", "STATE"),
            new Jurisdiction("Rajasthan", "STATE"),
            new Jurisdiction("Sikkim", "STATE"),
            new Jurisdiction("Tamil Nadu", "STATE"),
            new Jurisdiction("Telangana", "STATE"),
            new Jurisdiction("Tripura", "STATE"),
            new Jurisdiction("Uttar Pradesh", "STATE"),
            new Jurisdiction("Uttarakhand", "STATE"),
            new Jurisdiction("West Bengal", "STATE"),
            // 8 Union Territories
            new Jurisdiction("Andaman and Nicobar Islands", "UT"),
            new Jurisdiction("Chandigarh", "UT"),
            new Jurisdiction("Dadra and Nagar Haveli and Daman and Diu", "UT"),
            new Jurisdiction("Delhi", "UT"),
            new Jurisdiction("Jammu and Kashmir", "UT"),
            new Jurisdiction("Ladakh", "UT"),
            new Jurisdiction("Lakshadweep", "UT"),
            new Jurisdiction("Puducherry", "UT")
    );

    private static final Map<String, String> ALIASES = buildAliases();

    private IndiaStateRegistry() {
    }

    private static Map<String, String> buildAliases() {
        Map<String, String> map = new HashMap<>();
        for (Jurisdiction j : ALL_JURISDICTIONS) {
            map.put(j.name().toLowerCase(Locale.ROOT), j.name());
        }
        map.put("orissa", "Odisha");
        map.put("nct of delhi", "Delhi");
        map.put("new delhi", "Delhi");
        map.put("pondicherry", "Puducherry");
        map.put("uttaranchal", "Uttarakhand");
        map.put("j&k", "Jammu and Kashmir");
        map.put("jammu & kashmir", "Jammu and Kashmir");
        map.put("andaman & nicobar islands", "Andaman and Nicobar Islands");
        map.put("dadra & nagar haveli and daman & diu", "Dadra and Nagar Haveli and Daman and Diu");
        return Collections.unmodifiableMap(map);
    }

    public static String normalizeState(String rawState) {
        if (rawState == null) {
            return null;
        }
        String trimmed = rawState.trim();
        if (trimmed.isEmpty()) {
            return trimmed;
        }
        return ALIASES.getOrDefault(trimmed.toLowerCase(Locale.ROOT), trimmed);
    }
}
