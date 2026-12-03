package com.sahayai.core.admin;

import com.sahayai.core.config.AppProperties;
import com.sahayai.core.config.InternalApiKeyFilter;
import com.sahayai.core.scheme.SchemeDtos.*;
import com.sahayai.core.scheme.SchemeService;
import jakarta.validation.Valid;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final SchemeService schemeService;
    private final IngestionJobRepository ingestionJobRepository;
    private final EvalRunRepository evalRunRepository;
    private final AppProperties properties;
    private final RestTemplate restTemplate = new RestTemplate();

    public AdminController(
            SchemeService schemeService,
            IngestionJobRepository ingestionJobRepository,
            EvalRunRepository evalRunRepository,
            AppProperties properties
    ) {
        this.schemeService = schemeService;
        this.ingestionJobRepository = ingestionJobRepository;
        this.evalRunRepository = evalRunRepository;
        this.properties = properties;
    }

    @PostMapping("/schemes")
    public ResponseEntity<SchemeResponse> createScheme(@Valid @RequestBody UpsertSchemeRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(schemeService.createScheme(req));
    }

    @PutMapping("/schemes/{id}")
    public SchemeResponse updateScheme(@PathVariable UUID id, @Valid @RequestBody UpsertSchemeRequest req) {
        return schemeService.updateScheme(id, req);
    }

    @PutMapping("/schemes/{id}/rule")
    public SchemeResponse updateRule(@PathVariable UUID id, @Valid @RequestBody UpdateRuleRequest req) {
        return schemeService.updateRule(id, req.rule());
    }

    @DeleteMapping("/schemes/{id}")
    public ResponseEntity<Void> deleteScheme(@PathVariable UUID id) {
        schemeService.deleteScheme(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/schemes/{id}/upload-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> uploadPdfAndIngest(
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file
    ) throws IOException {
        schemeService.getScheme(id);
        String rawName = file.getOriginalFilename() != null ? Path.of(file.getOriginalFilename()).getFileName().toString() : "scheme.pdf";
        if (!rawName.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files are supported");
        }
        Path dir = Path.of("../data/raw_pdfs").toAbsolutePath().normalize();
        if (!Files.exists(dir)) {
            dir = Path.of("data/raw_pdfs").toAbsolutePath().normalize();
        }
        Files.createDirectories(dir);
        Path target = dir.resolve(rawName);
        file.transferTo(target);

        return triggerAiIngest(target.toString(), id);
    }

    @PostMapping("/reindex")
    public Map<String, Object> triggerReindex(@RequestBody(required = false) Map<String, Object> body) {
        String filePath = body != null && body.get("filePath") != null ? body.get("filePath").toString() : null;
        UUID schemeId = body != null && body.get("schemeId") != null ? UUID.fromString(body.get("schemeId").toString()) : null;
        if (filePath != null && schemeId != null) {
            return triggerAiIngest(filePath, schemeId);
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set(InternalApiKeyFilter.HEADER_NAME, properties.getInternalApiKey());
            ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                    properties.getAiServiceUrl() + "/ingest/reindex-all",
                    HttpMethod.POST,
                    new HttpEntity<>(Map.of(), headers),
                    new ParameterizedTypeReference<>() {}
            );
            return resp.getBody() != null ? resp.getBody() : Map.of("status", "TRIGGERED");
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger reindex on ai-service: " + ex.getMessage());
        }
    }

    @GetMapping("/ingestion-jobs")
    public List<IngestionJob> listIngestionJobs() {
        return ingestionJobRepository.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/eval-runs")
    public List<EvalRun> listEvalRuns() {
        return evalRunRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping("/eval/run")
    public Map<String, Object> triggerEvalRun() {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set(InternalApiKeyFilter.HEADER_NAME, properties.getInternalApiKey());
            ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                    properties.getAiServiceUrl() + "/eval/run",
                    HttpMethod.POST,
                    new HttpEntity<>(Map.of(), headers),
                    new ParameterizedTypeReference<>() {}
            );
            return resp.getBody() != null ? resp.getBody() : Map.of("status", "DONE");
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger eval on ai-service: " + ex.getMessage());
        }
    }

    private Map<String, Object> triggerAiIngest(String filePath, UUID schemeId) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set(InternalApiKeyFilter.HEADER_NAME, properties.getInternalApiKey());
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("file_path", filePath);
            body.put("scheme_id", schemeId.toString());
            ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                    properties.getAiServiceUrl() + "/ingest",
                    HttpMethod.POST,
                    new HttpEntity<>(body, headers),
                    new ParameterizedTypeReference<>() {}
            );
            return resp.getBody() != null ? resp.getBody() : Map.of("status", "PENDING");
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger ingest on ai-service: " + ex.getMessage());
        }
    }
}
