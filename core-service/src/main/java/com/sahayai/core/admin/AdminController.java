package com.sahayai.core.admin;

import com.sahayai.core.cache.VersionedCacheService;
import com.sahayai.core.config.AppProperties;
import com.sahayai.core.config.InternalApiKeyFilter;
import com.sahayai.core.scheme.SchemeDtos.*;
import com.sahayai.core.scheme.SchemeService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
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

    private static final long MAX_PDF_BYTES = 25L * 1024L * 1024L;

    private final SchemeService schemeService;
    private final IngestionJobRepository ingestionJobRepository;
    private final EvalRunRepository evalRunRepository;
    private final AppProperties properties;
    private final VersionedCacheService cacheService;
    private final RestTemplate restTemplate = new RestTemplate();

    public AdminController(
            SchemeService schemeService,
            IngestionJobRepository ingestionJobRepository,
            EvalRunRepository evalRunRepository,
            AppProperties properties
    ) {
        this(schemeService, ingestionJobRepository, evalRunRepository, properties, null);
    }

    @Autowired
    public AdminController(
            SchemeService schemeService,
            IngestionJobRepository ingestionJobRepository,
            EvalRunRepository evalRunRepository,
            AppProperties properties,
            VersionedCacheService cacheService
    ) {
        this.schemeService = schemeService;
        this.ingestionJobRepository = ingestionJobRepository;
        this.evalRunRepository = evalRunRepository;
        this.properties = properties;
        this.cacheService = cacheService;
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
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded PDF file is empty");
        }
        if (file.getSize() > MAX_PDF_BYTES) {
            throw new IllegalArgumentException("Uploaded PDF exceeds 25MB limit");
        }
        String rawName = file.getOriginalFilename() != null
                ? Path.of(file.getOriginalFilename()).getFileName().toString()
                : "scheme.pdf";
        String safeName = rawName.replaceAll("[^A-Za-z0-9._-]", "_");
        if (!safeName.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files are supported");
        }
        byte[] header = new byte[5];
        try (InputStream is = file.getInputStream()) {
            int read = is.read(header);
            if (read < 5 || !"%PDF-".equals(new String(header, 0, 5, StandardCharsets.US_ASCII))) {
                throw new IllegalArgumentException("Invalid PDF file header");
            }
        }

        Path dir = resolveRawPdfsDir();
        Files.createDirectories(dir);
        Path target = dir.resolve(safeName).normalize();
        if (!target.startsWith(dir)) {
            throw new IllegalArgumentException("Invalid target PDF path");
        }
        file.transferTo(target);
        if (cacheService != null) {
            cacheService.bumpCatalogVersion();
        }
        return triggerAiIngest(target.toString(), id);
    }

    @PostMapping("/reindex")
    public Map<String, Object> triggerReindex(@RequestBody(required = false) Map<String, Object> body) {
        String filePath = body != null && body.get("filePath") != null ? body.get("filePath").toString() : null;
        UUID schemeId = body != null && body.get("schemeId") != null ? UUID.fromString(body.get("schemeId").toString()) : null;
        if (filePath != null && schemeId != null) {
            Path dir = resolveRawPdfsDir();
            Path resolved = Path.of(filePath).toAbsolutePath().normalize();
            if (!resolved.startsWith(dir) || !resolved.getFileName().toString().toLowerCase().endsWith(".pdf")) {
                throw new IllegalArgumentException("filePath must reference a PDF inside raw_pdfs directory");
            }
            if (cacheService != null) {
                cacheService.bumpCatalogVersion();
            }
            return triggerAiIngest(resolved.toString(), schemeId);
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
            if (cacheService != null) {
                cacheService.bumpCatalogVersion();
            }
            return resp.getBody() != null ? resp.getBody() : Map.of("status", "TRIGGERED");
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger reindex on ai-service");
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
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger eval on ai-service");
        }
    }

    private Path resolveRawPdfsDir() {
        Path dir = Path.of("../data/raw_pdfs").toAbsolutePath().normalize();
        if (!Files.exists(dir)) {
            dir = Path.of("data/raw_pdfs").toAbsolutePath().normalize();
        }
        return dir;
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
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to trigger ingest on ai-service");
        }
    }
}
