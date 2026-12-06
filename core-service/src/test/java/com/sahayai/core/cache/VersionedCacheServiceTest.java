package com.sahayai.core.cache;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.config.RateLimitFilter;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class VersionedCacheServiceTest {

    @Test
    @SuppressWarnings("unchecked")
    void cacheKeysCanonicalizeProfilesDifferentiateLanguagesAndInvalidateOnBump() {
        StringRedisTemplate redis = mock(StringRedisTemplate.class);
        ValueOperations<String, String> ops = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(ops);
        when(ops.get("sahayai:catalog:version")).thenReturn("1", "1", "1", "1", "2");
        when(ops.increment("sahayai:catalog:version")).thenReturn(2L);

        VersionedCacheService svc = new VersionedCacheService(redis, new ObjectMapper());

        Map<String, Object> p1 = new LinkedHashMap<>();
        p1.put("state", "Odisha");
        p1.put("age", 30);

        Map<String, Object> p2 = new LinkedHashMap<>();
        p2.put("age", 30);
        p2.put("state", "Odisha");

        assertEquals(svc.evalCacheKey(p1), svc.evalCacheKey(p2));

        String enKey = svc.chatCacheKey("en", "farmer schemes", p1, "");
        String hiKey = svc.chatCacheKey("hi", "farmer schemes", p1, "");
        String orKey = svc.chatCacheKey("or", "farmer schemes", p1, "");
        assertNotEquals(enKey, hiKey);
        assertNotEquals(hiKey, orKey);

        String bumpedVersion = svc.bumpCatalogVersion();
        assertEquals("2", bumpedVersion);

        String bumpedEvalKey = svc.evalCacheKey(p1);
        assertTrue(bumpedEvalKey.startsWith("sahayai:eval:v2:"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void rateLimitFilterProtectsAuthAndEmits429WithRetryHeaders() throws Exception {
        StringRedisTemplate redis = mock(StringRedisTemplate.class);
        ValueOperations<String, String> ops = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(ops);
        when(ops.increment("rl:auth:203.0.113.9")).thenReturn(1L, 31L);

        RateLimitFilter filter = new RateLimitFilter(redis);
        FilterChain chain = mock(FilterChain.class);

        MockHttpServletRequest req1 = new MockHttpServletRequest("POST", "/api/auth/login");
        req1.addHeader("X-Forwarded-For", "203.0.113.9, 10.0.0.1");
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        filter.doFilter(req1, res1, chain);
        verify(chain, times(1)).doFilter(eq(req1), eq(res1));
        assertEquals("30", res1.getHeader("X-RateLimit-Limit"));
        assertEquals("29", res1.getHeader("X-RateLimit-Remaining"));
        verify(redis).expire(eq("rl:auth:203.0.113.9"), any());

        MockHttpServletRequest req2 = new MockHttpServletRequest("POST", "/api/auth/login");
        req2.addHeader("X-Forwarded-For", "203.0.113.9, 10.0.0.1");
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        filter.doFilter(req2, res2, chain);
        assertEquals(429, res2.getStatus());
        assertEquals("60", res2.getHeader("Retry-After"));
        assertTrue(res2.getContentAsString().contains("RATE_LIMITED"));
        verifyNoMoreInteractions(chain);
    }
}
