package com.sahayai.core.offices;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OfficeServiceTest {

    @Mock
    private OfficeLocationRepository repository;

    @Test
    void sortsNearestOfficesFirstUsingHaversineDistance() {
        OfficeLocation bbsr = OfficeLocation.builder()
                .id(UUID.randomUUID())
                .name("Bhubaneswar CSC")
                .officeType("CSC")
                .state("Odisha")
                .district("Khordha")
                .address("Saheed Nagar")
                .latitude(20.2899)
                .longitude(85.8445)
                .schemeCategories(List.of("farmer", "women"))
                .build();

        OfficeLocation sambalpur = OfficeLocation.builder()
                .id(UUID.randomUUID())
                .name("Sambalpur Block Office")
                .officeType("BLOCK_OFFICE")
                .state("Odisha")
                .district("Sambalpur")
                .address("Khetrajpur")
                .latitude(21.4669)
                .longitude(83.9812)
                .schemeCategories(List.of("farmer"))
                .build();

        when(repository.findAll()).thenReturn(List.of(sambalpur, bbsr));

        OfficeService service = new OfficeService(repository);
        // Query near Bhubaneswar
        var sorted = service.searchOffices(null, "Odisha", null, "farmer", 20.29, 85.84);
        assertThat(sorted).hasSize(2);
        assertThat(sorted.getFirst().name()).isEqualTo("Bhubaneswar CSC");
        assertThat(sorted.getFirst().distanceKm()).isLessThan(2.0);
        assertThat(sorted.get(1).distanceKm()).isGreaterThan(150.0);
    }

    @Test
    void filtersByDistrictAndOfficeType() {
        OfficeLocation puri = OfficeLocation.builder()
                .id(UUID.randomUUID())
                .name("Puri Collectorate")
                .officeType("DISTRICT_COLLECTORATE")
                .state("Odisha")
                .district("Puri")
                .address("Station Road")
                .latitude(19.8077)
                .longitude(85.8315)
                .schemeCategories(List.of("housing"))
                .build();

        when(repository.findAll()).thenReturn(List.of(puri));
        OfficeService service = new OfficeService(repository);

        assertThat(service.searchOffices("Puri", "Odisha", "DISTRICT_COLLECTORATE", null, null, null)).hasSize(1);
        assertThat(service.searchOffices("Cuttack", "Odisha", null, null, null, null)).isEmpty();
    }
}
