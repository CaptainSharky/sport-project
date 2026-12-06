package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.ExerciseProgressResponse;
import com.example.smarttrainingservice.dto.ExerciseProgressResponse.SetResult;
import com.example.smarttrainingservice.dto.ExerciseProgressResponse.WeeklyResult;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.Workout;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.exception.TrainingNotFoundException;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.repository.WorkoutSetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExerciseProgressService {

    private static final Comparator<SetResult> WEIGHT_ORDER =
            Comparator.comparing(SetResult::weight, Comparator.nullsFirst(Comparator.naturalOrder()));

    private final ExerciseRepository exerciseRepository;
    private final TrainingCycleRepository trainingCycleRepository;
    private final WorkoutSetRepository workoutSetRepository;

    @Transactional(readOnly = true)
    public ExerciseProgressResponse getProgress(UUID userId, Long exerciseId, UUID cycleId) {
        Exercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new TrainingNotFoundException("Упражнение не найдено"));

        List<SetResult> history = findCycle(userId, cycleId)
                .map(cycle -> workoutSetRepository.findWorkingSets(cycle.getId(), List.of(exerciseId), WorkoutSetStatus.COMPLETED)
                        .stream().map(set -> toResult(set, cycle.getId())).toList())
                .orElseGet(List::of);

        Map<Integer, SetResult> bestByWeek = new LinkedHashMap<>();
        for (SetResult result : history) {
            bestByWeek.merge(result.weekNumber(), result, (first, next) ->
                    WEIGHT_ORDER.compare(first, next) >= 0 ? first : next);
        }

        List<WeeklyResult> weekly = new ArrayList<>();
        for (SetResult best : bestByWeek.values()) {
            weekly.add(new WeeklyResult(best.weekNumber(), best.weight(), best.repetitions(), best.rpe()));
        }

        BigDecimal first = weekly.isEmpty() ? null : weekly.getFirst().weight();
        BigDecimal last = weekly.isEmpty() ? null : weekly.getLast().weight();
        BigDecimal increase = first == null || last == null ? null : last.subtract(first);
        return new ExerciseProgressResponse(exerciseId, exercise.getName(), first, last, increase, weekly, history.reversed());
    }

    private Optional<TrainingCycle> findCycle(UUID userId, UUID cycleId) {
        if (cycleId == null) {
            return trainingCycleRepository.findByUserIdAndStatus(userId, CycleStatus.ACTIVE)
                    .or(() -> trainingCycleRepository.findFirstByUserIdAndStatusOrderByCycleNumberDesc(
                            userId, CycleStatus.COMPLETED));
        }

        TrainingCycle cycle = trainingCycleRepository.findById(cycleId)
                .orElseThrow(() -> new TrainingNotFoundException("Тренировочный цикл не найден"));
        cycle.requireOwner(userId);
        return Optional.of(cycle);
    }

    private static SetResult toResult(WorkoutSet set, UUID cycleId) {
        WorkoutExercise exercise = set.getWorkoutExercise();
        Workout workout = exercise.getWorkout();
        return new SetResult(workout.getId(), cycleId, workout.getWeekNumber(), workout.getDayNumber(),
                set.getSetNumber(), set.getActualWeight(), set.getActualReps(), exercise.getCheckpointRpe());
    }
}
