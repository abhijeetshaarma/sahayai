package com.sahayai.core.registry;

import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
public class TransparencyController {

    private static final Set<String> VOICE_UNSUPPORTED_OR_LIMITED_CODES = Set.of(
            "brx", "doi", "sat", "ks", "mai", "mni", "sd", "sa", "kok"
    );
    private static final Set<String> FULL_BROWSER_STT_TTS_CODES = Set.of(
            "en", "hi", "bn", "mr", "gu", "ta", "te", "kn", "ml", "pa", "ur"
    );

    private final SchemeRepository schemeRepository;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public TransparencyController(SchemeRepository schemeRepository, JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.schemeRepository = schemeRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/api/transparency")
    public Map<String, Object> getTransparencyReport() {
        List<Scheme> activeSchemes = schemeRepository.findByActiveTrueOrderBySlugAsc();
        long centralCount = activeSchemes.stream()
                .filter(s -> "CENTRAL".equalsIgnoreCase(s.getLevel()))
                .count();
        long stateSpecificCount = activeSchemes.size() - centralCount;

        Map<String, Integer> stateCounts = new LinkedHashMap<>();
        for (var j : IndiaStateRegistry.ALL_JURISDICTIONS) {
            stateCounts.put(j.name(), 0);
        }
        for (Scheme s : activeSchemes) {
            if (s.getState() != null && !s.getState().isBlank()) {
                stateCounts.merge(s.getState(), 1, Integer::sum);
            }
        }

        Map<String, Integer> categoryCounts = new LinkedHashMap<>();
        for (Scheme s : activeSchemes) {
            categoryCounts.merge(s.getCategory(), 1, Integer::sum);
        }

        List<Map<String, Object>> stateCoverage = stateCounts.entrySet().stream()
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("state", e.getKey());
                    row.put("stateSchemes", e.getValue());
                    row.put("centralSchemes", centralCount);
                    row.put("totalAccessible", e.getValue() + centralCount);
                    return row;
                })
                .toList();

        List<Map<String, Object>> languageCapabilities = LanguageRegistry.ALL_LANGUAGES.stream()
                .map(lang -> {
                    String code = lang.code();
                    String sttSupport = FULL_BROWSER_STT_TTS_CODES.contains(code)
                            ? "supported"
                            : (VOICE_UNSUPPORTED_OR_LIMITED_CODES.contains(code) ? "unavailable" : "limited");
                    String ttsSupport = FULL_BROWSER_STT_TTS_CODES.contains(code)
                            ? "browser_pack"
                            : (VOICE_UNSUPPORTED_OR_LIMITED_CODES.contains(code) ? "unavailable" : "limited");
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("code", code);
                    row.put("englishName", lang.englishName());
                    row.put("nativeName", lang.nativeName());
                    row.put("script", lang.scriptFamily());
                    row.put("bcp47", lang.bcp47Tag());
                    row.put("textSupport", "full");
                    row.put("sttSupport", sttSupport);
                    row.put("ttsSupport", ttsSupport);
                    row.put("note", switch (sttSupport) {
                        case "supported" -> "Full text + Web Speech API voice support (subject to OS browser voice pack).";
                        case "limited" -> "Full text & script detection; browser STT/TTS voice packs vary by OS/browser.";
                        default -> "Full UTF-8 text & script support; browser voice input/TTS unavailable — use text input.";
                    });
                    return row;
                })
                .toList();

        List<Map<String, Object>> latestEvalRows = jdbcTemplate.queryForList(
                """
                SELECT id, metrics::text AS metrics_json, created_at
                FROM eval_runs
                ORDER BY created_at DESC
                LIMIT 3
                """
        ).stream().map(r -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", r.get("id").toString());
            item.put("created_at", r.get("created_at") != null ? r.get("created_at").toString() : "");
            try {
                Map<String, Object> m = objectMapper.readValue(
                        Objects.toString(r.get("metrics_json"), "{}"),
                        new TypeReference<>() {}
                );
                item.putAll(m);
            } catch (Exception ignored) {
            }
            return item;
        }).toList();
        Long chunksCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM document_chunks", Long.class);

        List<Map<String, Object>> recentChangelog = activeSchemes.stream()
                .filter(s -> s.getSourceCircular() != null && !s.getSourceCircular().isBlank())
                .limit(12)
                .map(s -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("schemeId", s.getId().toString());
                    m.put("slug", s.getSlug());
                    m.put("name", s.getName() != null ? s.getName().getOrDefault("en", s.getSlug()) : s.getSlug());
                    m.put("lastVerified", s.getLastVerified() != null ? s.getLastVerified().toString() : "2026-12-01");
                    m.put("sourceCircular", s.getSourceCircular());
                    return m;
                })
                .toList();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("disclaimer", "SahayAI is an independent informational eligibility guide, NOT an official government portal. Final sanction rests with respective government authorities.");
        resp.put("privacyModel", "DPDP Act 2023 aligned: Guest mode evaluates locally without writing citizen PII to our database; signed-in storage is strictly minimal and deletable.");
        resp.put("totalSchemes", activeSchemes.size());
        resp.put("centralSchemes", centralCount);
        resp.put("stateSpecificSchemes", stateSpecificCount);
        resp.put("statesAndUtsCovered", IndiaStateRegistry.ALL_JURISDICTIONS.size());
        resp.put("totalChunksIndexed", chunksCount != null ? chunksCount : 0L);
        resp.put("categoryCounts", categoryCounts);
        resp.put("stateCoverage", stateCoverage);
        resp.put("languageCapabilities", languageCapabilities);
        resp.put("latestEvaluationRuns", latestEvalRows);
        resp.put("recentRuleProvenance", recentChangelog);
        return resp;
    }

    @GetMapping("/api/admin/analytics")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> getAdminAnalytics() {
        Long conversations = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM conversations", Long.class);
        Long messages = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM messages", Long.class);
        Long helpfulYes = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM feedback WHERE helpful = TRUE", Long.class);
        Long helpfulNo = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM feedback WHERE helpful = FALSE", Long.class);
        Long shortlists = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM saved_shortlists", Long.class);
        Long openErrorReports = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM scheme_error_reports WHERE status = 'OPEN'", Long.class);
        List<Map<String, Object>> trackerBreakdown = jdbcTemplate.queryForList(
                "SELECT status, COUNT(*) AS count FROM application_trackers GROUP BY status"
        );
        List<Map<String, Object>> topShortlisted = jdbcTemplate.queryForList(
                """
                SELECT s.slug, COUNT(*) AS saves
                FROM saved_shortlists ss
                JOIN schemes s ON s.id = ss.scheme_id
                GROUP BY s.slug
                ORDER BY saves DESC
                LIMIT 10
                """
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("conversations", conversations != null ? conversations : 0L);
        out.put("messages", messages != null ? messages : 0L);
        out.put("helpfulCount", helpfulYes != null ? helpfulYes : 0L);
        out.put("notHelpfulCount", helpfulNo != null ? helpfulNo : 0L);
        out.put("shortlistSaves", shortlists != null ? shortlists : 0L);
        out.put("openErrorReports", openErrorReports != null ? openErrorReports : 0L);
        out.put("trackerStatusBreakdown", trackerBreakdown);
        out.put("topShortlistedSchemes", topShortlisted);
        return out;
    }
}
