import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import type { Exercise, StrengthRecommendation, StrengthStart, StrengthStartInput } from '../../../shared/api/trainingTypes';
import { useApiResource } from '../../../shared/api/useApiResource';
import { useAction } from '../../../shared/api/useAction';
import { confirmedWrite } from '../../../shared/api/writeConfirmation';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useTraining } from '../../program/model/TrainingContext';
import { trainingEntry } from '../../program/model/trainingOverview';
import { usesBodyWeight, validWeight } from '../../workout/model/workoutFlow';
import { Box, TextField, Typography } from '@mui/material';

import { BottomNav } from '../../../shared/ui/BottomNav';
import { AppHeader } from '../../../shared/ui/AppHeader';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';

type ExerciseValue = { weight: string; reps: string };

type StrengthFormProps = {
  exercises: Exercise[];
  starts?: StrengthStart[];
  recommendations?: StrengthRecommendation[];
  backTo?: string;
  onSave: (values: StrengthStartInput[]) => Promise<void>;
};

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

export async function createCycle(values: StrengthStartInput[]) {
  const cycle = await confirmedWrite(trainingApi.activeCycle, () => trainingApi.createCycle(values), Boolean);
  if (!cycle) throw new Error('Создание программы не подтверждено.');
  return cycle;
}

export function StrengthSetupPage() {
  const overview = useTraining();
  if (!overview.data) return <WorkoutShell><RequestStatus {...overview} /></WorkoutShell>;
  if (overview.data.stage !== 'new') return <Navigate to={trainingEntry(overview.data)} replace />;
  return <InitialStrengthForm />;
}

function InitialStrengthForm() {
  const exercises = useApiResource('exercise-catalog', trainingApi.exercises);
  const overview = useTraining();
  const navigate = useNavigate();
  if (!exercises.data) return <WorkoutShell><RequestStatus {...exercises} /></WorkoutShell>;
  return <StrengthForm exercises={exercises.data} onSave={async values => {
    await createCycle(values);
    overview.retry();
    navigate('/home', { replace: true });
  }} />;
}

