package com.sahayai.core.rules;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RuleValidatorTest {

    private final RuleValidator validator = new RuleValidator(new RuleParser());

    @Test
    void acceptsValidNestedRule() {
        var rule = Map.<String, Object>of("all", List.of(
                Map.of("field", "occupation", "op", "eq", "value", "farmer"),
                Map.of("field", "land_acres", "op", "lte", "value", 5)
        ));
        assertThatNoException().isThrownBy(() -> validator.parseAndValidate(rule));
    }

    @Test
    void rejectsUnknownFieldWithClearMessage() {
        var rule = Map.<String, Object>of("field", "favorite_color", "op", "eq", "value", "blue");
        assertThatThrownBy(() -> validator.parseAndValidate(rule))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unknown rule field")
                .hasMessageContaining("favorite_color");
    }

    @Test
    void rejectsUnknownOperatorWithClearMessage() {
        var rule = Map.<String, Object>of("field", "land_acres", "op", "1t", "value", 5);
        assertThatThrownBy(() -> validator.parseAndValidate(rule))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unsupported rule operator")
                .hasMessageContaining("1t");
    }

    @Test
    void rejectsBetweenWithoutTwoBounds() {
        var rule = Map.<String, Object>of("field", "age", "op", "between", "value", List.of(18));
        assertThatThrownBy(() -> validator.parseAndValidate(rule))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("between");
    }

    @Test
    void rejectsInWithoutCollectionValue() {
        var rule = Map.<String, Object>of("field", "occupation", "op", "in", "value", "farmer");
        assertThatThrownBy(() -> validator.parseAndValidate(rule))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("list value");
    }
}
