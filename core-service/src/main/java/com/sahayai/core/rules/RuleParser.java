package com.sahayai.core.rules;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class RuleParser {

    @SuppressWarnings("unchecked")
    public RuleNode parse(Map<String, Object> tree) {
        if (tree == null || tree.isEmpty()) {
            throw new IllegalArgumentException("Rule JSON cannot be null or empty");
        }
        if (tree.containsKey("all")) {
            Object raw = tree.get("all");
            if (!(raw instanceof List<?> list)) {
                throw new IllegalArgumentException("'all' must be an array of rule nodes");
            }
            List<RuleNode> children = new ArrayList<>();
            for (Object item : list) {
                if (!(item instanceof Map<?, ?> map)) {
                    throw new IllegalArgumentException("Each element in 'all' must be a rule object");
                }
                children.add(parse((Map<String, Object>) map));
            }
            return new AllNode(children);
        }
        if (tree.containsKey("any")) {
            Object raw = tree.get("any");
            if (!(raw instanceof List<?> list)) {
                throw new IllegalArgumentException("'any' must be an array of rule nodes");
            }
            List<RuleNode> children = new ArrayList<>();
            for (Object item : list) {
                if (!(item instanceof Map<?, ?> map)) {
                    throw new IllegalArgumentException("Each element in 'any' must be a rule object");
                }
                children.add(parse((Map<String, Object>) map));
            }
            return new AnyNode(children);
        }
        if (tree.containsKey("not")) {
            Object raw = tree.get("not");
            if (!(raw instanceof Map<?, ?> map)) {
                throw new IllegalArgumentException("'not' must contain a rule object");
            }
            return new NotNode(parse((Map<String, Object>) map));
        }

        Object fieldObj = tree.get("field");
        Object opObj = tree.get("op");
        if (fieldObj == null || opObj == null) {
            throw new IllegalArgumentException("Condition node must define 'field' and 'op'");
        }
        return new ConditionNode(fieldObj.toString(), opObj.toString(), tree.get("value"));
    }
}
