package com.sahayai.core.feedback;

import com.sahayai.core.chat.MessageRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackRepository feedbackRepository;
    private final MessageRepository messageRepository;

    public FeedbackController(FeedbackRepository feedbackRepository, MessageRepository messageRepository) {
        this.feedbackRepository = feedbackRepository;
        this.messageRepository = messageRepository;
    }

    @PostMapping
    public ResponseEntity<Feedback> submit(@Valid @RequestBody FeedbackRequest req) {
        if (!messageRepository.existsById(req.messageId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Message not found");
        }
        Feedback saved = feedbackRepository.save(Feedback.builder()
                .messageId(req.messageId())
                .helpful(req.helpful())
                .comment(req.comment())
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    public record FeedbackRequest(
            @NotNull(message = "messageId is required")
            UUID messageId,
            @NotNull(message = "helpful is required")
            Boolean helpful,
            String comment
    ) {
    }
}
