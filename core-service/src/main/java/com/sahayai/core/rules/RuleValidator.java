package com.sahayai.core.rules;

import com.sahayai.core.profile.ProfileFieldRegistry;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Map;

@Component
public class RuleValidator {

    private final RuleParser ruleParser;

    public RuleValidator(RuleParser ruleParser) {
        this.ruleParser = ruleParser;
    }

    public RuleNode parseAndValidate(Map<String, Object> ruleJson) {
        RuleNode node = ruleParser.parse(ruleJson);
        validateNode(node);
        return node;
    }

    private void validateNode(RuleNode node) {
        if (node instanceof AllNode allNode) {
            allNode.getChildren().forEach(this::validateNode);
        } else if (node instanceof AnyNode anyNode) {
            anyNode.getChildren().forEach(this::validateNode);
        } else if (node instanceof NotNode notNode) {
            validateNode(notNode.getChild());
        } else if (node instanceof ConditionNode cond) {
            if (!ProfileFieldRegistry.ALLOWED_FIELDS.contains(cond.getField())) {
                throw new IllegalArgumentException(
                        "Unknown rule field '" + cond.getField() + "'. Allowed fields: " + ProfileFieldRegistry.ORDERED_FIELDS
                );
            }
            if (!ConditionNode.SUPPORTED_OPERATORS.contains(cond.getOp())) {
                throw new IllegalArgumentException(
                        "Unsupported rule operator '" + cond.getOp() + "'. Supported operators: " + ConditionNode.SUPPORTED_OPERATORS
                );
            }
            if (("in".equals(cond.getOp()) || "not_in".equals(cond.getOp())) && !(cond.getExpected() instanceof Collection<?>)) {
                throw new IllegalArgumentException("Operator '" + cond.getOp() + "' requires a list value for field '" + cond.getField() + "'");
            }
            if ("between".equals(cond.getOp()) && (!(cond.getExpected() instanceof List<?> l) || l.size() != 2)) {
                throw new IllegalArgumentException("Operator 'between' requires a 2-element [min, max] list for field '" + cond.getField() + "'");
            }
            if (!"exists".equals(cond.getOp()) && cond.getExpected() == null) {
                throw new IllegalArgumentException("Operator '" + cond.getOp() + "' requires a non-null 'value' for field '" + cond.getField() + "'");
            }
        }
    }
}
