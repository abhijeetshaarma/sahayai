package com.sahayai.core.scheme;

import com.sahayai.core.auth.UserPrincipal;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
public class ApplicationTrackerController {

    private static final Set<String> VALID_STATUSES = Set.of(
            "NOT_STARTED", "SAVED", "PREPARING_DOCS", "APPLIED", "UNDER_REVIEW", "APPROVED", "REJECTED"
    );

    private final JdbcTemplate jdbcTemplate;
    private final SchemeRepository schemeRepository;

    public ApplicationTrackerController(JdbcTemplate jdbcTemplate, SchemeRepository schemeRepository) {
        this.jdbcTemplate = jdbcTemplate;
        this.schemeRepository = schemeRepository;
    }

    @GetMapping("/api/tracker")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listMyTrackers(@AuthenticationPrincipal UserPrincipal principal) {
        return jdbcTemplate.queryForList(
                """
                SELECT t.id, t.scheme_id, s.slug, s.name->>'en' AS scheme_name,
                       t.status, t.notes, t.renewal_date, t.updated_at, s.deadline, s.apply_url
                FROM application_trackers t
                JOIN schemes s ON s.id = t.scheme_id
                WHERE t.user_id = ?
                ORDER BY t.updated_at DESC
                """,
                principal.userId()
        );
    }

    @PutMapping("/api/tracker/{schemeId}")
    @Transactional
    public Map<String, Object> upsertTracker(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID schemeId,
            @RequestBody Map<String, String> body
    ) {
        Scheme scheme = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));

        String status = body.getOrDefault("status", "APPLIED").trim().toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be one of " + VALID_STATUSES);
        }
        String notes = body.getOrDefault("notes", "");
        String rawRenewal = body.get("renewalDate");
        LocalDate renewalDate = (rawRenewal != null && !rawRenewal.isBlank()) ? LocalDate.parse(rawRenewal.trim()) : null;

        jdbcTemplate.update(
                """
                INSERT INTO application_trackers (user_id, scheme_id, status, notes, renewal_date, updated_at)
                VALUES (?, ?, ?, ?, ?, now())
                ON CONFLICT (user_id, scheme_id)
                DO UPDATE SET status = EXCLUDED.status,
                              notes = EXCLUDED.notes,
                              renewal_date = EXCLUDED.renewal_date,
                              updated_at = now()
                """,
                principal.userId(),
                scheme.getId(),
                status,
                notes,
                renewalDate
        );
        return Map.of(
                "schemeId", scheme.getId().toString(),
                "slug", scheme.getSlug(),
                "status", status,
                "notes", notes,
                "renewalDate", renewalDate != null ? renewalDate.toString() : ""
        );
    }

    @DeleteMapping("/api/tracker/{schemeId}")
    @Transactional
    public ResponseEntity<Void> deleteTracker(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID schemeId
    ) {
        jdbcTemplate.update(
                "DELETE FROM application_trackers WHERE user_id = ? AND scheme_id = ?",
                principal.userId(),
                schemeId
        );
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/export/deadline/{schemeId}.ics")
    @Transactional(readOnly = true)
    public ResponseEntity<String> exportDeadlineIcs(@PathVariable UUID schemeId) {
        Scheme scheme = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));

        LocalDate eventDate = scheme.getDeadline() != null
                ? scheme.getDeadline()
                : LocalDate.now().plusDays(14);
        String ymd = eventDate.format(DateTimeFormatter.BASIC_ISO_DATE);
        String name = scheme.getName() != null ? scheme.getName().getOrDefault("en", scheme.getSlug()) : scheme.getSlug();
        String portal = scheme.getApplyUrl() != null ? scheme.getApplyUrl() : "https://sahayai.local";

        String ics = String.join("\r\n",
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//SahayAI//Scheme Deadline Calendar//EN",
                "BEGIN:VEVENT",
                "UID:" + scheme.getId() + "@sahayai.local",
                "DTSTART;VALUE=DATE:" + ymd,
                "SUMMARY:SahayAI Deadline: " + sanitizeIcs(name),
                "DESCRIPTION:Review documents and submit via " + sanitizeIcs(portal) + " (Generated by SahayAI informational guide).",
                "END:VEVENT",
                "END:VCALENDAR",
                ""
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("text/calendar; charset=utf-8"));
        headers.setContentDispositionFormData("attachment", scheme.getSlug() + "-deadline.ics");
        return ResponseEntity.ok().headers(headers).body(ics);
    }

    private static String sanitizeIcs(String s) {
        return s.replace("\\", "\\\\").replace("\r", " ").replace("\n", " ").replace(",", "\\,").replace(";", "\\;");
    }
}
