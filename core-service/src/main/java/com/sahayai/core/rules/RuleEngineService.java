package com.sahayai.core.rules;

import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import com.sahayai.core.scheme.SchemeRule;
import com.sahayai.core.scheme.SchemeRuleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class RuleEngineService {

    private final SchemeRepository schemeRepository;
    private final SchemeRuleRepository schemeRuleRepository;
    private final RuleParser ruleParser;

    public RuleEngineService(
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleParser ruleParser
    ) {
        this.schemeRepository = schemeRepository;
        this.schemeRuleRepository = schemeRuleRepository;
        this.ruleParser = ruleParser;
    }

    public NodeEvaluation evaluateRuleMap(Map<String, Object> ruleMap, Map<String, Object> profile) {
        RuleNode root = ruleParser.parse(ruleMap);
        return root.evaluate(profile != null ? profile : Map.of());
    }

    @Transactional(readOnly = true)
    public List<EvaluationResult> evaluateAllActiveSchemes(Map<String, Object> profile) {
        List<Scheme> activeSchemes = schemeRepository.findByActiveTrueOrderBySlugAsc();
        Map<UUID, SchemeRule> rulesByScheme = new HashMap<>();
        for (SchemeRule sr : schemeRuleRepository.findAll()) {
            rulesByScheme.put(sr.getSchemeId(), sr);
        }

        Map<String, Object> safeProfile = profile != null ? profile : Map.of();
        List<EvaluationResult> results = new ArrayList<>(activeSchemes.size());

        for (Scheme scheme : activeSchemes) {
            SchemeRule ruleEntity = rulesByScheme.get(scheme.getId());
            NodeEvaluation ev;
            if (ruleEntity == null || ruleEntity.getRule() == null || ruleEntity.getRule().isEmpty()) {
                ev = new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
            } else {
                ev = evaluateRuleMap(ruleEntity.getRule(), safeProfile);
            }

            results.add(new EvaluationResult(
                    scheme.getId(),
                    scheme.getSlug(),
                    scheme.getName(),
                    scheme.getCategory(),
                    scheme.getLevel(),
                    scheme.getState(),
                    scheme.getBenefits(),
                    scheme.getDocumentsRequired(),
                    scheme.getApplyUrl(),
                    scheme.getSourceUrl(),
                    ev.value().toEligibilityStatus(),
                    ev.missingFields(),
                    ev.failedReasons()
            ));
        }

        return results;
    }
}
