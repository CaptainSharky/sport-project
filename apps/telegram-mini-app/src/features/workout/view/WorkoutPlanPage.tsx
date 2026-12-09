
import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';

import { startWorkout } from '../../../shared/api/trainingApi';
import { useWorkoutDetails } from '../model/useWorkoutDetails';

export function WorkoutPlanPage() {
  const navigate = useNavigate();

  const {
    workoutId,
    workout,
    loading,
    error,
    reload,
  } = useWorkoutDetails();

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] =
    useState<string | null>(null);

  async function handleStart() {
    if (!workout || !workoutId || starting) return;

    setStarting(true);
    setStartError(null);

    try {
      if (workout.status === 'PLANNED') {
        await startWorkout(workoutId);
      } else if (workout.status !== 'IN_PROGRESS') {
        return;
      }

      navigate(
        `/workout/${workout.dayNumber}/active?workoutId=${encodeURIComponent(workoutId)}`,
      );
    } catch (err) {
      setStartError(
        err instanceof Error
          ? err.message
          : 'Не удалось начать тренировку.',
      );
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка тренировки...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error || !workout) {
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
          {workoutId ? 'Повторить' : 'Вернуться к программе'}
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const done = workout.status === 'COMPLETED';

  const exercises = [...workout.exercises].sort(
    (a, b) => a.position - b.position,
  );

  return (
    <WorkoutShell>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1.5,
        }}
      >
        <Typography
          sx={{ color: 'primary.main', fontSize: 12 }}
        >
          НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}
        </Typography>

        <Typography
          sx={{ color: 'text.secondary', fontSize: 13 }}
        >
          {done ? 'Результаты тренировки' : 'План тренировки'}
        </Typography>
      </Box>

      <Typography
        component="h1"
        sx={{ fontSize: 28, fontWeight: 700, mb: 1 }}
      >
        Тренировка {workout.dayNumber}
      </Typography>

      <Typography
        sx={{
          color: 'text.secondary',
          fontSize: 15,
          lineHeight: 1.4,
          mb: 1.5,
        }}
      >
        {done
  ? 'Фактические результаты завершённой тренировки.'
  : 'Ознакомься с упражнениями перед началом.'}
      </Typography>

      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {exercises.length === 0 && (
          <Typography sx={{ color: 'text.secondary' }}>
            В тренировке пока нет упражнений.
          </Typography>
        )}

        {exercises.map(exercise => (
          <Box
            key={exercise.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              bgcolor: 'background.paper',
              borderRadius: '14px',
              px: 1.5,
              minHeight: 60,
            }}
          >
            <Box
              sx={{
                width: 30,
                height: 30,
                border: '1px solid #788789',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                color: 'text.secondary',
                flexShrink: 0,
              }}
            >
              {exercise.position}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 15,
                  fontWeight: 600,
                  lineHeight: 1.4,
                }}
              >
                {exercise.exerciseName}
              </Typography>

              {done && exercise.sets
  .filter(set => set.status === 'COMPLETED')
  .map(set => (
    <Typography
      key={set.id}
      sx={{
        fontSize: 12,
        color: 'text.secondary',
        mt: 0.5,
      }}
    >
      {set.blockNumber === 1 ? 'Тестовый' : 'Рабочий'}
      {' подход '}{set.setNumber}: {' '}
      {set.actualWeight !== null
        ? `${set.actualWeight} кг × `
        : ''}
      {set.actualReps ?? '—'} повторений
    </Typography>
  ))}
            </Box>

            <Box
              sx={{
                bgcolor: '#314D36',
                borderRadius: '10px',
                p: 1,
              }}
            >
              <AppIcon
                name={
                  exercise.status === 'COMPLETED'
                    ? 'circle-check'
                    : 'trending-up'
                }
                size={22}
              />
            </Box>
          </Box>
        ))}
      </Box>

      <Box sx={{ mt: 'auto', pt: 4 }}>
        {startError && (
          <Typography sx={{ color: 'error.main', mb: 2 }}>
            {startError}
          </Typography>
        )}

        {done ? (
          <PrimaryButton
            endIcon={
              <AppIcon name="arrow-left" size={17} dark />
            }
            onClick={() => navigate('/program')}
          >
            Вернуться к программе
          </PrimaryButton>
        ) : (
          <Button
            fullWidth
            variant="contained"
            disabled={starting || exercises.length === 0}
            onClick={handleStart}
            sx={{
              minHeight: 52,
              borderRadius: '16px',
              textTransform: 'none',
              fontWeight: 700,
            }}
          >
            {starting
              ? 'Загрузка...'
              : workout.status === 'IN_PROGRESS'
                ? 'Продолжить тренировку'
                : 'Начать тренировку'}
          </Button>
        )}
      </Box>
    </WorkoutShell>
  );
}
