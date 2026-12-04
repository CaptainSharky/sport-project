package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.UUID;

public interface TrainingCycleApi {
    ResponseEntity<CreateTrainingCycleResponse> createCycle(@RequestHeader("X-User-Id") UUID userId, @RequestBody CreateTrainingCycleRequest request);
    ResponseEntity<Void> completeCycle(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID cycleId);
    ResponseEntity<CreateTrainingCycleResponse> getActiveCycle(@RequestHeader("X-User-Id") UUID userId);

}
