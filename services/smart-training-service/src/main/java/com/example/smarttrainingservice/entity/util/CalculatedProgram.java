package com.example.smarttrainingservice.entity.util;

import java.math.BigDecimal;
import java.util.List;

public record CalculatedProgram(
        List<WorkoutData> workouts
) {
    public record WorkoutData(
            int weekNumber,
            int dayNumber,
            List<ExerciseData> exercises
    ) {}

    public record ExerciseData(
            String exerciseName,
            int position,
            List<SetData> sets
    ) {}

    public record SetData(
            int blockNumber,
            int setNumber,
            BigDecimal weight,
            String weightText,
            Integer repetitions,
            String repetitionsText
    ) {}
}
