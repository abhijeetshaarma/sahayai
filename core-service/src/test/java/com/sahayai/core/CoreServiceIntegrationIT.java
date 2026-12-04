package com.sahayai.core;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.auth.AuthDtos.AuthResponse;
import com.sahayai.core.config.InternalApiKeyFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class CoreServiceIntegrationIT {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("pgvector/pgvector:pg16").asCompatibleSubstituteFor("postgres")
    )
            .withDatabaseName("sahayai_test")
            .withUsername("sahayai")
            .withPassword("sahayai_test_pass");

    @DynamicPropertySource
    static void overrideProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("sahayai.seed.enabled", () -> "true");
        registry.add("sahayai.seed.path", () -> "../data/schemes_seed.json");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthAndValidationAndAuthAndRbacAndRuleEvaluationWorkEndToEnd() throws Exception {
        // 1. Health check & public scheme catalog
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));

        mockMvc.perform(get("/api/schemes").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(10)))
                .andExpect(jsonPath("$.totalElements", greaterThanOrEqualTo(36)));

        mockMvc.perform(get("/api/schemes").param("category", "farmer").param("state", "Odisha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())));

        // 2. Validation error format via @ControllerAdvice
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        // 3. Register citizen
        String regBody = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"citizen1@test.local\",\"password\":\"Password123!\",\"preferredLang\":\"or\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("CITIZEN"))
                .andReturn().getResponse().getContentAsString();
        AuthResponse citizenAuth = objectMapper.readValue(regBody, AuthResponse.class);

        // 4. Refresh token works
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + citizenAuth.refreshToken() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // 5. RBAC: CITIZEN forbidden from /api/admin/**
        mockMvc.perform(post("/api/admin/schemes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // 6. Profile PUT validates fixed fields & rejects unknown field
        mockMvc.perform(put("/api/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"unknown_field\":123}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unknown profile field")));

        mockMvc.perform(put("/api/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occupation\":\"farmer\",\"land_acres\":2,\"state\":\"Odisha\",\"annual_income\":120000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.occupation").value("farmer"));

        // 7. Admin login & scheme CRUD + rule validator
        String adminBody = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@sahayai.local\",\"password\":\"AdminPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn().getResponse().getContentAsString();
        AuthResponse adminAuth = objectMapper.readValue(adminBody, AuthResponse.class);

        Map<String, Object> createPayload = Map.of(
                "slug", "test-scheme-it",
                "name", Map.of("en", "Test Scheme", "hi", "टेस्ट योजना", "or", "ଟେଷ୍ଟ ଯୋଜନା"),
                "category", "farmer",
                "level", "CENTRAL",
                "benefits", Map.of("en", "Rs 5000 support"),
                "documentsRequired", List.of("Aadhaar Card", "Land Record"),
                "rule", Map.of("all", List.of(
                        Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                        Map.of("field", "land_acres", "op", "lte", "value", 5)
                ))
        );
        String createdSchemeJson = mockMvc.perform(post("/api/admin/schemes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("test-scheme-it"))
                .andReturn().getResponse().getContentAsString();
        String schemeId = objectMapper.readTree(createdSchemeJson).get("id").asText();

        // 8. Internal eligibility endpoint requires shared API key
        mockMvc.perform(post("/internal/eligibility/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occupation\":\"farmer\",\"land_acres\":2}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/internal/eligibility/evaluate")
                        .header(InternalApiKeyFilter.HEADER_NAME, "sahayai_dev_internal_api_key_2026")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occupation\":\"farmer\",\"land_acres\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results[?(@.slug=='test-scheme-it')].status", hasItem("ELIGIBLE")));

        // 9. Document checklist PDF download
        mockMvc.perform(get("/api/export/checklist/" + schemeId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));
    }
}
