package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;

public record RoundingSettingRequest(
        Long exerciseId,
        BigDecimal roundingStep
) {
}
