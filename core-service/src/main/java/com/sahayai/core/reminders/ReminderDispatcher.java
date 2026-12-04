package com.sahayai.core.reminders;

import com.sahayai.core.config.AppProperties;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Properties;

@Slf4j
@Component
public class ReminderDispatcher {

    private final DeadlineReminderRepository reminderRepository;
    private final SchemeRepository schemeRepository;
    private final AppProperties properties;

    public ReminderDispatcher(
            DeadlineReminderRepository reminderRepository,
            SchemeRepository schemeRepository,
            AppProperties properties
    ) {
        this.reminderRepository = reminderRepository;
        this.schemeRepository = schemeRepository;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${sahayai.reminders.poll-interval-ms:60000}")
    @Transactional
    public int dispatchDueReminders() {
        List<DeadlineReminder> due = reminderRepository.findByStatusAndRemindAtLessThanEqual("PENDING", Instant.now());
        if (due.isEmpty()) {
            return 0;
        }
        boolean smtpConfigured = properties.getSmtp().getHost() != null && !properties.getSmtp().getHost().isBlank();
        int sentCount = 0;

        for (DeadlineReminder r : due) {
            Scheme scheme = schemeRepository.findById(r.getSchemeId()).orElse(null);
            String schemeName = scheme != null
                    ? scheme.getName().getOrDefault("en", scheme.getSlug())
                    : r.getSchemeId().toString();
            String deadlineText = (scheme != null && scheme.getDeadline() != null)
                    ? scheme.getDeadline().toString()
                    : "rolling/open";

            if (smtpConfigured) {
                try {
                    sendSmtpEmail(r.getEmail(), schemeName, deadlineText, scheme != null ? scheme.getApplyUrl() : null);
                    r.setStatus("SENT");
                    r.setLastError(null);
                    sentCount++;
                } catch (Exception ex) {
                    r.setLastError("SMTP_ERROR: " + ex.getMessage());
                    log.warn("Failed SMTP reminder id={} to={}: {}", r.getId(), r.getEmail(), ex.getMessage());
                }
            } else {
                // Safe local outbox fallback when SMTP_HOST is not configured
                log.info("LOCAL_OUTBOX reminder dispatched: id={} to={} scheme='{}' deadline={}",
                        r.getId(), r.getEmail(), schemeName, deadlineText);
                r.setStatus("SENT");
                r.setLastError("LOCAL_OUTBOX: SMTP not configured; simulated email dispatch");
                sentCount++;
            }
            reminderRepository.save(r);
        }
        return sentCount;
    }

    private void sendSmtpEmail(String to, String schemeName, String deadlineText, String applyUrl) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(properties.getSmtp().getHost());
        sender.setPort(properties.getSmtp().getPort());
        if (properties.getSmtp().getUsername() != null && !properties.getSmtp().getUsername().isBlank()) {
            sender.setUsername(properties.getSmtp().getUsername());
            sender.setPassword(properties.getSmtp().getPassword());
        }
        Properties mailProps = sender.getJavaMailProperties();
        mailProps.put("mail.smtp.auth", String.valueOf(properties.getSmtp().getUsername() != null && !properties.getSmtp().getUsername().isBlank()));
        mailProps.put("mail.smtp.starttls.enable", "true");

        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(properties.getSmtp().getFrom());
        msg.setTo(to);
        msg.setSubject("SahayAI Deadline Reminder: " + schemeName);
        msg.setText("Hello,\n\nThis is your SahayAI reminder for scheme: " + schemeName
                + "\nDeadline: " + deadlineText
                + (applyUrl != null ? "\nApply URL: " + applyUrl : "")
                + "\n\nPlease verify your document checklist before submitting.\n- SahayAI");
        sender.send(msg);
    }
}
