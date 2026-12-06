package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutStatus;

import java.time.Instant;
import java.util.UUID;

public record WorkoutHistoryResponse(
        UUID workoutId, UUID cycleId, Integer cycleNumber, Integer weekNumber, Integer dayNumber,
        WorkoutStatus status, long exerciseCount, Instant completedAt
) {
}
