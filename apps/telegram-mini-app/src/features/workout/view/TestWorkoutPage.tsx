
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Box,
  TextField,
  Typography,
} from '@mui/material';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { completeWorkoutSet } from '../../../shared/api/trainingApi';

import type {
  WorkoutSetResponse,
} from '../../../shared/api/trainingApiTypes';

import { useWorkoutDetails } from '../model/useWorkoutDetails';

function TestSetForm({
  set,
  onSaved,
}: {
  set: WorkoutSetResponse;
  onSaved: () => void;
}) {
  const [weight, setWeight] = useState(
    set.plannedWeight == null
      ? ''
      : String(set.plannedWeight),
  );

  const [reps, setReps] = useState(
    set.plannedReps == null
      ? ''
      : String(set.plannedReps),
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (saving) return;

    const normalizedWeight =
      weight.trim().replace(',', '.');

    const actualWeight =
      normalizedWeight === ''
        ? null
        : Number(normalizedWeight);

    const actualReps = Number(reps);

    const weightValid =
      actualWeight === null
        ? set.plannedWeight == null
        : Number.isFinite(actualWeight) &&
          actualWeight >= 0 &&
          /^\d+(\.\d{1,2})?$/.test(normalizedWeight);

    const repsValid =
      reps.trim() !== '' &&
      Number.isInteger(actualReps) &&
      actualReps >= 1;

    if (!weightValid || !repsValid) {
      setError(
        'Введи корректный вес и количество повторений.',
      );
      return;
    }

    setSaving(true);
    setError('');

    try {
      await completeWorkoutSet(set.id, {
        actualWeight,
        actualReps,
      });

      onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить подход.',
      );

      setSaving(false);
    }
  }

  return (
    <Box
      sx={{
        p: 1.5,
        borderTop: '1px solid #354243',
      }}
    >
      <Typography
        sx={{
          fontSize: 12,
          color: 'text.secondary',
          mb: 1.5,
        }}
      >
        Рекомендация: {
          set.plannedWeight != null
            ? `${set.plannedWeight} кг`
            : set.plannedWeightText ?? 'Вес не указан'
        }
        {' · '}
        {
          set.plannedReps != null
            ? `${set.plannedReps} повторений`
            : set.plannedRepsText ?? 'Повторения не указаны'
        }
      </Typography>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 600,
          mb: 1.5,
        }}
      >
        Фактический результат
      </Typography>

      <Box
        sx={{
          display: 'flex',
          gap: 1.25,
          mb: 1.5,
        }}
      >
        <TextField
          fullWidth
          size="small"
          label="Вес, кг"
          value={weight}
          disabled={saving}
          onChange={event =>
            setWeight(event.target.value)
          }
        />

        <TextField
          fullWidth
          size="small"
          type="number"
          label="Повторения"
          value={reps}
          disabled={saving}
          onChange={event =>
            setReps(event.target.value)
          }
        />
      </Box>

      {error && (
        <Typography
          role="alert"
          sx={{
            color: '#F08078',
            fontSize: 12,
            mb: 1.5,
          }}
        >
          {error}
        </Typography>
      )}

      <PrimaryButton
        disabled={saving}
        onClick={handleSave}
        endIcon={
          <AppIcon
            name="check"
            size={17}
            dark
          />
        }
      >
        {saving
          ? 'Сохранение...'
          : 'Сохранить тестовый подход'}
      </PrimaryButton>
    </Box>
  );
}

