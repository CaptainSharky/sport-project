package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.ExerciseResponse;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.service.ExerciseService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ExerciseServiceImpl implements ExerciseService {

    private final ExerciseRepository exerciseRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ExerciseResponse> getExercises() {
        return exerciseRepository.findAllByOrderBySortOrder()
                .stream()
                .map(exercise -> new ExerciseResponse(exercise.getId(), exercise.getName()))
                .toList();
    }
}
