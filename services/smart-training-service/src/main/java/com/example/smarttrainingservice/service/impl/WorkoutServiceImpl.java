package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.TrainingProgramResponse;
import com.example.smarttrainingservice.dto.WorkoutDetailsResponse;
import com.example.smarttrainingservice.dto.WorkoutExerciseResponse;
import com.example.smarttrainingservice.dto.WorkoutResponse;
import com.example.smarttrainingservice.dto.WorkoutSetResponse;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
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
import lombok.SneakyThrows;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;


@Service
@RequiredArgsConstructor
public class WorkoutServiceImpl implements WorkoutService {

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
    public void completeSet(
            UUID userId,
            UUID workoutSetId,
            CompleteWorkoutSetRequest request
    ) {
        WorkoutSet set = workoutSetRepository.findById(workoutSetId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Подход не найден"
                ));

        WorkoutExercise exercise = set.getWorkoutExercise();
        Workout workout = exercise.getWorkout();

        if (!workout.getTrainingCycle().getUserId().equals(userId)) {
            throw new AccessDeniedException("Нет доступа к тренировке");
        }

        if (set.getStatus() != WorkoutSetStatus.PENDING) {
            throw new IllegalStateException("Подход уже обработан");
        }

        set.setActualWeight(request.actualWeight());
        set.setActualReps(request.actualReps());
        set.setStatus(WorkoutSetStatus.COMPLETED);
        set.setCompletedAt(Instant.now());
        workoutSetRepository.save(set);

        List<WorkoutSet> sets = workoutSetRepository
                .findByWorkoutExerciseIdOrderBySetNumber(exercise.getId());

        boolean allSetsCompleted = !sets.isEmpty()
                && sets.stream()
                .allMatch(s -> s.getStatus() == WorkoutSetStatus.COMPLETED);

        if (allSetsCompleted && exercise.getCheckpointRpe() != null) {
            exercise.setStatus(WorkoutExerciseStatus.COMPLETED);
            workoutExerciseRepository.save(exercise);
        }

        List<WorkoutExercise> exercises = workoutExerciseRepository
                .findByWorkoutIdOrderByPosition(workout.getId());

        boolean allExercisesCompleted = !exercises.isEmpty()
                && exercises.stream()
                .allMatch(e -> e.getStatus() == WorkoutExerciseStatus.COMPLETED);

