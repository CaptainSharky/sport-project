package com.example.smarttrainingservice.config;

import java.util.List;
import lombok.SneakyThrows;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    @SneakyThrows
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http, @Value("${TRAINING_CORS_ALLOWED_ORIGIN:}") String configuredOrigin
    ) {
        String origin = configuredOrigin.trim();
        if (!origin.isEmpty()) {
            if (origin.contains("*") || origin.contains(",")) {
                throw new IllegalArgumentException("TRAINING_CORS_ALLOWED_ORIGIN must be a single origin");
            }
            CorsConfiguration cors = new CorsConfiguration();
            cors.setAllowedOrigins(List.of(origin));
            cors.setAllowedMethods(List.of("GET", "POST", "PATCH", "OPTIONS"));
            cors.setAllowedHeaders(List.of("X-User-Id", "Content-Type"));
            UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
            source.registerCorsConfiguration("/api/**", cors);
            http.cors(configurer -> configurer.configurationSource(source));
        }

        return http
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .build();
    }
}
