package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.controller.WorkoutApi;
import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.SubmitRpeRequest;
import com.example.smarttrainingservice.dto.TrainingProgramResponse;
import com.example.smarttrainingservice.dto.WorkoutCompletionResponse;
import com.example.smarttrainingservice.dto.WorkoutDetailsResponse;
import com.example.smarttrainingservice.dto.WorkoutHistoryResponse;
import com.example.smarttrainingservice.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api")
public class WorkoutController implements WorkoutApi {

    private final WorkoutService workoutService;

    @PostMapping("/workouts/{workoutId}/start")
    @Override
    public ResponseEntity<Void> startWorkout(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID workoutId) {
        workoutService.startWorkout(userId, workoutId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/workouts/{workoutId}/complete")
    @Override
    public WorkoutCompletionResponse completeWorkout(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID workoutId) {
        return workoutService.completeWorkout(userId, workoutId);
    }

    @GetMapping("/workouts/history")
    @Override
    public List<WorkoutHistoryResponse> getWorkoutHistory(
            @RequestHeader("X-User-Id") UUID userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return workoutService.getWorkoutHistory(userId, page, size);
    }

    @PatchMapping("/workout-sets/{setId}")
    @Override
    public ResponseEntity<Void> completeSet(@PathVariable UUID setId, @RequestBody CompleteWorkoutSetRequest request, @RequestHeader("X-User-Id") UUID userId) {
        workoutService.completeSet(userId, setId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/workout-exercises/{exerciseId}/rpe")
    @Override
    public ResponseEntity<Void> submitRpe(@PathVariable UUID exerciseId, @RequestBody SubmitRpeRequest request, @RequestHeader("X-User-Id") UUID userId) {
        workoutService.submitCheckpointRpe(userId, exerciseId, request.rpe());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/training-cycles/{cycleId}/workouts")
    @Override
    public TrainingProgramResponse getTrainingProgram(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID cycleId) {
        return workoutService.getTrainingProgram(userId, cycleId);
    }


    @GetMapping("/workouts/{workoutId}")
    @Override
    public WorkoutDetailsResponse getWorkoutDetails(@RequestHeader("X-User-Id") UUID userId, @PathVariable UUID workoutId) {
        return workoutService.getWorkoutDetails(userId, workoutId);
    }

}
