package com.sahayai.core.rules;

import com.sahayai.core.rules.BenefitStackerService.BenefitStackSummary;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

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
    public EvaluateResponse evaluate(@RequestBody(required = false) Map<String, Object> profile) {
        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(profile);
        var nextQ = nextQuestionSelector.selectNextQuestion(results).orElse(null);
        BenefitStackSummary benefitStack = benefitStackerService.summarize(results);
        return new EvaluateResponse(results, nextQ, benefitStack);
    }

    public record EvaluateResponse(
            List<EvaluationResult> results,
            NextQuestionSelector.NextQuestion nextQuestion,
            BenefitStackSummary benefitStack
    ) {
    }
}
