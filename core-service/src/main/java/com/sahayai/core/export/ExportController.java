package com.sahayai.core.export;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/export")
public class ExportController {

    private final ChecklistPdfService checklistPdfService;

    public ExportController(ChecklistPdfService checklistPdfService) {
        this.checklistPdfService = checklistPdfService;
    }

    @GetMapping("/checklist/{schemeId}")
    public ResponseEntity<byte[]> downloadSchemeChecklist(
            @PathVariable UUID schemeId,
            @RequestParam(required = false) List<String> checkedDocs,
            @RequestParam(required = false, defaultValue = "en") String lang
    ) {
        byte[] pdf = checklistPdfService.generateChecklistForScheme(schemeId, checkedDocs, lang);
        return pdfResponse(pdf, "sahayai-checklist-" + schemeId + ".pdf");
    }

    @PostMapping("/checklist")
    public ResponseEntity<byte[]> downloadMultiChecklist(@RequestBody JsonNode body) {
        List<UUID> schemeIds = new ArrayList<>();
        List<String> checkedDocs = new ArrayList<>();
        String lang = "en";

        if (body != null && body.isArray()) {
            for (JsonNode n : body) {
                if (n.isTextual()) {
                    schemeIds.add(UUID.fromString(n.asText()));
                }
            }
        } else if (body != null && body.isObject()) {
            if (body.has("lang") && body.get("lang").isTextual()) {
                lang = body.get("lang").asText();
            }
            JsonNode idsNode = body.get("schemeIds");
            if (idsNode != null && idsNode.isArray()) {
                for (JsonNode n : idsNode) {
                    if (n.isTextual()) {
                        schemeIds.add(UUID.fromString(n.asText()));
                    }
                }
            }
            JsonNode docsNode = body.get("checkedDocuments");
            if (docsNode != null && docsNode.isArray()) {
                for (JsonNode n : docsNode) {
                    if (n.isTextual()) {
                        checkedDocs.add(n.asText());
                    }
                }
            }
        }

        byte[] pdf = checklistPdfService.generateChecklistForSchemes(schemeIds, checkedDocs, lang);
        return pdfResponse(pdf, "sahayai-citizen-kit.pdf");
    }

    private ResponseEntity<byte[]> pdfResponse(byte[] pdf, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
