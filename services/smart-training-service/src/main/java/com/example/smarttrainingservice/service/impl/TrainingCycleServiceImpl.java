package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.dto.StrengthStartResponse;
import com.example.smarttrainingservice.dto.TrainingCycleResultsResponse;
import com.example.smarttrainingservice.dto.TrainingCycleResultsResponse.ExerciseResult;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import com.example.smarttrainingservice.exception.TrainingConflictException;
import com.example.smarttrainingservice.exception.TrainingNotFoundException;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.repository.WorkoutExerciseRepository;
import com.example.smarttrainingservice.repository.WorkoutRepository;
import com.example.smarttrainingservice.repository.WorkoutSetRepository;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.StrengthStartService;
import com.example.smarttrainingservice.service.TrainingCycleService;
import com.example.smarttrainingservice.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TrainingCycleServiceImpl implements TrainingCycleService {

    private static final Comparator<WorkoutSet> BY_REPS = Comparator.comparing(WorkoutSet::getActualReps);
    private static final Comparator<WorkoutSet> BY_WEIGHT_THEN_REPS = Comparator
            .comparing(WorkoutSet::getActualWeight, Comparator.nullsFirst(Comparator.naturalOrder()))
            .thenComparing(BY_REPS);

    private final TrainingCycleRepository trainingCycleRepository;
    private final WorkoutRepository workoutRepository;
    private final WorkoutExerciseRepository workoutExerciseRepository;
    private final WorkoutSetRepository workoutSetRepository;

    private final StrengthStartService strengthStartService;
    private final RoundingSettingService roundingSettingService;
    private final ExcelCalculationService excelCalculationService;
    private final WorkoutService workoutService;

    @Override
    @Transactional
    public CreateTrainingCycleResponse createCycle(UUID userId, CreateTrainingCycleRequest request) {

        if (request == null || request.strengthStartRequests() == null || request.strengthStartRequests().isEmpty()) {
            throw new IllegalArgumentException("Необходимо указать стартовые силовые показатели");
        }

        trainingCycleRepository.lockUser(userId);
        if (trainingCycleRepository.existsByUserIdAndStatus(userId, CycleStatus.ACTIVE)) {
            throw new TrainingConflictException("У пользователя уже есть активный тренировочный цикл");
        }

        TrainingCycle cycle = TrainingCycle.builder()
                .userId(userId)
                .cycleNumber(getNextCycleNumber(userId))
                .status(CycleStatus.ACTIVE)
                .startedAt(Instant.now())
                .build();

        cycle = trainingCycleRepository.save(cycle);

        List<StrengthStart> strengthStarts = strengthStartService.saveStrengthStarts(cycle, request.strengthStartRequests());

        List<RoundingSetting> roundingSettings = roundingSettingService.getUserSettings(userId);

        CalculatedProgram program = excelCalculationService.calculateProgram(strengthStarts, roundingSettings, Map.of());

        workoutService.saveProgram(cycle, program);

        return new CreateTrainingCycleResponse(
                cycle.getId(),
                cycle.getCycleNumber(),
                cycle.getStatus(),
                cycle.getStartedAt(),
                cycle.getCompletedAt()
        );
    }


    @Override
    @Transactional
    public void completeCycle(UUID userId, UUID cycleId) {
        trainingCycleRepository.lockUser(userId);
        TrainingCycle cycle = getOwnedCycle(userId, cycleId);
        if (cycle.getStatus() == CycleStatus.COMPLETED) {
            return;
        }
        cycle.requireActive();

        long completed = workoutRepository.countByTrainingCycleIdAndStatus(cycleId, WorkoutStatus.COMPLETED);
        if (!cycle.completeIfReady(completed, Instant.now())) {
            throw new TrainingConflictException("Сначала завершите все тренировки цикла");
        }

        trainingCycleRepository.save(cycle);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<CreateTrainingCycleResponse> getActiveCycle(UUID userId) {
        return trainingCycleRepository
                .findByUserIdAndStatus(userId, CycleStatus.ACTIVE)
                .map(cycle -> new CreateTrainingCycleResponse(
                        cycle.getId(),
                        cycle.getCycleNumber(),
                        cycle.getStatus(),
                        cycle.getStartedAt(),
                        cycle.getCompletedAt()
                ));
    }



    @Override
    @Transactional(readOnly = true)
    public List<StrengthStartResponse> getStrengthStarts(UUID userId, UUID cycleId) {
        getOwnedCycle(userId, cycleId);
        return strengthStartService.getStrengthStarts(cycleId).stream()
                .map(start -> new StrengthStartResponse(start.getExercise().getId(),
                        start.getExercise().getName(), start.getWeight(), start.getRepetitions()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TrainingCycleResultsResponse getResults(UUID userId, UUID cycleId) {
        if (getOwnedCycle(userId, cycleId).getStatus() != CycleStatus.COMPLETED) {
            throw new TrainingConflictException("Сначала завершите тренировочный цикл");
        }

        Map<Long, List<WorkoutSet>> workingSets = getLastWorkoutWorkingSets(cycleId);
        List<ExerciseResult> exercises = strengthStartService.getStrengthStarts(cycleId).stream().map(start -> {
            Long exerciseId = start.getExercise().getId();
            Comparator<WorkoutSet> ranking = start.getExercise().usesBodyWeight() ? BY_REPS : BY_WEIGHT_THEN_REPS;
            WorkoutSet best = workingSets.getOrDefault(exerciseId, List.of()).stream().max(ranking).orElse(null);
            return new ExerciseResult(exerciseId, start.getExercise().getName(),
                    start.getWeight(), start.getRepetitions(),
                    best == null ? start.getWeight() : best.getActualWeight(),
                    best == null ? start.getRepetitions() : best.getActualReps());
        }).toList();
        return new TrainingCycleResultsResponse(cycleId, exercises);
    }

    private Map<Long, List<WorkoutSet>> getLastWorkoutWorkingSets(UUID cycleId) {
        List<WorkoutExercise> performedExercises = workoutExerciseRepository.findPerformedExercises(
                cycleId, WorkoutStatus.COMPLETED, WorkoutSetStatus.COMPLETED);
        Map<Long, UUID> lastWorkoutIds = new HashMap<>();
        List<UUID> latestExerciseIds = new ArrayList<>();
        for (WorkoutExercise exercise : performedExercises) {
            UUID workoutId = exercise.getWorkout().getId();
            UUID latestWorkoutId = lastWorkoutIds.computeIfAbsent(exercise.getExercise().getId(), id -> workoutId);
            if (workoutId.equals(latestWorkoutId)) {
                latestExerciseIds.add(exercise.getId());
            }
        }

        if (latestExerciseIds.isEmpty()) {
            return Map.of();
        }

        return workoutSetRepository.findByWorkoutExerciseIdInAndBlockNumberAndStatus(
                latestExerciseIds, 2, WorkoutSetStatus.COMPLETED).stream()
                .collect(Collectors.groupingBy(set -> set.getWorkoutExercise().getExercise().getId()));
    }

    private TrainingCycle getOwnedCycle(UUID userId, UUID cycleId) {
        TrainingCycle cycle = trainingCycleRepository.findById(cycleId)
                .orElseThrow(() -> new TrainingNotFoundException("Тренировочный цикл не найден"));
        cycle.requireOwner(userId);
        return cycle;
    }

    private int getNextCycleNumber(UUID userId) {
        return trainingCycleRepository
                .findByUserIdOrderByCycleNumberDesc(userId)
                .stream()
                .findFirst()
                .map(cycle -> cycle.getCycleNumber() + 1)
                .orElse(1);
    }
}
