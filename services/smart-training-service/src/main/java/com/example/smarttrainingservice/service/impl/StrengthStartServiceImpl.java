package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.StrengthStartRepository;
import com.example.smarttrainingservice.service.StrengthStartService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StrengthStartServiceImpl implements StrengthStartService {

    private final StrengthStartRepository strengthStartRepository;
    private final ExerciseRepository exerciseRepository;

    @Override
    @Transactional
    public List<StrengthStart> saveStrengthStarts(TrainingCycle cycle, List<StrengthStartRequest> requests) {

        List<StrengthStart> strengthStarts = new ArrayList<>();

        for (StrengthStartRequest request : requests) {
            Exercise exercise = exerciseRepository.findById(request.exerciseId())
                    .orElseThrow(() -> new IllegalArgumentException("Упражнение не найдено"));

            StrengthStart strengthStart = new StrengthStart();
            strengthStart.setTrainingCycle(cycle);
            strengthStart.setExercise(exercise);
            strengthStart.setWeight(request.weight());
            strengthStart.setRepetitions(request.repetitions());

            strengthStarts.add(strengthStart);
        }

        return strengthStartRepository.saveAll(strengthStarts);
    }

    @Override
    public List<StrengthStart> getStrengthStarts(UUID trainingCycleId) {
        return strengthStartRepository.findByTrainingCycleId(trainingCycleId);
    }
}
