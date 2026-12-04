package com.example.smarttrainingservice.dto;

import com.example.smarttrainingservice.entity.util.CycleStatus;

import java.time.Instant;
import java.util.UUID;

public record CreateTrainingCycleResponse(
        UUID id,
        Integer cycleNumber,
        CycleStatus status,
        Instant startedAt,
        Instant completedAt
) {
}
