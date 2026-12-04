package com.sahayai.core.health;

import com.sahayai.core.config.AppProperties;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final StringRedisTemplate redisTemplate;
    private final AppProperties properties;
    private final RestTemplate restTemplate = new RestTemplate();

    public HealthController(
            JdbcTemplate jdbcTemplate,
            StringRedisTemplate redisTemplate,
            AppProperties properties
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.redisTemplate = redisTemplate;
        this.properties = properties;
    }

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        Integer dbOk = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        Long schemesCount = jdbcTemplate.queryForObject("SELECT count(*) FROM schemes WHERE active = true", Long.class);
        Long chunksCount = jdbcTemplate.queryForObject("SELECT count(*) FROM document_chunks", Long.class);
        Long officesCount = jdbcTemplate.queryForObject("SELECT count(*) FROM office_locations", Long.class);

        String redisStatus = "DOWN";
        try {
            String pong = redisTemplate.getConnectionFactory() != null
                    ? redisTemplate.getConnectionFactory().getConnection().ping()
                    : null;
            if ("PONG".equalsIgnoreCase(pong)) {
                redisStatus = "UP";
            }
        } catch (Exception ignored) {
            redisStatus = "DOWN";
        }

        String aiStatus = "UNKNOWN";
        try {
            var resp = restTemplate.getForObject(properties.getAiServiceUrl() + "/health", Map.class);
            if (resp != null && "UP".equals(resp.get("status"))) {
                aiStatus = "UP";
            }
        } catch (Exception ignored) {
            aiStatus = "UNREACHABLE";
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", (dbOk != null && dbOk == 1) ? "UP" : "DOWN");
        body.put("service", "core-service");
        body.put("database", (dbOk != null && dbOk == 1) ? "UP" : "DOWN");
        body.put("redis", redisStatus);
        body.put("aiService", aiStatus);
        body.put("schemesSeeded", schemesCount != null ? schemesCount : 0L);
        body.put("chunksIndexed", chunksCount != null ? chunksCount : 0L);
        body.put("officesSeeded", officesCount != null ? officesCount : 0L);
        body.put("timestamp", Instant.now().toString());
        return body;
    }
}
