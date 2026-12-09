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
        return evaluateAllActiveSchemes(profile, null);
    }

    @Transactional(readOnly = true)
    public List<EvaluationResult> evaluateAllActiveSchemes(Map<String, Object> profile, String query) {
        Map<String, Object> safeProfile = profile != null ? profile : Map.of();
        Set<String> intents = IntentClassifier.inferIntents(query);
        String cacheKey = cacheService != null ? cacheService.evalCacheKey(safeProfile, query) : null;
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
            boolean anyFalse = trace.stream().anyMatch(t -> t.status() == TruthValue.FALSE);
            boolean anyUnknown = trace.stream().anyMatch(t -> t.status() == TruthValue.UNKNOWN);

            EligibilityStatus status = ev.value().toEligibilityStatus();
            List<String> finalMissing = new ArrayList<>(ev.missingFields() != null ? ev.missingFields() : List.of());
            List<String> finalReasons = new ArrayList<>(ev.failedReasons() != null ? ev.failedReasons() : List.of());

            // Strict 3-valued invariant: NEVER mark a scheme ELIGIBLE if any condition in its trace is unverified or failed
            if (status == EligibilityStatus.ELIGIBLE && totalConds > 0 && verifiedConds < totalConds) {
                if (anyUnknown) {
                    status = EligibilityStatus.NEED_INFO;
                    trace.stream()
                            .filter(t -> t.status() == TruthValue.UNKNOWN)
                            .map(RuleCheckTrace::field)
                            .filter(f -> f != null && !finalMissing.contains(f))
                            .forEach(finalMissing::add);
                } else if (anyFalse) {
                    status = EligibilityStatus.NOT_ELIGIBLE;
                    trace.stream()
                            .filter(t -> t.status() == TruthValue.FALSE)
                            .map(RuleCheckTrace::summary)
                            .filter(Objects::nonNull)
                            .forEach(finalReasons::add);
                }
            }

            String confidenceState = switch (status) {
                case ELIGIBLE -> "CONFIRMED";
                case NOT_ELIGIBLE -> "NOT_ELIGIBLE";
                case NEED_INFO -> (verifiedConds >= 1 && finalMissing.size() <= 1) ? "LIKELY" : "NEEDS_INFO";
            };

            var estimate = benefitStackerService.estimateForScheme(scheme.getSlug(), scheme.getCategory(), scheme.getBenefits());
            long benefitValueInr = estimate.annualCashInr() > 0
                    ? estimate.annualCashInr()
                    : (estimate.oneTimeGrantInr() > 0
                    ? estimate.oneTimeGrantInr()
                    : (estimate.estimatedInterestSavingsInr() > 0 ? estimate.estimatedInterestSavingsInr() : estimate.healthCoverInr()));

            IntentClassifier.ScoreBreakdown score = IntentClassifier.score(
                    intents,
                    scheme,
                    status,
                    verifiedConds,
                    totalConds,
                    finalMissing.size(),
                    benefitValueInr
            );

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
                    status,
                    List.copyOf(finalMissing),
                    List.copyOf(finalReasons),
                    trace,
                    scheme.getDeadline(),
                    verifiedConds,
                    totalConds,
                    benefitValueInr,
                    estimate.displayValue(),
                    confidenceState,
                    score.intentScore(),
                    score.rankingScore(),
                    scheme.getLastVerified(),
                    scheme.getSourceCircular()
            ));
        }

        // Unified documented ranking across API, chat prose, UI cards, and summaries
        results.sort(Comparator
                .comparingInt((EvaluationResult r) -> statusRank(r.status()))
                .thenComparingDouble(r -> -(r.rankingScore() != null ? r.rankingScore() : 0.0))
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
}
