package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.StrengthStartService;
import com.example.smarttrainingservice.service.TrainingCycleService;
import com.example.smarttrainingservice.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TrainingCycleServiceImpl implements TrainingCycleService {

    private final TrainingCycleRepository trainingCycleRepository;

    private final StrengthStartService strengthStartService;
    private final RoundingSettingService roundingSettingService;
    private final ExcelCalculationService excelCalculationService;
    private final WorkoutService workoutService;

    @Override
    @Transactional
    public CreateTrainingCycleResponse createCycle(UUID userId, CreateTrainingCycleRequest request) {

        if (request == null || request.strengthStartRequests() == null || request.strengthStartRequests().isEmpty()) {
            throw new IllegalArgumentException("Необходимо указать стартовые силовые показатели");
        }

        if (trainingCycleRepository.existsByUserIdAndStatus(userId, CycleStatus.ACTIVE)) {
            throw new IllegalStateException("У пользователя уже есть активный тренировочный цикл");
        }

        TrainingCycle cycle = TrainingCycle.builder()
                .userId(userId)
                .cycleNumber(getNextCycleNumber(userId))
                .status(CycleStatus.ACTIVE)
                .startedAt(Instant.now())
                .build();

        cycle = trainingCycleRepository.save(cycle);

        List<StrengthStart> strengthStarts = strengthStartService.saveStrengthStarts(cycle, request.strengthStartRequests());

        List<RoundingSetting> roundingSettings = roundingSettingService.getUserSettings(userId);

        CalculatedProgram program = excelCalculationService.calculateProgram(strengthStarts, roundingSettings, Map.of());

        workoutService.saveProgram(cycle, program);

        return new CreateTrainingCycleResponse(
                cycle.getId(),
                cycle.getCycleNumber(),
                cycle.getStatus(),
                cycle.getStartedAt(),
                cycle.getCompletedAt()
        );
    }


    @Override
    @Transactional
    public void completeCycle(UUID userId, UUID cycleId) {
        TrainingCycle cycle = trainingCycleRepository.findById(cycleId).orElseThrow(() -> new IllegalArgumentException("Тренировочный цикл не найден"));

        if (!cycle.getUserId().equals(userId)) {
            throw new AccessDeniedException("Нет доступа к тренировочному циклу");
        }

        if (cycle.getStatus() != CycleStatus.ACTIVE) {
            throw new IllegalStateException("Тренировочный цикл уже завершён или отменён");
        }

        cycle.setStatus(CycleStatus.COMPLETED);
        cycle.setCompletedAt(Instant.now());

        trainingCycleRepository.save(cycle);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<CreateTrainingCycleResponse> getActiveCycle(UUID userId) {
        return trainingCycleRepository
                .findByUserIdAndStatus(userId, CycleStatus.ACTIVE)
                .map(cycle -> new CreateTrainingCycleResponse(
                        cycle.getId(),
                        cycle.getCycleNumber(),
                        cycle.getStatus(),
                        cycle.getStartedAt(),
                        cycle.getCompletedAt()
                ));
    }



    private int getNextCycleNumber(UUID userId) {
        return trainingCycleRepository
                .findByUserIdOrderByCycleNumberDesc(userId)
                .stream()
                .findFirst()
                .map(cycle -> cycle.getCycleNumber() + 1)
                .orElse(1);
    }
}
