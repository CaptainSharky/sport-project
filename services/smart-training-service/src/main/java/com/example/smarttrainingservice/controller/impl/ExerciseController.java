package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.controller.ExerciseApi;
import com.example.smarttrainingservice.dto.ExerciseResponse;
import com.example.smarttrainingservice.service.ExerciseService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/exercises")
public class ExerciseController implements ExerciseApi {

    private final ExerciseService exerciseService;

    @GetMapping
    @Override
    public List<ExerciseResponse> getExercises() {
        return exerciseService.getExercises();
    }
}
