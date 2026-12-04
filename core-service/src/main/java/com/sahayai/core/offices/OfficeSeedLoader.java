package com.sahayai.core.offices;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Slf4j
@Component
public class OfficeSeedLoader implements ApplicationRunner {

    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final OfficeLocationRepository repository;

    public OfficeSeedLoader(
            AppProperties properties,
            ObjectMapper objectMapper,
            OfficeLocationRepository repository
    ) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.repository = repository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (!properties.getSeed().isEnabled()) {
            return;
        }
        Path seedPath = Path.of(properties.getSeed().getOfficesPath());
        if (!Files.exists(seedPath)) {
            Path altPath = Path.of("data/offices_seed.json");
            if (Files.exists(altPath)) {
                seedPath = altPath;
            } else {
                log.info("Offices seed file not found at {} or {}; skipping office seed", seedPath, altPath);
                return;
            }
        }

        List<OfficeSeedEntry> entries = objectMapper.readValue(
                Files.readString(seedPath),
                new TypeReference<List<OfficeSeedEntry>>() {}
        );
        int inserted = 0;
        for (OfficeSeedEntry e : entries) {
            if (repository.findByNameAndDistrictAndOfficeType(e.name(), e.district(), e.officeType()).isPresent()) {
                continue;
            }
            repository.save(OfficeLocation.builder()
                    .name(e.name())
                    .officeType(e.officeType())
                    .state(e.state())
                    .district(e.district())
                    .address(e.address())
                    .latitude(e.latitude())
                    .longitude(e.longitude())
                    .phone(e.phone())
                    .hours(e.hours())
                    .schemeCategories(e.schemeCategories() != null ? e.schemeCategories() : List.of())
                    .build());
            inserted++;
        }
        log.info("Office seed loader complete: {} new offices inserted (total in seed: {})", inserted, entries.size());
    }

    public record OfficeSeedEntry(
            String name,
            @JsonProperty("office_type") String officeType,
            String state,
            String district,
            String address,
            double latitude,
            double longitude,
            String phone,
            String hours,
            @JsonProperty("scheme_categories") List<String> schemeCategories
    ) {
    }
}
