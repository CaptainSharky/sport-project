package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;

public record CompleteWorkoutSetRequest(
        BigDecimal actualWeight,
        Integer actualReps
) {
}
