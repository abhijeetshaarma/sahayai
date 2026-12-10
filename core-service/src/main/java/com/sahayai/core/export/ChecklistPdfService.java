package com.sahayai.core.export;

import com.lowagie.text.*;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfWriter;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.List;

@Service
public class ChecklistPdfService {

    private static final List<List<String>> CANONICAL_DOC_ALIASES = List.of(
            List.of("aadhaar", "aadhar", "uid"),
            List.of("income certificate", "income proof", "family income", "bpl"),
            List.of("caste", "category certificate", "sc/st", "obc", "ews"),
            List.of("land record", "patta", "ror", "khatian", "bhoomi", "khata", "7/12", "land holding"),
            List.of("domicile", "residence", "resident certificate"),
            List.of("bank passbook", "bank account", "ifsc", "passbook"),
            List.of("student id", "bonafide", "marksheet", "admission", "fee receipt", "centac"),
            List.of("ration card", "antyodaya", "nfss"),
            List.of("age proof", "birth certificate"),
            List.of("disability", "udid"),
            List.of("widow", "death certificate")
    );

    private static final List<String> UNICODE_FONT_CANDIDATES = List.of(
            "C:\\Windows\\Fonts\\Nirmala.ttc,0",
            "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    );

    private final SchemeRepository schemeRepository;

    public ChecklistPdfService(SchemeRepository schemeRepository) {
        this.schemeRepository = schemeRepository;
    }

    public byte[] generateChecklistForScheme(UUID schemeId) {
        return generateChecklistForScheme(schemeId, List.of(), "en");
    }

    public byte[] generateChecklistForScheme(UUID schemeId, Collection<String> checkedDocuments) {
        return generateChecklistForScheme(schemeId, checkedDocuments, "en");
    }

    public byte[] generateChecklistForScheme(UUID schemeId, Collection<String> checkedDocuments, String lang) {
        Scheme scheme = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        return renderPdf(List.of(scheme), checkedDocuments, lang);
    }

    public byte[] generateChecklistForSchemes(List<UUID> schemeIds) {
        return generateChecklistForSchemes(schemeIds, List.of(), "en");
    }

    public byte[] generateChecklistForSchemes(List<UUID> schemeIds, Collection<String> checkedDocuments) {
        return generateChecklistForSchemes(schemeIds, checkedDocuments, "en");
    }

    public byte[] generateChecklistForSchemes(List<UUID> schemeIds, Collection<String> checkedDocuments, String lang) {
        if (schemeIds == null || schemeIds.isEmpty()) {
            throw new IllegalArgumentException("At least one schemeId is required");
        }
        List<Scheme> schemes = schemeRepository.findAllById(schemeIds);
        if (schemes.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No matching schemes found");
        }
        return renderPdf(schemes, checkedDocuments, lang);
    }

    private BaseFont tryLoadUnicodeBaseFont() {
        for (String candidate : UNICODE_FONT_CANDIDATES) {
            try {
                String cleanPath = candidate.contains(",") ? candidate.substring(0, candidate.indexOf(',')) : candidate;
                if (Files.exists(Path.of(cleanPath))) {
                    return BaseFont.createFont(candidate, BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
                }
            } catch (Exception ignored) {
                // Fall back to WinAnsi Helvetica cleanly
            }
        }
        return null;
    }

    private byte[] renderPdf(List<Scheme> schemes, Collection<String> checkedDocuments, String lang) {
        List<String> normalizedChecked = checkedDocuments == null
                ? List.of()
                : checkedDocuments.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        boolean hasChecked = !normalizedChecked.isEmpty();
        String targetLang = (lang != null && !lang.isBlank()) ? lang.trim().toLowerCase(Locale.ROOT) : "en";

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            BaseFont unicodeBase = tryLoadUnicodeBaseFont();
            boolean hasUnicode = unicodeBase != null;

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17);
            Font headingFont = hasUnicode
                    ? new Font(unicodeBase, 12, Font.BOLD)
                    : FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12);
            Font bodyFont = hasUnicode
                    ? new Font(unicodeBase, 10, Font.NORMAL)
                    : FontFactory.getFont(FontFactory.HELVETICA, 10);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
            Font mutedFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9);

            Paragraph title = new Paragraph("SahayAI - Citizen Kit & Document Readiness Checklist", titleFont);
            title.setSpacingAfter(4);
            doc.add(title);
            doc.add(new Paragraph(
                    "Informational Guide Only (Not an Official Government Portal) | Verified Official Domains (.gov.in / .nic.in)",
                    mutedFont
            ));

            if (hasChecked) {
                Paragraph checkedSummary = new Paragraph(
                        "Documents marked as ready by citizen: " + sanitizePdfText(String.join(", ", normalizedChecked)),
                        mutedFont
                );
                checkedSummary.setSpacingBefore(4);
                checkedSummary.setSpacingAfter(8);
                doc.add(checkedSummary);
            }

