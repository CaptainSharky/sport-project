import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { useRoundingSettings } from '../model/useRoundingSettings';

type StepButtonProps = {
  direction: -1 | 1;
  disabled: boolean;
  onClick: () => void;
  label: string;
};

function StepButton({
  direction,
  disabled,
  onClick,
  label,
}: StepButtonProps) {
  return (
    <Box
      component="button"
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: 44,
        height: 44,
        border: 0,
        borderRadius: '12px',
        bgcolor: '#344849',
        color: 'text.primary',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
        cursor: 'pointer',
        fontSize: 24,
        fontWeight: 600,
        lineHeight: 1,

        '&:disabled': {
          opacity: 0.4,
          cursor: 'default',
        },

        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
        },

        '&:active:not(:disabled)': {
          bgcolor: '#405758',
        },
      }}
    >
      {direction === -1 ? '−' : '+'}
    </Box>
  );
}

export function RoundingSettingsPage() {
  const navigate = useNavigate();

  const {
    exercises,
    values,
    loading,
    saving,
    error,
    saveError,
    hasChanges,
    minStep,
    maxStep,
    changeStep,
    save,
    reload,
  } = useRoundingSettings();

  async function handleSave() {
    const success = await save();

    if (success) {
      navigate('/profile', { replace: true });
    }
  }

  return (
    <WorkoutShell>
      {/* Возвращение в профиль */}
      <Box
        component="button"
        type="button"
        disabled={saving}
        onClick={() => navigate('/profile')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: 'transparent',
          border: 0,
          color: 'text.secondary',
          p: 0,
          mb: 2,
          cursor: saving ? 'default' : 'pointer',
        }}
      >
        <AppIcon
          name="arrow-left"
          size={20}
        />

        <Typography sx={{ fontSize: 13 }}>
          Профиль и настройки
        </Typography>
      </Box>

      {/* Заголовок */}
      <Typography
        component="h1"
        sx={{
          fontSize: 18,
          fontWeight: 600,
          mb: 1.5,
        }}
      >
        Округление рабочих весов
      </Typography>

      <Typography
        sx={{
          fontSize: 14,
          color: 'text.secondary',
          lineHeight: 1.5,
          mb: 2,
        }}
      >
        Все упражнения одним списком,
        с индивидуальным шагом округления.
      </Typography>

      {/* Загрузка */}
      {loading && (
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка настроек...
        </Typography>
      )}

      {/* Ошибка загрузки */}
      {!loading && error && (
        <Box>
          <Typography
            role="alert"
            sx={{
              color: 'error.main',
              fontSize: 14,
              mb: 2,
            }}
          >
            {error}
          </Typography>

          <PrimaryButton onClick={reload}>
            Повторить загрузку
          </PrimaryButton>
        </Box>
      )}

      {/* Пустой список */}
      {!loading && !error && exercises.length === 0 && (
        <Typography sx={{ color: 'text.secondary' }}>
          Настройки округления пока недоступны.
        </Typography>
      )}

      {/* Карточки упражнений */}
      {!loading && !error && exercises.length > 0 && (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 1.5,
            }}
          >
            {exercises.map(exercise => {
              const value =
                values[exercise.exerciseId];

              return (
                <Box
                  key={exercise.exerciseId}
                  sx={{
                    bgcolor: 'background.paper',
                    borderRadius: '18px',
                    p: 2,
                  }}
                >
                  {/* Название упражнения */}
                  <Typography
                    sx={{
                      fontSize: 14,
                      fontWeight: 500,
                      mb: 1.5,
                    }}
                  >
                    {exercise.exerciseName}
                  </Typography>

                  {/* Настройка шага */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 14,
                        color: 'text.secondary',
                      }}
                    >
                      Шаг, кг
                    </Typography>

                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                      }}
                    >
                      <StepButton
                        direction={-1}
                        disabled={
                          saving || value <= minStep
                        }
                        label={`Уменьшить шаг: ${exercise.exerciseName}`}
                        onClick={() =>
                          changeStep(
                            exercise.exerciseId,
                            -1,
                          )
                        }
                      />

                      <Typography
                        aria-live="polite"
                        sx={{
                          minWidth: 32,
                          textAlign: 'center',
                          fontSize: 16,
                          fontWeight: 500,
                          color: 'primary.main',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {value.toLocaleString('ru-RU', {
                          maximumFractionDigits: 2,
                          useGrouping: false,
                        })}
                      </Typography>

                      <StepButton
                        direction={1}
                        disabled={
                          saving || value >= maxStep
                        }
                        label={`Увеличить шаг: ${exercise.exerciseName}`}
                        onClick={() =>
                          changeStep(
                            exercise.exerciseId,
                            1,
                          )
                        }
                      />
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {/* Ошибка сохранения */}
          {saveError && (
            <Typography
              role="alert"
              sx={{
                color: 'error.main',
                fontSize: 13,
                mt: 2,
              }}
            >
              {saveError}
            </Typography>
          )}

          {/* Кнопка сохранения */}
          <Box sx={{ mt: 3, mb: 2 }}>
            <PrimaryButton
              onClick={handleSave}
              disabled={saving || !hasChanges}
            >
              {saving
                ? 'Сохраняем настройки...'
                : 'Сохранить настройки'}
            </PrimaryButton>
          </Box>
        </>
      )}
    </WorkoutShell>
  );
}