        if (allExercisesCompleted) {
            workout.setStatus(WorkoutStatus.COMPLETED);
            workoutRepository.save(workout);
        }
    }




    @Override
    @SneakyThrows
    @Transactional
    public void submitCheckpointRpe(UUID userId, UUID workoutExerciseId, BigDecimal rpe) {
        WorkoutExercise workoutExercise = workoutExerciseRepository
                .findById(workoutExerciseId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Упражнение тренировки не найдено"
                ));

        TrainingCycle cycle = workoutExercise.getWorkout()
                .getTrainingCycle();

        if (!cycle.getUserId().equals(userId)) {
            throw new AccessDeniedException("Нет доступа к тренировке");
        }

        List<WorkoutSet> sets = workoutSetRepository
                .findByWorkoutExerciseIdOrderBySetNumber(workoutExerciseId);

        boolean firstBlockCompleted = sets.stream()
                .filter(set -> set.getBlockNumber() == 1)
                .allMatch(set -> set.getStatus() == WorkoutSetStatus.COMPLETED);

        if (!firstBlockCompleted) {
            throw new IllegalStateException(
                    "Сначала необходимо завершить первый блок"
            );
        }

        workoutExercise.setCheckpointRpe(rpe);
        workoutExerciseRepository.save(workoutExercise);

        List<WorkoutExercise> exercises = workoutExerciseRepository.findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(cycle.getId());

        Map<WorkoutExerciseKey, BigDecimal> rpeHistory = new HashMap<>();

        for (WorkoutExercise exercise : exercises) {
            Workout workout = exercise.getWorkout();

            WorkoutExerciseKey key = new WorkoutExerciseKey(
                    workout.getWeekNumber(),
                    workout.getDayNumber(),
                    exercise.getPosition()
            );

            rpeHistory.put(key, exercise.getCheckpointRpe());
        }

        List<StrengthStart> strengthStarts =
                strengthStartService.getStrengthStarts(cycle.getId());

        List<RoundingSetting> roundingSettings =
                roundingSettingService.getUserSettings(userId);

        CalculatedProgram program = excelCalculationService.calculateProgram(
                strengthStarts,
                roundingSettings,
                rpeHistory
        );

        updatePlannedSets(cycle, workoutExercise,  program);
    }




    @Override
    @Transactional
    public void updatePlannedSets(
            TrainingCycle cycle,
            WorkoutExercise checkpointExercise,
            CalculatedProgram program
    ) {
        Workout currentWorkout = checkpointExercise == null
                ? null
                : checkpointExercise.getWorkout();

        List<Workout> workouts = workoutRepository
                .findByTrainingCycleIdOrderByWeekNumberAscDayNumber(
                        cycle.getId()
                );

        for (Workout workout : workouts) {

            // После RPE прошлые тренировки не изменяем
            if (currentWorkout != null) {
                boolean pastWorkout =
                        workout.getWeekNumber() < currentWorkout.getWeekNumber()
                                || (workout.getWeekNumber().equals(currentWorkout.getWeekNumber())
                                && workout.getDayNumber() < currentWorkout.getDayNumber());

                if (pastWorkout) {
                    continue;
                }
            }

            CalculatedProgram.WorkoutData workoutData = program.workouts()
                    .stream()
                    .filter(data ->
                            data.weekNumber() == workout.getWeekNumber()
                                    && data.dayNumber() == workout.getDayNumber())
                    .findFirst()
                    .orElseThrow();

            List<WorkoutExercise> exercises = workoutExerciseRepository
                    .findByWorkoutIdOrderByPosition(workout.getId());

            for (WorkoutExercise exercise : exercises) {

                // После RPE предыдущие упражнения текущей тренировки не меняем
                if (checkpointExercise != null
                        && workout.getId().equals(currentWorkout.getId())
                        && exercise.getPosition() < checkpointExercise.getPosition()) {
                    continue;
                }

                CalculatedProgram.ExerciseData exerciseData =
                        workoutData.exercises()
                                .stream()
                                .filter(data ->
                                        data.position() == exercise.getPosition())
                                .findFirst()
                                .orElseThrow();

                List<WorkoutSet> sets = workoutSetRepository
                        .findByWorkoutExerciseIdOrderBySetNumber(
                                exercise.getId()
                        );

                if (sets.size() != exerciseData.sets().size()) {
                    throw new IllegalStateException(
                            "Изменилось количество подходов для упражнения "
                                    + exercise.getId()
                    );
                }

                for (int i = 0; i < sets.size(); i++) {

                    WorkoutSet set = sets.get(i);
                    CalculatedProgram.SetData setData = exerciseData.sets().get(i);

                    if (set.getBlockNumber() != setData.blockNumber()
                            || set.getSetNumber() != setData.setNumber()) {
                        throw new IllegalStateException(
                                "Не совпадает структура подходов"
                        );
                    }

                    // Завершённые подходы не изменяем
                    if (set.getStatus() != WorkoutSetStatus.PENDING) {
                        continue;
                    }

                    // После RPE не изменяем первый блок текущего упражнения
                    if (checkpointExercise != null
                            && exercise.getId().equals(checkpointExercise.getId())
                            && set.getBlockNumber() == 1) {
                        continue;
                    }

                    set.setPlannedWeight(setData.weight());
                    set.setPlannedWeightText(setData.weightText());
                    set.setPlannedReps(setData.repetitions());
                    set.setPlannedRepsText(setData.repetitionsText());
                }

                workoutSetRepository.saveAll(sets);
            }
        }
    }




    @SneakyThrows
    @Override
    @Transactional(readOnly = true)
    public TrainingProgramResponse getTrainingProgram(UUID userId, UUID cycleId) {
        TrainingCycle cycle = trainingCycleRepository.findById(cycleId).orElseThrow(() -> new IllegalArgumentException("Тренировочный цикл не найден"));

        if (!cycle.getUserId().equals(userId)) {
            throw new AccessDeniedException("Нет доступа к тренировочному циклу");
        }

        List<WorkoutResponse> workouts = workoutRepository
                .findByTrainingCycleIdOrderByWeekNumberAscDayNumber(cycleId)
                .stream()
                .map(workout -> new WorkoutResponse(
                        workout.getId(),
                        workout.getWeekNumber(),
                        workout.getDayNumber(),
                        workout.getStatus()
                ))
                .toList();

        return new TrainingProgramResponse(cycleId, workouts);
    }


    @SneakyThrows
    @Override
    @Transactional(readOnly = true)
    public WorkoutDetailsResponse getWorkoutDetails(
            UUID userId,
            UUID workoutId
    ) {
        Workout workout = workoutRepository.findById(workoutId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Тренировка не найдена"
                ));

        if (!workout.getTrainingCycle().getUserId().equals(userId)) {
            throw new AccessDeniedException("Нет доступа к тренировке");
        }

        List<WorkoutExerciseResponse> exercises = new ArrayList<>();

        for (WorkoutExercise exercise : workoutExerciseRepository
                .findByWorkoutIdOrderByPosition(workoutId)) {

            List<WorkoutSetResponse> sets = new ArrayList<>();

            for (WorkoutSet set : workoutSetRepository
                    .findByWorkoutExerciseIdOrderBySetNumber(exercise.getId())) {

                sets.add(new WorkoutSetResponse(
                        set.getId(),
                        set.getBlockNumber(),
                        set.getSetNumber(),
                        set.getPlannedWeight(),
                        set.getPlannedWeightText(),
                        set.getPlannedReps(),
                        set.getPlannedRepsText(),
                        set.getActualWeight(),
                        set.getActualReps(),
                        set.getStatus()
                ));
            }

            exercises.add(new WorkoutExerciseResponse(
                    exercise.getId(),
                    exercise.getExercise().getId(),
                    exercise.getExercise().getName(),
                    exercise.getPosition(),
                    exercise.getStatus(),
                    exercise.getCheckpointRpe(),
                    sets
            ));
        }

        return new WorkoutDetailsResponse(
                workout.getId(),
                workout.getWeekNumber(),
                workout.getDayNumber(),
                workout.getStatus(),
                exercises
        );
    }


    @Override
    @Transactional
    public void changeRoundingSetting(UUID userId, Long exerciseId, BigDecimal roundingStep) {
        roundingSettingService.getUserSettings(userId);

        roundingSettingService.updateSetting(userId, exerciseId, roundingStep);

        TrainingCycle cycle = trainingCycleRepository
                .findByUserIdOrderByCycleNumberDesc(userId)
                .stream()
                .filter(c -> c.getStatus() == CycleStatus.ACTIVE)
                .findFirst()
                .orElse(null);

        if (cycle == null) {
            return;
        }

        // Получаем все стартовые показатели цикла
        List<StrengthStart> strengthStarts =
                strengthStartService.getStrengthStarts(cycle.getId());

        // Получаем обновлённые настройки округления
        List<RoundingSetting> roundingSettings =
                roundingSettingService.getUserSettings(userId);

        List<WorkoutExercise> exercises = workoutExerciseRepository.findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(cycle.getId());

        Map<WorkoutExerciseKey, BigDecimal> rpeHistory = new HashMap<>();

        for (WorkoutExercise exercise : exercises) {
            Workout workout = exercise.getWorkout();

            WorkoutExerciseKey key = new WorkoutExerciseKey(
                    workout.getWeekNumber(),
                    workout.getDayNumber(),
                    exercise.getPosition()
            );

            rpeHistory.put(key, exercise.getCheckpointRpe());
        }

        CalculatedProgram program = excelCalculationService.calculateProgram(strengthStarts, roundingSettings, rpeHistory);

        updatePlannedSets(cycle, null, program);
    }



}
