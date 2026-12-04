package com.sahayai.core.offices;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class OfficeService {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private final OfficeLocationRepository repository;

    public OfficeService(OfficeLocationRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<OfficeDto> searchOffices(
            String district,
            String state,
            String officeType,
            String category,
            Double lat,
            Double lng
    ) {
        String dFilter = normalize(district);
        String sFilter = normalize(state);
        String tFilter = normalize(officeType);
        String cFilter = normalize(category);

        var stream = repository.findAll().stream()
                .filter(o -> dFilter == null || o.getDistrict().toLowerCase(Locale.ROOT).contains(dFilter))
                .filter(o -> sFilter == null || o.getState().toLowerCase(Locale.ROOT).equals(sFilter))
                .filter(o -> tFilter == null || o.getOfficeType().toLowerCase(Locale.ROOT).equals(tFilter))
                .filter(o -> cFilter == null || (o.getSchemeCategories() != null
                        && o.getSchemeCategories().stream().anyMatch(c -> c.toLowerCase(Locale.ROOT).equals(cFilter))))
                .map(o -> {
                    Double dist = (lat != null && lng != null)
                            ? round2(haversineKm(lat, lng, o.getLatitude(), o.getLongitude()))
                            : null;
                    return new OfficeDto(
                            o.getId(),
                            o.getName(),
                            o.getOfficeType(),
                            o.getState(),
                            o.getDistrict(),
                            o.getAddress(),
                            o.getLatitude(),
                            o.getLongitude(),
                            o.getPhone(),
                            o.getHours(),
                            o.getSchemeCategories(),
                            dist
                    );
                });

        if (lat != null && lng != null) {
            return stream.sorted(Comparator.comparing(OfficeDto::distanceKm, Comparator.nullsLast(Double::compareTo)))
                    .toList();
        }
        return stream.sorted(Comparator.comparing(OfficeDto::district).thenComparing(OfficeDto::name)).toList();
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static String normalize(String s) {
        return (s == null || s.isBlank()) ? null : s.trim().toLowerCase(Locale.ROOT);
    }

    public record OfficeDto(
            UUID id,
            String name,
            String officeType,
            String state,
            String district,
            String address,
            double latitude,
            double longitude,
            String phone,
            String hours,
            List<String> schemeCategories,
            Double distanceKm
    ) {
    }
}
