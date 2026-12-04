package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.dto.ExerciseResponse;
import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExerciseServiceImplTest {

    @Mock
    private ExerciseRepository repository;
    @InjectMocks
    private ExerciseServiceImpl service;

    // getExercises должен возвращать преобразованные упражнения по порядку, если в каталоге есть записи.
    @Test
    void getExercises_shouldReturnMappedExercisesInOrder_whenCatalogHasEntries() {
        // given
        Exercise bench = new Exercise();
        bench.setId(42L);
        bench.setName("Жим штанги лёжа");
        Exercise pullups = new Exercise();
        pullups.setId(10L);
        pullups.setName("Подтягивания");
        when(repository.findAllByOrderBySortOrder()).thenReturn(List.of(bench, pullups));

        // when
        List<ExerciseResponse> exercises = service.getExercises();

        // then
        assertThat(exercises).containsExactly(
                new ExerciseResponse(42L, "Жим штанги лёжа"),
                new ExerciseResponse(10L, "Подтягивания")
        );
    }

    // getExercises должен возвращать пустой список, если каталог пуст.
    @Test
    void getExercises_shouldReturnEmptyList_whenCatalogIsEmpty() {
        // given
        when(repository.findAllByOrderBySortOrder()).thenReturn(List.of());

        // when
        List<ExerciseResponse> exercises = service.getExercises();

        // then
        assertThat(exercises).isEmpty();
    }
}
