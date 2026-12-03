package com.sahayai.core.scheme;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SchemeRepository extends JpaRepository<Scheme, UUID> {

    Optional<Scheme> findBySlug(String slug);

    List<Scheme> findByActiveTrueOrderBySlugAsc();

    @Query("""
            SELECT s FROM Scheme s
            WHERE s.active = true
              AND (:category IS NULL OR LOWER(s.category) = LOWER(:category))
              AND (:level IS NULL OR UPPER(s.level) = UPPER(:level))
              AND (:state IS NULL OR LOWER(COALESCE(s.state, '')) = LOWER(:state) OR UPPER(s.level) = 'CENTRAL')
            """)
    Page<Scheme> findFiltered(
            @Param("category") String category,
            @Param("level") String level,
            @Param("state") String state,
            Pageable pageable
    );
}
