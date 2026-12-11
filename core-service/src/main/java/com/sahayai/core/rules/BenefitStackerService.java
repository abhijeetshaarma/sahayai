package com.sahayai.core.rules;

import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class BenefitStackerService {

    public enum BenefitType {
        ANNUAL_CASH,
        LUMP_SUM_GRANT,
        INSURANCE_COVER,
        DEFERRED_PENSION,
        CREDIT_SUPPORT,
        IN_KIND
    }

    private record SchemeBenefitMeta(
            BenefitType benefitType,
            long annualCashInr,
            long oneTimeGrantInr,
            long healthCoverInr,
            long estimatedInterestSavingsInr,
            long maxLoanInr,
            double interestSubsidyPct,
            String displayValue,
            String conflictGroup,
            boolean approximate,
            String note
    ) {
        private SchemeBenefitMeta(
                BenefitType benefitType,
                long annualCashInr,
                long oneTimeGrantInr,
                long healthCoverInr,
                String displayValue,
                String conflictGroup,
                boolean approximate,
                String note
        ) {
            this(benefitType, annualCashInr, oneTimeGrantInr, healthCoverInr, 0L, 0L, 0.0, displayValue, conflictGroup, approximate, note);
        }
    }

    public record SchemeBenefitBreakdown(
            String slug,
            String benefitType,
            long annualCashInr,
            long oneTimeGrantInr,
            long healthCoverInr,
            long estimatedInterestSavingsInr,
            long maxLoanInr,
            double interestSubsidyPct,
            String displayValue,
            String conflictGroup,
            boolean excludedFromStack,
            List<String> conflictWithSlugs,
            boolean approximate,
            String note
    ) {
        public SchemeBenefitBreakdown(
                String slug,
                String benefitType,
                long annualCashInr,
                long oneTimeGrantInr,
                long healthCoverInr,
                String displayValue,
                String conflictGroup,
                boolean excludedFromStack,
                List<String> conflictWithSlugs,
                boolean approximate,
                String note
        ) {
            this(slug, benefitType, annualCashInr, oneTimeGrantInr, healthCoverInr, 0L, 0L, 0.0,
                    displayValue, conflictGroup, excludedFromStack, conflictWithSlugs, approximate, note);
        }
    }

    public record ConflictGroupWarning(
            String groupId,
            String title,
            List<String> schemeSlugs,
            String keptSlug,
            long deductedAnnualInr,
            long deductedOneTimeInr,
            long deductedHealthCoverInr,
            String explanation
    ) {
    }

    public record BenefitStackSummary(
            long estimatedAnnualDirectCashInr,
            long rawAnnualDirectCashBeforeDeductionInr,
            long estimatedOneTimeGrantsInr,
            long estimatedHealthCoverInr,
            long estimatedInterestSavingsInr,
            int loanSchemesCount,
            int eligibleCount,
            int quantifiedSchemesCount,
            List<ConflictGroupWarning> conflicts,
            List<SchemeBenefitBreakdown> schemeBreakdowns,
            String disclaimer
    ) {
        public BenefitStackSummary(
                long estimatedAnnualDirectCashInr,
                long rawAnnualDirectCashBeforeDeductionInr,
                long estimatedOneTimeGrantsInr,
                long estimatedHealthCoverInr,
                int eligibleCount,
                int quantifiedSchemesCount,
                List<ConflictGroupWarning> conflicts,
                List<SchemeBenefitBreakdown> schemeBreakdowns,
                String disclaimer
        ) {
            this(estimatedAnnualDirectCashInr, rawAnnualDirectCashBeforeDeductionInr,
                    estimatedOneTimeGrantsInr, estimatedHealthCoverInr, 0L, 0,
                    eligibleCount, quantifiedSchemesCount, conflicts, schemeBreakdowns, disclaimer);
        }
    }

    private static final Pattern LAKH_PATTERN = Pattern.compile("(?i)(?:rs\\.?|₹|inr)\\s*([0-9]+(?:\\.[0-9]+)?)\\s*lakh");
    private static final Pattern AMOUNT_PATTERN = Pattern.compile("(?i)(?:rs\\.?|₹|inr)\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)");

    private static final Map<String, String> CONFLICT_TITLES = Map.ofEntries(
            Map.entry("FARMER_PM_KISAN_COMBINED", "Central + Integrated State Farmer Transfer Overlap"),
            Map.entry("HEALTH_HOSPITALIZATION_COVER", "Converged ₹5L Family Health Insurance Cover"),
            Map.entry("HOUSING_CAPITAL_GRANT", "One Housing Construction Grant per Household"),
            Map.entry("SOCIAL_SECURITY_PENSION", "One Social Security Pension Rule (NSAP / State)"),
            Map.entry("CONTRIBUTORY_PENSION", "Unorganized Contributory Pension Mutual Restriction"),
            Map.entry("MATERNITY_CASH_GRANT", "Co-Implemented Maternity Cash Incentive"),
            Map.entry("POST_MATRIC_SCHOLARSHIP", "One Full Post-Matric Scholarship Rule"),
            Map.entry("ENTERPRISE_CREDIT_OVERLAP", "Enterprise / Margin-Money Credit Limit Overlap")
    );

    private static final Map<String, String> CONFLICT_EXPLANATIONS = Map.ofEntries(
            Map.entry("FARMER_PM_KISAN_COMBINED",
                    "Andhra Pradesh Annadata Sukhibhava (₹20,000/yr) is inclusive of the ₹6,000/yr PM-KISAN central share; kept the combined ₹20,000/yr figure to avoid double-counting."),
            Map.entry("HEALTH_HOSPITALIZATION_COVER",
                    "Central PM-JAY and converged State cashless health insurance schemes provide a single ₹5,00,000/family/year hospitalization cover rather than stacking multiple ₹5L covers."),
            Map.entry("HOUSING_CAPITAL_GRANT",
                    "A household can avail only one pucca house construction grant across PMAY and State housing schemes."),
            Map.entry("SOCIAL_SECURITY_PENSION",
                    "Under 'One Person, One Social Security Pension' rules, beneficiaries cannot draw two independent non-contributory social security pensions simultaneously."),
            Map.entry("CONTRIBUTORY_PENSION",
                    "Statutory unorganized-sector contributory pensions (PM-KMY, PM-SYM, APY) restrict duplicate government co-contributed enrollments."),
            Map.entry("MATERNITY_CASH_GRANT",
                    "PMMVY and Odisha Mamata operate under converged maternity conditional cash transfer guidelines for the same childbirth."),
            Map.entry("POST_MATRIC_SCHOLARSHIP",
                    "Post-Matric scholarships follow the 'one scholarship at a time' rule across Central NSP and State higher-education scholarships."),
            Map.entry("ENTERPRISE_CREDIT_OVERLAP",
                    "Enterprise/MSME loan and margin-money subsidies cannot be stacked on the exact same project capital cost; loan ceilings are excluded from free annual cash totals.")
    );

    private static final Map<String, SchemeBenefitMeta> KNOWN_BENEFITS = buildKnownBenefits();

    public BenefitStackSummary summarize(List<EvaluationResult> results) {
        if (results == null || results.isEmpty()) {
            return new BenefitStackSummary(
                    0L, 0L, 0L, 0L, 0L, 0, 0, 0,
                    List.of(), List.of(),
                    "Indicative estimate separating recurring cash, grants, family health cover ceilings, and loan interest savings."
            );
        }

        List<EvaluationResult> eligible = results.stream()
                .filter(r -> r.status() == EligibilityStatus.ELIGIBLE)
                .toList();

        Map<String, SchemeBenefitMeta> metaBySlug = new LinkedHashMap<>();
        for (EvaluationResult r : eligible) {
            metaBySlug.put(r.slug(), resolveMeta(r));
        }

        // Group eligible schemes by conflictGroup
        Map<String, List<String>> grouped = new LinkedHashMap<>();
        for (EvaluationResult r : eligible) {
            SchemeBenefitMeta m = metaBySlug.get(r.slug());
            if (m.conflictGroup() != null && !m.conflictGroup().isBlank()) {
                grouped.computeIfAbsent(m.conflictGroup(), k -> new ArrayList<>()).add(r.slug());
            }
        }

        Set<String> excludedSlugs = new HashSet<>();
        Map<String, List<String>> conflictPeersBySlug = new HashMap<>();
        List<ConflictGroupWarning> conflictWarnings = new ArrayList<>();

        for (Map.Entry<String, List<String>> entry : grouped.entrySet()) {
            String groupId = entry.getKey();
            List<String> slugs = entry.getValue();
            if (slugs.size() <= 1) {
                continue;
            }
            // Pick winner with highest financial score (annual cash first, then one-time grant, then health cover)
            String winner = slugs.stream()
                    .max(Comparator.comparingLong(slug -> financialScore(metaBySlug.get(slug))))
                    .orElse(slugs.getFirst());

            long deductedAnnual = 0L;
            long deductedOneTime = 0L;
            long deductedHealth = 0L;
            for (String slug : slugs) {
                List<String> peers = slugs.stream().filter(s -> !s.equals(slug)).toList();
                conflictPeersBySlug.put(slug, peers);
                if (!slug.equals(winner)) {
                    excludedSlugs.add(slug);
                    SchemeBenefitMeta m = metaBySlug.get(slug);
                    deductedAnnual += m.annualCashInr();
                    deductedOneTime += m.oneTimeGrantInr();
                    deductedHealth += m.healthCoverInr();
                }
            }

            conflictWarnings.add(new ConflictGroupWarning(
                    groupId,
                    CONFLICT_TITLES.getOrDefault(groupId, "Overlapping Scheme Group: " + groupId),
                    List.copyOf(slugs),
                    winner,
                    deductedAnnual,
                    deductedOneTime,
                    deductedHealth,
                    CONFLICT_EXPLANATIONS.getOrDefault(groupId,
                            "These eligible schemes share an entitlement rule; only the highest primary benefit (" + winner + ") is counted in your net stack.")
            ));
        }

        long rawAnnualCash = 0L;
        long stackedAnnualCash = 0L;
        long stackedOneTime = 0L;
        long stackedHealthCover = 0L;
        long stackedInterestSavings = 0L;
        int loanSchemesCount = 0;
        int quantified = 0;
        List<SchemeBenefitBreakdown> breakdowns = new ArrayList<>(eligible.size());

        for (EvaluationResult r : eligible) {
            String slug = r.slug();
            SchemeBenefitMeta m = metaBySlug.get(slug);
            boolean excluded = excludedSlugs.contains(slug);

            rawAnnualCash += m.annualCashInr();
            if (m.benefitType() == BenefitType.CREDIT_SUPPORT || m.maxLoanInr() > 0) {
                loanSchemesCount++;
            }
            if (m.annualCashInr() > 0 || m.oneTimeGrantInr() > 0 || m.healthCoverInr() > 0 || m.estimatedInterestSavingsInr() > 0) {
                quantified++;
            }
            if (!excluded) {
                stackedAnnualCash += m.annualCashInr();
                stackedOneTime += m.oneTimeGrantInr();
                stackedHealthCover = Math.max(stackedHealthCover, m.healthCoverInr());
                stackedInterestSavings += m.estimatedInterestSavingsInr();
            }

            breakdowns.add(new SchemeBenefitBreakdown(
                    slug,
                    m.benefitType().name(),
                    m.annualCashInr(),
                    m.oneTimeGrantInr(),
                    m.healthCoverInr(),
                    m.estimatedInterestSavingsInr(),
                    m.maxLoanInr(),
                    m.interestSubsidyPct(),
                    m.displayValue(),
                    m.conflictGroup(),
                    excluded,
                    conflictPeersBySlug.getOrDefault(slug, List.of()),
                    m.approximate(),
                    m.note()
            ));
        }

        return new BenefitStackSummary(
                stackedAnnualCash,
                rawAnnualDirectCashBeforeDeductionInr(rawAnnualCash),
                stackedOneTime,
                stackedHealthCover,
                stackedInterestSavings,
                loanSchemesCount,
                eligible.size(),
                quantified,
                List.copyOf(conflictWarnings),
                List.copyOf(breakdowns),
                "Separated buckets: recurring annual cash/scholarships, one-time grants, per-family annual health insurance ceilings, and estimated loan interest savings (credit limits are not free cash)."
        );
    }

    private static long financialScore(SchemeBenefitMeta m) {
        return (m.annualCashInr() * 10L) + m.oneTimeGrantInr() + (m.healthCoverInr() / 10L);
    }

    private static long rawAnnualDirectCashBeforeDeductionInr(long val) {
        return val;
    }

    public SchemeBenefitBreakdown estimateForScheme(String slug, String category, Map<String, String> benefits) {
        SchemeBenefitMeta m = resolveMeta(slug, category, benefits);
        return new SchemeBenefitBreakdown(
                slug,
                m.benefitType().name(),
                m.annualCashInr(),
                m.oneTimeGrantInr(),
                m.healthCoverInr(),
                m.estimatedInterestSavingsInr(),
                m.maxLoanInr(),
                m.interestSubsidyPct(),
                m.displayValue(),
                m.conflictGroup(),
                false,
                List.of(),
                m.approximate(),
                m.note()
        );
    }

    private static SchemeBenefitMeta resolveMeta(EvaluationResult r) {
        return resolveMeta(r.slug(), r.category(), r.benefits());
    }

    private static SchemeBenefitMeta resolveMeta(String slug, String category, Map<String, String> benefits) {
        SchemeBenefitMeta known = slug != null ? KNOWN_BENEFITS.get(slug) : null;
        if (known != null) {
            return known;
        }
        String text = benefits != null ? benefits.getOrDefault("en", "") : "";
        return inferFromText(category, text);
    }

    static SchemeBenefitMeta inferFromText(String category, String text) {
        if (text == null || text.isBlank()) {
            return new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Non-cash support", null, true, "Service / in-kind benefit");
        }
        String lower = text.toLowerCase(Locale.ROOT);
        long firstAmount = extractPrimaryInr(text);

        if ("health".equalsIgnoreCase(category) && (lower.contains("cover") || lower.contains("insurance") || lower.contains("cashless"))) {
            long cover = firstAmount > 0 ? firstAmount : 500000L;
            return new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, cover,
                    formatRupees(cover) + "/yr health cover", "HEALTH_HOSPITALIZATION_COVER", true, "Cashless hospitalization cover limit");
        }
        if (lower.contains("loan") || lower.contains("credit")) {
            return new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L,
                    firstAmount > 0 ? "Credit up to " + formatRupees(firstAmount) : "Concessional credit",
                    "ENTERPRISE_CREDIT_OVERLAP", true, "Repayable credit facility (excluded from cash total)");
        }
        if (lower.contains("per month") || lower.contains("/month") || lower.contains("monthly")) {
            long annual = firstAmount * 12L;
            return new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, annual, 0L, 0L,
                    formatRupees(annual) + "/yr (" + formatRupees(firstAmount) + "/mo)", null, true, "Indicative annualized monthly transfer");
        }
        if (lower.contains("per year") || lower.contains("per annum") || lower.contains("/year") || lower.contains("annual")) {
            return new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, firstAmount, 0L, 0L,
                    formatRupees(firstAmount) + "/yr", null, true, "Indicative annual benefit");
        }
        if (firstAmount > 0) {
            return new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, firstAmount, 0L,
                    formatRupees(firstAmount) + " grant", null, true, "One-time / milestone grant");
        }
        return new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "In-kind / fee waiver", null, true, "Non-cash / service entitlement");
    }

    private static long extractPrimaryInr(String text) {
        Matcher lakhMatcher = LAKH_PATTERN.matcher(text);
        if (lakhMatcher.find()) {
            double v = Double.parseDouble(lakhMatcher.group(1));
            return Math.round(v * 100000.0);
        }
        Matcher amtMatcher = AMOUNT_PATTERN.matcher(text);
        if (amtMatcher.find()) {
            double v = Double.parseDouble(amtMatcher.group(1).replace(",", ""));
            return Math.round(v);
        }
        return 0L;
    }

    private static String formatRupees(long amount) {
        return "₹" + String.format(Locale.US, "%,d", amount);
    }

    private static Map<String, SchemeBenefitMeta> buildKnownBenefits() {
        Map<String, SchemeBenefitMeta> m = new HashMap<>();

        // Farmers & Agriculture
        m.put("pm-kisan", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 6000L, 0L, 0L, "₹6,000/yr", "FARMER_PM_KISAN_COMBINED", false, "3 installments of ₹2,000/yr"));
        m.put("cm-kisan-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 4000L, 0L, 0L, "₹4,000/yr", null, false, "Additional Odisha farm support"));
        m.put("mjp-shetkari-maharashtra", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 6000L, 0L, 0L, "₹6,000/yr state top-up", null, false, "Additional state top-up over PM-KISAN"));
        m.put("cm-kisan-rajasthan", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 3000L, 0L, 0L, "₹3,000/yr state top-up", null, false, "Additional state top-up over PM-KISAN"));
        m.put("rythu-bharosa-telangana", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/acre/yr (approx.)", null, true, "Calculated for 1 acre baseline; scales per acre"));
        m.put("annadata-sukhibhava-ap", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 20000L, 0L, 0L, "₹20,000/yr (incl. PM-KISAN)", "FARMER_PM_KISAN_COMBINED", true, "Includes ₹6,000 PM-KISAN central share"));
        m.put("focus-farmer-meghalaya", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 5000L, 0L, 0L, "₹5,000/yr", null, true, "Direct household farmer cash transfer"));
        m.put("pmfby", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Subsidized crop insurance", null, true, "Premium capped at 1.5%-2% for food crops"));
        m.put("pm-kmy", new SchemeBenefitMeta(BenefitType.DEFERRED_PENSION, 0L, 0L, 0L, "₹3,000/mo pension at 60", "CONTRIBUTORY_PENSION", true, "Deferred contributory pension after age 60"));
        m.put("kisan-credit-card", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 9000L, 300000L, 3.0, "4% interest crop credit", null, true, "3% prompt-repayment interest subvention up to ₹3L"));
        m.put("balaram-odisha", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, "Credit up to ₹1.6L (JLG)", null, true, "Collateral-free agricultural credit"));
        m.put("atma-nirbhar-krishi-arunachal", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "45% farm capital subsidy", null, true, "Project-based back-ended subsidy"));
        m.put("an-islands-farmer-fisheries", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "50% fisheries/farm subsidy", null, true, "Capital equipment subsidy"));
        m.put("ladakh-greenhouse-subsidy", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "75% greenhouse subsidy", null, true, "Capital subsidy for winter cultivation"));
        m.put("lakshadweep-coconut-livelihood", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Subsidized inputs & fuel", null, true, "Coconut/fisheries input support"));

        // Students & Scholarships
        m.put("pm-vidyalaxmi", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 82500L, 1000000L, 3.0, "3% interest subvention (loan up to ₹10L)", null, true, "3% interest subvention during moratorium on up to ₹10L loan (excludes full-tuition fee waivers)"));
        m.put("bihar-student-credit-card", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 66000L, 400000L, 6.0, "Education loan up to ₹4L (4%)", null, true, "Concessional 4% higher-education loan saving ~6% p.a. vs market rates"));
        m.put("pm-yasasvi-obc-ebc-dnt", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹4k–₹1.25L/yr scholarship", "POST_MATRIC_SCHOLARSHIP", true, "OBC/EBC/DNT pre/post-matric scholarship"));
        m.put("nsp-minority-post-matric", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 10000L, 0L, 0L, "₹3k–₹20k/yr scholarship", "POST_MATRIC_SCHOLARSHIP", true, "Fee + maintenance allowance"));
        m.put("pmss-ex-servicemen-scholarship", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 30000L, 0L, 0L, "₹30,000–₹36,000/yr", null, false, "Annual scholarship for ESM wards/widows"));
        m.put("nsp-post-matric-sc", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "~₹12,000/yr + full tuition", "POST_MATRIC_SCHOLARSHIP", true, "Indicative academic allowance + tuition waiver"));
        m.put("nsp-post-matric-st", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "~₹12,000/yr + tuition", "POST_MATRIC_SCHOLARSHIP", true, "Indicative stipend + compulsory fee waiver"));
        m.put("nsp-obc-pre-post-matric", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 20000L, 0L, 0L, "Up to ₹20,000/yr", "POST_MATRIC_SCHOLARSHIP", true, "Indicative allowance + tuition reimbursement"));
        m.put("gopabandhu-sikhya-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹9,000–₹15,000/yr", "POST_MATRIC_SCHOLARSHIP", true, "State college/university scholarship"));
        m.put("krushi-vidya-nidhi-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 24000L, 0L, 0L, "~₹24,000/yr + full course fee", "POST_MATRIC_SCHOLARSHIP", true, "Fee + hostel/mess support for farmers' children"));
        m.put("kamarajar-financial-assistance-puducherry", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 40000L, 0L, 0L, "Up to ₹40,000/yr", "POST_MATRIC_SCHOLARSHIP", true, "CENTAC degree/professional tuition support"));
        m.put("dnhdd-saraswati-sadhana", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 6000L, 0L, 0L, "~₹6,000/yr stipend + bicycle", null, true, "Bicycle, books, and stipend estimate"));
        m.put("namo-lakshmi-gujarat", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12500L, 0L, 0L, "Up to ₹50,000 over Cl. 9–12", null, true, "Indicative ₹10k–₹15k/yr milestone support"));
        m.put("yuva-nidhi-karnataka", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 36000L, 0L, 0L, "₹36,000/yr (₹3,000/mo Grad)", null, true, "₹3,000/mo graduates (₹1,500/mo diploma) up to 24 mos"));

        // Women & Child Welfare
        m.put("subhadra-yojana-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 10000L, 0L, 0L, "₹10,000/yr", null, false, "Two installments of ₹5,000/yr for 5 years"));
        m.put("ladki-bahin-maharashtra", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 18000L, 0L, 0L, "₹18,000/yr (₹1,500/mo)", null, false, "Monthly DBT of ₹1,500"));
        m.put("ladli-behna-mp", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 15000L, 0L, 0L, "₹15,000/yr (₹1,250/mo)", null, false, "Monthly DBT of ₹1,250"));
        m.put("mahtari-vandana-cg", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr (₹1,000/mo)", null, false, "Monthly DBT of ₹1,000"));
        m.put("orunodoi-assam", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 15000L, 0L, 0L, "₹15,000/yr (₹1,250/mo)", null, false, "Monthly nutrition/household DBT"));
        m.put("griha-aadhar-goa", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 18000L, 0L, 0L, "₹18,000/yr (₹1,500/mo)", null, false, "Monthly support for homemakers"));
        m.put("lado-lakshmi-haryana", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 25200L, 0L, 0L, "₹25,200/yr (₹2,100/mo)", null, false, "Monthly DBT of ₹2,100"));
        m.put("pyari-behna-himachal", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 18000L, 0L, 0L, "₹18,000/yr (₹1,500/mo)", null, false, "Monthly honorarium of ₹1,500"));
        m.put("maiya-samman-jharkhand", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 30000L, 0L, 0L, "₹30,000/yr (₹2,500/mo)", null, false, "Monthly DBT of ₹2,500"));
        m.put("gruha-lakshmi-karnataka", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 24000L, 0L, 0L, "₹24,000/yr (₹2,000/mo)", null, false, "Monthly DBT of ₹2,000"));
        m.put("kalaignar-magalir-urimai-tn", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr (₹1,000/mo)", null, false, "Monthly honorarium of ₹1,000"));
        m.put("lakshmir-bhandar-wb", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000–₹14,400/yr", null, true, "₹1,000/mo General/OBC, ₹1,200/mo SC/ST"));
        m.put("aama-yojana-sikkim", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 20000L, 0L, 0L, "₹20,000/yr", null, false, "Annual grant to non-working mothers"));
        m.put("mahila-samridhi-delhi", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 30000L, 0L, 0L, "₹30,000/yr (₹2,500/mo)", null, false, "Monthly DBT of ₹2,500"));
        m.put("ladli-beti-jk", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr RD deposit", null, false, "₹1,000/mo recurring deposit (~₹6.5L at 21)"));
        m.put("madhubabu-widow-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr (₹1,000/mo)", "SOCIAL_SECURITY_PENSION", false, "Widow social security pension (₹1,200/mo at 80+)"));
        m.put("lakhpati-didi", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, "Credit up to ₹5L (SHG)", null, true, "SHG revolving fund + enterprise credit"));
        m.put("pmuy-ujjwala", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 3600L, 0L, 0L, "~₹3,600/yr LPG subsidy", null, true, "Up to 12 cylinders × ₹300 subsidy + free connection"));
        m.put("pmmvy", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 5000L, 0L, "₹5,000 maternity grant", "MATERNITY_CASH_GRANT", false, "Conditional maternity cash incentive (₹6,000 for 2nd girl child)"));
        m.put("mamata-odisha", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 10000L, 0L, "₹10,000 maternity grant", "MATERNITY_CASH_GRANT", false, "Conditional maternity transfer in Odisha"));
        m.put("ashirwad-shagun-punjab", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 51000L, 0L, "₹51,000 marriage grant", null, false, "One-time daughter marriage grant"));
        m.put("kanya-sumangala-up", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 25000L, 0L, "₹25,000 milestone grant", null, false, "Cumulative 6-stage girl education grant"));
        m.put("gaura-devi-uttarakhand", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 51000L, 0L, "₹51,000 (+₹11k birth) grant", null, false, "Milestone birth & Class 12 grant"));

        // Senior Citizens
        m.put("ignoa-pension", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 6000L, 0L, 0L, "~₹6,000/yr (Central + top-up)", "SOCIAL_SECURITY_PENSION", true, "NSAP central old-age pension"));
        m.put("madhu-babu-old-age-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr (₹1,000/mo)", "SOCIAL_SECURITY_PENSION", false, "Odisha old-age pension (₹1,200/mo at 80+)"));
        m.put("chandigarh-senior-pension", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 12000L, 0L, 0L, "₹12,000/yr (₹1,000/mo)", "SOCIAL_SECURITY_PENSION", false, "Chandigarh senior citizen pension"));
        m.put("atal-pension-yojana", new SchemeBenefitMeta(BenefitType.DEFERRED_PENSION, 0L, 0L, 0L, "₹1k–₹5k/mo pension at 60", "CONTRIBUTORY_PENSION", true, "Deferred contributory pension after age 60"));
        m.put("rashtriya-vayoshri", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Free assistive devices", null, true, "Hearing aids, spectacles, wheelchairs"));
        m.put("baristha-tirtha-odisha", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Sponsored pilgrimage", null, true, "State rail pilgrimage travel & accommodation"));
        m.put("scss-senior", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "8.2% p.a. guaranteed savings", null, true, "Sovereign deposit up to ₹30L + Sec 80C"));

        // Health
        m.put("ayushman-bharat-pmjay", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/yr health cover", "HEALTH_HOSPITALIZATION_COVER", false, "Cashless secondary/tertiary hospitalization"));
        m.put("gbsky-odisha", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5L/yr cover (₹10L women)", "HEALTH_HOSPITALIZATION_COVER", false, "Converged Odisha family hospitalization cover"));
        m.put("karunya-arogya-kerala", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/yr health cover", "HEALTH_HOSPITALIZATION_COVER", false, "Cashless Kerala hospitalization cover"));
        m.put("cmht-manipur", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/yr health cover", "HEALTH_HOSPITALIZATION_COVER", false, "Cashless Manipur hospitalization cover"));
        m.put("cmhis-nagaland", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/yr health cover", "HEALTH_HOSPITALIZATION_COVER", false, "Cashless Nagaland inpatient cover"));
        m.put("cm-jan-arogya-tripura", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/yr health cover", "HEALTH_HOSPITALIZATION_COVER", false, "Universal Tripura hospitalization cover"));
        m.put("janani-suraksha-yojana", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 1400L, 0L, "₹1,400 institutional delivery", null, true, "₹1,400 rural / ₹1,000 urban institutional delivery grant"));
        m.put("adip-disability-health", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Free PwD assistive devices", null, true, "Tricycles, hearing aids, prosthetics"));
        m.put("niramaya-odisha", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Free govt medicines & tests", null, true, "Free public health diagnostics & medicines"));

        // Housing & Clean Energy
        m.put("pmay-gramin", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 120000L, 0L, "₹1.20L housing grant", "HOUSING_CAPITAL_GRANT", false, "₹1.20L plain / ₹1.30L hilly grant + MGNREGS"));
        m.put("pmay-urban", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 250000L, 0L, "Up to ₹2.50L grant", "HOUSING_CAPITAL_GRANT", true, "Up to ₹2.50L BLC / ISS subsidy"));
        m.put("antyodaya-gruha-odisha", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 120000L, 0L, "₹1.20L grant (+₹20k bonus)", "HOUSING_CAPITAL_GRANT", false, "Rural Odisha pucca housing grant"));
        m.put("basundhara-odisha", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Homestead land patta", null, true, "4–10 decimals free homestead land RoR"));
        m.put("pm-surya-ghar", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 78000L, 0L, "Up to ₹78,000 solar subsidy", null, true, "Rooftop solar subsidy up to 3 kW"));

        // Business, MSME & Workers
        m.put("pm-mudra", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, "Business loan up to ₹20L", "ENTERPRISE_CREDIT_OVERLAP", true, "Collateral-free Shishu/Kishore/Tarun+ credit"));
        m.put("pm-vishwakarma", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 15000L, 0L, "₹15,000 toolkit + ₹500/day", "ENTERPRISE_CREDIT_OVERLAP", true, "Toolkit e-voucher + training stipend + credit"));
        m.put("pm-svanidhi", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 3500L, 50000L, 7.0, "Vendor loan up to ₹50,000 (7% subsidy)", "ENTERPRISE_CREDIT_OVERLAP", true, "Working capital with 7% interest subsidy"));
        m.put("pmegp", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 0L, 2000000L, 0.0, "15%–35% enterprise margin subsidy", "ENTERPRISE_CREDIT_OVERLAP", true, "Project-based margin money subsidy (loan capital excluded from cash)"));
        m.put("swayam-odisha", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 15000L, 100000L, 10.0, "0% interest loan up to ₹1L", "ENTERPRISE_CREDIT_OVERLAP", true, "Interest-free 4-year youth enterprise loan"));
        m.put("bana-kaih-mizoram", new SchemeBenefitMeta(BenefitType.CREDIT_SUPPORT, 0L, 0L, 0L, 0L, 5000000L, 4.0, "Subsidized loan up to ₹50L", "ENTERPRISE_CREDIT_OVERLAP", true, "Interest-free / subsidized livelihood loan"));
        m.put("pm-shram-yogi-maandhan", new SchemeBenefitMeta(BenefitType.DEFERRED_PENSION, 0L, 0L, 0L, "₹3,000/mo pension at 60", "CONTRIBUTORY_PENSION", true, "Deferred contributory worker pension at age 60"));
        m.put("pmjay-vaya-vandana-70plus", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 500000L, "₹5,00,000/family/yr cover (70+)", "HEALTH_HOSPITALIZATION_COVER", false, "Universal PM-JAY 70+ family cover"));
        m.put("ignwp-widow-pension", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 3600L, 0L, 0L, "₹3,600/yr (₹300/mo Central)", "SOCIAL_SECURITY_PENSION", false, "Central NSAP BPL widow pension (often topped up by states)"));
        m.put("igndp-disability-pension", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 3600L, 0L, 0L, "₹3,600/yr (₹300/mo Central)", "SOCIAL_SECURITY_PENSION", false, "Central NSAP BPL disability pension"));
        m.put("pm-sym-shram-yogi", new SchemeBenefitMeta(BenefitType.DEFERRED_PENSION, 0L, 0L, 0L, "₹3,000/mo pension at 60", "CONTRIBUTORY_PENSION", true, "Deferred contributory worker pension after age 60"));
        m.put("esic-bocw-unorganised-welfare", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 0L, 0L, 200000L, "₹2,00,000 accident cover + BOCW", null, true, "Accidental insurance + state BOCW benefits"));
        m.put("pmkvy-4-skilling", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Free NSQF skill certification", null, true, "100% free industry training & placement support"));
        m.put("naps-apprenticeship-stipend", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 18000L, 0L, 0L, "₹18,000/yr govt DBT stipend share", null, true, "₹1,500/mo central DBT share alongside employer stipend"));
        m.put("smile-transgender-welfare", new SchemeBenefitMeta(BenefitType.INSURANCE_COVER, 12000L, 0L, 500000L, "₹5L TG Plus cover + ₹1k/mo skill stipend", null, true, "PM-JAY TG Plus health cover + skilling & shelter"));
        m.put("pmsby", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "₹2L accidental insurance (₹20/yr)", null, false, "Accidental death/disability insurance cover (not hospitalization cash)"));
        m.put("pmjjby", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "₹2L term life cover (₹436/yr)", null, false, "Annual term life insurance cover"));
        m.put("nfsa-onorc", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "Free 5kg–35kg/mo foodgrains (ONORC)", null, false, "Subsidized/free monthly foodgrains via ration card"));
        m.put("kalia-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 4000L, 0L, 0L, "₹4,000/yr Odisha KALIA support", "FARMER_PM_KISAN_COMBINED", true, "Odisha farmer assistance converged with CM-KISAN Odisha"));
        m.put("shree-anna-abhiyan-odisha", new SchemeBenefitMeta(BenefitType.ANNUAL_CASH, 5300L, 0L, 0L, "~₹5,300/yr/ha millet incentive", null, true, "₹26,500/ha over 5 years + MSP procurement bonus"));
        m.put("mukhyamantri-bus-seva-odisha", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "50% Odisha bus fare concession", null, false, "State concessional transit across Gram Panchayat to district routes"));
        m.put("aahaar-yojana-odisha", new SchemeBenefitMeta(BenefitType.IN_KIND, 0L, 0L, 0L, "₹5 subsidized urban hot meal", null, false, "Daily ₹5 subsidized cooked meal at Odisha urban centres"));
        m.put("nirman-shramik-pucca-ghar-odisha", new SchemeBenefitMeta(BenefitType.LUMP_SUM_GRANT, 0L, 120000L, 0L, "₹1.20L–₹1.30L worker housing grant", "HOUSING_CAPITAL_GRANT", false, "Odisha BOCW registered construction worker pucca house grant"));

        return Map.copyOf(m);
    }
}
