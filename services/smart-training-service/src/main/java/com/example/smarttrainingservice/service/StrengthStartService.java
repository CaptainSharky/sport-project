package com.example.smarttrainingservice.service;

import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;

import java.util.List;
import java.util.UUID;

public interface StrengthStartService {

    List<StrengthStart> saveStrengthStarts(TrainingCycle trainingCycle, List<StrengthStartRequest> requests);

    void updateStrengthStarts(UUID cycleId, List<StrengthStartRequest> requests);

    boolean hasStrengthStarts(UUID userId);

    List<StrengthStart> getStrengthStarts(UUID trainingCycleId);
}
