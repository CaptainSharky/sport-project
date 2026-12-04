package com.example.smarttrainingservice.controller.impl;

import com.example.smarttrainingservice.controller.RoundingSettingsApi;
import com.example.smarttrainingservice.dto.RoundingSettingRequest;
import com.example.smarttrainingservice.dto.RoundingSettingResponse;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/rounding-settings")
public class RoundingSettingController implements RoundingSettingsApi {

    private final RoundingSettingService roundingSettingService;
    private final WorkoutService workoutService;

    @GetMapping
    @Override
    public List<RoundingSettingResponse> getSettings(@RequestHeader("X-User-Id") UUID userId) {
        return roundingSettingService.getUserSettings(userId)
                .stream()
                .map(setting -> new RoundingSettingResponse(
                        setting.getExercise().getId(),
                        setting.getRoundingStep()
                ))
                .toList();
    }

    @PatchMapping("/{exerciseId}")
    @Override
    public ResponseEntity<Void> updateSetting(@RequestHeader("X-User-Id") UUID userId, @PathVariable Long exerciseId, @RequestBody RoundingSettingRequest request) {
        workoutService.changeRoundingSetting(userId, exerciseId, request.roundingStep());
        return ResponseEntity.noContent().build();
    }
}
