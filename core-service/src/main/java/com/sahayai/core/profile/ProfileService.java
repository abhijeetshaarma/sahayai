package com.sahayai.core.profile;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class ProfileService {

    private final ProfileRepository profileRepository;

    public ProfileService(ProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getProfileData(UUID userId) {
        return profileRepository.findById(userId)
                .map(Profile::getData)
                .orElseGet(LinkedHashMap::new);
    }

    @Transactional
    public Map<String, Object> replaceProfile(UUID userId, Map<String, Object> incoming) {
        Map<String, Object> validated = ProfileFieldRegistry.validateAndNormalize(incoming);
        Profile profile = profileRepository.findById(userId)
                .orElseGet(() -> Profile.builder().userId(userId).build());
        profile.setData(validated);
        profile.setUpdatedAt(Instant.now());
        return profileRepository.save(profile).getData();
    }

    @Transactional
    public Map<String, Object> mergeProfile(UUID userId, Map<String, Object> extracted) {
        if (extracted == null || extracted.isEmpty()) {
            return getProfileData(userId);
        }
        Map<String, Object> sanitized = new LinkedHashMap<>();
        for (Map.Entry<String, Object> entry : extracted.entrySet()) {
            if (ProfileFieldRegistry.ALLOWED_FIELDS.contains(entry.getKey()) && entry.getValue() != null) {
                sanitized.put(entry.getKey(), entry.getValue());
            }
        }
        Map<String, Object> validated = ProfileFieldRegistry.validateAndNormalize(sanitized);
        Profile profile = profileRepository.findById(userId)
                .orElseGet(() -> Profile.builder().userId(userId).data(new LinkedHashMap<>()).build());
        Map<String, Object> merged = new LinkedHashMap<>(profile.getData());
        merged.putAll(validated);
        profile.setData(merged);
        profile.setUpdatedAt(Instant.now());
        return profileRepository.save(profile).getData();
    }
}
