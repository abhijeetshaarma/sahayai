package com.sahayai.core.webhook;

import com.sahayai.core.chat.ChatService;
import com.sahayai.core.chat.ChatService.ChatRequest;
import com.sahayai.core.chat.ChatService.ChatResponse;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.profile.Profile;
import com.sahayai.core.profile.ProfileRepository;
import com.sahayai.core.user.Role;
import com.sahayai.core.user.User;
import com.sahayai.core.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/webhooks/messaging")
public class MessagingWebhookController {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final ChatService chatService;
    private final AppProperties properties;

    public MessagingWebhookController(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            ChatService chatService,
            AppProperties properties
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
        this.chatService = chatService;
        this.properties = properties;
    }

    @GetMapping
    public ResponseEntity<String> verifyMetaWebhook(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String verifyToken,
            @RequestParam(name = "hub.challenge", required = false) String challenge
    ) {
        String expected = properties.getMessaging().getVerifyToken();
        if ("subscribe".equals(mode) && expected != null && Objects.equals(expected, verifyToken)) {
            return ResponseEntity.ok(challenge != null ? challenge : "OK");
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Invalid verify token");
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Transactional
    public WebhookReply handleJsonWebhook(
            @RequestHeader(name = "X-Webhook-Token", required = false) String token,
            @RequestBody Map<String, Object> payload
    ) {
        validateOptionalToken(token);
        String sender = Objects.toString(payload.getOrDefault("from", payload.get("sender")), "").trim();
        String body = Objects.toString(payload.getOrDefault("body", payload.get("message")), "").trim();
        String lang = payload.get("lang") != null ? payload.get("lang").toString() : null;
        String channel = Objects.toString(payload.getOrDefault("channel", "whatsapp"), "whatsapp");
        if (sender.isBlank() || body.isBlank()) {
            throw new IllegalArgumentException("Both 'from' and 'body' are required");
        }
        return processMessagingTurn(sender, body, lang, channel);
    }

    @PostMapping(consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE, produces = MediaType.APPLICATION_XML_VALUE)
    @Transactional
    public ResponseEntity<String> handleTwilioFormWebhook(
            @RequestHeader(name = "X-Webhook-Token", required = false) String token,
            @RequestParam("From") String from,
            @RequestParam("Body") String body
    ) {
        validateOptionalToken(token);
        String channel = from.startsWith("whatsapp:") ? "whatsapp" : "sms";
        WebhookReply reply = processMessagingTurn(from, body, null, channel);
        String escaped = reply.replyText()
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");
        String twiml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><Response><Message>" + escaped + "</Message></Response>";
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_XML).body(twiml);
    }

    private WebhookReply processMessagingTurn(String sender, String body, String lang, String channel) {
        String sanitized = sender.replaceAll("[^A-Za-z0-9]", "");
        if (sanitized.isBlank()) {
            throw new IllegalArgumentException("Invalid sender identifier");
        }
        String syntheticEmail = "msg_" + sanitized + "@messaging.sahayai.local";
        User user = userRepository.findByEmailIgnoreCase(syntheticEmail).orElseGet(() -> {
            User created = userRepository.save(User.builder()
                    .email(syntheticEmail)
                    .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .role(Role.CITIZEN)
                    .preferredLang(lang != null ? lang : "en")
                    .build());
            profileRepository.save(Profile.builder().userId(created.getId()).build());
            return created;
        });

        var existingConvs = chatService.listConversations(user.getId());
        UUID convId = existingConvs.isEmpty() ? null : existingConvs.getFirst().getId();

        ChatResponse resp = chatService.handleChat(user.getId(), new ChatRequest(convId, body, lang));
        List<String> eligibleSlugs = resp.eligibility().stream()
                .filter(e -> "ELIGIBLE".equals(e.get("status")))
                .map(e -> Objects.toString(e.get("slug"), ""))
                .filter(s -> !s.isBlank())
                .limit(5)
                .toList();

        return new WebhookReply(
                properties.getMessaging().getProvider(),
                channel,
                sender,
                resp.conversationId(),
                resp.lang(),
                resp.answer(),
                eligibleSlugs,
                resp.sources()
        );
    }

    private void validateOptionalToken(String provided) {
        String expected = properties.getMessaging().getVerifyToken();
        if (provided != null && !provided.isBlank() && expected != null && !Objects.equals(expected, provided)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid X-Webhook-Token");
        }
    }

    public record WebhookReply(
            String provider,
            String channel,
            String sender,
            UUID conversationId,
            String lang,
            String replyText,
            List<String> eligibleSchemes,
            List<Map<String, Object>> sources
    ) {
    }
}
