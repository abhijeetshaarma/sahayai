package com.sahayai.core.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int CHAT_LIMIT_PER_MINUTE = 120;
    private static final int AUTH_LIMIT_PER_MINUTE = 30;

    private final StringRedisTemplate redisTemplate;

    public RateLimitFilter(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        if (uri == null) {
            return true;
        }
        return !uri.startsWith("/api/chat")
                && !uri.startsWith("/api/schemes/evaluate")
                && !uri.equals("/api/auth/login")
                && !uri.equals("/api/auth/register");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String uri = request.getRequestURI();
        boolean isAuth = uri != null && (uri.equals("/api/auth/login") || uri.equals("/api/auth/register"));
        String bucket = isAuth ? "auth" : (uri != null && uri.startsWith("/api/schemes/evaluate") ? "eval" : "chat");
        int limit = isAuth ? AUTH_LIMIT_PER_MINUTE : CHAT_LIMIT_PER_MINUTE;

        String clientIp = extractClientIp(request);
        String key = "rl:" + bucket + ":" + clientIp;
        try {
            Long count = redisTemplate.opsForValue().increment(key);
            if (count != null && count == 1L) {
                redisTemplate.expire(key, Duration.ofMinutes(1));
            }
            if (count != null) {
                long remaining = Math.max(0L, limit - count);
                response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
                response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));
                if (count > limit) {
                    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                    response.setHeader("Retry-After", "60");
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    response.getWriter().write("{\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests. Please retry after 60 seconds.\"}");
                    return;
                }
            }
        } catch (Exception ignored) {
            // Do not block requests if Redis is temporarily unavailable in test environments
        }
        filterChain.doFilter(request, response);
    }

    static String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }
}
