package com.sahayai.core.auth;

import com.sahayai.core.user.Role;

import java.util.UUID;

public record UserPrincipal(UUID userId, String email, Role role, String preferredLang) {
}
