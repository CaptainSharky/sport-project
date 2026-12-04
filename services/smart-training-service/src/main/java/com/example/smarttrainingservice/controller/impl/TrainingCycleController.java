package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.controller.TrainingCycleApi;
import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.service.TrainingCycleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/training-cycles")
public class TrainingCycleController implements TrainingCycleApi{

    private final TrainingCycleService trainingCycleService;

    @PostMapping
    @Override
    public ResponseEntity<CreateTrainingCycleResponse> createCycle(@RequestHeader("X-User-Id") UUID userId, @RequestBody CreateTrainingCycleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(trainingCycleService.createCycle(userId, request));
    }


    @PatchMapping("/{cycleId}/complete")
    @Override
    public ResponseEntity<Void> completeCycle(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID cycleId) {
        trainingCycleService.completeCycle(userId, cycleId);
        return ResponseEntity.noContent().build();
    }


    @GetMapping("/active")
    @Override
    public ResponseEntity<CreateTrainingCycleResponse> getActiveCycle(@RequestHeader("X-User-Id") UUID userId) {
        return trainingCycleService.getActiveCycle(userId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }


}
