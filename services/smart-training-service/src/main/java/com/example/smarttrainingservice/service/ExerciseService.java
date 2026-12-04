package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.dto.ExerciseResponse;

import java.util.List;

public interface ExerciseService {
    List<ExerciseResponse> getExercises();
}
