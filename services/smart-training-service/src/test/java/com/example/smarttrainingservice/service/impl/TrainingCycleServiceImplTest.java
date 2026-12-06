package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CreateTrainingCycleRequest;
import com.example.smarttrainingservice.dto.CreateTrainingCycleResponse;
import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.Workout;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.repository.WorkoutExerciseRepository;
import com.example.smarttrainingservice.repository.WorkoutRepository;
import com.example.smarttrainingservice.repository.WorkoutSetRepository;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.StrengthStartService;
import com.example.smarttrainingservice.service.WorkoutService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TrainingCycleServiceImplTest {

    private final UUID userId = UUID.randomUUID();
    private final UUID cycleId = UUID.randomUUID();
    private final CreateTrainingCycleRequest request = new CreateTrainingCycleRequest(
            List.of(new StrengthStartRequest(1L, new BigDecimal("80"), 6))
    );

    @Mock
    private TrainingCycleRepository repository;
    @Mock
    private StrengthStartService strengthStartService;
    @Mock
    private RoundingSettingService roundingSettingService;
    @Mock
    private ExcelCalculationService excelCalculationService;
    @Mock
    private WorkoutService workoutService;
    @Mock
    private WorkoutRepository workoutRepository;
    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;
    @Mock
    private WorkoutSetRepository workoutSetRepository;
    @InjectMocks
    private TrainingCycleServiceImpl service;

    // createCycle должен сохранять следующий цикл и программу, если предыдущий цикл завершён.
    @Test
    void createCycle_shouldSaveNextCycleAndProgram_whenPreviousCycleIsCompleted() {
        // given
        TrainingCycle previous = TrainingCycle.builder().cycleNumber(3).status(CycleStatus.COMPLETED).build();
        when(repository.findByUserIdOrderByCycleNumberDesc(userId)).thenReturn(List.of(previous));
        when(repository.save(any(TrainingCycle.class))).thenAnswer(call -> {
            TrainingCycle cycle = call.getArgument(0);
            cycle.setId(cycleId);
            return cycle;
        });
        List<StrengthStart> starts = List.of(new StrengthStart());
        List<RoundingSetting> settings = List.of(new RoundingSetting());
        CalculatedProgram program = new CalculatedProgram(List.of());
        when(strengthStartService.saveStrengthStarts(any(TrainingCycle.class), eq(request.strengthStartRequests())))
                .thenReturn(starts);
        when(roundingSettingService.getUserSettings(userId)).thenReturn(settings);
        when(excelCalculationService.calculateProgram(starts, settings, Map.of())).thenReturn(program);

        // when
        CreateTrainingCycleResponse response = service.createCycle(userId, request);

        // then
        assertThat(response.id()).isEqualTo(cycleId);
        assertThat(response.cycleNumber()).isEqualTo(4);
        assertThat(response.status()).isEqualTo(CycleStatus.ACTIVE);
        assertThat(response.startedAt()).isNotNull();
        assertThat(response.completedAt()).isNull();
        verify(workoutService).saveProgram(argThat(cycle ->
                cycleId.equals(cycle.getId()) && userId.equals(cycle.getUserId())
        ), eq(program));
    }

    // createCycle должен отклонять запрос, если стартовые показатели не указаны.
    @Test
    void createCycle_shouldRejectRequest_whenStartingValuesAreEmpty() {
        // given
        CreateTrainingCycleRequest emptyRequest = new CreateTrainingCycleRequest(List.of());

        // when
        Throwable failure = catchThrowable(() -> service.createCycle(userId, emptyRequest));

        // then
        assertThat(failure).isInstanceOf(IllegalArgumentException.class);

        verifyNoInteractions(repository, strengthStartService, roundingSettingService, excelCalculationService,
                workoutService);
    }

    // createCycle должен отклонять запрос, если у пользователя уже есть активный цикл.
    @Test
    void createCycle_shouldRejectRequest_whenUserAlreadyHasActiveCycle() {
        // given
        when(repository.existsByUserIdAndStatus(userId, CycleStatus.ACTIVE)).thenReturn(true);

        // when
        Throwable failure = catchThrowable(() -> service.createCycle(userId, request));

        // then
        assertThat(failure).isInstanceOf(IllegalStateException.class);

        verify(repository, never()).save(any());
        verifyNoInteractions(strengthStartService, roundingSettingService, excelCalculationService, workoutService);
    }

    // completeCycle должен отказывать в доступе, если цикл принадлежит другому пользователю.
    @Test
    void completeCycle_shouldDenyAccess_whenCycleBelongsToAnotherUser() {
        // given
        TrainingCycle cycle = activeCycle();
        when(repository.findById(cycleId)).thenReturn(Optional.of(cycle));

        // when
        Throwable failure = catchThrowable(() -> service.completeCycle(UUID.randomUUID(), cycleId));

        // then
        assertThat(failure).isInstanceOf(AccessDeniedException.class);
        assertThat(cycle.getStatus()).isEqualTo(CycleStatus.ACTIVE);
        assertThat(cycle.getCompletedAt()).isNull();
        verify(repository, never()).save(any());
    }

    // completeCycle должен сохранять факт завершения, если владелец завершает активный цикл.
    @Test
    void completeCycle_shouldPersistCompletion_whenOwnerCompletesActiveCycle() {
        // given
        TrainingCycle cycle = activeCycle();
        when(repository.findById(cycleId)).thenReturn(Optional.of(cycle));

        when(workoutRepository.countByTrainingCycleIdAndStatus(cycleId, WorkoutStatus.COMPLETED)).thenReturn(27L);

        // when
        service.completeCycle(userId, cycleId);

        // then
        assertThat(cycle.getStatus()).isEqualTo(CycleStatus.COMPLETED);
        assertThat(cycle.getCompletedAt()).isNotNull();
        verify(repository).save(cycle);
    }

    // Повторный запрос сохраняет исходное время завершения.
    @Test
    void completeCycle_shouldPreserveCompletionTime_whenCycleIsAlreadyCompleted() {
        // given
        TrainingCycle cycle = activeCycle();
        cycle.setStatus(CycleStatus.COMPLETED);
        Instant completedAt = Instant.parse("2026-03-01T00:00:00Z");
        cycle.setCompletedAt(completedAt);
        when(repository.findById(cycleId)).thenReturn(Optional.of(cycle));

        // when
        service.completeCycle(userId, cycleId);

        // then
        assertThat(cycle.getCompletedAt()).isEqualTo(completedAt);

        verify(repository, never()).save(any());
    }

    // getActiveCycle должен преобразовывать цикл в объект ответа, если активный цикл существует.
    @Test
    void getActiveCycle_shouldMapCycleToResponse_whenActiveCycleExists() {
        // given
        TrainingCycle cycle = activeCycle();
        when(repository.findByUserIdAndStatus(userId, CycleStatus.ACTIVE)).thenReturn(Optional.of(cycle));

        // when
        Optional<CreateTrainingCycleResponse> activeCycle = service.getActiveCycle(userId);

        // then
        assertThat(activeCycle).contains(new CreateTrainingCycleResponse(
                cycleId, 1, CycleStatus.ACTIVE, cycle.getStartedAt(), null
        ));
    }

    @Test
    void getResults_shouldPickHighestWeightAndRepsFromSameSet_whenOlderWorkoutWasHeavier() {
        Exercise bench = exercise(1L, "Жим штанги лёжа");
        WorkoutExercise latest = performedExercise(bench);
        WorkoutExercise older = performedExercise(bench);
        mockPerformedExercises(bench, latest, older);
        when(workoutSetRepository.findByWorkoutExerciseIdInAndBlockNumberAndStatus(
                List.of(latest.getId()), 2, WorkoutSetStatus.COMPLETED)).thenReturn(List.of(
                        completedSet(latest, "95", 5),
                        completedSet(latest, "95.00", 6),
                        completedSet(latest, "85", 8)));

        var result = service.getResults(userId, cycleId).exercises().getFirst();

        assertThat(result.recommendedWeight()).isEqualByComparingTo("95");
        assertThat(result.recommendedReps()).isEqualTo(6);
    }

    @Test
    void getResults_shouldRankByActualRepsAndPreserveResult_whenExerciseUsesBodyWeight() {
        Exercise pullups = exercise(2L, "Подтягивания (собственный вес)");
        WorkoutExercise latest = performedExercise(pullups);
        mockPerformedExercises(pullups, latest);
        when(workoutSetRepository.findByWorkoutExerciseIdInAndBlockNumberAndStatus(
                List.of(latest.getId()), 2, WorkoutSetStatus.COMPLETED)).thenReturn(List.of(
                        completedSet(latest, "15", 7),
                        completedSet(latest, null, 12),
                        completedSet(latest, null, 10)));

        var result = service.getResults(userId, cycleId).exercises().getFirst();

        assertThat(result.recommendedWeight()).isNull();
        assertThat(result.recommendedReps()).isEqualTo(12);
    }

    private void mockPerformedExercises(Exercise exercise, WorkoutExercise... performed) {
        TrainingCycle cycle = activeCycle();
        cycle.setStatus(CycleStatus.COMPLETED);
        when(repository.findById(cycleId)).thenReturn(Optional.of(cycle));
        StrengthStart start = new StrengthStart();
        start.setExercise(exercise);
        start.setWeight(BigDecimal.TEN);
        start.setRepetitions(5);
        when(strengthStartService.getStrengthStarts(cycleId)).thenReturn(List.of(start));
        when(workoutExerciseRepository.findPerformedExercises(
                cycleId, WorkoutStatus.COMPLETED, WorkoutSetStatus.COMPLETED)).thenReturn(List.of(performed));
    }

    private static Exercise exercise(long id, String name) {
        Exercise exercise = new Exercise();
        exercise.setId(id);
        exercise.setName(name);
        return exercise;
    }

    private static WorkoutExercise performedExercise(Exercise exercise) {
        Workout workout = new Workout();
        workout.setId(UUID.randomUUID());
        WorkoutExercise performed = new WorkoutExercise();
        performed.setId(UUID.randomUUID());
        performed.setWorkout(workout);
        performed.setExercise(exercise);
        return performed;
    }

    private static WorkoutSet completedSet(WorkoutExercise exercise, String weight, int reps) {
        WorkoutSet set = new WorkoutSet();
        set.setWorkoutExercise(exercise);
        set.setStatus(WorkoutSetStatus.COMPLETED);
        set.setBlockNumber(2);
        set.setActualWeight(weight == null ? null : new BigDecimal(weight));
        set.setActualReps(reps);
        return set;
    }

    private TrainingCycle activeCycle() {
        return TrainingCycle.builder()
                .id(cycleId)
                .userId(userId)
                .cycleNumber(1)
                .status(CycleStatus.ACTIVE)
                .startedAt(Instant.parse("2026-01-01T00:00:00Z"))
                .build();
    }
}