export function TestWorkoutPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const {
    workoutId,
    workout,
    loading,
    error,
    reload,
  } = useWorkoutDetails();

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка упражнения...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error || !workout || !workoutId) {
    return (
      <WorkoutShell>
        <Typography
          sx={{ color: 'error.main', mb: 2 }}
        >
          {error ?? 'Тренировка не найдена.'}
        </Typography>

        <PrimaryButton
          onClick={() => {
            if (workoutId) {
              reload();
            } else {
              navigate('/program');
            }
          }}
        >
          {workoutId
            ? 'Повторить'
            : 'Вернуться к программе'}
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const query =
    `?workoutId=${encodeURIComponent(workoutId)}`;

  const activePath =
    `/workout/${workout.dayNumber}/active${query}`;

  const exercise = workout.exercises.find(
    item => item.id === id,
  );

  if (!exercise || workout.status !== 'IN_PROGRESS') {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Упражнение недоступно.
        </Typography>

        <PrimaryButton
          onClick={() => navigate(activePath)}
        >
          Вернуться к тренировке
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const rpePath =
    `/workout/${workout.dayNumber}/exercise/${exercise.id}/rpe${query}`;

  const testSets = exercise.sets
    .filter(set => set.blockNumber === 1)
    .sort((a, b) => a.setNumber - b.setNumber);

  const completedCount = testSets.filter(
    set => set.status === 'COMPLETED',
  ).length;

  const currentSet = testSets.find(
    set => set.status !== 'COMPLETED',
  );

  const allCompleted =
    testSets.length > 0 &&
    completedCount === testSets.length;

  const rpeSaved =
    exercise.checkpointRpe != null;

  return (
    <WorkoutShell>
      <Box
        component="button"
        type="button"
        onClick={() => navigate(activePath)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          bgcolor: 'transparent',
          border: 0,
          p: 0,
          mb: 1.5,
          color: 'text.secondary',
          cursor: 'pointer',
          alignSelf: 'flex-start',
        }}
      >
        <AppIcon
          name="arrow-left"
          size={12}
          inactive
        />

        <Typography sx={{ fontSize: 11 }}>
          НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}
        </Typography>
      </Box>

      <Typography
        component="h1"
        sx={{
          fontSize: 20,
          fontWeight: 700,
          mb: 1.5,
        }}
      >
        {exercise.exerciseName}
      </Typography>

      <Box
        sx={{
          bgcolor: '#23392E',
          borderRadius: '12px',
          p: 1.5,
          mb: 2,
        }}
      >
        <Typography
          sx={{ fontSize: 13, mb: 1 }}
        >
          ⓘ Тестовый блок
        </Typography>

        <Typography
          sx={{
            fontSize: 11,
            lineHeight: 1.4,
            color: 'text.secondary',
          }}
        >
          Выполни тестовые подходы последовательно
          и запиши фактические результаты.
          RPE потребуется после завершения
          тестового блока.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          mb: 1.5,
        }}
      >
        <Typography
          sx={{
            fontSize: 11,
            color: 'text.secondary',
          }}
        >
          ТЕСТОВЫЕ ПОДХОДЫ
        </Typography>

        <Typography
          sx={{
            fontSize: 11,
            color: 'primary.main',
          }}
        >
          {completedCount} / {testSets.length}
        </Typography>
      </Box>

      {testSets.length === 0 && (
        <Typography sx={{ mb: 2 }}>
          В этом упражнении нет тестовых подходов.
        </Typography>
      )}

      {testSets.map(set => {
        const done = set.status === 'COMPLETED';

        const isCurrent =
          currentSet?.id === set.id &&
          exercise.checkpointRpe == null &&
          exercise.status !== 'COMPLETED';

        return (
          <Box
            key={set.id}
            sx={{
              bgcolor: 'background.paper',
              borderRadius: '18px',
              overflow: 'hidden',
              mb: 1.5,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                minHeight: 64,
                p: 1.5,
              }}
            >
              {done ? (
                <AppIcon
                  name="circle-check"
                  size={34}
                />
              ) : (
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    border: '1px solid #718080',
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {set.setNumber}
                </Box>
              )}

              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontSize: 14 }}>
                  Подход {set.setNumber}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    mt: 0.5,
                  }}
                >
                  {done
                    ? set.actualWeight == null
                      ? `${set.actualReps} повторений`
                      : `${set.actualWeight} кг × ${set.actualReps}`
                    : isCurrent
                      ? 'Готов к выполнению'
                      : 'Ожидает выполнения'}
                </Typography>
              </Box>

              <AppIcon
                name={
                  done
                    ? 'check'
                    : isCurrent
                      ? 'chevron-right'
                      : 'lock'
                }
                size={18}
              />
            </Box>

            {isCurrent && (
              <TestSetForm
                key={set.id}
                set={set}
                onSaved={reload}
              />
            )}
          </Box>
        );
      })}

      <PrimaryButton
        disabled={
          !allCompleted &&
          !rpeSaved &&
          testSets.length > 0
        }
        onClick={() => {
          if (
            rpeSaved ||
            testSets.length === 0 ||
            exercise.status === 'COMPLETED'
          ) {
            navigate(activePath);
          } else if (allCompleted) {
            navigate(rpePath);
          }
        }}
        endIcon={
          <AppIcon
            name="arrow-right"
            size={17}
            dark
          />
        }
      >
        {rpeSaved
          ? 'RPE сохранён · К тренировке'
          : testSets.length === 0 ||
              exercise.status === 'COMPLETED'
            ? 'Вернуться к тренировке'
            : allCompleted
              ? 'Ввести RPE'
              : 'Заверши тестовые подходы'}
      </PrimaryButton>
    </WorkoutShell>
  );
}
