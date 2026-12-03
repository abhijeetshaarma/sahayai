package com.sahayai.core.rules;

import com.sahayai.core.profile.ProfileFieldRegistry;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class NextQuestionSelector {

    public Optional<NextQuestion> selectNextQuestion(List<EvaluationResult> results) {
        if (results == null || results.isEmpty()) {
            return Optional.empty();
        }
        Map<String, Integer> fieldCounts = new HashMap<>();
        for (EvaluationResult r : results) {
            if (r.status() != EligibilityStatus.NEED_INFO || r.missingFields() == null) {
                continue;
            }
            Set<String> uniqueForScheme = new LinkedHashSet<>(r.missingFields());
            for (String field : uniqueForScheme) {
                fieldCounts.merge(field, 1, Integer::sum);
            }
        }
        if (fieldCounts.isEmpty()) {
            return Optional.empty();
        }

        return fieldCounts.entrySet().stream()
                .min(Comparator
                        .<Map.Entry<String, Integer>>comparingInt(e -> -e.getValue())
                        .thenComparingInt(e -> ProfileFieldRegistry.priorityOf(e.getKey())))
                .map(e -> new NextQuestion(e.getKey(), e.getValue()));
    }

    public record NextQuestion(String field, int schemesUnlocked) {
    }
}