export function StrengthForm({ exercises, starts, recommendations, backTo, onSave }: StrengthFormProps) {
  const navigate = useNavigate();
  const action = useAction();
  const recommended = new Map(recommendations?.map(entry => [entry.exerciseId, entry]));
  const [values, setValues] = useState<Record<number, ExerciseValue>>(() => {
    const existing = new Map(starts?.map(entry => [entry.exerciseId, entry]));
    return Object.fromEntries(exercises.map(exercise => {
      const initial = existing.get(exercise.id);
      const recommendation = recommended.get(exercise.id);
      return [exercise.id, {
        weight: String((recommendation ? recommendation.recommendedWeight : initial?.weight) ?? ''),
        reps: String((recommendation ? recommendation.recommendedReps : initial?.repetitions) ?? ''),
      }];
    }));
  });
  const [showErrors, setShowErrors] = useState(false);

  function updateValue(id: number, field: keyof ExerciseValue, value: string) {
    setValues(previous => ({ ...previous, [id]: { ...previous[id], [field]: value } }));
  }

  function toInput(exercise: Exercise): StrengthStartInput | null {
    const value = values[exercise.id];
    const repetitions = Number(value.reps);
    const weight = value.weight.trim() === '' ? null : Number(value.weight.replace(',', '.'));
    if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10) return null;
    if (weight === null ? !usesBodyWeight(exercise.name) : !validWeight(weight)) return null;
    return { exerciseId: exercise.id, weight, repetitions };
  }

  const allValid = exercises.length > 0 && exercises.every(exercise => toInput(exercise) !== null);
  const title = recommendations ? 'Твои новые силовые' : starts ? 'Изменить силовые показатели' : 'Стартовые силовые показатели';

  function handleContinue() {
    setShowErrors(true);
    if (!allValid) return;
    const input = exercises.flatMap(exercise => toInput(exercise) ?? []);
    void action.run(() => onSave(input));
  }


  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 520,
          mx: 'auto',
          px: 2,
          pt: 'max(12px, env(safe-area-inset-top))',
          pb: 'max(20px, env(safe-area-inset-bottom))',
        }}
      >
        <AppHeader />

        <Box component="main" sx={{ pt: 2 }}>
        <Box component="form" noValidate onSubmit={event => { event.preventDefault(); handleContinue(); }}>
          <Box
            component="button"
            type="button"
            onClick={() => navigate(backTo ?? (starts ? '/profile' : '/welcome'))}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              bgcolor: 'transparent',
              border: 0,
              color: 'text.secondary',
              mb: 2,
              p: 0,
              cursor: 'pointer',
            }}
          >
            <AppIcon
              name="arrow-left"
              size={20}
              inactive
            />

            <Typography sx={{ fontSize: 14 }}>
              Назад
            </Typography>
          </Box>

          <Typography
            component="h1"
            sx={{
              fontSize: 18,
              fontWeight: 700,
              mb: 1,
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: 14,
              lineHeight: 1.4,
              mb: 2,
            }}
          >
            {recommendations
              ? 'Проверь рекомендованные стартовые результаты. При необходимости измени их перед запуском новой программы.'
              : 'Введи вес и число повторений до отказа. Эти данные можно изменить позже в настройках.'}
          </Typography>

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
                {recommendations ? 'Рекомендации программы' : 'Как заполнить'}
              </Typography>
            </Box>

            <Typography
              sx={{
                color: 'text.secondary',
                fontSize: 14,
                lineHeight: 1.4,
              }}
            >
              {recommendations
                ? 'Программа использует рабочие результаты предыдущего цикла. Для старта укажи от 1 до 10 повторений.'
                : 'Например, для 80 кг на 5 повторений введи 80 и 5.'}
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: 11,
              color: 'text.secondary',
              mb: 1,
            }}
          >
            УПРАЖНЕНИЯ
          </Typography>

          <Box
            sx={{
              height: 5,
              bgcolor: '#405052',
              borderRadius: 5,
              mb: 1.5,
            }}
          />

          <Box
            sx={{
              display: 'grid',
              gap: 1.5,
            }}
          >
            {exercises.map((exercise, index) => {
              const value = values[exercise.id];
              const recommendation = recommended.get(exercise.id);
              const bodyWeight = usesBodyWeight(exercise.name);
              const invalidWeight = value.weight.trim() === '' ? !bodyWeight : !validWeight(Number(value.weight.replace(',', '.')));
              const repetitions = Number(value.reps);
              const invalidReps = !Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10;

              return (
                <Box
                  key={index + 1}
                  sx={{
                    bgcolor: 'background.paper',
                    borderRadius: '14px',
                    p: 1.5,
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      mb: 1.5,
                    }}
                  >
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        bgcolor: '#314D36',
                        color: 'primary.main',
                        borderRadius: '9px',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {index + 1}
                    </Box>

                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 500,
                      }}
                    >
                      {exercise.name}
                    </Typography>
                  </Box>

                  {recommendation && (
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mb: 1 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Предыдущий старт<br />{recommendation.previousWeight ?? 'Свой вес'}{recommendation.previousWeight !== null && ' кг'} × {recommendation.previousReps}</Typography>
                      <Typography variant="caption" sx={{ color: 'primary.main' }}>Рекомендовано<br />{recommendation.recommendedWeight ?? 'Свой вес'}{recommendation.recommendedWeight !== null && ' кг'} × {recommendation.recommendedReps}</Typography>
                    </Box>
                  )}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 1.5,
                    }}
                  >
                    {(!bodyWeight || starts || recommendations) && (
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          sx={{
                            color: 'text.secondary',
                            fontSize: 12,
                            mb: 0.5,
                          }}
                        >
                          Вес, кг
                        </Typography>

                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          placeholder="0"
                          value={value.weight}
                          onChange={(event) =>
                            updateValue(
                              exercise.id,
                              'weight',
                              event.target.value
                            )
                          }
                          error={showErrors && invalidWeight}
                          disabled={action.busy}
                          slotProps={{
                            htmlInput: {
                              min: 0,
                              step: 0.01,
                              inputMode: 'decimal',
                              'aria-label':
                                `Вес: ${exercise.name}`,
                            },
                          }}
                          sx={inputStyles}
                        />
                      </Box>
                    )}

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          color: 'text.secondary',
                          fontSize: 12,
                          mb: 0.5,
                        }}
                      >
                        Повторения
                      </Typography>

                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        placeholder="0"
                        value={value.reps}
                        onChange={(event) =>
                          updateValue(
                            exercise.id,
                            'reps',
                            event.target.value
                          )
                        }
                        error={(showErrors || Boolean(recommendation)) && invalidReps}
                        helperText={recommendation && invalidReps ? 'Укажи от 1 до 10' : undefined}
                        disabled={action.busy}
                        slotProps={{
                          htmlInput: {
                            min: 1,
                            max: 10,
                            step: 1,
                            inputMode: 'numeric',
                            'aria-label':
                              `Повторения: ${exercise.name}`,
                          },
                        }}
                        sx={inputStyles}
                      />
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {showErrors && !allValid && (
            <Typography
              role="alert"
              sx={{
                color: '#F08078',
                fontSize: 13,
                mt: 2,
              }}
            >
              Проверь вес и укажи от 1 до 10 повторений для каждого упражнения.
            </Typography>
          )}

          <RequestStatus error={action.error} />
          <Box sx={{ mt: 3 }}>
            <PrimaryButton
              type="submit"
              disabled={action.busy}
              endIcon={
                <AppIcon
                  name="arrow-right"
                  size={16}
                  dark
                />
              }
            >
              {action.busy ? 'Сохраняем…' : recommendations ? 'Продолжить' : starts ? 'Сохранить показатели' : 'Создать программу'}
            </PrimaryButton>
          </Box>
        </Box>
        </Box>
      </Box>
      {(starts || recommendations) && <BottomNav />}
    </Box>
  );
}
