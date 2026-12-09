package com.sahayai.core.scheme;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Entity
@Table(name = "schemes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Scheme {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String slug;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private Map<String, String> name = new LinkedHashMap<>();

    @Column(nullable = false)
    private String category;

    @Column(nullable = false)
    private String level;

    private String state;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private Map<String, String> benefits = new LinkedHashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "documents_required", columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private List<String> documentsRequired = new ArrayList<>();

    private LocalDate deadline;

    @Column(name = "apply_url")
    private String applyUrl;

    @Column(name = "source_url")
    private String sourceUrl;

    @Column(name = "last_verified", nullable = false)
    @Builder.Default
    private LocalDate lastVerified = LocalDate.of(2026, 12, 1);

    @Column(name = "source_circular")
    private String sourceCircular;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
