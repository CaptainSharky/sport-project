package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.entity.TrainingCycle;

import java.util.Optional;
import java.util.UUID;

public interface TrainingCycleService {

    CreateTrainingCycleResponse createCycle(UUID userId, CreateTrainingCycleRequest request);

    void completeCycle(UUID userId, UUID cycleId);

    Optional<CreateTrainingCycleResponse> getActiveCycle(UUID userId);
}
