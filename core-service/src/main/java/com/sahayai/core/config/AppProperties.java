package com.sahayai.core.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@Data
@ConfigurationProperties(prefix = "sahayai")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private String internalApiKey;
    private String aiServiceUrl;
    private Seed seed = new Seed();
    private AdminBootstrap adminBootstrap = new AdminBootstrap();
    private Cors cors = new Cors();
    private Smtp smtp = new Smtp();
    private Reminders reminders = new Reminders();
    private Messaging messaging = new Messaging();

    @Data
    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 1800000L;
        private long refreshExpirationMs = 604800000L;
    }

    @Data
    public static class Seed {
        private boolean enabled = true;
        private String path = "../data/schemes_seed.json";
        private String officesPath = "../data/offices_seed.json";
    }

    @Data
    public static class AdminBootstrap {
        private String email = "admin@sahayai.local";
        private String password = "AdminPass123!";
    }

    @Data
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:3000");
    }

    @Data
    public static class Smtp {
        private String host = "";
        private int port = 587;
        private String username = "";
        private String password = "";
        private String from = "noreply@sahayai.local";
    }

    @Data
    public static class Reminders {
        private long pollIntervalMs = 60000L;
    }

    @Data
    public static class Messaging {
        private String provider = "mock";
        private String verifyToken = "sahayai_dev_webhook_token";
    }
}
