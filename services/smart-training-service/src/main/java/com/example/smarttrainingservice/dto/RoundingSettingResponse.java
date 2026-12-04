package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;

public record RoundingSettingResponse(
        Long exerciseId,
        BigDecimal roundingStep
) {
}
