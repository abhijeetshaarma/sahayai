package com.sahayai.core.feedback;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.scheme.SchemeRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
public class ErrorReportController {

    private final JdbcTemplate jdbcTemplate;
    private final SchemeRepository schemeRepository;

    public ErrorReportController(JdbcTemplate jdbcTemplate, SchemeRepository schemeRepository) {
        this.jdbcTemplate = jdbcTemplate;
        this.schemeRepository = schemeRepository;
    }

    @PostMapping("/api/reports/error")
    public ResponseEntity<Map<String, Object>> submitReport(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SubmitErrorReportRequest req
    ) {
        UUID userId = principal != null ? principal.userId() : null;
        UUID schemeId = req.schemeSlug() != null
                ? schemeRepository.findBySlug(req.schemeSlug().trim()).map(s -> s.getId()).orElse(null)
                : null;
        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO scheme_error_reports (id, user_id, scheme_id, scheme_slug, reason_code, description, status)
                VALUES (?, ?, ?, ?, ?, ?, 'OPEN')
                """,
                id,
                userId,
                schemeId,
                req.schemeSlug().trim(),
                req.reasonCode().trim().toUpperCase(Locale.ROOT),
                req.description().trim()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", id.toString(),
                "schemeSlug", req.schemeSlug().trim(),
                "status", "OPEN",
                "message", "Thank you — your rule/document error report has been queued for verification."
        ));
    }

    @GetMapping("/api/admin/error-reports")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> listReports() {
        return jdbcTemplate.queryForList(
                """
                SELECT id, scheme_slug, reason_code, description, status, admin_note, created_at
                FROM scheme_error_reports
                ORDER BY created_at DESC
                LIMIT 100
                """
        );
    }

    @PatchMapping("/api/admin/error-reports/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateReportStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.getOrDefault("status", "RESOLVED").trim().toUpperCase(Locale.ROOT);
        if (!Set.of("OPEN", "REVIEWED", "RESOLVED", "DISMISSED").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid report status");
        }
        String adminNote = body.getOrDefault("adminNote", "");
        int updated = jdbcTemplate.update(
                "UPDATE scheme_error_reports SET status = ?, admin_note = ? WHERE id = ?",
                status,
                adminNote,
                id
        );
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Error report not found");
        }
        return Map.of("id", id.toString(), "status", status);
    }

    public record SubmitErrorReportRequest(
            @NotBlank(message = "schemeSlug is required")
            String schemeSlug,
            @NotBlank(message = "reasonCode is required")
            String reasonCode,
            @NotBlank(message = "description is required")
            @Size(max = 1500, message = "description must be under 1500 characters")
            String description
    ) {
    }
}
