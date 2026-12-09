package com.sahayai.core.scheme;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.profile.ProfileFieldRegistry;
import com.sahayai.core.profile.ProfileService;
import com.sahayai.core.rules.BenefitStackerService;
import com.sahayai.core.rules.BenefitStackerService.BenefitStackSummary;
import com.sahayai.core.rules.EvaluationResult;
import com.sahayai.core.rules.NextQuestionSelector;
import com.sahayai.core.rules.RuleEngineService;
import com.sahayai.core.scheme.SchemeDtos.SchemeResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/schemes")
public class SchemeController {

    private final SchemeService schemeService;
    private final RuleEngineService ruleEngineService;
    private final NextQuestionSelector nextQuestionSelector;
    private final ProfileService profileService;
    private final BenefitStackerService benefitStackerService;
    private final JdbcTemplate jdbcTemplate;

    public SchemeController(
            SchemeService schemeService,
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            ProfileService profileService
    ) {
        this(schemeService, ruleEngineService, nextQuestionSelector, profileService, new BenefitStackerService(), null);
    }

    @Autowired
    public SchemeController(
            SchemeService schemeService,
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            ProfileService profileService,
            BenefitStackerService benefitStackerService,
            JdbcTemplate jdbcTemplate
    ) {
        this.schemeService = schemeService;
        this.ruleEngineService = ruleEngineService;
        this.nextQuestionSelector = nextQuestionSelector;
        this.profileService = profileService;
        this.benefitStackerService = benefitStackerService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public Page<SchemeResponse> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String urgency,
            @RequestParam(defaultValue = "slug") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Sort sort = "deadline".equalsIgnoreCase(sortBy)
                ? Sort.by(Sort.Order.asc("deadline"), Sort.Order.asc("slug"))
                : Sort.by("slug");
        return schemeService.listSchemes(category, level, state, urgency, PageRequest.of(Math.max(page, 0), safeSize, sort));
    }

    @GetMapping("/{id}")
    public SchemeResponse getOne(@PathVariable UUID id) {
        return schemeService.getScheme(id);
    }

    @GetMapping("/{id}/citations")
    public List<SchemeCitationDto> getCitations(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "5") int limit
    ) {
        schemeService.getScheme(id);
        if (jdbcTemplate == null) {
            return List.of();
        }
        int safeLimit = Math.min(Math.max(limit, 1), 10);
        return jdbcTemplate.query(
                """
                SELECT id, source_file, page, section, lang, content
                FROM document_chunks
                WHERE scheme_id = ?
                ORDER BY page NULLS LAST, id
                LIMIT ?
                """,
                (rs, rowNum) -> {
                    String content = rs.getString("content");
                    String snippet = content != null && content.length() > 480
                            ? content.substring(0, 480) + "..."
                            : content;
                    Integer pageNum = rs.getObject("page") != null ? rs.getInt("page") : null;
                    return new SchemeCitationDto(
                            rs.getLong("id"),
                            rs.getString("source_file"),
                            pageNum,
                            rs.getString("section"),
                            rs.getString("lang"),
                            snippet
                    );
                },
                id,
                safeLimit
        );
    }

    @PostMapping("/evaluate-guest")
    public Map<String, Object> evaluateGuestProfile(
            @RequestParam(required = false) String query,
            @RequestBody(required = false) Map<String, Object> rawProfile
    ) {
        return evaluateProfileInternal(rawProfile != null ? rawProfile : Map.of(), query);
    }

    @PostMapping("/evaluate")
    public Map<String, Object> evaluateMyProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String query,
            @RequestBody(required = false) Map<String, Object> overrideProfile
    ) {
        Map<String, Object> rawProfile = (overrideProfile != null && !overrideProfile.isEmpty())
                ? overrideProfile
                : profileService.getProfileData(principal.userId());
        return evaluateProfileInternal(rawProfile, query);
    }

    private Map<String, Object> evaluateProfileInternal(Map<String, Object> rawProfile, String query) {
        String effectiveQuery = query;
        Map<String, Object> sanitized = new LinkedHashMap<>();
        if (rawProfile != null) {
            for (Map.Entry<String, Object> e : rawProfile.entrySet()) {
                if ("query".equals(e.getKey()) && e.getValue() != null) {
                    effectiveQuery = e.getValue().toString();
                    continue;
                }
                if (e.getValue() != null && !(e.getValue() instanceof String s && s.isBlank())) {
                    sanitized.put(e.getKey(), e.getValue());
                }
            }
        }
        Map<String, Object> normalized = sanitized.isEmpty()
                ? Map.of()
                : ProfileFieldRegistry.validateAndNormalize(sanitized);

        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(normalized, effectiveQuery);
        var nextQuestion = nextQuestionSelector.selectNextQuestion(results).orElse(null);
        BenefitStackSummary benefitStack = benefitStackerService.summarize(results);
        var nearMisses = com.sahayai.core.rules.NearMissService.findNearMisses(results, 6);
        var profileWarnings = ProfileFieldRegistry.detectProfileContradictions(normalized);
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("profile", normalized);
        resp.put("results", results);
        resp.put("nextQuestion", nextQuestion != null ? nextQuestion : Map.of());
        resp.put("benefitStack", benefitStack);
        resp.put("nearMisses", nearMisses);
        resp.put("profileWarnings", profileWarnings);
        return resp;
    }

    public record SchemeCitationDto(
            Long chunkId,
            String sourceFile,
            Integer page,
            String section,
            String lang,
            String snippet
    ) {
    }
}
