package com.example.smarttrainingservice.dto;

import java.util.List;
import java.util.UUID;

public record TrainingProgramResponse(
        UUID cycleId,
        List<WorkoutResponse> workouts
) {
}
