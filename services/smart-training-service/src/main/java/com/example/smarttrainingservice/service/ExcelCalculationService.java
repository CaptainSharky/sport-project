package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseKey;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public interface ExcelCalculationService {

    CalculatedProgram calculateProgram(List<StrengthStart> strengthStarts, List<RoundingSetting> roundingSettings, Map<WorkoutExerciseKey, BigDecimal> checkpointRpes);
}
