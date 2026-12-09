package com.sahayai.core.scheme;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class SchemeDtos {

    private SchemeDtos() {
    }

    public record SchemeResponse(
            UUID id,
            String slug,
            Map<String, String> name,
            String category,
            String level,
            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            LocalDate deadline,
            String applyUrl,
            String sourceUrl,
            LocalDate lastVerified,
            String sourceCircular,
            boolean active,
            Map<String, Object> rule,
            Integer ruleVersion
    ) {
    }

    public record UpsertSchemeRequest(
            @NotBlank(message = "slug is required")
            String slug,

            @NotEmpty(message = "name translations are required")
            Map<String, String> name,

            @NotBlank(message = "category is required")
            String category,

            @NotBlank(message = "level is required")
            @Pattern(regexp = "CENTRAL|STATE", message = "level must be CENTRAL or STATE")
            String level,

            String state,
            Map<String, String> benefits,
            List<String> documentsRequired,
            LocalDate deadline,
            String applyUrl,
            String sourceUrl,
            Boolean active,
            Map<String, Object> rule
    ) {
    }

    public record UpdateRuleRequest(
            @NotEmpty(message = "rule cannot be empty")
            Map<String, Object> rule
    ) {
    }
}
