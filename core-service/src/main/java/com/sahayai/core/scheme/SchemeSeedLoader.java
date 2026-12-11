package com.sahayai.core.scheme;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.cache.VersionedCacheService;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.rules.RuleValidator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Component
public class SchemeSeedLoader implements ApplicationRunner {

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final SchemeRepository schemeRepository;
    private final SchemeRuleRepository schemeRuleRepository;
    private final RuleValidator ruleValidator;
    private final VersionedCacheService cacheService;

    public SchemeSeedLoader(
            AppProperties properties,
            ObjectMapper objectMapper,
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleValidator ruleValidator
    ) {
        this(properties, objectMapper, schemeRepository, schemeRuleRepository, ruleValidator, null);
    }

    @Autowired
    public SchemeSeedLoader(
            AppProperties properties,
            ObjectMapper objectMapper,
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleValidator ruleValidator,
            VersionedCacheService cacheService
    ) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.schemeRepository = schemeRepository;
        this.schemeRuleRepository = schemeRuleRepository;
        this.ruleValidator = ruleValidator;
        this.cacheService = cacheService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (!properties.getSeed().isEnabled()) {
            return;
        }
        Path seedPath = Path.of(properties.getSeed().getPath());
        if (!Files.exists(seedPath)) {
            Path altPath = Path.of("data/schemes_seed.json");
            if (Files.exists(altPath)) {
                seedPath = altPath;
            } else {
                log.info("Seed file not found at {} or {}; skipping scheme seed", seedPath, altPath);
                return;
            }
        }

        List<SeedEntry> entries = objectMapper.readValue(
                Files.readString(seedPath, java.nio.charset.StandardCharsets.UTF_8),
                new TypeReference<List<SeedEntry>>() {}
        );
        int inserted = 0;
        int enriched = 0;
        for (SeedEntry entry : entries) {
            if (entry.rule() != null && !entry.rule().isEmpty()) {
                ruleValidator.parseAndValidate(entry.rule());
            }
            LocalDate deadlineDate = (entry.deadline() != null && !entry.deadline().isBlank())
                    ? LocalDate.parse(entry.deadline())
                    : null;
            Optional<Scheme> existingOpt = schemeRepository.findBySlug(entry.slug());
            if (existingOpt.isPresent()) {
                Scheme existing = existingOpt.get();
                boolean changed = false;
                if ((existing.getDocumentsRequired() == null || existing.getDocumentsRequired().isEmpty())
                        && entry.documentsRequired() != null && !entry.documentsRequired().isEmpty()) {
                    existing.setDocumentsRequired(entry.documentsRequired());
                    changed = true;
                }
                if ((existing.getApplyUrl() == null || existing.getApplyUrl().isBlank())
                        && entry.applyUrl() != null && !entry.applyUrl().isBlank()) {
                    existing.setApplyUrl(entry.applyUrl());
                    changed = true;
                }
                if ((existing.getSourceUrl() == null || existing.getSourceUrl().isBlank())
                        && entry.sourceUrl() != null && !entry.sourceUrl().isBlank()) {
                    existing.setSourceUrl(entry.sourceUrl());
                    changed = true;
                }
                if (existing.getDeadline() == null && deadlineDate != null) {
                    existing.setDeadline(deadlineDate);
                    changed = true;
                }
                if ((existing.getSourceCircular() == null || existing.getSourceCircular().isBlank())
                        && entry.sourceCircular() != null && !entry.sourceCircular().isBlank()) {
                    existing.setSourceCircular(entry.sourceCircular());
                    changed = true;
                }
                if (existing.getName() != null && existing.getName().values().stream().anyMatch(v -> v != null && v.contains("???"))) { existing.setName(entry.name()); changed = true; }
                if (existing.getBenefits() != null && existing.getBenefits().values().stream().anyMatch(v -> v != null && v.contains("???"))) { existing.setBenefits(entry.benefits() != null ? entry.benefits() : Map.of()); changed = true; }
                if (changed) {
                    existing.setUpdatedAt(Instant.now());
                    schemeRepository.save(existing);
                    enriched++;
                }
                continue;
            }
            LocalDate verifiedDate = (entry.lastVerified() != null && !entry.lastVerified().isBlank())
                    ? LocalDate.parse(entry.lastVerified())
                    : LocalDate.of(2026, 12, 1);
            Scheme saved = schemeRepository.save(Scheme.builder()
                    .slug(entry.slug())
                    .name(entry.name())
                    .category(entry.category())
                    .level(entry.level())
                    .state(entry.state())
                    .benefits(entry.benefits() != null ? entry.benefits() : Map.of())
                    .documentsRequired(entry.documentsRequired() != null ? entry.documentsRequired() : List.of())
                    .deadline(deadlineDate)
                    .applyUrl(entry.applyUrl())
                    .sourceUrl(entry.sourceUrl())
                    .lastVerified(verifiedDate)
                    .sourceCircular(entry.sourceCircular())
                    .active(entry.active() == null || entry.active())
                    .updatedAt(Instant.now())
                    .build());
            if (entry.rule() != null && !entry.rule().isEmpty()) {
                schemeRuleRepository.save(SchemeRule.builder()
                        .schemeId(saved.getId())
                        .rule(entry.rule())
                        .version(1)
                        .build());
            }
            inserted++;
        }
        if ((inserted > 0 || enriched > 0) && cacheService != null) {
            cacheService.bumpCatalogVersion();
        }
        log.info("Scheme seed loader complete: {} new schemes inserted, {} existing schemes backfilled (total in seed: {})", inserted, enriched, entries.size());
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record SeedEntry(
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            @JsonProperty("documents_required") @JsonAlias("documentsRequired") List<String> documentsRequired,
            String deadline,
            @JsonProperty("apply_url") @JsonAlias("applyUrl") String applyUrl,
            @JsonProperty("source_url") @JsonAlias("sourceUrl") String sourceUrl,
            @JsonProperty("last_verified") @JsonAlias("lastVerified") String lastVerified,
            @JsonProperty("source_circular") @JsonAlias("sourceCircular") String sourceCircular,
            Boolean active,
            Map<String, Object> rule
    ) {
    }
}
