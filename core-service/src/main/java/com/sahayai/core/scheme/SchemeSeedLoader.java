package com.sahayai.core.scheme;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.rules.RuleValidator;
import lombok.extern.slf4j.Slf4j;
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

@Slf4j
@Component
public class SchemeSeedLoader implements ApplicationRunner {

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final SchemeRepository schemeRepository;
    private final SchemeRuleRepository schemeRuleRepository;
    private final RuleValidator ruleValidator;

    public SchemeSeedLoader(
            AppProperties properties,
            ObjectMapper objectMapper,
            SchemeRepository schemeRepository,
            SchemeRuleRepository schemeRuleRepository,
            RuleValidator ruleValidator
    ) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.schemeRepository = schemeRepository;
        this.schemeRuleRepository = schemeRuleRepository;
        this.ruleValidator = ruleValidator;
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
                Files.readString(seedPath),
                new TypeReference<List<SeedEntry>>() {}
        );
        int inserted = 0;
        for (SeedEntry entry : entries) {
            if (entry.rule() != null && !entry.rule().isEmpty()) {
                ruleValidator.parseAndValidate(entry.rule());
            }
            if (schemeRepository.findBySlug(entry.slug()).isPresent()) {
                continue;
            }
            LocalDate deadlineDate = (entry.deadline() != null && !entry.deadline().isBlank())
                    ? LocalDate.parse(entry.deadline())
                    : null;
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
        log.info("Scheme seed loader complete: {} new schemes inserted (total in seed: {})", inserted, entries.size());
    }

    public record SeedEntry(
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            String deadline,
            String applyUrl,
            String sourceUrl,
            Boolean active,
            Map<String, Object> rule
    ) {
    }
}
