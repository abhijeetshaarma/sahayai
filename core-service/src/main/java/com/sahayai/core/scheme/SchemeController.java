package com.sahayai.core.scheme;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.profile.ProfileService;
import com.sahayai.core.rules.EvaluationResult;
import com.sahayai.core.rules.NextQuestionSelector;
import com.sahayai.core.rules.RuleEngineService;
import com.sahayai.core.scheme.SchemeDtos.SchemeResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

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

    public SchemeController(
            SchemeService schemeService,
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            ProfileService profileService
    ) {
        this.schemeService = schemeService;
        this.ruleEngineService = ruleEngineService;
        this.nextQuestionSelector = nextQuestionSelector;
        this.profileService = profileService;
    }

    @GetMapping
    public Page<SchemeResponse> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String state,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        return schemeService.listSchemes(category, level, state, PageRequest.of(Math.max(page, 0), safeSize, Sort.by("slug")));
    }

    @GetMapping("/{id}")
    public SchemeResponse getOne(@PathVariable UUID id) {
        return schemeService.getScheme(id);
    }

    @PostMapping("/evaluate")
    public Map<String, Object> evaluateMyProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) Map<String, Object> overrideProfile
    ) {
        Map<String, Object> profile = (overrideProfile != null && !overrideProfile.isEmpty())
                ? overrideProfile
                : profileService.getProfileData(principal.userId());
        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(profile);
        var nextQuestion = nextQuestionSelector.selectNextQuestion(results).orElse(null);
        return Map.of(
                "results", results,
                "nextQuestion", nextQuestion != null ? nextQuestion : Map.of()
        );
    }
}
