package com.sahayai.core.rules;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/internal/eligibility")
public class InternalEligibilityController {

    private final RuleEngineService ruleEngineService;
    private final NextQuestionSelector nextQuestionSelector;

    public InternalEligibilityController(
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector
    ) {
        this.ruleEngineService = ruleEngineService;
        this.nextQuestionSelector = nextQuestionSelector;
    }

    @PostMapping("/evaluate")
    public EvaluateResponse evaluate(@RequestBody(required = false) Map<String, Object> profile) {
        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(profile);
        var nextQ = nextQuestionSelector.selectNextQuestion(results).orElse(null);
        return new EvaluateResponse(results, nextQ);
    }

    public record EvaluateResponse(
            List<EvaluationResult> results,
            NextQuestionSelector.NextQuestion nextQuestion
    ) {
    }
}
