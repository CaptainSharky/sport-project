package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;

import java.math.BigDecimal;
import java.util.UUID;

public record WorkoutSetResponse(
        UUID id,
        Integer blockNumber,
        Integer setNumber,
        BigDecimal plannedWeight,
        String plannedWeightText,
        Integer plannedReps,
        String plannedRepsText,
        BigDecimal actualWeight,
        Integer actualReps,
        WorkoutSetStatus status
) {
}
