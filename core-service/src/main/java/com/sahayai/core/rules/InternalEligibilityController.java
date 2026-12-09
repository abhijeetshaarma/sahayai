package com.sahayai.core.rules;

import com.sahayai.core.profile.ProfileFieldRegistry;
import com.sahayai.core.rules.BenefitStackerService.BenefitStackSummary;
import com.sahayai.core.rules.NearMissService.NearMissInsight;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/internal/eligibility")
public class InternalEligibilityController {

    private final RuleEngineService ruleEngineService;
    private final NextQuestionSelector nextQuestionSelector;
    private final BenefitStackerService benefitStackerService;

    public InternalEligibilityController(
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector
    ) {
        this(ruleEngineService, nextQuestionSelector, new BenefitStackerService());
    }

    @Autowired
    public InternalEligibilityController(
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            BenefitStackerService benefitStackerService
    ) {
        this.ruleEngineService = ruleEngineService;
        this.nextQuestionSelector = nextQuestionSelector;
        this.benefitStackerService = benefitStackerService;
    }

    @PostMapping("/evaluate")
    @SuppressWarnings("unchecked")
    public EvaluateResponse evaluate(@RequestBody(required = false) Map<String, Object> body) {
        Map<String, Object> profile = new LinkedHashMap<>();
        String query = null;
        if (body != null) {
            Object nestedProfile = body.get("profile");
            if (nestedProfile instanceof Map<?, ?> np) {
                np.forEach((k, v) -> {
                    if (k != null) {
                        profile.put(k.toString(), v);
                    }
                });
                if (body.get("query") != null) {
                    query = body.get("query").toString();
                }
            } else {
                for (Map.Entry<String, Object> entry : body.entrySet()) {
                    if ("query".equals(entry.getKey()) && entry.getValue() != null) {
                        query = entry.getValue().toString();
                    } else if (ProfileFieldRegistry.ALLOWED_FIELDS.contains(entry.getKey())) {
                        profile.put(entry.getKey(), entry.getValue());
                    }
                }
            }
        }
        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(profile, query);
        var nextQ = nextQuestionSelector.selectNextQuestion(results).orElse(null);
        BenefitStackSummary benefitStack = benefitStackerService.summarize(results);
        List<NearMissInsight> nearMisses = NearMissService.findNearMisses(results, 6);
        List<Map<String, String>> profileWarnings = ProfileFieldRegistry.detectProfileContradictions(profile);
        return new EvaluateResponse(results, nextQ, benefitStack, nearMisses, profileWarnings);
    }

    public record EvaluateResponse(
            List<EvaluationResult> results,
            NextQuestionSelector.NextQuestion nextQuestion,
            BenefitStackSummary benefitStack,
            List<NearMissInsight> nearMisses,
            List<Map<String, String>> profileWarnings
    ) {
    }
}
