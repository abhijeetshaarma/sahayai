package com.sahayai.core.profile;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sahayai.core.auth.UserPrincipal;
import com.sahayai.core.rules.BenefitStackerService;
import com.sahayai.core.rules.EvaluationResult;
import com.sahayai.core.rules.RuleEngineService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/household")
public class HouseholdController {

    private static final Set<String> SHARED_HOUSEHOLD_FIELDS = Set.of(
            "state", "district", "annual_income", "residence_type", "owns_pucca_house", "secc_bpl_eligible"
    );

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final ProfileService profileService;
    private final RuleEngineService ruleEngineService;
    private final BenefitStackerService benefitStackerService;

    public HouseholdController(
            JdbcTemplate jdbcTemplate,
            ObjectMapper objectMapper,
            ProfileService profileService,
            RuleEngineService ruleEngineService,
            BenefitStackerService benefitStackerService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
        this.profileService = profileService;
        this.ruleEngineService = ruleEngineService;
        this.benefitStackerService = benefitStackerService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listMembers(@AuthenticationPrincipal UserPrincipal principal) {
        return jdbcTemplate.queryForList(
                """
                SELECT id, member_name, relation, profile_data::text AS profile_json, created_at
                FROM household_members
                WHERE user_id = ?
                ORDER BY created_at ASC
                """,
                principal.userId()
        ).stream().map(row -> {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("id", row.get("id").toString());
            out.put("memberName", row.get("member_name"));
            out.put("relation", row.get("relation"));
            out.put("profile", parseJson(Objects.toString(row.get("profile_json"), "{}")));
            return out;
        }).toList();
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Map<String, Object>> addMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddHouseholdMemberRequest req
    ) throws Exception {
        Map<String, Object> validated = ProfileFieldRegistry.validateAndNormalize(
                req.profile() != null ? req.profile() : Map.of()
        );
        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                """
                INSERT INTO household_members (id, user_id, member_name, relation, profile_data)
                VALUES (?, ?, ?, ?, ?::jsonb)
                """,
                id,
                principal.userId(),
                req.memberName().trim(),
                req.relation().trim(),
                objectMapper.writeValueAsString(validated)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", id.toString(),
                "memberName", req.memberName().trim(),
                "relation", req.relation().trim(),
                "profile", validated
        ));
    }

    @PostMapping("/{id}/evaluate")
    @Transactional(readOnly = true)
    public Map<String, Object> evaluateMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT member_name, relation, profile_data::text AS profile_json
                FROM household_members
                WHERE id = ? AND user_id = ?
                """,
                id,
                principal.userId()
        );
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Household member not found");
        }
        Map<String, Object> primary = profileService.getProfileData(principal.userId());
        Map<String, Object> combined = new LinkedHashMap<>();
        for (String sharedKey : SHARED_HOUSEHOLD_FIELDS) {
            if (primary.containsKey(sharedKey)) {
                combined.put(sharedKey, primary.get(sharedKey));
            }
        }
        combined.putAll(parseJson(Objects.toString(rows.getFirst().get("profile_json"), "{}")));
        List<EvaluationResult> results = ruleEngineService.evaluateAllActiveSchemes(combined);
        var stack = benefitStackerService.summarize(results);
        return Map.of(
                "memberName", rows.getFirst().get("member_name"),
                "relation", rows.getFirst().get("relation"),
                "effectiveProfile", combined,
                "results", results,
                "benefitStack", stack
        );
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        jdbcTemplate.update("DELETE FROM household_members WHERE id = ? AND user_id = ?", id, principal.userId());
        return ResponseEntity.noContent().build();
    }

    private Map<String, Object> parseJson(String raw) {
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception ex) {
            return Map.of();
        }
    }

    public record AddHouseholdMemberRequest(
            @NotBlank(message = "memberName is required") String memberName,
            @NotBlank(message = "relation is required") String relation,
            Map<String, Object> profile
    ) {
    }
}
