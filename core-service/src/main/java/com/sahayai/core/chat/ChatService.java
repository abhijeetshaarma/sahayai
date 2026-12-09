package com.sahayai.core.chat;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.cache.VersionedCacheService;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.config.InternalApiKeyFilter;
import com.sahayai.core.profile.ProfileFieldRegistry;
import com.sahayai.core.profile.ProfileService;
import com.sahayai.core.rules.NearMissService;
import com.sahayai.core.registry.IndiaStateRegistry;
import com.sahayai.core.registry.LanguageRegistry;
import com.sahayai.core.rules.BenefitStackerService;
import com.sahayai.core.rules.EvaluationResult;
import com.sahayai.core.rules.NextQuestionSelector;
import com.sahayai.core.rules.RuleEngineService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.http.converter.StringHttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ProfileService profileService;
    private final RuleEngineService ruleEngineService;
    private final NextQuestionSelector nextQuestionSelector;
    private final AppProperties properties;
    private final ObjectMapper objectMapper;
    private final VersionedCacheService cacheService;
    private final BenefitStackerService benefitStackerService;
    private final RestTemplate restTemplate;

    public ChatService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ProfileService profileService,
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            AppProperties properties,
            ObjectMapper objectMapper
    ) {
        this(
                conversationRepository,
                messageRepository,
                profileService,
                ruleEngineService,
                nextQuestionSelector,
                properties,
                objectMapper,
                null,
                new BenefitStackerService()
        );
    }

    @Autowired
    public ChatService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ProfileService profileService,
            RuleEngineService ruleEngineService,
            NextQuestionSelector nextQuestionSelector,
            AppProperties properties,
            ObjectMapper objectMapper,
            VersionedCacheService cacheService,
            BenefitStackerService benefitStackerService
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.profileService = profileService;
        this.ruleEngineService = ruleEngineService;
        this.nextQuestionSelector = nextQuestionSelector;
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.cacheService = cacheService;
        this.benefitStackerService = benefitStackerService;
        this.restTemplate = new RestTemplate();
        this.restTemplate.getMessageConverters().add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8));
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public ChatResponse handleChat(UUID userId, ChatRequest req) {
        long start = System.currentTimeMillis();
        Conversation conv;
        if (req.conversationId() != null) {
            conv = conversationRepository.findById(req.conversationId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
            if (!Objects.equals(conv.getUserId(), userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Conversation does not belong to user");
            }
        } else {
            conv = conversationRepository.save(Conversation.builder()
                    .userId(userId)
                    .lang(req.lang() != null ? req.lang() : "en")
                    .build());
        }

        messageRepository.save(Message.builder()
                .conversationId(conv.getId())
                .role("USER")
                .content(req.message())
                .build());

        Map<String, Object> storedProfile = new LinkedHashMap<>(profileService.getProfileData(userId));
        String normalizedStateScope = (req.state() != null && !req.state().isBlank())
                ? IndiaStateRegistry.normalizeState(req.state())
                : null;
        if (normalizedStateScope != null && !normalizedStateScope.isBlank()) {
            storedProfile.put("state", normalizedStateScope);
        }

        List<Message> history = messageRepository.findByConversationIdOrderByCreatedAtAsc(conv.getId());
        List<Map<String, String>> recentHistory = history.stream()
                .skip(Math.max(0, history.size() - 8))
                .map(m -> Map.of("role", m.getRole(), "content", m.getContent()))
                .toList();
        String lastAssistantContent = history.stream()
                .filter(m -> "ASSISTANT".equalsIgnoreCase(m.getRole()))
                .reduce((first, second) -> second)
                .map(Message::getContent)
                .orElse("");

        String effectivePreferredLang = LanguageRegistry.normalizeOrDefault(req.lang() != null ? req.lang() : conv.getLang());
        String chatCacheKey = cacheService != null
                ? cacheService.chatCacheKey(effectivePreferredLang, req.message(), storedProfile, lastAssistantContent)
                : null;

        Map<String, Object> aiResponse = null;
        boolean cacheHit = false;
        if (chatCacheKey != null) {
            Optional<Map<String, Object>> cached = cacheService.get(chatCacheKey, new TypeReference<>() {});
            if (cached.isPresent()) {
                aiResponse = cached.get();
                cacheHit = true;
            }
        }

        if (aiResponse == null) {
            Map<String, Object> aiPayload = new LinkedHashMap<>();
            aiPayload.put("message", req.message());
            aiPayload.put("preferred_lang", effectivePreferredLang);
            aiPayload.put("profile", storedProfile);
            aiPayload.put("history", recentHistory);
            aiResponse = callAiService(aiPayload, storedProfile, chatCacheKey, cacheHit);
        }

        Map<String, Object> extracted = new LinkedHashMap<>((Map<String, Object>) aiResponse.getOrDefault("extracted_profile", Map.of()));
        if (normalizedStateScope != null && !normalizedStateScope.isBlank() && !extracted.containsKey("state")) {
            extracted.put("state", normalizedStateScope);
        }
        Map<String, Object> mergedProfile = profileService.mergeProfile(userId, extracted);

        String detectedLang = Objects.toString(aiResponse.get("lang"), conv.getLang());
        if (!Objects.equals(conv.getLang(), detectedLang)) {
            conv.setLang(detectedLang);
            conversationRepository.save(conv);
        }

        String answer = Objects.toString(aiResponse.get("answer"), "");
        List<Map<String, Object>> sources = (List<Map<String, Object>>) aiResponse.getOrDefault("sources", List.of());
        List<Map<String, Object>> eligibility = (List<Map<String, Object>>) aiResponse.getOrDefault("eligibility", List.of());
        Map<String, Object> nextQuestion = (Map<String, Object>) aiResponse.get("next_question");
        Map<String, Object> benefitStack = (Map<String, Object>) aiResponse.get("benefit_stack");
        if (benefitStack == null && !eligibility.isEmpty()) {
            List<EvaluationResult> typed = objectMapper.convertValue(eligibility, new TypeReference<>() {});
            benefitStack = objectMapper.convertValue(benefitStackerService.summarize(typed), new TypeReference<>() {});
        }

        int latencyMs = (int) (System.currentTimeMillis() - start);
        Message assistantMsg = messageRepository.save(Message.builder()
                .conversationId(conv.getId())
                .role("ASSISTANT")
                .content(answer)
                .sources(sources)
                .latencyMs(latencyMs)
                .build());

        List<Map<String, String>> profileWarnings = new ArrayList<>();
        Object rawAiWarnings = aiResponse.get("profile_warnings");
        if (rawAiWarnings instanceof List<?> list) {
            for (Object o : list) {
                if (o instanceof Map<?, ?> m) {
                    Map<String, String> item = new LinkedHashMap<>();
                    m.forEach((k, v) -> item.put(String.valueOf(k), v != null ? v.toString() : ""));
                    profileWarnings.add(item);
                }
            }
        }
        if (profileWarnings.isEmpty()) {
            profileWarnings.addAll(ProfileFieldRegistry.detectProfileContradictions(mergedProfile));
        }

        List<Map<String, Object>> nearMisses = new ArrayList<>();
        Object rawNearMisses = aiResponse.get("near_misses");
        if (rawNearMisses instanceof List<?> nmList) {
            for (Object o : nmList) {
                if (o instanceof Map<?, ?> m) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    m.forEach((k, v) -> item.put(String.valueOf(k), v));
                    nearMisses.add(item);
                }
            }
        }

        return new ChatResponse(
                conv.getId(),
                assistantMsg.getId(),
                detectedLang,
                answer,
                mergedProfile,
                eligibility,
                nextQuestion,
                benefitStack,
                sources,
                latencyMs,
                profileWarnings,
                nearMisses
        );
    }

    @SuppressWarnings("unchecked")
    public ChatResponse handleGuestChat(GuestChatRequest req) {
        long start = System.currentTimeMillis();
        Map<String, Object> localProfile = new LinkedHashMap<>();
        if (req.profile() != null && !req.profile().isEmpty()) {
            Map<String, Object> sanitized = new LinkedHashMap<>();
            for (Map.Entry<String, Object> e : req.profile().entrySet()) {
                if (ProfileFieldRegistry.ALLOWED_FIELDS.contains(e.getKey()) && e.getValue() != null) {
                    sanitized.put(e.getKey(), e.getValue());
                }
            }
            if (!sanitized.isEmpty()) {
                localProfile.putAll(ProfileFieldRegistry.validateAndNormalize(sanitized));
            }
        }
        String normalizedStateScope = (req.state() != null && !req.state().isBlank())
                ? IndiaStateRegistry.normalizeState(req.state())
                : null;
        if (normalizedStateScope != null && !normalizedStateScope.isBlank()) {
            localProfile.put("state", normalizedStateScope);
        }

        List<Map<String, String>> recentHistory = req.history() != null ? req.history() : List.of();
        String lastAssistantContent = recentHistory.stream()
                .filter(m -> "ASSISTANT".equalsIgnoreCase(Objects.toString(m.get("role"), "")))
                .reduce((first, second) -> second)
                .map(m -> Objects.toString(m.get("content"), ""))
                .orElse("");
        String effectivePreferredLang = LanguageRegistry.normalizeOrDefault(req.lang());

        Map<String, Object> aiPayload = new LinkedHashMap<>();
        aiPayload.put("message", req.message());
        aiPayload.put("preferred_lang", effectivePreferredLang);
        aiPayload.put("profile", localProfile);
        aiPayload.put("history", recentHistory);

        String cacheKey = cacheService != null
                ? cacheService.chatCacheKey(effectivePreferredLang, req.message(), localProfile, lastAssistantContent)
                : null;
        Map<String, Object> aiResponse = null;
        boolean cacheHit = false;
        if (cacheKey != null) {
            Optional<Map<String, Object>> cached = cacheService.get(cacheKey, new TypeReference<>() {});
            if (cached.isPresent()) {
                aiResponse = cached.get();
                cacheHit = true;
            }
        }
        if (aiResponse == null) {
            aiResponse = callAiService(aiPayload, localProfile, cacheKey, cacheHit);
        }

        Map<String, Object> extracted = new LinkedHashMap<>((Map<String, Object>) aiResponse.getOrDefault("extracted_profile", Map.of()));
        if (normalizedStateScope != null && !normalizedStateScope.isBlank() && !extracted.containsKey("state")) {
            extracted.put("state", normalizedStateScope);
        }
        Map<String, Object> mergedProfile = new LinkedHashMap<>(localProfile);
        if (!extracted.isEmpty()) {
            Map<String, Object> safeExt = new LinkedHashMap<>();
            extracted.forEach((k, v) -> {
                if (ProfileFieldRegistry.ALLOWED_FIELDS.contains(k) && v != null) {
                    safeExt.put(k, v);
                }
            });
            mergedProfile.putAll(ProfileFieldRegistry.validateAndNormalize(safeExt));
        }

        String detectedLang = Objects.toString(aiResponse.get("lang"), effectivePreferredLang);
        String answer = Objects.toString(aiResponse.get("answer"), "");
        List<Map<String, Object>> sources = (List<Map<String, Object>>) aiResponse.getOrDefault("sources", List.of());
        List<Map<String, Object>> eligibility = (List<Map<String, Object>>) aiResponse.getOrDefault("eligibility", List.of());
        Map<String, Object> nextQuestion = (Map<String, Object>) aiResponse.get("next_question");
        Map<String, Object> benefitStack = (Map<String, Object>) aiResponse.get("benefit_stack");
        if (benefitStack == null && !eligibility.isEmpty()) {
            List<EvaluationResult> typed = objectMapper.convertValue(eligibility, new TypeReference<>() {});
            benefitStack = objectMapper.convertValue(benefitStackerService.summarize(typed), new TypeReference<>() {});
        }
        List<Map<String, String>> profileWarnings = ProfileFieldRegistry.detectProfileContradictions(mergedProfile);
        List<Map<String, Object>> nearMisses = new ArrayList<>();
        Object rawNearMisses = aiResponse.get("near_misses");
        if (rawNearMisses instanceof List<?> nmList) {
            for (Object o : nmList) {
                if (o instanceof Map<?, ?> m) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    m.forEach((k, v) -> item.put(String.valueOf(k), v));
                    nearMisses.add(item);
                }
            }
        }
        int latencyMs = (int) (System.currentTimeMillis() - start);
        return new ChatResponse(
                null,
                null,
                detectedLang,
                answer,
                mergedProfile,
                eligibility,
                nextQuestion,
                benefitStack,
                sources,
                latencyMs,
                profileWarnings,
                nearMisses
        );
    }

    @Transactional(readOnly = true)
    public List<Conversation> listConversations(UUID userId) {
        return conversationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<Message> listMessages(UUID userId, UUID conversationId) {
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        if (!Objects.equals(conv.getUserId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Conversation does not belong to user");
        }
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
    }

    private Map<String, Object> callAiService(
            Map<String, Object> payload,
            Map<String, Object> fallbackProfile,
            String cacheKey,
            boolean alreadyCached
    ) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(new MediaType(MediaType.APPLICATION_JSON, StandardCharsets.UTF_8));
            headers.set(InternalApiKeyFilter.HEADER_NAME, properties.getInternalApiKey());
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    properties.getAiServiceUrl() + "/chat",
                    HttpMethod.POST,
                    entity,
                    new ParameterizedTypeReference<>() {}
            );
            if (response.getBody() != null) {
                if (!alreadyCached && cacheService != null && cacheKey != null) {
                    cacheService.putChat(cacheKey, response.getBody());
                }
                return response.getBody();
            }
        } catch (RestClientException ignored) {
            // Fall back deterministically using core-service rule engine if ai-service is offline
        }
        String queryStr = Objects.toString(payload.get("message"), null);
        List<EvaluationResult> evals = ruleEngineService.evaluateAllActiveSchemes(fallbackProfile, queryStr);
        var nextQ = nextQuestionSelector.selectNextQuestion(evals).orElse(null);
        var benefitStack = benefitStackerService.summarize(evals);
        var nearMisses = NearMissService.findNearMisses(evals, 6);
        long eligibleCount = evals.stream().filter(r -> r.status().name().equals("ELIGIBLE")).count();
        String fallbackAnswer = "AI retrieval service is currently offline, but deterministic eligibility check found "
                + eligibleCount + " eligible scheme(s)."
                + (nextQ != null ? " Please provide your '" + nextQ.field() + "' to unlock " + nextQ.schemesUnlocked() + " more scheme(s)." : "");

        Map<String, Object> fallback = new LinkedHashMap<>();
        fallback.put("lang", payload.getOrDefault("preferred_lang", "en"));
        fallback.put("extracted_profile", Map.of());
        fallback.put("answer", fallbackAnswer);
        fallback.put("sources", List.of());
        fallback.put("eligibility", objectMapper.convertValue(evals, new TypeReference<List<Map<String, Object>>>() {}));
        fallback.put("next_question", nextQ != null ? objectMapper.convertValue(nextQ, new TypeReference<Map<String, Object>>() {}) : null);
        fallback.put("benefit_stack", objectMapper.convertValue(benefitStack, new TypeReference<Map<String, Object>>() {}));
        fallback.put("near_misses", objectMapper.convertValue(nearMisses, new TypeReference<List<Map<String, Object>>>() {}));
        return fallback;
    }

    public record GuestChatRequest(
            @NotBlank(message = "message is required")
            String message,
            String lang,
            String state,
            @JsonAlias({"profile", "existingProfile"}) Map<String, Object> profile,
            List<Map<String, String>> history
    ) {
    }

    public record ChatRequest(
            UUID conversationId,
            @NotBlank(message = "message is required")
            String message,
            String lang,
            String state
    ) {
        public ChatRequest(UUID conversationId, String message, String lang) {
            this(conversationId, message, lang, null);
        }
    }

    public record ChatResponse(
            UUID conversationId,
            UUID messageId,
            String lang,
            String answer,
            Map<String, Object> profile,
            List<Map<String, Object>> eligibility,
            Map<String, Object> nextQuestion,
            Map<String, Object> benefitStack,
            List<Map<String, Object>> sources,
            int latencyMs,
            List<Map<String, String>> profileWarnings,
            List<Map<String, Object>> nearMisses
    ) {
        public ChatResponse(
                UUID conversationId,
                UUID messageId,
                String lang,
                String answer,
                Map<String, Object> profile,
                List<Map<String, Object>> eligibility,
                Map<String, Object> nextQuestion,
                Map<String, Object> benefitStack,
                List<Map<String, Object>> sources,
                int latencyMs
        ) {
            this(conversationId, messageId, lang, answer, profile, eligibility,
                    nextQuestion, benefitStack, sources, latencyMs, List.of(), List.of());
        }
    }
}
