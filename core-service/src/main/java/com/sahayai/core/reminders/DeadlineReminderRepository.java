package com.sahayai.core.reminders;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface DeadlineReminderRepository extends JpaRepository<DeadlineReminder, UUID> {
    List<DeadlineReminder> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<DeadlineReminder> findByStatusAndRemindAtLessThanEqual(String status, Instant cutoff);
}
