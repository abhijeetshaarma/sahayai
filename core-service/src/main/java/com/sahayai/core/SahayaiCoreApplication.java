package com.sahayai.core;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class SahayaiCoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(SahayaiCoreApplication.class, args);
    }
}
