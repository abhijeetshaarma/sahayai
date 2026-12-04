package com.sahayai.core.offices;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OfficeLocationRepository extends JpaRepository<OfficeLocation, UUID> {
    Optional<OfficeLocation> findByNameAndDistrictAndOfficeType(String name, String district, String officeType);
}
