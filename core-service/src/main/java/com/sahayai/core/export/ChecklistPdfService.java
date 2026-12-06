package com.sahayai.core.export;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfWriter;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.UUID;

@Service
public class ChecklistPdfService {

    private final SchemeRepository schemeRepository;

    public ChecklistPdfService(SchemeRepository schemeRepository) {
        this.schemeRepository = schemeRepository;
    }

    public byte[] generateChecklistForScheme(UUID schemeId) {
        Scheme scheme = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        return renderPdf(List.of(scheme));
    }

    public byte[] generateChecklistForSchemes(List<UUID> schemeIds) {
        List<Scheme> schemes = schemeRepository.findAllById(schemeIds);
        if (schemes.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No matching schemes found");
        }
        return renderPdf(schemes);
    }

    private byte[] renderPdf(List<Scheme> schemes) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
            Font headingFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10);
            Font mutedFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9);

            Paragraph title = new Paragraph("SahayAI - Document Checklist", titleFont);
            title.setSpacingAfter(12);
            doc.add(title);

            for (Scheme s : schemes) {
                String enName = firstNonEmpty(s.getName(), s.getSlug());
                Paragraph h = new Paragraph(enName + " (" + s.getLevel() + (s.getState() != null ? " - " + s.getState() : "") + ")", headingFont);
                h.setSpacingBefore(8);
                h.setSpacingAfter(4);
                doc.add(h);

                String benefitEn = firstNonEmpty(s.getBenefits(), "");
                if (!benefitEn.isBlank()) {
                    doc.add(new Paragraph("Benefits: " + benefitEn, bodyFont));
                }
                if (s.getDeadline() != null) {
                    doc.add(new Paragraph("Deadline: " + s.getDeadline(), bodyFont));
                }
                if (s.getApplyUrl() != null && !s.getApplyUrl().isBlank()) {
                    doc.add(new Paragraph("Apply URL: " + s.getApplyUrl(), mutedFont));
                }

                Paragraph docHdr = new Paragraph("Required Documents:", bodyFont);
                docHdr.setSpacingBefore(4);
                doc.add(docHdr);

                com.lowagie.text.List list = new com.lowagie.text.List(false, 14);
                for (String reqDoc : s.getDocumentsRequired()) {
                    list.add(new ListItem("[ ] " + reqDoc, bodyFont));
                }
                doc.add(list);
                doc.add(Chunk.NEWLINE);
            }

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate checklist PDF", ex);
        }
    }

    private static String firstNonEmpty(java.util.Map<String, String> map, String fallback) {
        if (map == null || map.isEmpty()) {
            return fallback;
        }
        String en = map.get("en");
        if (en != null && !en.isBlank()) {
            return en;
        }
        return map.values().stream()
                .filter(v -> v != null && !v.isBlank())
                .findFirst()
                .orElse(fallback);
    }
}
