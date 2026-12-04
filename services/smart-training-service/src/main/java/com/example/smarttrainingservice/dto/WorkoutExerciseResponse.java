package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutExerciseStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record WorkoutExerciseResponse(
        UUID id,
        Long exerciseId,
        String exerciseName,
        Integer position,
        WorkoutExerciseStatus status,
        BigDecimal checkpointRpe,
        List<WorkoutSetResponse> sets
) {
}
