package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.SubmitRpeRequest;
import com.example.smarttrainingservice.dto.TrainingProgramResponse;
import com.example.smarttrainingservice.dto.WorkoutCompletionResponse;
import com.example.smarttrainingservice.dto.WorkoutDetailsResponse;
import com.example.smarttrainingservice.dto.WorkoutHistoryResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.List;
import java.util.UUID;

public interface WorkoutApi {
    ResponseEntity<Void> startWorkout(UUID userId, UUID workoutId);

    WorkoutCompletionResponse completeWorkout(UUID userId, UUID workoutId);

    List<WorkoutHistoryResponse> getWorkoutHistory(UUID userId, int page, int size);


    ResponseEntity<Void> completeSet(@PathVariable UUID setId, @RequestBody CompleteWorkoutSetRequest request, @RequestHeader("X-User-Id") UUID userId);
    ResponseEntity<Void> submitRpe(@PathVariable UUID exerciseId, @RequestBody SubmitRpeRequest request, @RequestHeader("X-User-Id") UUID userId);
    TrainingProgramResponse getTrainingProgram(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID cycleId);
    WorkoutDetailsResponse getWorkoutDetails(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID workoutId);
}
