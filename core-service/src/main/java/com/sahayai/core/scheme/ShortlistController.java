package com.sahayai.core.scheme;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.rules.BenefitStackerService;
import com.sahayai.core.rules.BenefitStackerService.SchemeBenefitBreakdown;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/shortlist")
public class ShortlistController {

    private final JdbcTemplate jdbcTemplate;
    private final SchemeRepository schemeRepository;
    private final BenefitStackerService benefitStackerService;

    @Autowired
    public ShortlistController(
            JdbcTemplate jdbcTemplate,
            SchemeRepository schemeRepository,
            BenefitStackerService benefitStackerService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.schemeRepository = schemeRepository;
        this.benefitStackerService = benefitStackerService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ShortlistItemDto> getMyShortlist(@AuthenticationPrincipal UserPrincipal principal) {
        return loadShortlistForUser(principal.userId());
    }

    @PostMapping("/{schemeId}")
    @Transactional
    public ResponseEntity<Map<String, Object>> addScheme(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID schemeId
    ) {
        Scheme scheme = schemeRepository.findById(schemeId)
                .filter(Scheme::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));

        jdbcTemplate.update(
                """
                INSERT INTO saved_shortlists (user_id, scheme_id)
                VALUES (?, ?)
                ON CONFLICT (user_id, scheme_id) DO NOTHING
                """,
                principal.userId(),
                scheme.getId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "saved", true,
                "schemeId", scheme.getId().toString()
        ));
    }

    @PutMapping
    @Transactional
    public List<ShortlistItemDto> syncShortlist(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) SyncShortlistRequest body
    ) {
        List<UUID> incomingIds = body != null && body.schemeIds() != null ? body.schemeIds() : List.of();
        for (UUID schemeId : incomingIds) {
            if (schemeId == null) {
                continue;
            }
            if (schemeRepository.findById(schemeId).filter(Scheme::isActive).isPresent()) {
                jdbcTemplate.update(
                        """
                        INSERT INTO saved_shortlists (user_id, scheme_id)
                        VALUES (?, ?)
                        ON CONFLICT (user_id, scheme_id) DO NOTHING
                        """,
                        principal.userId(),
                        schemeId
                );
            }
        }
        return loadShortlistForUser(principal.userId());
    }

    @DeleteMapping("/{schemeId}")
    @Transactional
    public ResponseEntity<Void> removeScheme(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID schemeId
    ) {
        jdbcTemplate.update(
                "DELETE FROM saved_shortlists WHERE user_id = ? AND scheme_id = ?",
                principal.userId(),
                schemeId
        );
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    @Transactional
    public ResponseEntity<Void> clearShortlist(@AuthenticationPrincipal UserPrincipal principal) {
        jdbcTemplate.update("DELETE FROM saved_shortlists WHERE user_id = ?", principal.userId());
        return ResponseEntity.noContent().build();
    }

    private List<ShortlistItemDto> loadShortlistForUser(UUID userId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT s.id AS scheme_id, ss.created_at AS saved_at
                FROM saved_shortlists ss
                JOIN schemes s ON s.id = ss.scheme_id
                WHERE ss.user_id = ? AND s.active = TRUE
                ORDER BY ss.created_at DESC
                """,
                userId
        );
        if (rows.isEmpty()) {
            return List.of();
        }
        List<UUID> ids = rows.stream().map(r -> (UUID) r.get("scheme_id")).toList();
        Map<UUID, Scheme> byId = new LinkedHashMap<>();
        schemeRepository.findAllById(ids).forEach(s -> byId.put(s.getId(), s));

        List<ShortlistItemDto> result = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            UUID schemeId = (UUID) r.get("scheme_id");
            Scheme scheme = byId.get(schemeId);
            if (scheme == null) {
                continue;
            }
            Object rawSavedAt = r.get("saved_at");
            Instant savedAt = rawSavedAt instanceof java.sql.Timestamp ts
                    ? ts.toInstant()
                    : (rawSavedAt instanceof Instant inst ? inst : Instant.now());
            SchemeBenefitBreakdown est = benefitStackerService.estimateForScheme(
                    scheme.getSlug(),
                    scheme.getCategory(),
                    scheme.getBenefits()
            );
            long estimatedBenefitInr = est.annualCashInr() > 0
                    ? est.annualCashInr()
                    : (est.oneTimeGrantInr() > 0 ? est.oneTimeGrantInr() : est.healthCoverInr());
            result.add(new ShortlistItemDto(
                    scheme.getId(),
                    scheme.getSlug(),
                    scheme.getName(),
                    scheme.getCategory(),
                    scheme.getLevel(),
                    scheme.getState(),
                    scheme.getBenefits(),
                    scheme.getDocumentsRequired(),
                    scheme.getDeadline() != null ? scheme.getDeadline().toString() : null,
                    scheme.getApplyUrl(),
                    scheme.getSourceUrl(),
                    savedAt.toString(),
                    estimatedBenefitInr > 0 ? estimatedBenefitInr : null,
                    est.displayValue()
            ));
        }
        return result;
    }

    public record SyncShortlistRequest(List<UUID> schemeIds) {
    }

    public record ShortlistItemDto(
            UUID schemeId,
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
            String savedAt,
            Long estimatedBenefitInr,
            String benefitDisplayValue
    ) {
    }
}
