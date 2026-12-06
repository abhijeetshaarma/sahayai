package com.sahayai.core.registry;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ReferenceDataController {

    @GetMapping("/languages")
    public List<LanguageRegistry.LanguageInfo> listLanguages() {
        return LanguageRegistry.ALL_LANGUAGES;
    }

    @GetMapping("/states")
    public List<IndiaStateRegistry.Jurisdiction> listStates() {
        return IndiaStateRegistry.ALL_JURISDICTIONS;
    }
}
