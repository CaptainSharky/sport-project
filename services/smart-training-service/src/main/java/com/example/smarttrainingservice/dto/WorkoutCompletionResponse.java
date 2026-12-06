package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.WorkoutStatus;

import java.util.UUID;

public record WorkoutCompletionResponse(UUID workoutId, UUID cycleId, WorkoutStatus status, boolean cycleCompleted) {
}
