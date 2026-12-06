package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.dto.TrainingProgramResponse;
import com.example.smarttrainingservice.dto.WorkoutCompletionResponse;
import com.example.smarttrainingservice.dto.WorkoutDetailsResponse;
import com.example.smarttrainingservice.dto.WorkoutExerciseResponse;
import com.example.smarttrainingservice.dto.WorkoutHistoryResponse;
import com.example.smarttrainingservice.dto.WorkoutSetResponse;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.Workout;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseKey;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseStatus;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import com.example.smarttrainingservice.exception.TrainingConflictException;
import com.example.smarttrainingservice.exception.TrainingNotFoundException;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.repository.WorkoutExerciseRepository;
import com.example.smarttrainingservice.repository.WorkoutRepository;
import com.example.smarttrainingservice.repository.WorkoutSetRepository;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.StrengthStartService;
import com.example.smarttrainingservice.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkoutServiceImpl implements WorkoutService {

    private static final int TEST_BLOCK = 1;
    private static final int WORKING_BLOCK = 2;

    private final WorkoutRepository workoutRepository;
    private final WorkoutExerciseRepository workoutExerciseRepository;
    private final TrainingCycleRepository trainingCycleRepository;
    private final WorkoutSetRepository workoutSetRepository;
    private final ExerciseRepository exerciseRepository;

    private final StrengthStartService strengthStartService;
    private final RoundingSettingService roundingSettingService;
    private final ExcelCalculationService excelCalculationService;

    @Override
    @Transactional
    public void saveProgram(
            TrainingCycle cycle,
            CalculatedProgram program
    ) {
        List<Exercise> exercises = exerciseRepository.findAll();

        for (CalculatedProgram.WorkoutData workoutData : program.workouts()) {
            Workout workout = new Workout();
            workout.setTrainingCycle(cycle);
            workout.setWeekNumber(workoutData.weekNumber());
            workout.setDayNumber(workoutData.dayNumber());
            workout.setStatus(WorkoutStatus.PLANNED);
            workoutRepository.save(workout);

            for (CalculatedProgram.ExerciseData exerciseData : workoutData.exercises()) {
                Exercise exercise = exercises.stream()
                        .filter(e -> e.getName().equals(exerciseData.exerciseName()))
                        .findFirst()
                        .orElseThrow();

                WorkoutExercise workoutExercise = new WorkoutExercise();
                workoutExercise.setWorkout(workout);
                workoutExercise.setExercise(exercise);
                workoutExercise.setPosition(exerciseData.position());
                workoutExercise.setStatus(WorkoutExerciseStatus.PENDING);
                workoutExerciseRepository.save(workoutExercise);

                for (CalculatedProgram.SetData setData : exerciseData.sets()) {
                    WorkoutSet set = new WorkoutSet();
                    set.setWorkoutExercise(workoutExercise);
                    set.setBlockNumber(setData.blockNumber());
                    set.setSetNumber(setData.setNumber());
                    set.setPlannedWeight(setData.weight());
                    set.setPlannedWeightText(setData.weightText());
                    set.setPlannedReps(setData.repetitions());
                    set.setPlannedRepsText(setData.repetitionsText());
                    set.setStatus(WorkoutSetStatus.PENDING);

                    workoutSetRepository.save(set);
                }
            }
        }
    }

    @Override
    @Transactional
    public void startWorkout(UUID userId, UUID workoutId) {
        trainingCycleRepository.lockUser(userId);
        Workout workout = getOwnedWorkout(userId, workoutId);
        workout.getTrainingCycle().requireActive();
        if (workout.getStatus() == WorkoutStatus.IN_PROGRESS) {
            return;
        }
        if (workout.getStatus() != WorkoutStatus.PLANNED) {
            throw new TrainingConflictException("Тренировку нельзя начать в текущем статусе");
        }

        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        if (workout.getStartedAt() == null) {
            workout.setStartedAt(Instant.now());
        }
    }

    @Override
    @Transactional
    public WorkoutCompletionResponse completeWorkout(UUID userId, UUID workoutId) {
        trainingCycleRepository.lockUser(userId);
        Workout workout = getOwnedWorkout(userId, workoutId);
        TrainingCycle cycle = workout.getTrainingCycle();
        if (workout.getStatus() == WorkoutStatus.COMPLETED) {
            boolean finishedCycle = workout.getCompletedAt() != null
                    && workout.getCompletedAt().equals(cycle.getCompletedAt());
            return new WorkoutCompletionResponse(workoutId, cycle.getId(), workout.getStatus(), finishedCycle);
        }
        requireInProgress(workout);

        Map<UUID, List<WorkoutSet>> sets = setsByExercise(
                workoutSetRepository.findByWorkoutExerciseWorkoutIdOrderByBlockNumberAscSetNumberAsc(workoutId));
        List<WorkoutExercise> exercises = workoutExerciseRepository.findByWorkoutIdOrderByPosition(workoutId);
        if (exercises.isEmpty() || exercises.stream()
                .anyMatch(exercise -> !canCompleteExercise(exercise, sets.getOrDefault(exercise.getId(), List.of())))) {
            throw new TrainingConflictException("Сначала завершите все упражнения тренировки");
        }

        exercises.forEach(exercise -> exercise.setStatus(WorkoutExerciseStatus.COMPLETED));
        Instant now = Instant.now();
        workout.setStatus(WorkoutStatus.COMPLETED);
        workout.setCompletedAt(now);

        long completed = workoutRepository.countByTrainingCycleIdAndStatus(cycle.getId(), WorkoutStatus.COMPLETED);
        boolean cycleCompleted = cycle.completeIfReady(completed, now);
        return new WorkoutCompletionResponse(workoutId, cycle.getId(), workout.getStatus(), cycleCompleted);
    }

    @Override
    @Transactional
    public void completeSet(UUID userId, UUID workoutSetId, CompleteWorkoutSetRequest request) {
        trainingCycleRepository.lockUser(userId);
        WorkoutSet set = workoutSetRepository.findById(workoutSetId)
                .orElseThrow(() -> new TrainingNotFoundException("Подход не найден"));
        WorkoutExercise exercise = set.getWorkoutExercise();
        Workout workout = exercise.getWorkout();
        workout.getTrainingCycle().requireOwner(userId);
        requireInProgress(workout);
        TrainingInput.validateWeight(request.actualWeight(), exercise.getExercise().usesBodyWeight());
        if (request.actualReps() == null || request.actualReps() <= 0) {
            throw new IllegalArgumentException("Количество повторений должно быть больше нуля");
        }

        if (set.getStatus() == WorkoutSetStatus.COMPLETED
                && sameWeight(set.getActualWeight(), request.actualWeight())
                && request.actualReps().equals(set.getActualReps())) {
            return;
        }
        if (set.getStatus() != WorkoutSetStatus.PENDING || exercise.getStatus() == WorkoutExerciseStatus.SKIPPED) {
            throw new TrainingConflictException("Подход уже обработан");
        }

        List<WorkoutSet> sets = workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(exercise.getId());
        WorkoutSet next = sets.stream().filter(s -> s.getStatus() != WorkoutSetStatus.COMPLETED)
                .findFirst().orElseThrow(() -> new TrainingConflictException("Упражнение уже выполнено"));
        if (!workoutSetId.equals(next.getId())) {
            throw new TrainingConflictException("Сначала выполните предыдущий подход");
        }
        if (set.getBlockNumber() == WORKING_BLOCK && requiresRpe(sets) && exercise.getCheckpointRpe() == null) {
            throw new TrainingConflictException("Сначала укажите RPE после тестового блока");
        }

        set.setActualWeight(request.actualWeight());
        set.setActualReps(request.actualReps());
        set.setStatus(WorkoutSetStatus.COMPLETED);
        set.setCompletedAt(Instant.now());
        updateExerciseStatus(exercise, sets);
    }

    @Override
    @Transactional
    public void submitCheckpointRpe(UUID userId, UUID workoutExerciseId, BigDecimal rpe) {
        trainingCycleRepository.lockUser(userId);
        WorkoutExercise exercise = workoutExerciseRepository.findById(workoutExerciseId)
                .orElseThrow(() -> new TrainingNotFoundException("Упражнение тренировки не найдено"));
        Workout workout = exercise.getWorkout();
        TrainingCycle cycle = workout.getTrainingCycle();
        cycle.requireOwner(userId);
        requireInProgress(workout);
        TrainingInput.validateRpe(rpe);

        if (exercise.getCheckpointRpe() != null) {
            if (rpe.compareTo(exercise.getCheckpointRpe()) == 0) {
                return;
            }
            throw new TrainingConflictException("Оценка RPE уже сохранена");
        }
        if (exercise.getStatus() == WorkoutExerciseStatus.SKIPPED) {
            throw new TrainingConflictException("Упражнение пропущено");
        }

        List<WorkoutSet> sets = workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExerciseId);
        List<WorkoutSet> tests = sets.stream().filter(set -> set.getBlockNumber() == TEST_BLOCK).toList();
        if (tests.isEmpty() || tests.stream().anyMatch(set -> set.getStatus() != WorkoutSetStatus.COMPLETED)) {
            throw new TrainingConflictException("Сначала завершите тестовый блок");
        }

        exercise.setCheckpointRpe(rpe);
        updateExerciseStatus(exercise, sets);
        recalculate(cycle, exercise);
    }

    @Override
    @Transactional
    public void updateStrengthStarts(UUID userId, UUID cycleId, List<StrengthStartRequest> requests) {
        trainingCycleRepository.lockUser(userId);
        TrainingCycle cycle = getOwnedCycle(userId, cycleId);
        cycle.requireActive();

        strengthStartService.updateStrengthStarts(cycleId, requests);
        recalculate(cycle, null);
    }

    @Override
    @Transactional
    public void changeRoundingSetting(UUID userId, Long exerciseId, BigDecimal roundingStep) {
        TrainingInput.validateRoundingStep(roundingStep);
        trainingCycleRepository.lockUser(userId);
        roundingSettingService.getUserSettings(userId);
        roundingSettingService.updateSetting(userId, exerciseId, roundingStep);
        trainingCycleRepository.findByUserIdAndStatus(userId, CycleStatus.ACTIVE)
                .ifPresent(cycle -> recalculate(cycle, null));
    }

    private void recalculate(TrainingCycle cycle, WorkoutExercise checkpointExercise) {
        Map<WorkoutExerciseKey, BigDecimal> rpeHistory = workoutExerciseRepository
                .findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(cycle.getId()).stream()
                .collect(Collectors.toMap(exercise -> new WorkoutExerciseKey(
                                exercise.getWorkout().getWeekNumber(), exercise.getWorkout().getDayNumber(),
                                exercise.getPosition()), WorkoutExercise::getCheckpointRpe));
        CalculatedProgram program = excelCalculationService.calculateProgram(
                strengthStartService.getStrengthStarts(cycle.getId()),
                roundingSettingService.getUserSettings(cycle.getUserId()), rpeHistory);
        updatePlannedSets(cycle, checkpointExercise, program);
    }

    @Override
    @Transactional
    public void updatePlannedSets(TrainingCycle cycle, WorkoutExercise checkpointExercise, CalculatedProgram program) {
        UUID cycleId = cycle.getId();
        List<Workout> workouts = workoutRepository.findByTrainingCycleIdOrderByWeekNumberAscDayNumber(cycleId);
        Map<UUID, List<WorkoutExercise>> exercises = workoutExerciseRepository
                .findByWorkoutTrainingCycleIdOrderByPosition(cycleId).stream()
                .collect(Collectors.groupingBy(exercise -> exercise.getWorkout().getId()));
        Map<UUID, List<WorkoutSet>> sets = setsByExercise(
                workoutSetRepository.findByWorkoutExerciseWorkoutTrainingCycleIdOrderByBlockNumberAscSetNumberAsc(cycleId));

        Workout currentWorkout = checkpointExercise == null ? null : checkpointExercise.getWorkout();
        int cutoff = currentWorkout == null
                ? workouts.stream()
                        .filter(workout -> !isUnstarted(workout, exercises, sets))
                        .mapToInt(workout -> schedulePosition(workout.getWeekNumber(), workout.getDayNumber()))
                        .max().orElse(0)
                : schedulePosition(currentWorkout.getWeekNumber(), currentWorkout.getDayNumber());
        Map<Integer, CalculatedProgram.WorkoutData> calculatedWorkouts = program.workouts().stream()
                .collect(Collectors.toMap(data -> schedulePosition(data.weekNumber(), data.dayNumber()), Function.identity()));

        for (Workout workout : workouts) {
            int position = schedulePosition(workout.getWeekNumber(), workout.getDayNumber());
            boolean current = currentWorkout != null && workout.getId().equals(currentWorkout.getId());
            if (!current && (position <= cutoff || !isUnstarted(workout, exercises, sets))) {
                continue;
            }

            CalculatedProgram.WorkoutData workoutData = calculatedWorkouts.get(position);
            if (workoutData == null) {
                throw new IllegalStateException("Отсутствует расчёт тренировки " + workout.getId());
            }

            for (WorkoutExercise exercise : exercises.getOrDefault(workout.getId(), List.of())) {
                if (exercise.getStatus() == WorkoutExerciseStatus.COMPLETED
                        || exercise.getStatus() == WorkoutExerciseStatus.SKIPPED
                        || (current && exercise.getPosition() < checkpointExercise.getPosition())) {
                    continue;
                }

                CalculatedProgram.ExerciseData exerciseData = workoutData.exercises().stream()
                        .filter(data -> data.position() == exercise.getPosition()).findFirst()
                        .orElseThrow(() -> new IllegalStateException("Отсутствует расчёт упражнения " + exercise.getId()));
                boolean checkpoint = current && exercise.getId().equals(checkpointExercise.getId());
                applyCalculatedSets(sets.getOrDefault(exercise.getId(), List.of()), exerciseData.sets(), checkpoint);
            }
        }
    }

    private static void applyCalculatedSets(
            List<WorkoutSet> sets, List<CalculatedProgram.SetData> calculatedSets, boolean checkpoint
    ) {
        if (sets.size() != calculatedSets.size()) {
            throw new IllegalStateException("Изменилось количество подходов");
        }
        for (int index = 0; index < sets.size(); index++) {
            WorkoutSet set = sets.get(index);
            CalculatedProgram.SetData data = calculatedSets.get(index);
            if (set.getBlockNumber() != data.blockNumber() || set.getSetNumber() != data.setNumber()) {
                throw new IllegalStateException("Не совпадает структура подходов");
            }
            if (set.getStatus() == WorkoutSetStatus.PENDING && !(checkpoint && set.getBlockNumber() == TEST_BLOCK)) {
                set.setPlannedWeight(data.weight());
                set.setPlannedWeightText(data.weightText());
                set.setPlannedReps(data.repetitions());
                set.setPlannedRepsText(data.repetitionsText());
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public TrainingProgramResponse getTrainingProgram(UUID userId, UUID cycleId) {
        getOwnedCycle(userId, cycleId);
        return new TrainingProgramResponse(cycleId, workoutRepository.findProgramWorkouts(cycleId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkoutHistoryResponse> getWorkoutHistory(UUID userId, int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("page должен быть неотрицательным, size — от 1 до 100");
        }
        return workoutRepository.findHistory(userId, WorkoutStatus.COMPLETED, PageRequest.of(page, size));
    }

    @Override
    @Transactional(readOnly = true)
    public WorkoutDetailsResponse getWorkoutDetails(UUID userId, UUID workoutId) {
        Workout workout = getOwnedWorkout(userId, workoutId);
        Map<UUID, List<WorkoutSet>> sets = setsByExercise(
                workoutSetRepository.findByWorkoutExerciseWorkoutIdOrderByBlockNumberAscSetNumberAsc(workoutId));
        List<WorkoutExerciseResponse> exercises = workoutExerciseRepository.findByWorkoutIdOrderByPosition(workoutId)
                .stream()
                .map(exercise -> new WorkoutExerciseResponse(
                        exercise.getId(), exercise.getExercise().getId(), exercise.getExercise().getName(),
                        exercise.getPosition(), exercise.getStatus(), exercise.getCheckpointRpe(),
                        sets.getOrDefault(exercise.getId(), List.of()).stream()
                                .map(set -> new WorkoutSetResponse(set.getId(), set.getBlockNumber(), set.getSetNumber(),
                                        set.getPlannedWeight(), set.getPlannedWeightText(), set.getPlannedReps(),
                                        set.getPlannedRepsText(), set.getActualWeight(), set.getActualReps(), set.getStatus()))
                                .toList()))
                .toList();
        return new WorkoutDetailsResponse(
                workout.getId(), workout.getWeekNumber(), workout.getDayNumber(), workout.getStatus(), exercises);
    }

    private TrainingCycle getOwnedCycle(UUID userId, UUID cycleId) {
        TrainingCycle cycle = trainingCycleRepository.findById(cycleId)
                .orElseThrow(() -> new TrainingNotFoundException("Тренировочный цикл не найден"));
        cycle.requireOwner(userId);
        return cycle;
    }

    private Workout getOwnedWorkout(UUID userId, UUID workoutId) {
        Workout workout = workoutRepository.findById(workoutId)
                .orElseThrow(() -> new TrainingNotFoundException("Тренировка не найдена"));
        workout.getTrainingCycle().requireOwner(userId);
        return workout;
    }

    private static void requireInProgress(Workout workout) {
        workout.getTrainingCycle().requireActive();
        if (workout.getStatus() != WorkoutStatus.IN_PROGRESS) {
            throw new TrainingConflictException("Тренировка должна быть начата и не завершена");
        }
    }

    private static boolean requiresRpe(List<WorkoutSet> sets) {
        return sets.stream().anyMatch(set -> set.getBlockNumber() == TEST_BLOCK);
    }

    private static boolean canCompleteExercise(WorkoutExercise exercise, List<WorkoutSet> sets) {
        return exercise.getStatus() != WorkoutExerciseStatus.SKIPPED && !sets.isEmpty()
                && sets.stream().allMatch(set -> set.getStatus() == WorkoutSetStatus.COMPLETED)
                && (!requiresRpe(sets) || exercise.getCheckpointRpe() != null);
    }

    private static void updateExerciseStatus(WorkoutExercise exercise, List<WorkoutSet> sets) {
        exercise.setStatus(canCompleteExercise(exercise, sets)
                ? WorkoutExerciseStatus.COMPLETED : WorkoutExerciseStatus.IN_PROGRESS);
    }

    private static boolean sameWeight(BigDecimal first, BigDecimal second) {
        return first == null ? second == null : second != null && first.compareTo(second) == 0;
    }

    private static int schedulePosition(int week, int day) {
        return (week - 1) * 3 + day;
    }

    private static Map<UUID, List<WorkoutSet>> setsByExercise(List<WorkoutSet> sets) {
        return sets.stream().collect(Collectors.groupingBy(set -> set.getWorkoutExercise().getId()));
    }

    private static boolean isUnstarted(
            Workout workout, Map<UUID, List<WorkoutExercise>> exercises, Map<UUID, List<WorkoutSet>> sets
    ) {
        if (workout.getStatus() != WorkoutStatus.PLANNED || workout.getStartedAt() != null) {
            return false;
        }
        return exercises.getOrDefault(workout.getId(), List.of()).stream()
                .noneMatch(exercise -> exercise.getStatus() != WorkoutExerciseStatus.PENDING
                        || exercise.getCheckpointRpe() != null
                        || sets.getOrDefault(exercise.getId(), List.of()).stream()
                                .anyMatch(set -> set.getStatus() != WorkoutSetStatus.PENDING));
    }
}
