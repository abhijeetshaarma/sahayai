package com.sahayai.core.reminders;

import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ReminderService {

    private final DeadlineReminderRepository reminderRepository;
    private final SchemeRepository schemeRepository;

    public ReminderService(
            DeadlineReminderRepository reminderRepository,
            SchemeRepository schemeRepository
    ) {
        this.reminderRepository = reminderRepository;
        this.schemeRepository = schemeRepository;
    }

    @Transactional
    public ReminderDto createReminder(UUID userId, String defaultEmail, CreateReminderRequest req) {
        Scheme scheme = schemeRepository.findById(req.schemeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));

        String targetEmail = (req.email() != null && !req.email().isBlank())
                ? req.email().trim()
                : defaultEmail;
        if (targetEmail == null || targetEmail.isBlank()) {
            throw new IllegalArgumentException("Email address is required for reminders");
        }

        int daysBefore = req.remindBeforeDays() != null ? req.remindBeforeDays() : 7;
        Instant remindAt;
        if (req.remindAt() != null) {
            remindAt = req.remindAt();
        } else if (scheme.getDeadline() != null) {
            Instant candidate = scheme.getDeadline()
                    .minusDays(daysBefore)
                    .atTime(9, 0)
                    .toInstant(ZoneOffset.UTC);
            remindAt = candidate.isAfter(Instant.now())
                    ? candidate
                    : Instant.now().plus(1, ChronoUnit.HOURS);
        } else {
            // Rolling / open-ended scheme: schedule a follow-up check-in reminder
            remindAt = Instant.now().plus(Math.max(1, daysBefore), ChronoUnit.DAYS);
        }

        DeadlineReminder saved = reminderRepository.save(DeadlineReminder.builder()
                .userId(userId)
                .schemeId(scheme.getId())
                .email(targetEmail)
                .remindBeforeDays(daysBefore)
                .remindAt(remindAt)
                .status("PENDING")
                .build());
        return toDto(saved, scheme);
    }

    @Transactional(readOnly = true)
    public List<ReminderDto> listForUser(UUID userId) {
        List<DeadlineReminder> rows = reminderRepository.findByUserIdOrderByCreatedAtDesc(userId);
        Map<UUID, Scheme> schemes = schemeRepository.findAllById(
                rows.stream().map(DeadlineReminder::getSchemeId).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(Scheme::getId, s -> s));

        return rows.stream()
                .map(r -> toDto(r, schemes.get(r.getSchemeId())))
                .toList();
    }

    @Transactional
    public void cancelReminder(UUID userId, UUID reminderId) {
        DeadlineReminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reminder not found"));
        if (!Objects.equals(reminder.getUserId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Reminder belongs to another user");
        }
        reminder.setStatus("CANCELLED");
        reminderRepository.save(reminder);
    }

    private ReminderDto toDto(DeadlineReminder r, Scheme s) {
        return new ReminderDto(
                r.getId(),
                r.getSchemeId(),
                s != null ? s.getSlug() : null,
                s != null ? s.getName() : Map.of(),
                s != null && s.getDeadline() != null ? s.getDeadline().toString() : null,
                r.getEmail(),
                r.getRemindBeforeDays(),
                r.getRemindAt(),
                r.getStatus(),
                r.getLastError(),
                r.getCreatedAt()
        );
    }

    public record CreateReminderRequest(
            @NotNull(message = "schemeId is required")
            UUID schemeId,
            @Email(message = "Invalid email format")
            String email,
            @Min(value = 0, message = "remindBeforeDays must be >= 0")
            @Max(value = 365, message = "remindBeforeDays must be <= 365")
            Integer remindBeforeDays,
            Instant remindAt
    ) {
    }

    public record ReminderDto(
            UUID id,
            UUID schemeId,
            String schemeSlug,
            Map<String, String> schemeName,
            String schemeDeadline,
            String email,
            int remindBeforeDays,
            Instant remindAt,
            String status,
            String lastError,
            Instant createdAt
    ) {
    }
}
