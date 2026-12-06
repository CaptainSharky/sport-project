package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.dto.StrengthStartResponse;
import com.example.smarttrainingservice.dto.TrainingCycleResultsResponse;

import java.util.List;

import java.util.Optional;
import java.util.UUID;

public interface TrainingCycleService {

    CreateTrainingCycleResponse createCycle(UUID userId, CreateTrainingCycleRequest request);

    List<StrengthStartResponse> getStrengthStarts(UUID userId, UUID cycleId);

    TrainingCycleResultsResponse getResults(UUID userId, UUID cycleId);

    void completeCycle(UUID userId, UUID cycleId);

    Optional<CreateTrainingCycleResponse> getActiveCycle(UUID userId);
}
