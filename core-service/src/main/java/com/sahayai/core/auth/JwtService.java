package com.sahayai.core.auth;

import com.sahayai.core.config.AppProperties;
import com.sahayai.core.user.Role;
import com.sahayai.core.user.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;

    public JwtService(AppProperties properties) {
        String rawSecret = properties.getJwt().getSecret();
        if (rawSecret == null || rawSecret.length() < 32) {
            rawSecret = "sahayai_fallback_secret_key_that_is_at_least_32_bytes";
        }
        this.secretKey = Keys.hmacShaKeyFor(rawSecret.getBytes(StandardCharsets.UTF_8));
        this.accessExpirationMs = properties.getJwt().getAccessExpirationMs();
        this.refreshExpirationMs = properties.getJwt().getRefreshExpirationMs();
    }

    public String generateAccessToken(User user) {
        return buildToken(user, "ACCESS", accessExpirationMs);
    }

    public String generateRefreshToken(User user) {
        return buildToken(user, "REFRESH", refreshExpirationMs);
    }

    private String buildToken(User user, String tokenType, long ttlMs) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + ttlMs);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .claim("lang", user.getPreferredLang())
                .claim("type", tokenType)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(secretKey)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public UserPrincipal toPrincipal(Claims claims) {
        UUID id = UUID.fromString(claims.getSubject());
        String email = claims.get("email", String.class);
        Role role = Role.valueOf(claims.get("role", String.class));
        String lang = claims.get("lang", String.class);
        return new UserPrincipal(id, email, role, lang != null ? lang : "en");
    }

    public boolean isAccessToken(Claims claims) {
        return "ACCESS".equals(claims.get("type", String.class));
    }

    public boolean isRefreshToken(Claims claims) {
        return "REFRESH".equals(claims.get("type", String.class));
    }
}
