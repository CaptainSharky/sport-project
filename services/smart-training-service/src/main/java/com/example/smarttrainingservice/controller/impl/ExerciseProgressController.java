package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.dto.ExerciseProgressResponse;
import com.example.smarttrainingservice.service.impl.ExerciseProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/progress/exercises")
public class ExerciseProgressController {

    private final ExerciseProgressService progressService;

    @GetMapping("/{exerciseId}")
    public ExerciseProgressResponse getProgress(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable Long exerciseId,
            @RequestParam(required = false) UUID cycleId
    ) {
        return progressService.getProgress(userId, exerciseId, cycleId);
    }
}
