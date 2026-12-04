package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutStatus;

import java.util.List;
import java.util.UUID;

public record WorkoutDetailsResponse(
        UUID id,
        Integer weekNumber,
        Integer dayNumber,
        WorkoutStatus status,
        List<WorkoutExerciseResponse> exercises
) {
}
