package com.example.smarttrainingservice.controller;

import com.example.smarttrainingservice.dto.RoundingSettingRequest;
import com.example.smarttrainingservice.dto.RoundingSettingResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.List;
import java.util.UUID;

public interface RoundingSettingsApi {
    List<RoundingSettingResponse> getSettings(@RequestHeader("X-User-Id") UUID userId);
    ResponseEntity<Void> updateSetting(@RequestHeader("X-User-Id") UUID userId, @PathVariable Long exerciseId, @RequestBody RoundingSettingRequest request);
}
