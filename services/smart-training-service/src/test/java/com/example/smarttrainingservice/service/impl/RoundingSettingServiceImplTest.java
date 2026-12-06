package com.example.smarttrainingservice.service.impl;

import com.example.smarttrainingservice.entity.Exercise;
import com.example.smarttrainingservice.entity.RoundingSetting;
import com.example.smarttrainingservice.repository.ExerciseRepository;
import com.example.smarttrainingservice.repository.RoundingSettingRepository;
import com.example.smarttrainingservice.repository.TrainingCycleRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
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
class RoundingSettingServiceImplTest {

    private final UUID userId = UUID.randomUUID();

    @Mock
    private RoundingSettingRepository repository;
    @Mock
    private ExerciseRepository exerciseRepository;
    @Mock
    private TrainingCycleRepository trainingCycleRepository;
    @InjectMocks
    private RoundingSettingServiceImpl service;

    // getUserSettings должен сохранять значения по умолчанию, если у пользователя нет настроек.
    @Test
    void getUserSettings_shouldPersistDefaults_whenUserHasNoSettings() {
        // given
        Exercise bench = new Exercise();
        Exercise pullups = new Exercise();
        when(repository.findByUserId(userId)).thenReturn(List.of());
        when(exerciseRepository.findAll()).thenReturn(List.of(bench, pullups));
        when(repository.saveAll(anyList())).thenAnswer(call -> call.getArgument(0));

        // when
        List<RoundingSetting> settings = service.getUserSettings(userId);

        // then
        assertThat(settings).extracting(RoundingSetting::getExercise).containsExactly(bench, pullups);
        assertThat(settings).allSatisfy(setting -> {
            assertThat(setting.getUserId()).isEqualTo(userId);
            assertThat(setting.getRoundingStep()).isEqualByComparingTo("2.5");
        });
    }

    // getUserSettings должен возвращать существующие настройки, если они есть у пользователя.
    @Test
    void getUserSettings_shouldReturnExistingSettings_whenUserHasSettings() {
        // given
        RoundingSetting existing = new RoundingSetting();
        when(repository.findByUserId(userId)).thenReturn(List.of(existing));

        // when
        List<RoundingSetting> settings = service.getUserSettings(userId);

        // then
        assertThat(settings).containsExactly(existing);
        verify(repository, never()).saveAll(anyList());
        verifyNoInteractions(exerciseRepository);
    }

    // updateSetting должен сохранять новый шаг, если пользователь и упражнение совпадают.
    @Test
    void updateSetting_shouldPersistNewStep_whenUserAndExerciseMatch() {
        // given
        RoundingSetting setting = new RoundingSetting();
        when(repository.findByUserIdAndExerciseId(userId, 1L)).thenReturn(Optional.of(setting));

        // when
        service.updateSetting(userId, 1L, new BigDecimal("7.5"));

        // then
        assertThat(setting.getRoundingStep()).isEqualByComparingTo("7.5");
        verify(repository).save(setting);
    }

    // updateSetting должен отклонять запрос, если настройка отсутствует.
    @Test
    void updateSetting_shouldRejectRequest_whenSettingIsMissing() {
        // given
        when(repository.findByUserIdAndExerciseId(userId, 1L)).thenReturn(Optional.empty());

        // when
        Throwable failure = catchThrowable(() -> service.updateSetting(userId, 1L, BigDecimal.TEN));

        // then
        assertThat(failure).isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any());
    }
}
