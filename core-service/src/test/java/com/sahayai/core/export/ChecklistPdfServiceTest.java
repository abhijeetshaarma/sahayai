package com.sahayai.core.export;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import com.sahayai.core.scheme.Scheme;
import com.sahayai.core.scheme.SchemeRepository;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ChecklistPdfServiceTest {

    @Test
    void rendersDocumentReadinessAndSanitizesRupeeWithoutMojibake() throws Exception {
        SchemeRepository repo = mock(SchemeRepository.class);
        UUID id = UUID.randomUUID();
        Scheme scheme = Scheme.builder()
                .id(id)
                .slug("pm-kisan")
                .name(Map.of("en", "PM-KISAN"))
                .category("farmer")
                .level("CENTRAL")
                .benefits(Map.of("en", "Direct support of ₹6,000 per year"))
                .documentsRequired(List.of("Aadhaar Card", "Land Record (RoR / Patta)", "Bank Passbook", "Income Certificate"))
                .deadline(LocalDate.of(2026, 12, 31))
                .applyUrl("https://pmkisan.gov.in")
                .build();
        when(repo.findById(id)).thenReturn(Optional.of(scheme));

        ChecklistPdfService service = new ChecklistPdfService(repo);
        byte[] pdfBytes = service.generateChecklistForScheme(id, List.of("Aadhaar", "Bank Passbook"));

        assertThat(new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        try (PdfReader reader = new PdfReader(pdfBytes)) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            String text = extractor.getTextFromPage(1);
            assertThat(text).contains("PM-KISAN");
            assertThat(text).contains("Rs. 6,000");
            assertThat(text).contains("Document Readiness: 2 / 4 Ready (50%)");
            assertThat(text).contains("[READY] Aadhaar Card");
            assertThat(text).contains("[READY] Bank Passbook");
            assertThat(text).contains("[MISSING] Land Record (RoR / Patta)");
            assertThat(text).contains("[MISSING] Income Certificate");
            assertThat(text).contains("[Verified .gov.in/.nic.in Domain]");
            assertThat(text).doesNotContain("????");
        }
    }

    @Test
    void citizenKitSupportsMultilingualRequestAndGovInVerification() {
        assertThat(ChecklistPdfService.isOfficialGovDomain("https://pmkisan.gov.in")).isTrue();
        assertThat(ChecklistPdfService.isOfficialGovDomain("https://scholarships.gov.in/home")).isTrue();
        assertThat(ChecklistPdfService.isOfficialGovDomain("https://example-unofficial.com")).isFalse();

        SchemeRepository repo = mock(SchemeRepository.class);
        UUID id = UUID.randomUUID();
        Scheme scheme = Scheme.builder()
                .id(id)
                .slug("pm-vidyalaxmi")
                .name(Map.of("en", "PM-Vidyalaxmi Education Loan", "hi", "पीएम-विद्यालक्ष्मी शिक्षा ऋण"))
                .category("student")
                .level("CENTRAL")
                .benefits(Map.of("en", "Interest subvention on collateral-free education loans."))
                .documentsRequired(List.of("Aadhaar Card"))
                .applyUrl("https://pmvidyalaxmi.co.in/")
                .sourceCircular("MoE PM-Vidyalaxmi Circular Nov 2024")
                .build();
        when(repo.findAllById(List.of(id))).thenReturn(List.of(scheme));

        ChecklistPdfService service = new ChecklistPdfService(repo);
        byte[] pdfBytes = service.generateChecklistForSchemes(List.of(id), List.of("Aadhaar"), "hi");
        assertThat(new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
    }

    @Test
    void aliasMatchingWorksAcrossStandardCitizenDocuments() {
        assertThat(ChecklistPdfService.isDocumentReady("Aadhaar Card (linked to bank)", List.of("Aadhaar"))).isTrue();
        assertThat(ChecklistPdfService.isDocumentReady("Bank Passbook (Aadhaar-seeded)", List.of("Aadhaar Card"))).isFalse();
        assertThat(ChecklistPdfService.isDocumentReady("Bank Passbook (Aadhaar-seeded)", List.of("Bank Passbook"))).isTrue();
        assertThat(ChecklistPdfService.isDocumentReady("Land Holding Proof / Khata", List.of("Land Record / Patta (RoR)"))).isTrue();
        assertThat(ChecklistPdfService.isDocumentReady("Caste Certificate (SC/ST)", List.of("Aadhaar Card"))).isFalse();
    }
}
