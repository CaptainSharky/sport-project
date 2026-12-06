package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutStatus;

import java.util.UUID;

public record WorkoutResponse(
        UUID workoutId,
        Integer weekNumber,
        Integer dayNumber,
        WorkoutStatus status,
        long exerciseCount
) {
}
