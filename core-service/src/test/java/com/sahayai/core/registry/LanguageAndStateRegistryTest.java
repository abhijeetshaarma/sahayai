package com.sahayai.core.registry;

import com.sahayai.core.profile.ProfileFieldRegistry;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class LanguageAndStateRegistryTest {

    @Test
    void canonicalRegistriesIncludeAll22ScheduledLanguagesAnd36Jurisdictions() {
        assertEquals(23, LanguageRegistry.ALL_LANGUAGES.size());
        long eighthCount = LanguageRegistry.ALL_LANGUAGES.stream()
                .filter(LanguageRegistry.LanguageInfo::scheduledEighth)
                .count();
        assertEquals(22, eighthCount);
        assertTrue(LanguageRegistry.isSupported("sat"));
        assertTrue(LanguageRegistry.isSupported("ur"));
        assertTrue(LanguageRegistry.isSupported("ta"));

        long states = IndiaStateRegistry.ALL_JURISDICTIONS.stream()
                .filter(j -> "STATE".equals(j.type()))
                .count();
        long uts = IndiaStateRegistry.ALL_JURISDICTIONS.stream()
                .filter(j -> "UT".equals(j.type()))
                .count();
        assertEquals(28, states);
        assertEquals(8, uts);
    }

    @Test
    void profileRegistryNormalizesIndianStateAliases() {
        Map<String, Object> norm = ProfileFieldRegistry.validateAndNormalize(Map.of(
                "state", "Orissa",
                "occupation", "farmer"
        ));
        assertEquals("Odisha", norm.get("state"));

        Map<String, Object> normDelhi = ProfileFieldRegistry.validateAndNormalize(Map.of(
                "state", "NCT of Delhi"
        ));
        assertEquals("Delhi", normDelhi.get("state"));
    }
}
