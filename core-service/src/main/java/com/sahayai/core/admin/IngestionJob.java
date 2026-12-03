package com.sahayai.core.admin;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ingestion_jobs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IngestionJob {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "scheme_id")
    private UUID schemeId;

    @Column(nullable = false)
    @Builder.Default
    private String status = "PENDING";

    @Column(name = "chunks_created")
    @Builder.Default
    private Integer chunksCreated = 0;

    private String error;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
