package com.sahayai.core.rules;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class NextQuestionSelectorTest {

    private final NextQuestionSelector selector = new NextQuestionSelector();

    private EvaluationResult needInfo(String slug, List<String> missing) {
        return new EvaluationResult(
                UUID.randomUUID(), slug, Map.of("en", slug), "farmer", "CENTRAL", null,
                Map.of(), List.of(), null, null, EligibilityStatus.NEED_INFO, missing, List.of()
        );
    }

    private EvaluationResult eligible(String slug) {
        return new EvaluationResult(
                UUID.randomUUID(), slug, Map.of("en", slug), "farmer", "CENTRAL", null,
                Map.of(), List.of(), null, null, EligibilityStatus.ELIGIBLE, List.of(), List.of()
        );
    }

    @Test
    void picksMostFrequentMissingFieldAcrossNeedInfoSchemes() {
        var results = List.of(
                needInfo("s1", List.of("annual_income", "age")),
                needInfo("s2", List.of("annual_income", "land_acres")),
                needInfo("s3", List.of("annual_income")),
                eligible("s4")
        );
        var next = selector.selectNextQuestion(results);
        assertThat(next).isPresent();
        assertThat(next.get().field()).isEqualTo("annual_income");
        assertThat(next.get().schemesUnlocked()).isEqualTo(3);
    }

    @Test
    void breaksTiesDeterministicallyByFieldPriority() {
        // occupation has higher priority than age; age has higher priority than annual_income
        var results = List.of(
                needInfo("s1", List.of("annual_income", "age")),
                needInfo("s2", List.of("annual_income", "age"))
        );
        var next = selector.selectNextQuestion(results);
        assertThat(next).isPresent();
        assertThat(next.get().field()).isEqualTo("age");
    }

    @Test
    void returnsEmptyWhenNoNeedInfoSchemesExist() {
        assertThat(selector.selectNextQuestion(List.of(eligible("s1")))).isEmpty();
    }
}
