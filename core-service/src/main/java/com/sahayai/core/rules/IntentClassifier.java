package com.sahayai.core.rules;

import com.sahayai.core.scheme.Scheme;

import java.util.*;

public final class IntentClassifier {

    private static final Set<String> LOAN_ONLY_SLUGS = Set.of(
            "pm-vidyalaxmi",
            "bihar-student-credit-card",
            "kisan-credit-card",
            "balaram-odisha",
            "pm-mudra",
            "pm-svanidhi",
            "pmegp",
            "swayam-odisha",
            "bana-kaih-mizoram",
            "lakhpati-didi"
    );

    private IntentClassifier() {
    }

    public static Set<String> inferIntents(String query) {
        if (query == null || query.isBlank()) {
            return Set.of();
        }
        String low = query.toLowerCase(Locale.ROOT);
        Set<String> intents = new LinkedHashSet<>();

        if (containsAny(low, "scholarship", "scholarships", "fellowship", "tuition", "stipend", "post-matric", "post matric", "pre-matric", "छात्रवृत्ति", "ଛାତ୍ରବୃତ୍ତି", "உதவித்தொகை")) {
            intents.add("scholarship");
            intents.add("student");
        }
        if (containsAny(low, "student", "college", "university", "b.tech", "btech", "degree", "study", "school", "diploma", "छात्र", "छात्रा", "ଛାତ୍ର", "ଛାତ୍ରୀ", "மாணவர்", "విద్యార్థి")) {
            intents.add("student");
        }
        if (containsAny(low, "loan", "credit", "mudra", "interest", "vidyalaxmi", "collateral", "ऋण", "कर्ज", "ଋଣ")) {
            intents.add("loan");
        }
        if (containsAny(low, "farmer", "kisan", "crop", "agri", "acre", "land", "किसान", "कृषक", "ଚାଷୀ", "କୃଷକ", "விவசாயி", "రైతు")) {
            intents.add("farmer");
        }
        if (containsAny(low, "health", "hospital", "medical", "insurance", "pmjay", "ayushman", "स्वास्थ्य", "चिकित्सा", "ସ୍ୱାସ୍ଥ୍ୟ")) {
            intents.add("health");
        }
        if (containsAny(low, "pregnant", "pregnancy", "maternity", "lactating", "delivery", "mother", "गर्भवती", "मातृत्व", "ଗର୍ଭବତୀ")) {
            intents.add("pregnant");
            intents.add("women");
        }
        if (containsAny(low, "widow", "विधवा", "ବିଧବା")) {
            intents.add("widow");
            intents.add("women");
        }
        if (containsAny(low, "woman", "women", "female", "girl", "mahila", "lady", "महिला", "ମହିଳା", "பெண்", "మహిళ")) {
            intents.add("women");
        }
        if (containsAny(low, "house", "housing", "pucca", "awas", "pmay", "solar", "मकान", "आवास", "ଘର", "ଆବାସ")) {
            intents.add("housing");
        }
        if (containsAny(low, "senior", "pension", "old age", "elderly", "60+", "70+", "वरिष्ठ", "पेंशन", "ବରିଷ୍ଠ", "ପେନସନ୍")) {
            intents.add("senior_citizen");
        }
        if (containsAny(low, "disability", "disabled", "divyang", "handicapped", "udid", "दिव्यांग", "विकलांग", "ଦିବ୍ୟାଙ୍ଗ")) {
            intents.add("disability");
        }
        if (containsAny(low, "worker", "labour", "labor", "construction", "artisan", "craftsman", "vendor", "श्रमिक", "मजदूर", "ଶ୍ରମିକ")) {
            intents.add("worker");
        }
        if (containsAny(low, "skill", "training", "unemployed", "apprentice", "job", "rozgar", "कौशल", "बेरोजगार", "ଦକ୍ଷତା", "ବେକାର")) {
            intents.add("skilling");
        }
        if (containsAny(low, "business", "enterprise", "startup", "msme", "shop", "व्यवसाय", "ବ୍ୟବସାୟ")) {
            intents.add("business");
        }
        if (containsAny(low, "transgender", "third gender", "kinnar")) {
            intents.add("transgender");
        }
        if (containsAny(low, "ex-servicemen", "ex servicemen", "defence", "veteran", "sainik", "army")) {
            intents.add("ex_servicemen");
        }

        return Collections.unmodifiableSet(intents);
    }

    public static ScoreBreakdown score(
            Set<String> intents,
            Scheme scheme,
            EligibilityStatus status,
            int verifiedConds,
            int totalConds,
            int missingCount,
            long benefitValueInr
    ) {
        String cat = scheme.getCategory() != null ? scheme.getCategory().toLowerCase(Locale.ROOT) : "";
        String slug = scheme.getSlug() != null ? scheme.getSlug().toLowerCase(Locale.ROOT) : "";
        boolean isLoanOnly = LOAN_ONLY_SLUGS.contains(slug);

        int intentScore = 0;
        if (!intents.isEmpty()) {
            if (intents.contains("scholarship")) {
                if ("student".equals(cat) && !isLoanOnly) {
                    intentScore = 220;
                } else if ("ex_servicemen".equals(cat) && slug.contains("scholarship")) {
                    intentScore = 200;
                } else if ("student".equals(cat) && isLoanOnly) {
                    intentScore = intents.contains("loan") ? 190 : 75;
                } else if ("skilling".equals(cat)) {
                    intentScore = 80;
                }
            } else if (intents.contains("loan")) {
                if (isLoanOnly) {
                    intentScore = 220;
                } else if (intents.contains(cat)) {
                    intentScore = 150;
                }
            }

            if (intentScore == 0) {
                if (intents.contains(cat)) {
                    intentScore = 200;
                } else if (intents.contains("pregnant") && ("pmmvy".equals(slug) || "mamata-odisha".equals(slug) || "janani-suraksha-yojana".equals(slug))) {
                    intentScore = 230;
                } else if (intents.contains("widow") && slug.contains("widow")) {
                    intentScore = 220;
                } else if (intents.contains("disability") && (slug.contains("disability") || "adip-disability-health".equals(slug))) {
                    intentScore = 220;
                } else if (intents.contains("worker") && ("business".equals(cat) || "pm-vishwakarma".equals(slug) || "pm-sym-shram-yogi".equals(slug))) {
                    intentScore = 160;
                } else if (intents.contains("skilling") && ("student".equals(cat) || "business".equals(cat))) {
                    intentScore = 110;
                } else if (intents.contains("senior_citizen") && ("pmjay-vaya-vandana-70plus".equals(slug) || "ayushman-bharat-pmjay".equals(slug))) {
                    intentScore = 170;
                }
            }
        }

        double statusBase = switch (status) {
            case ELIGIBLE -> 500.0;
            case NEED_INFO -> 250.0;
            case NOT_ELIGIBLE -> 0.0;
        };

        double verifiedRatio = totalConds == 0 ? 1.0 : ((double) verifiedConds / totalConds);
        double ratioBonus = 120.0 * verifiedRatio;
        double missingPenalty = status == EligibilityStatus.NEED_INFO ? (18.0 * missingCount) : 0.0;
        double benefitBonus = Math.min(40.0, benefitValueInr / 5000.0);

        double rankingScore = statusBase + intentScore + ratioBonus - missingPenalty + benefitBonus;
        return new ScoreBreakdown(intentScore, Math.round(rankingScore * 100.0) / 100.0);
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) {
                return true;
            }
        }
        return false;
    }

    public record ScoreBreakdown(int intentScore, double rankingScore) {
    }
}
