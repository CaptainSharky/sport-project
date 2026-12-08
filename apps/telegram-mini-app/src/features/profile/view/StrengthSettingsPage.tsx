import { useState } from 'react';
import { Box, TextField, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { useStrengthSettings } from '../model/useStrengthSettings';

const inputStyles = {
  '& .MuiOutlinedInput-root': {
    color: 'text.primary',
    borderRadius: '22px',
    height: 42,

    '& fieldset': {
      borderColor: '#405052',
    },

    '&:hover fieldset': {
      borderColor: '#B6C2C2',
    },

    '&.Mui-focused fieldset': {
      borderColor: '#C8F866',
    },
  },

  '& input': {
    py: 1,
    px: 1.5,
  },
};

export function StrengthSettingsPage() {
  const navigate = useNavigate();

  const [showErrors, setShowErrors] = useState(false);

  const {
    exercises,
    values,
    loading,
    saving,
    error,
    saveError,
    noActiveCycle,
    allValid,
    hasChanges,
    updateValue,
    isWeightValid,
    isRepsValid,
    save,
    reload,
  } = useStrengthSettings();

  async function handleSave() {
    setShowErrors(true);

    if (!allValid || !hasChanges || saving) {
      return;
    }

    const success = await save();

    if (success) {
      navigate('/profile', { replace: true });
    }
  }

  return (
    <WorkoutShell>
      {/* Кнопка назад */}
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
          cursor: 'pointer',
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
          fontSize: 20,
          fontWeight: 700,
          mb: 1,
        }}
      >
        Изменить силовые показатели
      </Typography>

      <Typography
        sx={{
          fontSize: 14,
          color: 'text.secondary',
          lineHeight: 1.5,
          mb: 2,
        }}
      >
        Обнови стартовые значения веса и повторений
        для текущей тренировочной программы.
      </Typography>

      {/* Загрузка */}
      {loading && (
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка силовых показателей...
        </Typography>
      )}

      {/* Ошибка загрузки */}
      {!loading && error && (
        <Box>
          <Typography
            role="alert"
            sx={{
              color: 'error.main',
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

      {/* Отсутствие активной программы */}
      {!loading && !error && noActiveCycle && (
        <Box
          sx={{
            bgcolor: 'background.paper',
            borderRadius: '16px',
            p: 2,
          }}
        >
          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: 14,
              mb: 2,
            }}
          >
            У тебя пока нет активной тренировочной
            программы.
          </Typography>

          <PrimaryButton
            onClick={() => navigate('/home')}
          >
            На главную страницу
          </PrimaryButton>
        </Box>
      )}

      {!loading && !error && !noActiveCycle && (
        <>
          {/* Информация об изменениях */}
          <Box
            sx={{
              bgcolor: '#273E30',
              borderRadius: '18px',
              p: 2,
              mb: 2,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mb: 1,
              }}
            >
              <AppIcon
                name="circle-check"
                size={21}
              />

              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Обновление программы
              </Typography>
            </Box>

            <Typography
              sx={{
                fontSize: 13,
                color: 'text.secondary',
                lineHeight: 1.5,
              }}
            >
              После сохранения программа пересчитает
              нагрузку для будущих тренировок.
              Результаты выполненных подходов сохранятся.
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: 12,
              color: 'text.secondary',
              mb: 1,
            }}
          >
            УПРАЖНЕНИЯ
          </Typography>

          {exercises.length !== 11 && (
            <Box sx={{ mb: 2 }}>
              <Typography
                role="alert"
                sx={{
                  fontSize: 13,
                  color: 'error.main',
                  mb: 1,
                }}
              >
                Не удалось получить полный список
                силовых показателей.
              </Typography>

              <PrimaryButton onClick={reload}>
                Повторить загрузку
              </PrimaryButton>
            </Box>
          )}

          {/* Карточки упражнений */}
          <Box
            sx={{
              display: 'grid',
              gap: 1.5,
            }}
          >
            {exercises.map(exercise => {
              const value = values[exercise.exerciseId];

              if (!value) return null;

              const isBodyweight = exercise.exerciseId === 2;

              return (
                <Box
                  key={exercise.exerciseId}
                  sx={{
                    bgcolor: 'background.paper',
                    borderRadius: '16px',
                    p: 1.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 14,
                      fontWeight: 600,
                      mb: 1,
                    }}
                  >
                    {exercise.exerciseName}
                  </Typography>

                  {/* Сохранённые показатели */}
                  <Typography
                    sx={{
                      fontSize: 12,
                      color: 'text.secondary',
                      mb: 1.5,
                    }}
                  >
                    Текущий старт:{' '}
                    {exercise.weight == null
                      ? 'собственный вес'
                      : `${exercise.weight} кг`}
                    {' × '}
                    {exercise.repetitions}
                  </Typography>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(2, minmax(0, 1fr))',
                      gap: 1.5,
                    }}
                  >
                    {/* Вес */}
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 12,
                          color: 'text.secondary',
                          mb: 0.5,
                        }}
                      >
                        Новый вес, кг
                      </Typography>

                      <TextField
                        fullWidth
                        size="small"
                        type="text"
                        disabled={saving}
                        placeholder={
                          isBodyweight ? 'Без веса' : '0'
                        }
                        value={value.weight}
                        onChange={event =>
                          updateValue(
                            exercise.exerciseId,
                            'weight',
                            event.target.value,
                          )
                        }
                        error={
                          showErrors &&
                          !isWeightValid(exercise)
                        }
                        slotProps={{
                          htmlInput: {
                            inputMode: 'decimal',
                            'aria-label':
                              `Вес: ${exercise.exerciseName}`,
                          },
                        }}
                        sx={inputStyles}
                      />
                    </Box>

                    {/* Повторения */}
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 12,
                          color: 'text.secondary',
                          mb: 0.5,
                        }}
                      >
                        Повторения
                      </Typography>

                      <TextField
                        fullWidth
                        size="small"
                        type="text"
                        disabled={saving}
                        value={value.reps}
                        onChange={event =>
                          updateValue(
                            exercise.exerciseId,
                            'reps',
                            event.target.value,
                          )
                        }
                        error={
                          showErrors &&
                          !isRepsValid(exercise)
                        }
                        slotProps={{
                          htmlInput: {
                            inputMode: 'numeric',
                            'aria-label':
                              `Повторения: ${exercise.exerciseName}`,
                          },
                        }}
                        sx={inputStyles}
                      />
                    </Box>
                  </Box>

                  {isBodyweight && (
                    <Typography
                      sx={{
                        fontSize: 11,
                        color: 'text.secondary',
                        mt: 1,
                      }}
                    >
                      Оставь вес пустым для подтягиваний
                      без дополнительного отягощения.
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Box>

          {/* Ошибки валидации */}
          {showErrors && !allValid && (
            <Typography
              role="alert"
              sx={{
                color: 'error.main',
                fontSize: 13,
                mt: 2,
              }}
            >
              Укажи корректный вес от 0 кг,
              не более двух знаков после запятой
              и от 1 до 10 повторений.
            </Typography>
          )}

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

          {/* Сохранение */}
          <Box sx={{ mt: 3, mb: 2 }}>
            <PrimaryButton
              onClick={handleSave}
              disabled={
                saving ||
                exercises.length !== 11 ||
                (allValid && !hasChanges)
              }
              endIcon={
                <AppIcon
                  name="arrow-right"
                  size={16}
                  dark
                />
              }
            >
              {saving
                ? 'Сохраняем показатели...'
                : 'Сохранить изменения'}
            </PrimaryButton>
          </Box>
        </>
      )}
    </WorkoutShell>
  );
}