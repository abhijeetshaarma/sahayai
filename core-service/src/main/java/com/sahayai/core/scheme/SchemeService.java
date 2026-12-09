package com.sahayai.core.scheme;

import com.fasterxml.jackson.core.type.TypeReference;
import com.sahayai.core.cache.VersionedCacheService;
import com.sahayai.core.rules.RuleValidator;
import com.sahayai.core.scheme.SchemeDtos.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class SchemeService {

    private final SchemeRepository schemeRepository;
    private final SchemeRuleRepository schemeRuleRepository;
    private final RuleValidator ruleValidator;
    private final VersionedCacheService cacheService;

    public SchemeService(
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleValidator ruleValidator
    ) {
        this(schemeRepository, schemeRuleRepository, ruleValidator, null);
    }

    @Autowired
    public SchemeService(
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleValidator ruleValidator,
            VersionedCacheService cacheService
    ) {
        this.schemeRepository = schemeRepository;
        this.schemeRuleRepository = schemeRuleRepository;
        this.ruleValidator = ruleValidator;
        this.cacheService = cacheService;
    }

    @Transactional(readOnly = true)
    public Page<SchemeResponse> listSchemes(String category, String level, String state, Pageable pageable) {
        return listSchemes(category, level, state, null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<SchemeResponse> listSchemes(String category, String level, String state, String urgency, Pageable pageable) {
        String cat = (category == null || category.isBlank()) ? null : category.trim().toLowerCase(Locale.ROOT);
        String lvl = (level == null || level.isBlank()) ? null : level.trim().toUpperCase(Locale.ROOT);
        String st = (state == null || state.isBlank()) ? null : state.trim().toLowerCase(Locale.ROOT);
        String urg = (urgency == null || urgency.isBlank()) ? null : urgency.trim().toLowerCase(Locale.ROOT);

        String cacheKey = cacheService != null
                ? cacheService.schemeListCacheKey(cat, lvl, st, urg, pageable.getPageNumber(), pageable.getPageSize(), pageable.getSort().toString())
                : null;
        if (cacheKey != null) {
            Optional<CachedSchemePage> cached = cacheService.get(cacheKey, new TypeReference<>() {});
            if (cached.isPresent()) {
                return new PageImpl<>(cached.get().content(), pageable, cached.get().totalElements());
            }
        }

        LocalDate today = LocalDate.now();
        Specification<Scheme> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));
            if (cat != null) {
                predicates.add(cb.equal(cb.lower(root.get("category")), cat));
            }
            if (lvl != null) {
                predicates.add(cb.equal(cb.upper(root.get("level")), lvl));
            }
            if (st != null) {
                predicates.add(cb.or(
                        cb.equal(cb.lower(cb.coalesce(root.get("state"), "")), st),
                        cb.equal(cb.upper(root.get("level")), "CENTRAL")
                ));
            }
            if (urg != null) {
                switch (urg) {
                    case "approaching" -> predicates.add(cb.and(
                            cb.greaterThanOrEqualTo(root.get("deadline"), today),
                            cb.lessThanOrEqualTo(root.get("deadline"), today.plusDays(30))
                    ));
                    case "upcoming" -> predicates.add(cb.greaterThan(root.get("deadline"), today.plusDays(30)));
                    case "dated", "urgent_and_upcoming" -> predicates.add(cb.greaterThanOrEqualTo(root.get("deadline"), today));
                    case "rolling" -> predicates.add(cb.isNull(root.get("deadline")));
                    case "past" -> predicates.add(cb.lessThan(root.get("deadline"), today));
                    default -> {
                    }
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        Page<SchemeResponse> result = schemeRepository.findAll(spec, pageable).map(this::toResponse);
        if (cacheKey != null) {
            cacheService.putSchemeList(cacheKey, new CachedSchemePage(result.getContent(), result.getTotalElements()));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public SchemeResponse getScheme(UUID id) {
        Scheme s = schemeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        return toResponse(s);
    }

    @Transactional
    public SchemeResponse createScheme(UpsertSchemeRequest req) {
        if (schemeRepository.findBySlug(req.slug()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Scheme slug already exists: " + req.slug());
        }
        if (req.rule() != null && !req.rule().isEmpty()) {
            ruleValidator.parseAndValidate(req.rule());
        }
        Scheme saved = schemeRepository.save(Scheme.builder()
                .slug(req.slug().trim())
                .name(req.name())
                .category(req.category().trim())
                .level(req.level().trim().toUpperCase(Locale.ROOT))
                .state(req.state())
                .benefits(req.benefits() != null ? req.benefits() : Map.of())
                .documentsRequired(req.documentsRequired() != null ? req.documentsRequired() : List.of())
                .deadline(req.deadline())
                .applyUrl(req.applyUrl())
                .sourceUrl(req.sourceUrl())
                .active(req.active() == null || req.active())
                .updatedAt(Instant.now())
                .build());
        if (req.rule() != null && !req.rule().isEmpty()) {
            schemeRuleRepository.save(SchemeRule.builder()
                    .schemeId(saved.getId())
                    .rule(req.rule())
                    .version(1)
                    .build());
        }
        bumpCatalogCache();
        return toResponse(saved);
    }

    @Transactional
    public SchemeResponse updateScheme(UUID id, UpsertSchemeRequest req) {
        Scheme s = schemeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        if (req.rule() != null && !req.rule().isEmpty()) {
            ruleValidator.parseAndValidate(req.rule());
        }
        s.setSlug(req.slug().trim());
        s.setName(req.name());
        s.setCategory(req.category().trim());
        s.setLevel(req.level().trim().toUpperCase(Locale.ROOT));
        s.setState(req.state());
        s.setBenefits(req.benefits() != null ? req.benefits() : Map.of());
        s.setDocumentsRequired(req.documentsRequired() != null ? req.documentsRequired() : List.of());
        s.setDeadline(req.deadline());
        s.setApplyUrl(req.applyUrl());
        s.setSourceUrl(req.sourceUrl());
        if (req.active() != null) {
            s.setActive(req.active());
        }
        s.setUpdatedAt(Instant.now());
        schemeRepository.save(s);

        if (req.rule() != null && !req.rule().isEmpty()) {
            updateRuleInternal(id, req.rule());
        }
        bumpCatalogCache();
        return toResponse(s);
    }

    @Transactional
    public SchemeResponse updateRule(UUID schemeId, Map<String, Object> ruleJson) {
        Scheme s = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        ruleValidator.parseAndValidate(ruleJson);
        updateRuleInternal(schemeId, ruleJson);
        bumpCatalogCache();
        return toResponse(s);
    }

    @Transactional
    public void deleteScheme(UUID id) {
        if (!schemeRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found");
        }
        schemeRepository.deleteById(id);
        bumpCatalogCache();
    }

    private void bumpCatalogCache() {
        if (cacheService != null) {
            cacheService.bumpCatalogVersion();
        }
    }

    private void updateRuleInternal(UUID schemeId, Map<String, Object> ruleJson) {
        SchemeRule sr = schemeRuleRepository.findById(schemeId)
                .orElseGet(() -> SchemeRule.builder().schemeId(schemeId).version(0).build());
        sr.setRule(ruleJson);
        sr.setVersion(sr.getVersion() + 1);
        schemeRuleRepository.save(sr);
    }

    private SchemeResponse toResponse(Scheme s) {
        Optional<SchemeRule> sr = schemeRuleRepository.findById(s.getId());
        return new SchemeResponse(
                s.getId(),
                s.getSlug(),
                s.getName(),
                s.getCategory(),
                s.getLevel(),
                s.getState(),
                s.getBenefits(),
                s.getDocumentsRequired(),
                s.getDeadline(),
                s.getApplyUrl(),
                s.getSourceUrl(),
                s.getLastVerified(),
                s.getSourceCircular(),
                s.isActive(),
                sr.map(SchemeRule::getRule).orElse(null),
                sr.map(SchemeRule::getVersion).orElse(null)
        );
    }

    public record CachedSchemePage(List<SchemeResponse> content, long totalElements) {}
}
