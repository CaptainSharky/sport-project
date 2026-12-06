package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record TrainingCycleResultsResponse(UUID cycleId, List<ExerciseResult> exercises) {
    public record ExerciseResult(
            Long exerciseId, String exerciseName, BigDecimal previousWeight, Integer previousReps,
            BigDecimal recommendedWeight, Integer recommendedReps
    ) {
    }
}