            for (Scheme s : schemes) {
                String enName = sanitizePdfText(firstNonEmpty(s.getName(), s.getSlug()));
                String scope = s.getLevel() + (s.getState() != null && !s.getState().isBlank() ? " - " + sanitizePdfText(s.getState()) : " - All India");
                Paragraph h = new Paragraph(enName + " (" + scope + ")", headingFont);
                h.setSpacingBefore(8);
                h.setSpacingAfter(3);
                doc.add(h);

                if (hasUnicode && !"en".equals(targetLang) && s.getName() != null && s.getName().containsKey(targetLang)) {
                    String localName = s.getName().get(targetLang);
                    if (localName != null && !localName.isBlank() && !localName.contains("???")) {
                        doc.add(new Paragraph("[" + targetLang.toUpperCase(Locale.ROOT) + "] " + localName, bodyFont));
                    }
                }

                String benefitEn = sanitizePdfText(firstNonEmpty(s.getBenefits(), ""));
                if (!benefitEn.isBlank()) {
                    doc.add(new Paragraph("Benefits: " + benefitEn, bodyFont));
                }
                if (s.getDeadline() != null) {
                    doc.add(new Paragraph("Application Deadline: " + s.getDeadline(), bodyFont));
                } else {
                    doc.add(new Paragraph("Application Deadline: Ongoing / Open", mutedFont));
                }
                if (s.getApplyUrl() != null && !s.getApplyUrl().isBlank()) {
                    String govTag = isOfficialGovDomain(s.getApplyUrl()) ? " [Verified .gov.in/.nic.in Domain]" : "";
                    doc.add(new Paragraph("Apply URL: " + sanitizePdfText(s.getApplyUrl()) + govTag, mutedFont));
                }
                if (s.getSourceCircular() != null && !s.getSourceCircular().isBlank()) {
                    doc.add(new Paragraph("Source Circular: " + sanitizePdfText(s.getSourceCircular()), mutedFont));
                }

                List<String> reqDocs = s.getDocumentsRequired() != null ? s.getDocumentsRequired() : List.of();
                if (reqDocs.isEmpty()) {
                    doc.add(new Paragraph("Required Documents: No specific documents listed.", bodyFont));
                } else {
                    int readyCount = 0;
                    for (String reqDoc : reqDocs) {
                        if (isDocumentReady(reqDoc, normalizedChecked)) {
                            readyCount++;
                        }
                    }
                    int pct = (int) Math.round((readyCount * 100.0) / reqDocs.size());
                    String readinessLine = hasChecked
                            ? String.format(Locale.ROOT, "Document Readiness: %d / %d Ready (%d%%)", readyCount, reqDocs.size(), pct)
                            : String.format(Locale.ROOT, "Required Documents (%d):", reqDocs.size());
                    Paragraph docHdr = new Paragraph(readinessLine, boldFont);
                    docHdr.setSpacingBefore(4);
                    docHdr.setSpacingAfter(2);
                    doc.add(docHdr);

                    com.lowagie.text.List list = new com.lowagie.text.List(false, 14);
                    for (String reqDoc : reqDocs) {
                        boolean ready = hasChecked && isDocumentReady(reqDoc, normalizedChecked);
                        String prefix = !hasChecked ? "[ ] " : (ready ? "[READY] " : "[MISSING] ");
                        list.add(new ListItem(prefix + sanitizePdfText(reqDoc), bodyFont));
                    }
                    doc.add(list);
                }
                doc.add(Chunk.NEWLINE);
            }

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate checklist PDF", ex);
        }
    }

    public static boolean isOfficialGovDomain(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        try {
            String host = URI.create(url.trim()).getHost();
            if (host == null) {
                return false;
            }
            String lower = host.toLowerCase(Locale.ROOT);
            return lower.endsWith(".gov.in") || lower.endsWith(".nic.in") || lower.equals("gov.in");
        } catch (Exception ex) {
            return url.toLowerCase(Locale.ROOT).contains(".gov.in") || url.toLowerCase(Locale.ROOT).contains(".nic.in");
        }
    }

    public static boolean isDocumentReady(String requiredDoc, Collection<String> checkedDocs) {
        if (requiredDoc == null || requiredDoc.isBlank() || checkedDocs == null || checkedDocs.isEmpty()) {
            return false;
        }
        String reqLower = requiredDoc.trim().toLowerCase(Locale.ROOT);
        String reqPrimary = reqLower.replaceAll("\\([^)]*\\)", " ").replaceAll("\\s+", " ").trim();
        String[] reqAlternatives = reqPrimary.split("\\s*/\\s*|\\s+\\bor\\b\\s+");
        for (String checked : checkedDocs) {
            if (checked == null || checked.isBlank()) {
                continue;
            }
            String chkLower = checked.trim().toLowerCase(Locale.ROOT);
            String chkPrimary = chkLower.replaceAll("\\([^)]*\\)", " ").replaceAll("\\s+", " ").trim();
            if (reqLower.equals(chkLower) || reqPrimary.equals(chkPrimary)) {
                return true;
            }
            for (String alt : reqAlternatives) {
                String altTrim = alt.trim();
                if (altTrim.isEmpty()) {
                    continue;
                }
                if (altTrim.equals(chkPrimary)
                        || (!chkPrimary.isEmpty() && altTrim.contains(chkPrimary))
                        || chkPrimary.contains(altTrim)) {
                    return true;
                }
                for (List<String> group : CANONICAL_DOC_ALIASES) {
                    boolean reqInGroup = group.stream().anyMatch(altTrim::contains);
                    boolean chkInGroup = group.stream().anyMatch(chkPrimary::contains);
                    if (reqInGroup && chkInGroup) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    static String sanitizePdfText(String input) {
        if (input == null) {
            return "";
        }
        String clean = input
                .replace("₹", "Rs. ")
                .replace('\u2013', '-')
                .replace('\u2014', '-')
                .replace('\u2018', '\'')
                .replace('\u2019', '\'')
                .replace('\u201C', '"')
                .replace('\u201D', '"')
                .replace('\u00A0', ' ');
        StringBuilder ascii = new StringBuilder(clean.length());
        for (int i = 0; i < clean.length(); i++) {
            char ch = clean.charAt(i);
            if (ch >= 32 && ch <= 126) {
                ascii.append(ch);
            } else if (ch == '\n' || ch == '\r' || ch == '\t') {
                ascii.append(' ');
            }
        }
        return ascii.toString().replaceAll("\\s+", " ").trim();
    }

    private static String firstNonEmpty(Map<String, String> map, String fallback) {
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
