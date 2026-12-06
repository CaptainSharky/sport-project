package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.exception.TrainingNotFoundException;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.RoundingSettingRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.service.RoundingSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RoundingSettingServiceImpl implements RoundingSettingService {

    private final RoundingSettingRepository roundingSettingRepository;
    private final ExerciseRepository exerciseRepository;
    private final TrainingCycleRepository trainingCycleRepository;

    @Override
    @Transactional
    public List<RoundingSetting> getUserSettings(UUID userId) {
        List<RoundingSetting> settings = roundingSettingRepository.findByUserId(userId);

        if (!settings.isEmpty()) {
            return settings;
        }
        trainingCycleRepository.lockUser(userId);
        settings = roundingSettingRepository.findByUserId(userId);
        if (!settings.isEmpty()) {
            return settings;
        }

        List<RoundingSetting> defaults = new ArrayList<>();

        for (Exercise exercise : exerciseRepository.findAll()) {
            RoundingSetting setting = new RoundingSetting();
            setting.setUserId(userId);
            setting.setExercise(exercise);
            setting.setRoundingStep(new BigDecimal("2.5"));

            defaults.add(setting);
        }

        return roundingSettingRepository.saveAll(defaults);
    }

    @Override
    @Transactional
    public void updateSetting(UUID userId, Long exerciseId, BigDecimal roundingStep) {
        TrainingInput.validateRoundingStep(roundingStep);
        RoundingSetting setting = roundingSettingRepository.findByUserIdAndExerciseId(userId, exerciseId)
                .orElseThrow(() -> new TrainingNotFoundException("Настройка округления не найдена"));

        setting.setRoundingStep(roundingStep);
        roundingSettingRepository.save(setting);
    }
}
