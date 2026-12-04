package com.sahayai.core.reminders;

import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.reminders.ReminderService.CreateReminderRequest;
import com.sahayai.core.reminders.ReminderService.ReminderDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderService reminderService;

    public ReminderController(ReminderService reminderService) {
        this.reminderService = reminderService;
    }

    @PostMapping
    public ResponseEntity<ReminderDto> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReminderRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reminderService.createReminder(principal.userId(), principal.email(), req));
    }

    @GetMapping
    public List<ReminderDto> list(@AuthenticationPrincipal UserPrincipal principal) {
        return reminderService.listForUser(principal.userId());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        reminderService.cancelReminder(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }
}
