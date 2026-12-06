package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.dto.WorkoutCompletionResponse;
import com.example.smarttrainingservice.dto.WorkoutHistoryResponse;
import com.example.smarttrainingservice.dto.TrainingProgramResponse;
import com.example.smarttrainingservice.dto.WorkoutDetailsResponse;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface WorkoutService {

    void saveProgram(TrainingCycle cycle, CalculatedProgram program);

    void startWorkout(UUID userId, UUID workoutId);

    WorkoutCompletionResponse completeWorkout(UUID userId, UUID workoutId);

    List<WorkoutHistoryResponse> getWorkoutHistory(UUID userId, int page, int size);

    void updateStrengthStarts(UUID userId, UUID cycleId, List<StrengthStartRequest> requests);

    void completeSet(UUID userId, UUID workoutSetId, CompleteWorkoutSetRequest request);

    void submitCheckpointRpe(UUID userId, UUID workoutExerciseId, BigDecimal rpe);

    void updatePlannedSets(TrainingCycle cycle, WorkoutExercise checkpointExercise, CalculatedProgram program);

    TrainingProgramResponse getTrainingProgram(UUID userId, UUID cycleId);

    WorkoutDetailsResponse getWorkoutDetails(UUID userId, UUID workoutId);

    void changeRoundingSetting(UUID userId, Long exerciseId, BigDecimal roundingStep);
}
