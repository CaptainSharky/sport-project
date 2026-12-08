import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useWorkoutDetails } from '../model/useWorkoutDetails';

export function RestPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const exerciseId = searchParams.get('exerciseId');
  const setId = searchParams.get('setId');
  const restUntil = Number(searchParams.get('restUntil'));

  const { workoutId, workout, loading, error, reload } =
    useWorkoutDetails();

  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((restUntil - Date.now()) / 1000)),
  );

  useEffect(() => {
    function update() {
      setRemaining(
        Number.isFinite(restUntil)
          ? Math.max(0, Math.ceil((restUntil - Date.now()) / 1000))
          : 0,
      );
    }

    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [restUntil]);

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка тренировки...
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
            if (workoutId) reload();
            else navigate('/program', { replace: true });
          }}
        >
          {workoutId ? 'Повторить' : 'К программе'}
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const query = `?workoutId=${encodeURIComponent(workoutId)}`;
  const activePath = `/workout/${workout.dayNumber}/active${query}`;

  const exercise = workout.exercises.find(
    item => item.id === exerciseId,
  );

  const workingSets = exercise?.sets.filter(
    set => set.blockNumber !== 1,
  ) ?? [];

  const savedCount = workingSets.filter(
    set => set.status === 'COMPLETED',
  ).length;

  const savedSet = workingSets.find(
    set => set.id === setId && set.status === 'COMPLETED',
  );

  const canContinue =
    workout.status === 'IN_PROGRESS' &&
    exercise != null &&
    exercise.status !== 'COMPLETED' &&
    workingSets.some(set => set.status !== 'COMPLETED');

  const nextPath = canContinue && exercise
    ? `/workout/${workout.dayNumber}/exercise/${exercise.id}${query}`
    : activePath;

  function continueWorkout() {
    navigate(nextPath, { replace: true });
  }

  if (
    !exercise ||
    !savedSet ||
    !canContinue ||
    !Number.isFinite(restUntil) ||
    restUntil <= 0
  ) {
    return (
      <WorkoutShell>
        <Typography sx={{ mb: 2 }}>
          Активный таймер отдыха недоступен.
        </Typography>
        <PrimaryButton onClick={continueWorkout}>
          Продолжить тренировку
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  const seconds = Number.isFinite(remaining) ? remaining : 0;
  const time =
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:` +
    `${String(seconds % 60).padStart(2, '0')}`;

  return (
    <WorkoutShell>
      <Box sx={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 4 }}>
        <Box sx={{ bgcolor: '#314D36', color: 'primary.main', width: 82, height: 82, display: 'grid', placeItems: 'center', borderRadius: '50%', mb: 2 }}>
          <AppIcon name="circle-check" size={38} />
        </Box>

        <Typography component="h1" sx={{ fontSize: 27, fontWeight: 700, mb: 1.5 }}>
          Подход сохранён!
        </Typography>

        <Typography sx={{ fontSize: 15, color: 'text.secondary', lineHeight: 1.4, mb: 3 }}>
          {seconds > 0
            ? 'Отдохни перед следующим рабочим подходом.'
            : 'Время отдыха закончилось.'}
        </Typography>

        <Typography sx={{ color: 'primary.main', fontSize: 14, textAlign: 'center', mb: 2 }}>
          {exercise.exerciseName}: записано {savedCount} из {workingSets.length}
        </Typography>

        <Box sx={{ width: 188, height: 188, border: '5px solid #C8F866', borderRadius: '50%', display: 'grid', placeContent: 'center', mb: 3 }}>
          <Typography sx={{ fontSize: 29, fontWeight: 600 }}>
            {time}
          </Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
            Таймер
          </Typography>
        </Box>
      </Box>

      <Box sx={{ mt: 'auto', pt: 3 }}>
        <PrimaryButton onClick={continueWorkout}>
          Продолжить тренировку
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}
