package com.sahayai.core.scheme;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SchemeRepository extends JpaRepository<Scheme, UUID>, JpaSpecificationExecutor<Scheme> {

    Optional<Scheme> findBySlug(String slug);

    List<Scheme> findByActiveTrueOrderBySlugAsc();
}
