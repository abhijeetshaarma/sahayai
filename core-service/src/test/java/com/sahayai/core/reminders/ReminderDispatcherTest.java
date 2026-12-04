package com.sahayai.core.reminders;

import com.sahayai.core.config.AppProperties;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReminderDispatcherTest {

    @Mock
    private DeadlineReminderRepository reminderRepository;

    @Mock
    private SchemeRepository schemeRepository;

    @Test
    void dispatchesDueRemindersInLocalOutboxModeWhenSmtpUnconfigured() {
        UUID schemeId = UUID.randomUUID();
        DeadlineReminder due = DeadlineReminder.builder()
                .id(UUID.randomUUID())
                .userId(UUID.randomUUID())
                .schemeId(schemeId)
                .email("citizen@test.local")
                .remindBeforeDays(7)
                .remindAt(Instant.now().minusSeconds(60))
                .status("PENDING")
                .build();

        Scheme scheme = Scheme.builder()
                .id(schemeId)
                .slug("pm-kisan")
                .name(Map.of("en", "PM-KISAN"))
                .category("farmer")
                .level("CENTRAL")
                .deadline(LocalDate.of(2026, 12, 31))
                .build();

        when(reminderRepository.findByStatusAndRemindAtLessThanEqual(eq("PENDING"), any(Instant.class)))
                .thenReturn(List.of(due));
        when(schemeRepository.findById(schemeId)).thenReturn(Optional.of(scheme));

        AppProperties props = new AppProperties();
        ReminderDispatcher dispatcher = new ReminderDispatcher(reminderRepository, schemeRepository, props);
        int count = dispatcher.dispatchDueReminders();

        assertThat(count).isEqualTo(1);
        assertThat(due.getStatus()).isEqualTo("SENT");
        assertThat(due.getLastError()).contains("LOCAL_OUTBOX");
        verify(reminderRepository).save(due);
    }
}
