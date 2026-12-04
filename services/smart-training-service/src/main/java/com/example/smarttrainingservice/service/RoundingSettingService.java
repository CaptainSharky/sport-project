package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.entity.RoundingSetting;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface RoundingSettingService {

    List<RoundingSetting> getUserSettings(UUID userId);

    void updateSetting(UUID userId, Long exerciseId, BigDecimal roundingStep);

}
