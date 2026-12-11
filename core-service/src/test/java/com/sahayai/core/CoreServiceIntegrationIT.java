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
import org.springframework.mock.web.MockMultipartFile;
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
        registry.add("sahayai.seed.offices-path", () -> "../data/offices_seed.json");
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
                .andExpect(jsonPath("$.totalElements", greaterThanOrEqualTo(77)));

        mockMvc.perform(get("/api/languages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(23)));

        mockMvc.perform(get("/api/states"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(36)));

        mockMvc.perform(get("/api/schemes").param("category", "farmer").param("state", "Odisha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())))
                .andExpect(jsonPath("$.content[?(@.slug=='pm-kisan')].documentsRequired[0]", not(empty())))
                .andExpect(jsonPath("$.content[?(@.slug=='pm-kisan')].applyUrl", not(empty())));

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
                .andExpect(jsonPath("$.results[?(@.slug=='test-scheme-it')].status", hasItem("ELIGIBLE")))
                .andExpect(jsonPath("$.results[?(@.slug=='test-scheme-it')].ruleTrace", not(empty())))
                .andExpect(jsonPath("$.benefitStack.eligibleCount", greaterThanOrEqualTo(1)));

        mockMvc.perform(post("/api/schemes/evaluate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"state\":\"Maharashtra\",\"gender\":\"female\",\"age\":32,\"annual_income\":180000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.benefitStack.estimatedAnnualDirectCashInr", greaterThanOrEqualTo(18000)))
                .andExpect(jsonPath("$.results[0].status").value("ELIGIBLE"))
                .andExpect(jsonPath("$.results[?(@.slug=='ladki-bahin-maharashtra')].ruleTrace", not(empty())))
                .andExpect(jsonPath("$.results[?(@.slug=='ladki-bahin-maharashtra')].verifiedConditions", hasItem(4)))
                .andExpect(jsonPath("$.results[?(@.slug=='ladki-bahin-maharashtra')].totalConditions", hasItem(4)))
                .andExpect(jsonPath("$.results[?(@.slug=='ladki-bahin-maharashtra')].estimatedBenefitInr", hasItem(18000)));

        mockMvc.perform(get("/api/schemes/" + schemeId + "/citations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // PMAY-U 2.0 must return NEED_INFO when urban/pucca-house criteria are unconfirmed
        mockMvc.perform(post("/internal/eligibility/evaluate")
                        .header(InternalApiKeyFilter.HEADER_NAME, "sahayai_dev_internal_api_key_2026")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occupation\":\"student\",\"annual_income\":499999}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results[?(@.slug=='pmay-urban')].status", hasItem("NEED_INFO")));

        // Pan-India State isolation & regional 22-language registration
        mockMvc.perform(post("/internal/eligibility/evaluate")
                        .header(InternalApiKeyFilter.HEADER_NAME, "sahayai_dev_internal_api_key_2026")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"state\":\"Maharashtra\",\"gender\":\"female\",\"age\":30,\"annual_income\":180000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results[?(@.slug=='ladki-bahin-maharashtra')].status", hasItem("ELIGIBLE")))
                .andExpect(jsonPath("$.results[?(@.slug=='subhadra-yojana-odisha')].status", hasItem("NOT_ELIGIBLE")));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"tamil_citizen@test.local\",\"password\":\"Password123!\",\"preferredLang\":\"ta\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.preferredLang").value("ta"));

        // 9. Document checklist PDF download
        mockMvc.perform(get("/api/export/checklist/" + schemeId).param("checkedDocs", "Aadhaar Card"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PDF));

        mockMvc.perform(post("/api/export/checklist")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"schemeIds\":[\"" + schemeId + "\"],\"checkedDocuments\":[\"Aadhaar Card\"]}"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PDF));

        // 10. Office finder API with district & Haversine sorting
        mockMvc.perform(get("/api/offices")
                        .param("state", "Odisha")
                        .param("category", "farmer")
                        .param("lat", "20.29")
                        .param("lng", "85.84"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].distanceKm", notNullValue()));

        // 11. Deadline reminders create, list, cancel
        String reminderJson = mockMvc.perform(post("/api/reminders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"schemeId\":\"" + schemeId + "\",\"remindBeforeDays\":5}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        String reminderId = objectMapper.readTree(reminderJson).get("id").asText();

        mockMvc.perform(get("/api/reminders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(reminderId));

        mockMvc.perform(delete("/api/reminders/" + reminderId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isNoContent());

        // 12. WhatsApp / SMS webhook verification & message processing
        mockMvc.perform(get("/api/webhooks/messaging")
                        .param("hub.mode", "subscribe")
                        .param("hub.verify_token", "sahayai_dev_webhook_token")
                        .param("hub.challenge", "challenge_123"))
                .andExpect(status().isOk())
                .andExpect(content().string("challenge_123"));

        mockMvc.perform(post("/api/webhooks/messaging")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"from\":\"+919876543210\",\"body\":\"I am a farmer with 2 acres\",\"channel\":\"whatsapp\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.channel").value("whatsapp"))
                .andExpect(jsonPath("$.replyText", not(emptyString())));

        mockMvc.perform(post("/api/webhooks/messaging")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("From", "whatsapp:+919876543210")
                        .param("Body", "Hello"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(content().string(containsString("<Response><Message>")));

        // 13. Admin PDF magic-header upload guard rejects spoofed .pdf payloads
        MockMultipartFile spoofedPdf = new MockMultipartFile(
                "file",
                "malicious.pdf",
                MediaType.APPLICATION_PDF_VALUE,
                "NOT_A_REAL_PDF_HEADER".getBytes()
        );
        mockMvc.perform(multipart("/api/admin/schemes/" + schemeId + "/upload-pdf")
                        .file(spoofedPdf)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminAuth.accessToken()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Invalid PDF file header")));

        // 14. Saved scheme shortlist & deadline urgency filtering
        mockMvc.perform(get("/api/shortlist"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/shortlist/" + schemeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.saved").value(true));

        mockMvc.perform(get("/api/shortlist")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("test-scheme-it"));

        mockMvc.perform(put("/api/shortlist")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"schemeIds\":[\"" + schemeId + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("test-scheme-it"));

        mockMvc.perform(delete("/api/shortlist/" + schemeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/shortlist")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/schemes")
                        .param("urgency", "rolling")
                        .param("sortBy", "deadline")
                        .param("size", "250"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.slug=='test-scheme-it')]", not(empty())));

        mockMvc.perform(get("/api/schemes")
                        .param("urgency", "dated")
                        .param("sortBy", "deadline"))
                .andExpect(status().isOk());

        // 15. Mandatory strict 3-valued ELIGIBLE invariant: zero ELIGIBLE scheme can ever have verified < total or unverified rules
        String studentEvalJson = mockMvc.perform(post("/api/schemes/evaluate-guest")
                        .param("query", "scholarships for college student")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"occupation\":\"student\",\"course_level\":\"undergraduate\",\"annual_income\":150000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results[?(@.slug=='ayushman-bharat-pmjay')].status", hasItem("NEED_INFO")))
                .andExpect(jsonPath("$.results[?(@.slug=='pm-vidyalaxmi')].status", hasItem("NEED_INFO")))
                .andReturn().getResponse().getContentAsString();
        var studentEvalRoot = objectMapper.readTree(studentEvalJson);
        for (var item : studentEvalRoot.get("results")) {
            if ("ELIGIBLE".equals(item.get("status").asText())) {
                int verified = item.get("verifiedConditions").asInt();
                int total = item.get("totalConditions").asInt();
                org.assertj.core.api.Assertions.assertThat(verified).isEqualTo(total);
                for (var tr : item.get("ruleTrace")) {
                    org.assertj.core.api.Assertions.assertThat(tr.get("status").asText()).isEqualTo("TRUE");
                }
            }
        }

        // 16. Transparency, error reporting, tracker + ICS calendar export, and household endpoints
        mockMvc.perform(get("/api/transparency"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSchemes", greaterThanOrEqualTo(135)))
                .andExpect(jsonPath("$.languageCapabilities", not(empty())))
                .andExpect(jsonPath("$.stateCoverage", hasSize(36)));

        mockMvc.perform(post("/api/reports/error")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"schemeSlug\":\"pm-kisan\",\"reasonCode\":\"RULE_WRONG\",\"description\":\"Verify land ceiling note\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"));

        mockMvc.perform(get("/api/admin/error-reports")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminAuth.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].scheme_slug").value("pm-kisan"));

        mockMvc.perform(put("/api/tracker/" + schemeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING_DOCS\",\"notes\":\"Gathering docs\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PREPARING_DOCS"));

        mockMvc.perform(get("/api/export/deadline/" + schemeId + ".ics"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("BEGIN:VCALENDAR")));

        String memberJson = mockMvc.perform(post("/api/household")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberName\":\"Asha\",\"relation\":\"Mother\",\"profile\":{\"gender\":\"female\",\"age\":65}}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String memberId = objectMapper.readTree(memberJson).get("id").asText();

        mockMvc.perform(post("/api/household/" + memberId + "/evaluate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.effectiveProfile.state").value("Odisha"));

        mockMvc.perform(delete("/api/household/" + memberId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenAuth.accessToken()))
                .andExpect(status().isNoContent());
    }
}
