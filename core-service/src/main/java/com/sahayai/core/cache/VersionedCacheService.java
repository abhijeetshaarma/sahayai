package com.sahayai.core.cache;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.*;

@Service
public class VersionedCacheService {

    private static final Logger log = LoggerFactory.getLogger(VersionedCacheService.class);
    private static final String VERSION_KEY = "sahayai:catalog:version";
    private static final Duration EVAL_TTL = Duration.ofMinutes(10);
    private static final Duration SCHEME_LIST_TTL = Duration.ofMinutes(10);
    private static final Duration CHAT_TTL = Duration.ofMinutes(5);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper canonicalMapper;

    @Autowired
    public VersionedCacheService(
            @Autowired(required = false) StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper
    ) {
        this.redisTemplate = redisTemplate;
        this.canonicalMapper = objectMapper.copy()
                .configure(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS, true);
    }

    public String getCatalogVersion() {
        if (redisTemplate == null) {
            return "1";
        }
        try {
            String v = redisTemplate.opsForValue().get(VERSION_KEY);
            if (v == null || v.isBlank()) {
                redisTemplate.opsForValue().setIfAbsent(VERSION_KEY, "1");
                return "1";
            }
            return v;
        } catch (Exception ex) {
            log.debug("Redis unavailable reading catalog version: {}", ex.getMessage());
            return "1";
        }
    }

    public String bumpCatalogVersion() {
        if (redisTemplate == null) {
            return "1";
        }
        try {
            Long next = redisTemplate.opsForValue().increment(VERSION_KEY);
            return next != null ? String.valueOf(next) : "1";
        } catch (Exception ex) {
            log.debug("Redis unavailable bumping catalog version: {}", ex.getMessage());
            return "1";
        }
    }

    public String evalCacheKey(Map<String, Object> profile) {
        return evalCacheKey(profile, null);
    }

    public String evalCacheKey(Map<String, Object> profile, String query) {
        String version = getCatalogVersion();
        String qKey = (query == null || query.isBlank()) ? "" : "|" + query.trim().toLowerCase(Locale.ROOT);
        return "sahayai:eval:v" + version + ":" + sha256("trace-v5|" + canonicalJson(profile != null ? profile : Map.of()) + qKey);
    }

    public String schemeListCacheKey(String cat, String lvl, String st, int page, int size, String sort) {
        return schemeListCacheKey(cat, lvl, st, null, page, size, sort);
    }

    public String schemeListCacheKey(String cat, String lvl, String st, String urgency, int page, int size, String sort) {
        String version = getCatalogVersion();
        String raw = String.join("|",
                Objects.toString(cat, ""),
                Objects.toString(lvl, ""),
                Objects.toString(st, ""),
                Objects.toString(urgency, ""),
                String.valueOf(page),
                String.valueOf(size),
                Objects.toString(sort, "")
        );
        return "sahayai:schemes:v" + version + ":" + sha256(raw);
    }

    public String chatCacheKey(String lang, String message, Map<String, Object> profile, String lastAssistantContent) {
        String version = getCatalogVersion();
        String safeLang = (lang == null || lang.isBlank()) ? "en" : lang.trim().toLowerCase(Locale.ROOT);
        String raw = safeLang
                + "|" + Objects.toString(message, "").trim()
                + "|" + canonicalJson(profile != null ? profile : Map.of())
                + "|" + Objects.toString(lastAssistantContent, "");
        return "sahayai:chat:v" + version + ":" + safeLang + ":" + sha256("trace-v5|" + raw);
    }

    public <T> Optional<T> get(String key, TypeReference<T> typeRef) {
        if (redisTemplate == null || key == null) {
            return Optional.empty();
        }
        try {
            String raw = redisTemplate.opsForValue().get(key);
            if (raw == null || raw.isBlank()) {
                return Optional.empty();
            }
            return Optional.of(canonicalMapper.readValue(raw, typeRef));
        } catch (Exception ex) {
            log.debug("Cache miss/deserialize skipped for key={}: {}", key, ex.getMessage());
            return Optional.empty();
        }
    }

    public void putEval(String key, Object value) {
        put(key, value, EVAL_TTL);
    }

    public void putSchemeList(String key, Object value) {
        put(key, value, SCHEME_LIST_TTL);
    }

    public void putChat(String key, Object value) {
        put(key, value, CHAT_TTL);
    }

    private void put(String key, Object value, Duration ttl) {
        if (redisTemplate == null || key == null || value == null) {
            return;
        }
        try {
            String json = canonicalMapper.writeValueAsString(value);
            redisTemplate.opsForValue().set(key, json, ttl);
        } catch (Exception ex) {
            log.debug("Redis unavailable writing cache key={}: {}", key, ex.getMessage());
        }
    }

    private String canonicalJson(Map<String, Object> data) {
        try {
            TreeMap<String, Object> sorted = new TreeMap<>(data);
            return canonicalMapper.writeValueAsString(sorted);
        } catch (Exception ex) {
            return String.valueOf(data);
        }
    }

    static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception ex) {
            return Integer.toHexString(input.hashCode());
        }
    }
}
