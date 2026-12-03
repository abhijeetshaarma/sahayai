package com.sahayai.core.profile;

import com.sahayai.core.auth.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public Map<String, Object> getMyProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return profileService.getProfileData(principal.userId());
    }

    @PutMapping
    public Map<String, Object> updateMyProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> payload
    ) {
        return profileService.replaceProfile(principal.userId(), payload);
    }

    @GetMapping("/schema")
    public Map<String, Object> getProfileSchema() {
        return Map.of("fields", ProfileFieldRegistry.ORDERED_FIELDS);
    }
}
