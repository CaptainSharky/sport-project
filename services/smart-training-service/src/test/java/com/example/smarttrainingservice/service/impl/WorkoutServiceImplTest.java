package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.CompleteWorkoutSetRequest;
import com.example.smarttrainingservice.dto.WorkoutResponse;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.entity.Workout;
import com.example.smarttrainingservice.entity.WorkoutExercise;
import com.example.smarttrainingservice.entity.WorkoutSet;
import com.example.smarttrainingservice.entity.util.CalculatedProgram;
import com.example.smarttrainingservice.entity.util.CycleStatus;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseKey;
import com.example.smarttrainingservice.entity.util.WorkoutExerciseStatus;
import com.example.smarttrainingservice.entity.util.WorkoutSetStatus;
import com.example.smarttrainingservice.entity.util.WorkoutStatus;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import com.example.smarttrainingservice.repository.WorkoutExerciseRepository;
import com.example.smarttrainingservice.repository.WorkoutRepository;
import com.example.smarttrainingservice.repository.WorkoutSetRepository;
import com.example.smarttrainingservice.service.ExcelCalculationService;
import com.example.smarttrainingservice.service.RoundingSettingService;
import com.example.smarttrainingservice.service.StrengthStartService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkoutServiceImplTest {

    private final UUID userId = UUID.randomUUID();
    private final TrainingCycle cycle = TrainingCycle.builder()
            .id(UUID.randomUUID()).userId(userId).status(CycleStatus.ACTIVE).build();
    private final Exercise exercise = new Exercise();
    private final Workout workout = new Workout();
    private final WorkoutExercise workoutExercise = new WorkoutExercise();

    @Mock
    private WorkoutRepository workoutRepository;
    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;
    @Mock
    private TrainingCycleRepository trainingCycleRepository;
    @Mock
    private WorkoutSetRepository workoutSetRepository;
    @Mock
    private ExerciseRepository exerciseRepository;
    @Mock
    private StrengthStartService strengthStartService;
    @Mock
    private RoundingSettingService roundingSettingService;
    @Mock
    private ExcelCalculationService excelCalculationService;
    @InjectMocks
    private WorkoutServiceImpl service;
    @Captor
    private ArgumentCaptor<WorkoutSet> savedSet;

    @BeforeEach
    void setUpWorkout() {
        exercise.setId(1L);
        exercise.setName("Жим штанги лёжа");
        workout.setId(UUID.randomUUID());
        workout.setTrainingCycle(cycle);
        workout.setWeekNumber(1);
        workout.setDayNumber(1);
        workout.setStatus(WorkoutStatus.PLANNED);
        workoutExercise.setId(UUID.randomUUID());
        workoutExercise.setWorkout(workout);
        workoutExercise.setExercise(exercise);
        workoutExercise.setPosition(1);
        workoutExercise.setStatus(WorkoutExerciseStatus.PENDING);
    }

    // saveProgram должен записывать тренировку, упражнение и подход, если они есть в программе.
    @Test
    void saveProgram_shouldPersistWorkoutExerciseAndSet_whenProgramContainsThem() {
        // given
        when(exerciseRepository.findAll()).thenReturn(List.of(exercise));
        CalculatedProgram program = programWith(plannedSet(1, 1, "80"));

        // when
        service.saveProgram(cycle, program);

        // then
        verify(workoutSetRepository).save(savedSet.capture());
        WorkoutSet set = savedSet.getValue();
        WorkoutExercise storedExercise = set.getWorkoutExercise();
        Workout storedWorkout = storedExercise.getWorkout();
        verify(workoutExerciseRepository).save(storedExercise);
        verify(workoutRepository).save(storedWorkout);
        assertThat(storedWorkout.getTrainingCycle()).isSameAs(cycle);
        assertThat(storedWorkout.getStatus()).isEqualTo(WorkoutStatus.PLANNED);
        assertThat(storedWorkout.getWeekNumber()).isEqualTo(1);
        assertThat(storedWorkout.getDayNumber()).isEqualTo(1);
        assertThat(storedExercise.getExercise()).isSameAs(exercise);
        assertThat(storedExercise.getPosition()).isEqualTo(1);
        assertThat(storedExercise.getStatus()).isEqualTo(WorkoutExerciseStatus.PENDING);
        assertThat(set.getStatus()).isEqualTo(WorkoutSetStatus.PENDING);
        assertThat(set.getBlockNumber()).isEqualTo(1);
        assertThat(set.getSetNumber()).isEqualTo(1);
        assertThat(set.getPlannedWeight()).isEqualByComparingTo("80");
        assertThat(set.getPlannedReps()).isEqualTo(6);
    }

    // Последний подход завершает упражнение. Тренировка завершается отдельным запросом.
    @Test
    void completeSet_shouldCompleteOnlyExercise_whenLastSetIsCompletedAfterRpe() {
        // given
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        WorkoutSet set = workoutSet(2, 1, WorkoutSetStatus.PENDING);
        workoutExercise.setCheckpointRpe(new BigDecimal("8"));
        when(workoutSetRepository.findById(set.getId())).thenReturn(Optional.of(set));
        when(workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExercise.getId()))
                .thenReturn(List.of(set));
        // when
        service.completeSet(userId, set.getId(), new CompleteWorkoutSetRequest(new BigDecimal("70"), 6));

        // then
        assertThat(set.getActualWeight()).isEqualByComparingTo("70");
        assertThat(set.getActualReps()).isEqualTo(6);
        assertThat(set.getCompletedAt()).isNotNull();
        assertThat(set.getStatus()).isEqualTo(WorkoutSetStatus.COMPLETED);
        assertThat(workoutExercise.getStatus()).isEqualTo(WorkoutExerciseStatus.COMPLETED);
        assertThat(workout.getStatus()).isEqualTo(WorkoutStatus.IN_PROGRESS);
        assertThat(workout.getCompletedAt()).isNull();
    }

    // completeSet должен отказывать в доступе, если подход принадлежит другому пользователю.
    @Test
    void completeSet_shouldDenyAccess_whenSetBelongsToAnotherUser() {
        // given
        WorkoutSet set = workoutSet(1, 1, WorkoutSetStatus.PENDING);
        when(workoutSetRepository.findById(set.getId())).thenReturn(Optional.of(set));

        // when
        Throwable failure = catchThrowable(() -> service.completeSet(UUID.randomUUID(), set.getId(),
                new CompleteWorkoutSetRequest(BigDecimal.TEN, 6)));

        // then
        assertThat(failure).isInstanceOf(AccessDeniedException.class);

        assertThat(set.getStatus()).isEqualTo(WorkoutSetStatus.PENDING);
        verify(workoutSetRepository, never()).save(any());
    }

    // completeSet должен отклонять запрос, если подход уже завершён.
    @Test
    void completeSet_shouldRejectRequest_whenSetIsAlreadyCompleted() {
        // given
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        WorkoutSet set = workoutSet(1, 1, WorkoutSetStatus.COMPLETED);
        when(workoutSetRepository.findById(set.getId())).thenReturn(Optional.of(set));

        // when
        Throwable failure = catchThrowable(() -> service.completeSet(userId, set.getId(),
                new CompleteWorkoutSetRequest(BigDecimal.TEN, 6)));

        // then
        assertThat(failure).isInstanceOf(IllegalStateException.class);

        verify(workoutSetRepository, never()).save(any());
    }

    // submitCheckpointRpe должен отклонять RPE, если в первом блоке есть незавершённые подходы.
    @Test
    void submitCheckpointRpe_shouldRejectRpe_whenFirstBlockHasPendingSets() {
        // given
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        when(workoutExerciseRepository.findById(workoutExercise.getId())).thenReturn(Optional.of(workoutExercise));
        when(workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExercise.getId()))
                .thenReturn(List.of(workoutSet(1, 1, WorkoutSetStatus.PENDING)));

        // when
        Throwable failure = catchThrowable(() -> service.submitCheckpointRpe(userId, workoutExercise.getId(), new BigDecimal("8")));

        // then
        assertThat(failure).isInstanceOf(IllegalStateException.class);

        assertThat(workoutExercise.getCheckpointRpe()).isNull();
        verify(workoutExerciseRepository, never()).save(any());
        verifyNoInteractions(excelCalculationService);
    }

    // submitCheckpointRpe должен обновлять только подходы, подлежащие обновлению, если первый блок завершён.
    @Test
    void submitCheckpointRpe_shouldUpdateOnlyEligibleSets_whenFirstBlockIsCompleted() {
        // given
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        BigDecimal rpe = new BigDecimal("8");
        WorkoutSet first = workoutSet(1, 1, WorkoutSetStatus.COMPLETED);
        WorkoutSet pending = workoutSet(2, 2, WorkoutSetStatus.PENDING);
        WorkoutSet completed = workoutSet(2, 3, WorkoutSetStatus.COMPLETED);
        first.setPlannedWeight(new BigDecimal("80"));
        completed.setPlannedWeight(new BigDecimal("75"));
        List<WorkoutSet> sets = List.of(first, pending, completed);
        List<StrengthStart> starts = List.of(new StrengthStart());
        List<RoundingSetting> settings = List.of(new RoundingSetting());
        when(workoutExerciseRepository.findById(workoutExercise.getId())).thenReturn(Optional.of(workoutExercise));
        when(workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExercise.getId())).thenReturn(sets);
        when(workoutExerciseRepository.findByWorkoutTrainingCycleIdAndCheckpointRpeIsNotNull(cycle.getId()))
                .thenReturn(List.of(workoutExercise));
        when(strengthStartService.getStrengthStarts(cycle.getId())).thenReturn(starts);
        when(roundingSettingService.getUserSettings(userId)).thenReturn(settings);
        when(excelCalculationService.calculateProgram(starts, settings, Map.of(new WorkoutExerciseKey(1, 1, 1), rpe)))
                .thenReturn(programWith(plannedSet(1, 1, "90"), plannedSet(2, 2, "70"), plannedSet(2, 3, "70")));
        when(workoutRepository.findByTrainingCycleIdOrderByWeekNumberAscDayNumber(cycle.getId()))
                .thenReturn(List.of(workout));
        when(workoutExerciseRepository.findByWorkoutTrainingCycleIdOrderByPosition(cycle.getId()))
                .thenReturn(List.of(workoutExercise));
        when(workoutSetRepository.findByWorkoutExerciseWorkoutTrainingCycleIdOrderByBlockNumberAscSetNumberAsc(cycle.getId()))
                .thenReturn(sets);

        // when
        service.submitCheckpointRpe(userId, workoutExercise.getId(), rpe);

        // then
        assertThat(workoutExercise.getCheckpointRpe()).isEqualByComparingTo(rpe);
        assertThat(first.getPlannedWeight()).isEqualByComparingTo("80");
        assertThat(pending.getPlannedWeight()).isEqualByComparingTo("70");
        assertThat(pending.getPlannedReps()).isEqualTo(6);
        assertThat(completed.getPlannedWeight()).isEqualByComparingTo("75");
    }

    // updatePlannedSets должен отклонять обновление, если структура подходов не совпадает.
    @Test
    void updatePlannedSets_shouldRejectUpdate_whenSetStructureDiffers() {
        // given
        when(workoutRepository.findByTrainingCycleIdOrderByWeekNumberAscDayNumber(cycle.getId()))
                .thenReturn(List.of(workout));
        when(workoutExerciseRepository.findByWorkoutTrainingCycleIdOrderByPosition(cycle.getId()))
                .thenReturn(List.of(workoutExercise));
        when(workoutSetRepository.findByWorkoutExerciseWorkoutTrainingCycleIdOrderByBlockNumberAscSetNumberAsc(cycle.getId()))
                .thenReturn(List.of(workoutSet(1, 1, WorkoutSetStatus.PENDING)));

        // when
        Throwable failure = catchThrowable(() -> service.updatePlannedSets(cycle, null, programWith(plannedSet(2, 1, "70"))));

        // then
        assertThat(failure).isInstanceOf(IllegalStateException.class).hasMessage("Не совпадает структура подходов");

        verify(workoutSetRepository, never()).saveAll(anyList());
    }

    // getTrainingProgram должен возвращать тренировки, если пользователь владеет циклом.
    @Test
    void getTrainingProgram_shouldReturnWorkouts_whenUserOwnsCycle() {
        // given
        when(trainingCycleRepository.findById(cycle.getId())).thenReturn(Optional.of(cycle));
        WorkoutResponse response = new WorkoutResponse(workout.getId(), 1, 1, WorkoutStatus.PLANNED, 1);
        when(workoutRepository.findProgramWorkouts(cycle.getId())).thenReturn(List.of(response));

        // when
        var program = service.getTrainingProgram(userId, cycle.getId());

        // then
        assertThat(program.cycleId()).isEqualTo(cycle.getId());
        assertThat(program.workouts()).containsExactly(response);
    }

    // getWorkoutDetails должен отказывать в доступе, если тренировка принадлежит другому пользователю.
    @Test
    void getWorkoutDetails_shouldDenyAccess_whenWorkoutBelongsToAnotherUser() {
        // given
        when(workoutRepository.findById(workout.getId())).thenReturn(Optional.of(workout));

        // when
        Throwable failure = catchThrowable(() -> service.getWorkoutDetails(UUID.randomUUID(), workout.getId()));

        // then
        assertThat(failure).isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(workoutExerciseRepository, workoutSetRepository);
    }

    // changeRoundingSetting должен сохранять шаг без пересчёта, если у пользователя нет активного цикла.
    @Test
    void changeRoundingSetting_shouldSaveStepWithoutRecalculating_whenUserHasNoActiveCycle() {
        // given
        BigDecimal step = new BigDecimal("7.5");
        when(trainingCycleRepository.findByUserIdAndStatus(userId, CycleStatus.ACTIVE)).thenReturn(Optional.empty());

        // when
        service.changeRoundingSetting(userId, exercise.getId(), step);

        // then
        verify(roundingSettingService).updateSetting(userId, exercise.getId(), step);
        verifyNoInteractions(excelCalculationService, strengthStartService, workoutRepository);
    }

    @Test
    void startWorkout_shouldKeepTimestampAndResults_whenRetried() {
        when(workoutRepository.findById(workout.getId())).thenReturn(Optional.of(workout));

        service.startWorkout(userId, workout.getId());
        var startedAt = workout.getStartedAt();
        service.startWorkout(userId, workout.getId());

        assertThat(workout.getStatus()).isEqualTo(WorkoutStatus.IN_PROGRESS);
        assertThat(startedAt).isNotNull();
        assertThat(workout.getStartedAt()).isEqualTo(startedAt);
        verifyNoInteractions(workoutExerciseRepository, workoutSetRepository);
    }

    @Test
    void submitCheckpointRpe_shouldRejectRpe_whenExerciseHasOnlyWorkingSets() {
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        WorkoutSet working = workoutSet(2, 1, WorkoutSetStatus.PENDING);
        when(workoutExerciseRepository.findById(workoutExercise.getId())).thenReturn(Optional.of(workoutExercise));
        when(workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExercise.getId()))
                .thenReturn(List.of(working));

        assertThat(catchThrowable(() -> service.submitCheckpointRpe(userId, workoutExercise.getId(), BigDecimal.TEN)))
                .isInstanceOf(IllegalStateException.class);
        assertThat(workoutExercise.getCheckpointRpe()).isNull();
        verifyNoInteractions(excelCalculationService);
    }

    @Test
    void completeSet_shouldCompleteExercise_whenExerciseHasOnlyWorkingSets() {
        workout.setStatus(WorkoutStatus.IN_PROGRESS);
        WorkoutSet working = workoutSet(2, 1, WorkoutSetStatus.PENDING);
        when(workoutSetRepository.findById(working.getId())).thenReturn(Optional.of(working));
        when(workoutSetRepository.findByWorkoutExerciseIdOrderByBlockNumberAscSetNumberAsc(workoutExercise.getId()))
                .thenReturn(List.of(working));

        service.completeSet(userId, working.getId(), new CompleteWorkoutSetRequest(BigDecimal.ZERO, 6));

        assertThat(working.getStatus()).isEqualTo(WorkoutSetStatus.COMPLETED);
        assertThat(workoutExercise.getStatus()).isEqualTo(WorkoutExerciseStatus.COMPLETED);
    }

    private WorkoutSet workoutSet(int block, int number, WorkoutSetStatus status) {
        WorkoutSet set = new WorkoutSet();
        set.setId(UUID.randomUUID());
        set.setWorkoutExercise(workoutExercise);
        set.setBlockNumber(block);
        set.setSetNumber(number);
        set.setStatus(status);
        return set;
    }

    private CalculatedProgram programWith(CalculatedProgram.SetData... sets) {
        return new CalculatedProgram(List.of(new CalculatedProgram.WorkoutData(1, 1,
                List.of(new CalculatedProgram.ExerciseData(exercise.getName(), 1, List.of(sets))))));
    }

    private CalculatedProgram.SetData plannedSet(int block, int number, String weight) {
        return new CalculatedProgram.SetData(block, number, new BigDecimal(weight), null, 6, null);
    }
}
