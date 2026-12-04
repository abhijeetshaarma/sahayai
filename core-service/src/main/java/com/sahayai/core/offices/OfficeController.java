package com.sahayai.core.offices;

import com.sahayai.core.offices.OfficeService.OfficeDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/offices")
public class OfficeController {

    private final OfficeService officeService;

    public OfficeController(OfficeService officeService) {
        this.officeService = officeService;
    }

    @GetMapping
    public List<OfficeDto> listOffices(
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String state,
            @RequestParam(name = "office_type", required = false) String officeType,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng
    ) {
        return officeService.searchOffices(district, state, officeType, category, lat, lng);
    }
}
