package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.StrengthStartRequest;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.StrengthStart;
import com.example.smarttrainingservice.entity.TrainingCycle;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.StrengthStartRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StrengthStartServiceImplTest {

    @Mock
    private StrengthStartRepository repository;
    @Mock
    private ExerciseRepository exerciseRepository;
    @InjectMocks
    private StrengthStartServiceImpl service;

    // saveStrengthStarts должен записывать стартовые показатели, если упражнение существует.
    @Test
    void saveStrengthStarts_shouldPersistStartingValues_whenExerciseExists() {
        // given
        TrainingCycle cycle = new TrainingCycle();
        Exercise exercise = new Exercise();
        BigDecimal weight = new BigDecimal("82.5");
        exercise.setId(1L);
        when(exerciseRepository.findAllByOrderBySortOrder()).thenReturn(List.of(exercise));
        when(repository.saveAll(anyList())).thenAnswer(call -> call.getArgument(0));

        // when
        List<StrengthStart> result = service.saveStrengthStarts(cycle,
                List.of(new StrengthStartRequest(1L, weight, 6)));

        // then
        assertThat(result).singleElement().satisfies(start -> {
            assertThat(start.getTrainingCycle()).isSameAs(cycle);
            assertThat(start.getExercise()).isSameAs(exercise);
            assertThat(start.getWeight()).isEqualByComparingTo(weight);
            assertThat(start.getRepetitions()).isEqualTo(6);
        });
    }

    // saveStrengthStarts должен отклонять весь набор, если упражнение отсутствует.
    @Test
    void saveStrengthStarts_shouldRejectEntireBatch_whenExerciseIsMissing() {
        // given
        Exercise exercise = new Exercise();
        exercise.setId(1L);
        when(exerciseRepository.findAllByOrderBySortOrder()).thenReturn(List.of(exercise));

        // when
        Throwable failure = catchThrowable(() -> service.saveStrengthStarts(new TrainingCycle(), List.of(
                new StrengthStartRequest(1L, BigDecimal.TEN, 6),
                new StrengthStartRequest(2L, BigDecimal.TEN, 8)
        )));

        // then
        assertThat(failure).isInstanceOf(IllegalArgumentException.class);

        verifyNoInteractions(repository);
    }

    // getStrengthStarts должен возвращать стартовые показатели, если они сохранены в цикле.
    @Test
    void getStrengthStarts_shouldReturnStartingValues_whenCycleHasSavedValues() {
        // given
        UUID cycleId = UUID.randomUUID();
        StrengthStart start = new StrengthStart();
        when(repository.findByTrainingCycleIdOrderByExerciseSortOrder(cycleId)).thenReturn(List.of(start));

        // when
        List<StrengthStart> starts = service.getStrengthStarts(cycleId);

        // then
        assertThat(starts).containsExactly(start);
    }
}
