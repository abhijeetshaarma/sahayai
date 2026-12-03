package com.sahayai.core.export;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
    public ResponseEntity<byte[]> downloadSchemeChecklist(@PathVariable UUID schemeId) {
        byte[] pdf = checklistPdfService.generateChecklistForScheme(schemeId);
        return pdfResponse(pdf, "sahayai-checklist-" + schemeId + ".pdf");
    }

    @PostMapping("/checklist")
    public ResponseEntity<byte[]> downloadMultiChecklist(@RequestBody List<UUID> schemeIds) {
        byte[] pdf = checklistPdfService.generateChecklistForSchemes(schemeIds);
        return pdfResponse(pdf, "sahayai-document-checklist.pdf");
    }

    private ResponseEntity<byte[]> pdfResponse(byte[] pdf, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
