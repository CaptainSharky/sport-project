package com.example.smarttrainingservice.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ExerciseProgressResponse(
        Long exerciseId, String exerciseName, BigDecimal firstWeight, BigDecimal lastWeight,
        BigDecimal weightIncrease, List<WeeklyResult> weeklyProgress, List<SetResult> history
) {
    public record WeeklyResult(Integer weekNumber, BigDecimal weight, Integer repetitions, BigDecimal rpe) {
    }

    public record SetResult(
            UUID workoutId, UUID cycleId, Integer weekNumber, Integer dayNumber, Integer setNumber,
            BigDecimal weight, Integer repetitions, BigDecimal rpe
    ) {
    }
}
