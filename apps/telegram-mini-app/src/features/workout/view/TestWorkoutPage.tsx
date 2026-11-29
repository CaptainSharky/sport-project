
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Box,
  Collapse,
  Slider,
  TextField,
  Typography,
} from '@mui/material';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import {
  getTestResults,
  getTestResult,
  saveTestResult,
  type TestResult,
} from '../model/testWorkoutData';

import { getWorkoutExercises } from '../model/workoutData';
import { useWorkout } from '../model/WorkoutContext';

type DraftResult = {
  weight: string;
  reps: string;
  rpe: number;
};

export function TestWorkoutPage() {
  const navigate = useNavigate();
  const { day: dayParam } = useParams();

  const day = Number(dayParam);

  const { selectedWeek, start } = useWorkout();

  const exercises = getWorkoutExercises(day);

  const [results, setResults] = useState<TestResult[]>(
    () => getTestResults()
  );

  const [openedId, setOpenedId] = useState<number | null>(
    null
  );

  const [drafts, setDrafts] = useState<
    Record<number, DraftResult>
  >({});

  const [error, setError] = useState('');

  // Проверка сохранения конкретного упражнения.
  function findResult(name: string) {
    const stored = getTestResult(name);

    if (!stored) return null;

    return (
      results.find(
        (result) =>
          result.exerciseName.toLowerCase() ===
          stored.exerciseName.toLowerCase()
      ) ?? stored
    );
  }

  // Обновление введённых значений.
  function updateDraft(
    id: number,
    field: keyof DraftResult,
    value: string | number
  ) {
    setDrafts((previous) => ({
      ...previous,
      [id]: {
        weight: previous[id]?.weight ?? '',
        reps: previous[id]?.reps ?? '',
        rpe: previous[id]?.rpe ?? 8,
        [field]: value,
      },
    }));
  }

  // Сохранение тестовых данных одного упражнения.
  function saveExercise(id: number) {
    const exercise = exercises.find(
      (item) => item.id === id
    );

    if (!exercise) return;

    const draft = drafts[id];

    const weight = Number(draft?.weight);
    const reps = Number(draft?.reps);
    const rpe = draft?.rpe ?? 8;

    const requiresWeight =
      exercise.requiresWeight !== false;

    const weightValid =
      !requiresWeight ||
      (
        draft?.weight.trim() !== '' &&
        Number.isFinite(weight) &&
        weight > 0
      );

    const repsValid =
      draft?.reps.trim() !== '' &&
      Number.isInteger(reps) &&
      reps >= 1 &&
      reps <= 30;

    if (!draft || !weightValid || !repsValid) {
      setError(
        'Введи корректный вес и число повторений.'
      );
      return;
    }

    const result: TestResult = {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      weight: requiresWeight ? weight : 0,
      reps,
      rpe,
    };

    // Сохраняем сразу, а не только в конце тренировки.
    saveTestResult(result);

    setResults(getTestResults());
    setError('');
    setOpenedId(null);
  }

  // Проверяем только наличие данных для всех упражнений.
  const allTested = exercises.length > 0 &&
    exercises.every(
      (exercise) => findResult(exercise.name) !== null
    );

  function handleContinue() {
    if (!allTested) {
      setError(
        'Сначала запиши тестовые данные новых упражнений.'
      );
      return;
    }

    start(day);
    navigate(`/workout/${day}/active`);
  }

  if (exercises.length === 0) {
    return (
      <WorkoutShell>
        <Typography>
          Тренировка не найдена.
        </Typography>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell>
      <Box
        component="main"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          pt: 2,
        }}
      >
        <Typography
          sx={{
            color: 'primary.main',
            fontSize: 11,
            fontWeight: 600,
            mb: 1.5,
          }}
        >
          НЕДЕЛЯ {selectedWeek} · ДЕНЬ {day}
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontSize: 20,
            fontWeight: 700,
            mb: 1.5,
          }}
        >
          Тренировка {day}
        </Typography>

        <Typography
          sx={{
            fontSize: 14,
            lineHeight: 1.4,
            color: 'text.secondary',
            mb: 2,
          }}
        >
          Для новых упражнений запиши тестовые
          показатели. Ранее сохранённые данные
          повторно вводить не нужно.
        </Typography>

        <Box sx={{ display: 'grid', gap: 1.25 }}>
          {exercises.map((exercise) => {
            const saved = findResult(exercise.name);

            const draft = drafts[exercise.id] ?? {
              weight: '',
              reps: '',
              rpe: 8,
            };

            return (
              <Box
                key={exercise.id}
                sx={{
                  bgcolor: 'background.paper',
                  borderRadius: '18px',
                  overflow: 'hidden',
                }}
              >
                <Box
                  component="button"
                  type="button"
                  aria-expanded={openedId === exercise.id}
                  onClick={() => {
                    // Если тестовые данные уже сохранены,
                    // повторно открывать упражнение не нужно.
                    if (saved) return;

                    setOpenedId(
                      openedId === exercise.id ? null : exercise.id
                    );

                    setError('');
                  }}


                  sx={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    p: 1.5,
                    border: 0,
                    bgcolor: 'transparent',
                    color: 'text.primary',
                    cursor: saved ? 'default' : 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      border: '1px solid #718080',
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      fontSize: 13,
                    }}
                  >
                    {exercise.id}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {exercise.name}
                    </Typography>

                    <Typography
                      sx={{
                        color: 'primary.main',
                        fontSize: 11,
                        mt: 0.5,
                      }}
                    >
                      {saved
                        ? `RPE сохранён: ${saved.rpe.toFixed(1)}`
                        : 'Нужно ввести RPE'}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      bgcolor: '#314D36',
                      borderRadius: '12px',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AppIcon
                      name={
                        saved ? 'circle-check' : 'trending-up'
                      }
                      size={25}
                    />
                  </Box>
                </Box>

                
                  {!saved && (
                    <Collapse in={openedId === exercise.id}>
                    <Box
                      sx={{
                        px: 2,
                        pb: 2,
                        pt: 1,
                        borderTop: '1px solid #354243',
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 600,
                          mb: 1.5,
                        }}
                      >
                        Результат тестового подхода
                      </Typography>

                      <Box
                        sx={{
                          display: 'flex',
                          gap: 1.5,
                          mb: 2,
                        }}
                      >
                        {exercise.requiresWeight !== false && (
                          <TextField
                            fullWidth
                            label="Вес, кг"
                            type="number"
                            size="small"
                            value={draft.weight}
                            onChange={(event) =>
                              updateDraft(
                                exercise.id,
                                'weight',
                                event.target.value
                              )
                            }
                          />
                        )}

                        <TextField
                          fullWidth
                          label="Повторения"
                          type="number"
                          size="small"
                          value={draft.reps}
                          onChange={(event) =>
                            updateDraft(
                              exercise.id,
                              'reps',
                              event.target.value
                            )
                          }
                        />
                      </Box>

                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Typography sx={{ fontSize: 14 }}>
                          RPE тестового подхода
                        </Typography>

                        <Typography
                          sx={{
                            color: 'primary.main',
                            fontWeight: 700,
                          }}
                        >
                          {draft.rpe.toFixed(1)}
                        </Typography>
                      </Box>

                      <Slider
                        value={draft.rpe}
                        min={6}
                        max={10}
                        step={0.5}
                        onChange={(_, value) =>
                          updateDraft(
                            exercise.id,
                            'rpe',
                            value as number
                          )
                        }
                        valueLabelDisplay="auto"
                        sx={{ color: 'primary.main' }}
                      />

                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 2,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: 12,
                            color: 'text.secondary',
                          }}
                        >
                          6 · Легко
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 12,
                            color: 'text.secondary',
                          }}
                        >
                          10 · Отказ
                        </Typography>
                      </Box>

                      <PrimaryButton
                        onClick={() => saveExercise(exercise.id)}
                      >
                        {saved ? 'Сохранить изменения' : 'Сохранить результат'}
                      </PrimaryButton>
                    </Box>
                  </Collapse>
                  )}
              </Box>
            );
          })}
        </Box>

        {error && (
          <Typography
            role="alert"
            sx={{
              color: '#F08078',
              mt: 2,
              fontSize: 13,
            }}
          >
            {error}
          </Typography>
        )}

        <Box sx={{ mt: 'auto', pt: 3, pb: 2 }}>
          <PrimaryButton
            onClick={handleContinue}
            endIcon={
              <AppIcon name="arrow-right" size={17} dark />
            }
          >
            Продолжить к рабочим подходам
          </PrimaryButton>
        </Box>
      </Box>
    </WorkoutShell>
  );
}
