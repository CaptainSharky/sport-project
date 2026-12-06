package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;

public record StrengthStartResponse(Long exerciseId, String exerciseName, BigDecimal weight, Integer repetitions) {
}
