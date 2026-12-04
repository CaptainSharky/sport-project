package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.dto.ExerciseResponse;

import java.util.List;

public interface ExerciseApi {
    List<ExerciseResponse> getExercises();
}
