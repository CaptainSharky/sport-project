package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;

public record StrengthStartRequest(
        Long exerciseId,
        BigDecimal weight,
        Integer repetitions
) {
}
