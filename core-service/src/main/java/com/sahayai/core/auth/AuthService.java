package com.sahayai.core.auth;

import com.sahayai.core.auth.AuthDtos.*;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.profile.Profile;
import com.sahayai.core.registry.LanguageRegistry;
import com.sahayai.core.profile.ProfileRepository;
import com.sahayai.core.user.Role;
import com.sahayai.core.user.User;
import com.sahayai.core.user.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.annotation.PostConstruct;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties properties;

    public AuthService(
            UserRepository userRepository,
            ProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AppProperties properties
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.properties = properties;
    }

    @PostConstruct
    public void bootstrapAdmin() {
        String email = properties.getAdminBootstrap().getEmail();
        String password = properties.getAdminBootstrap().getPassword();
        if (email != null && !email.isBlank() && password != null && !password.isBlank()) {
            userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
                User admin = userRepository.save(User.builder()
                        .email(email.trim().toLowerCase())
                        .passwordHash(passwordEncoder.encode(password))
                        .role(Role.ADMIN)
                        .preferredLang("en")
                        .build());
                profileRepository.save(Profile.builder().userId(admin.getId()).build());
                return admin;
            });
        }
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        String lang = LanguageRegistry.normalizeOrDefault(req.preferredLang());
        User user = userRepository.save(User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(Role.CITIZEN)
                .preferredLang(lang)
                .build());
        profileRepository.save(Profile.builder().userId(user.getId()).build());
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid email or password");
        }
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(RefreshRequest req) {
        try {
            Claims claims = jwtService.parseClaims(req.refreshToken());
            if (!jwtService.isRefreshToken(claims)) {
                throw new BadCredentialsException("Invalid refresh token type");
            }
            UUID userId = UUID.fromString(claims.getSubject());
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new BadCredentialsException("User no longer exists"));
            return issueTokens(user);
        } catch (JwtException | IllegalArgumentException ex) {
            throw new BadCredentialsException("Invalid or expired refresh token");
        }
    }

    private AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user);
        String refresh = jwtService.generateRefreshToken(user);
        return new AuthResponse(
                access,
                refresh,
                "Bearer",
                properties.getJwt().getAccessExpirationMs() / 1000L,
                new UserSummary(user.getId(), user.getEmail(), user.getRole().name(), user.getPreferredLang())
        );
    }
}
