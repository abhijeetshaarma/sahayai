package com.sahayai.core.scheme;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface SchemeRuleRepository extends JpaRepository<SchemeRule, UUID> {
}
