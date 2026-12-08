
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Box,
  Slider,
  Typography,
} from '@mui/material';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import { submitRpe } from '../../../shared/api/trainingApi';
import { useWorkoutDetails } from '../model/useWorkoutDetails';

export function ExerciseRpePage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const {
    workoutId,
    workout,
    loading,
    error,
    reload,
  } = useWorkoutDetails();

  const [rpe, setRpe] = useState<number>(8);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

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
        <Typography sx={{ color: 'error.main', mb: 2 }}>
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
          {workoutId ? 'Повторить' : 'К программе'}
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

  if (!exercise) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Упражнение не найдено.
        </Typography>

        <PrimaryButton
          onClick={() => navigate(activePath)}
        >
          Вернуться к тренировке
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const basePath =
    `/workout/${workout.dayNumber}/exercise/${exercise.id}`;

  const testPath = `${basePath}/test${query}`;
  const workingPath = `${basePath}${query}`;

  const testSets = exercise.sets
    .filter(set => set.blockNumber === 1)
    .sort((a, b) => a.setNumber - b.setNumber);

  const workingSets = exercise.sets.filter(
    set => set.blockNumber !== 1,
  );

  const allTestSetsCompleted =
    testSets.length > 0 &&
    testSets.every(set => set.status === 'COMPLETED');

  const savedRpe = exercise.checkpointRpe;

  const rpeSaved = savedRpe != null;

  const workingStarted = workingSets.some(
    set => set.status === 'COMPLETED',
  );

  const canSave =
    workout.status === 'IN_PROGRESS' &&
    exercise.status !== 'COMPLETED' &&
    allTestSetsCompleted &&
    !rpeSaved &&
    !workingStarted;

  const displayedRpe = savedRpe ?? rpe;

  const nextPath =
    workout.status === 'IN_PROGRESS' &&
    exercise.status !== 'COMPLETED' &&
    workingSets.some(set => set.status !== 'COMPLETED')
      ? workingPath
      : activePath;

  async function handleSave() {
    if (!exercise || !canSave || saving) return;

    setSaving(true);
    setSaveError('');

    try {
      await submitRpe(exercise.id, {
        rpe,
      });

      navigate(nextPath, {
        replace: true,
      });
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Не удалось сохранить RPE.',
      );

      setSaving(false);
    }
  }

  if (!allTestSetsCompleted) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          {testSets.length === 0
            ? 'В этом упражнении RPE не требуется.'
            : 'Сначала выполни все тестовые подходы.'}
        </Typography>

        <PrimaryButton
          onClick={() =>
            navigate(
              testSets.length > 0
                ? testPath
                : nextPath,
            )
          }
        >
          Продолжить
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell>
      <Box
        component="button"
        type="button"
        disabled={saving}
        onClick={() => navigate(testPath)}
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

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          mb: 1,
        }}
      >
        <Box
          sx={{
            width: 76,
            height: 76,
            borderRadius: '50%',
            bgcolor: '#344E32',
            display: 'grid',
            placeItems: 'center',
            mb: 1,
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C8F866"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 19a10 10 0 1 1 14 0" />
            <path d="m12 15 4-6" />
            <circle cx="12" cy="15" r="1" />
          </svg>
        </Box>

        <Typography
          component="h1"
          sx={{
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          Оценка RPE
        </Typography>
      </Box>

      <Typography
        sx={{
          fontSize: 12,
          lineHeight: 1.4,
          color: 'text.secondary',
          mb: 1,
        }}
      >
        Тестовые подходы упражнения
        «{exercise.exerciseName}» завершены.
        Оцени их сложность.
      </Typography>

      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '14px',
          p: 1.5,
          mb: 1,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            mb: 1,
          }}
        >
          <AppIcon
            name="check"
            size={14}
            inactive
          />

          <Typography sx={{ fontSize: 13 }}>
            Тестовая часть
          </Typography>
        </Box>

        {testSets.map(set => (
          <Box
            key={set.id}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 0.75,
            }}
          >
            <Typography
              sx={{
                fontSize: 11,
                color: 'text.secondary',
              }}
            >
              Подход {set.setNumber}
            </Typography>

            <Typography sx={{ fontSize: 11 }}>
              {set.actualWeight == null
                ? `${set.actualReps} повторений`
                : `${set.actualWeight} кг × ${set.actualReps}`}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box
        sx={{
          bgcolor: '#23392E',
          borderRadius: '14px',
          p: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 2,
            mb: 1,
          }}
        >
          <Typography
            sx={{
              fontSize: 16,
              lineHeight: 1.4,
              maxWidth: 145,
            }}
          >
            Насколько тебе было тяжело выполнить
            тестовую часть?
          </Typography>

          <Typography
            sx={{
              color: 'primary.main',
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            {displayedRpe.toFixed(1)}
          </Typography>
        </Box>

        <Slider
          value={displayedRpe}
          min={6}
          max={10}
          step={0.5}
          disabled={!canSave || saving}
          aria-label="Оценка сложности RPE"
          onChange={(_, value) => {
            if (typeof value === 'number') {
              setRpe(value);
            }
          }}
          sx={{
            color: '#C8F866',
            height: 8,
            mt: 1,
            mb: 0.5,

            '& .MuiSlider-rail': {
              bgcolor: '#526563',
              opacity: 0.5,
            },

            '& .MuiSlider-track': {
              border: 'none',
            },

            '& .MuiSlider-thumb': {
              width: 24,
              height: 24,
              bgcolor: '#F3F6F5',
              boxShadow: 'none',
            },
          }}
        />

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            mb: 1.5,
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

        {rpeSaved && (
          <Typography
            sx={{
              color: 'primary.main',
              fontSize: 13,
              mb: 1.5,
            }}
          >
            RPE уже сохранён: {savedRpe}
          </Typography>
        )}

        {saveError && (
          <Typography
            role="alert"
            sx={{
              color: 'error.main',
              fontSize: 12,
              mb: 1.5,
            }}
          >
            {saveError}
          </Typography>
        )}

        <PrimaryButton
          disabled={saving}
          onClick={
            canSave
              ? handleSave
              : () => navigate(nextPath)
          }
          endIcon={
            <AppIcon
              name="arrow-right"
              size={17}
              dark
            />
          }
        >
          {saving
            ? 'Сохранение...'
            : canSave
              ? 'Сохранить RPE'
              : nextPath === workingPath
                ? 'К рабочим подходам'
                : 'Вернуться к тренировке'}
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}
