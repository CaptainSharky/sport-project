package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.exception.TrainingNotFoundException;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.StrengthStartRepository;
import com.example.smarttrainingservice.service.StrengthStartService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StrengthStartServiceImpl implements StrengthStartService {

    private final StrengthStartRepository strengthStartRepository;
    private final ExerciseRepository exerciseRepository;

    @Override
    @Transactional
    public List<StrengthStart> saveStrengthStarts(TrainingCycle cycle, List<StrengthStartRequest> requests) {
        validateRequests(requests);
        Map<Long, Exercise> exercises = exerciseRepository.findAllByOrderBySortOrder().stream()
                .collect(Collectors.toMap(Exercise::getId, Function.identity()));

        List<StrengthStart> starts = new ArrayList<>();
        for (StrengthStartRequest request : requests) {
            Exercise exercise = exercises.get(request.exerciseId());
            if (exercise == null) {
                throw new IllegalArgumentException("Неизвестное упражнение: " + request.exerciseId());
            }
            StrengthStart start = new StrengthStart();
            start.setTrainingCycle(cycle);
            start.setExercise(exercise);
            applyValues(start, request);
            starts.add(start);
        }

        if (starts.size() != exercises.size()) {
            throw new IllegalArgumentException("Укажите стартовые силовые показатели для всех упражнений");
        }
        return strengthStartRepository.saveAll(starts);
    }

    @Override
    @Transactional
    public void updateStrengthStarts(UUID cycleId, List<StrengthStartRequest> requests) {
        validateRequests(requests);
        Map<Long, StrengthStart> starts = getStrengthStarts(cycleId).stream()
                .collect(Collectors.toMap(start -> start.getExercise().getId(), Function.identity()));

        for (StrengthStartRequest request : requests) {
            StrengthStart start = starts.get(request.exerciseId());
            if (start == null) {
                throw new TrainingNotFoundException("Стартовые силовые для упражнения не найдены: " + request.exerciseId());
            }
            applyValues(start, request);
        }
    }

    @Override
    public List<StrengthStart> getStrengthStarts(UUID trainingCycleId) {
        return strengthStartRepository.findByTrainingCycleIdOrderByExerciseSortOrder(trainingCycleId);
    }

    @Override
    public boolean hasStrengthStarts(UUID userId) {
        return strengthStartRepository.existsByTrainingCycleUserId(userId);
    }

    private static void validateRequests(List<StrengthStartRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            throw new IllegalArgumentException("Необходимо указать стартовые силовые показатели");
        }

        Set<Long> exerciseIds = new HashSet<>();
        for (StrengthStartRequest request : requests) {
            if (request == null || request.exerciseId() == null || request.exerciseId() <= 0) {
                throw new IllegalArgumentException("Укажите идентификатор упражнения");
            }
            if (!exerciseIds.add(request.exerciseId())) {
                throw new IllegalArgumentException("Повторяющееся упражнение: " + request.exerciseId());
            }
        }
    }

    private static void applyValues(StrengthStart start, StrengthStartRequest request) {
        TrainingInput.validateWeight(request.weight(), start.getExercise().usesBodyWeight());
        if (request.repetitions() == null || request.repetitions() < 1 || request.repetitions() > 10) {
            throw new IllegalArgumentException("Количество повторений должно быть от 1 до 10");
        }
        start.setWeight(request.weight());
        start.setRepetitions(request.repetitions());
    }
}
