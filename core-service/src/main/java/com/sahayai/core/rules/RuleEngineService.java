package com.sahayai.core.rules;

import com.fasterxml.jackson.core.type.TypeReference;
import com.sahayai.core.cache.VersionedCacheService;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import com.sahayai.core.scheme.SchemeRule;
import com.sahayai.core.scheme.SchemeRuleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class RuleEngineService {

    private final SchemeRepository schemeRepository;
    private final SchemeRuleRepository schemeRuleRepository;
    private final RuleParser ruleParser;
    private final VersionedCacheService cacheService;
    private final BenefitStackerService benefitStackerService;

    public RuleEngineService(
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleParser ruleParser
    ) {
        this(schemeRepository, schemeRuleRepository, ruleParser, null, new BenefitStackerService());
    }

    @Autowired
    public RuleEngineService(
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleParser ruleParser,
            VersionedCacheService cacheService,
            BenefitStackerService benefitStackerService
    ) {
        this.schemeRepository = schemeRepository;
        this.schemeRuleRepository = schemeRuleRepository;
        this.ruleParser = ruleParser;
        this.cacheService = cacheService;
        this.benefitStackerService = benefitStackerService != null ? benefitStackerService : new BenefitStackerService();
    }

    public NodeEvaluation evaluateRuleMap(Map<String, Object> ruleMap, Map<String, Object> profile) {
        RuleNode root = ruleParser.parse(ruleMap);
        return root.evaluate(profile != null ? profile : Map.of());
    }

    @Transactional(readOnly = true)
    public List<EvaluationResult> evaluateAllActiveSchemes(Map<String, Object> profile) {
        Map<String, Object> safeProfile = profile != null ? profile : Map.of();
        String cacheKey = cacheService != null ? cacheService.evalCacheKey(safeProfile) : null;
        if (cacheKey != null) {
            Optional<List<EvaluationResult>> cached = cacheService.get(cacheKey, new TypeReference<>() {});
            if (cached.isPresent()) {
                return cached.get();
            }
        }

        List<Scheme> activeSchemes = schemeRepository.findByActiveTrueOrderBySlugAsc();
        Map<UUID, SchemeRule> rulesByScheme = new HashMap<>();
        for (SchemeRule sr : schemeRuleRepository.findAll()) {
            rulesByScheme.put(sr.getSchemeId(), sr);
        }

        List<EvaluationResult> results = new ArrayList<>(activeSchemes.size());

        for (Scheme scheme : activeSchemes) {
            SchemeRule ruleEntity = rulesByScheme.get(scheme.getId());
            NodeEvaluation ev;
            List<RuleCheckTrace> trace;
            if (ruleEntity == null || ruleEntity.getRule() == null || ruleEntity.getRule().isEmpty()) {
                ev = new NodeEvaluation(TruthValue.TRUE, List.of(), List.of());
                trace = List.of();
            } else {
                RuleNode root = ruleParser.parse(ruleEntity.getRule());
                ev = root.evaluate(safeProfile);
                trace = root.trace(safeProfile);
            }

            int totalConds = trace.size();
            int verifiedConds = (int) trace.stream().filter(t -> t.status() == TruthValue.TRUE).count();
            var estimate = benefitStackerService.estimateForScheme(scheme.getSlug(), scheme.getCategory(), scheme.getBenefits());
            long benefitValueInr = estimate.annualCashInr() > 0
                    ? estimate.annualCashInr()
                    : (estimate.oneTimeGrantInr() > 0 ? estimate.oneTimeGrantInr() : estimate.healthCoverInr());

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
                    ev.failedReasons(),
                    trace,
                    scheme.getDeadline(),
                    verifiedConds,
                    totalConds,
                    benefitValueInr,
                    estimate.displayValue()
            ));
        }

        results.sort(Comparator
                .comparingInt((EvaluationResult r) -> statusRank(r.status()))
                .thenComparingInt(r -> r.status() == EligibilityStatus.NEED_INFO && r.missingFields() != null
                        ? r.missingFields().size()
                        : 0)
                .thenComparingDouble(r -> -verifiedRatio(r))
                .thenComparingLong(r -> -(r.estimatedBenefitInr() != null ? r.estimatedBenefitInr() : 0L))
                .thenComparing(EvaluationResult::slug));

        if (cacheKey != null) {
            cacheService.putEval(cacheKey, results);
        }
        return results;
    }

    private static int statusRank(EligibilityStatus status) {
        return switch (status) {
            case ELIGIBLE -> 0;
            case NEED_INFO -> 1;
            case NOT_ELIGIBLE -> 2;
        };
    }

    private static double verifiedRatio(EvaluationResult r) {
        int total = r.totalConditions() != null ? r.totalConditions() : 0;
        int verified = r.verifiedConditions() != null ? r.verifiedConditions() : 0;
        return total == 0 ? 1.0 : ((double) verified / total);
    }
}
