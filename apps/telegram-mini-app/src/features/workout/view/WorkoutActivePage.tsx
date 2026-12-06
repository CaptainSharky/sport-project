import { useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { Navigate, useNavigate } from 'react-router-dom';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutStatusDialog } from '../../../shared/ui/WorkoutStatusDialog';
import { trainingApi } from '../../../shared/api/trainingApi';
import { needsConfirmation } from '../../../shared/api/writeConfirmation';
import { useAction } from '../../../shared/api/useAction';
import { useTraining } from '../../program/model/TrainingContext';
import { useWorkout } from '../model/WorkoutContext';
import { exerciseStage } from '../model/workoutFlow';

export function WorkoutActivePage() {
  const navigate = useNavigate();
  const { workout } = useWorkout();
  const overview = useTraining();
  const action = useAction();
  const [dialog, setDialog] = useState<'confirm' | 'success' | null>(null);
  const allDone = workout.exercises.length > 0 && workout.exercises.every(exercise => exercise.status === 'COMPLETED');
  const cycleId = overview.data?.stage === 'active' ? overview.data.cycle.id : undefined;

  if (workout.status !== 'IN_PROGRESS' && dialog !== 'success') {
    return <Navigate to={`/workout/${workout.id}/plan`} replace />;
  }

  function finish() {
    setDialog(null);
    void action.run(async () => {
      const before = await trainingApi.workout(workout.id);
      let completedCycle: string | null = null;
      try {
        if (before.status === 'COMPLETED') {
          completedCycle = await recoverCompletedCycle(workout.id);
        } else {
          const result = await trainingApi.completeWorkout(workout.id);
          completedCycle = result.cycleCompleted ? result.cycleId : null;
        }
      } catch (error) {
        if (!needsConfirmation(error) || before.status === 'COMPLETED') throw error;
        const after = await trainingApi.workout(workout.id);
        if (after.status !== 'COMPLETED') throw error;
        completedCycle = await recoverCompletedCycle(workout.id);
      }
      overview.retry();
      if (completedCycle) navigate(`/cycle/${completedCycle}/complete`, { replace: true });
      else setDialog('success');
    });
  }

  return (
    <WorkoutShell>
      <Typography sx={{ color: 'primary.main', fontSize: 11, mb: 1.5 }}>НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}</Typography>
      <Typography component="h1" sx={{ fontSize: 20, fontWeight: 700, mb: 1.5 }}>Тренировка {workout.dayNumber}</Typography>
      <Typography sx={{ color: 'text.secondary', fontSize: 13, lineHeight: 1.4, mb: 2 }}>
        Открывай упражнения, выполняй тестовую часть, а затем рабочие подходы.
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {workout.exercises.map(exercise => {
          const stage = exerciseStage(exercise);
          const saved = exercise.sets.filter(set => set.status === 'COMPLETED').length;
          const done = exercise.status === 'COMPLETED';
          const base = `/workout/${workout.id}/exercise/${exercise.id}`;
          const status = done ? 'Упражнение завершено' : exercise.status === 'SKIPPED' ? 'Пропущено' : stage === 'rpe' ? 'Укажи RPE' : `${saved} / ${exercise.sets.length} подходов`;
          return (
            <Box key={exercise.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'background.paper', borderRadius: '15px', px: 1.25 }}>
              <Box component="button" type="button" onClick={() => navigate(stage === 'work' ? base : `${base}/${stage}`)} sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 1.25, minHeight: 66, border: 0, color: 'text.primary', bgcolor: 'transparent', textAlign: 'left', px: 0, cursor: 'pointer' }}>
                <Box sx={{ width: 30, height: 30, border: '1px solid', borderColor: done ? 'primary.main' : '#788789', borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  {done ? <AppIcon name="check" size={16} /> : exercise.position}
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{exercise.exerciseName}</Typography>
                  <Typography sx={{ fontSize: 12, color: done ? 'primary.main' : 'text.secondary' }}>{status}</Typography>
                </Box>
              </Box>
              <IconButton aria-label={`Прогресс — ${exercise.exerciseName}`} sx={{ bgcolor: '#314D36', borderRadius: '10px' }} onClick={() => navigate(
                `/progress/${exercise.exerciseId}${cycleId ? `?${new URLSearchParams({ cycleId })}` : ''}`,
                { state: { back: `/workout/${workout.id}/active` } },
              )}><AppIcon name="trending-up" size={20} /></IconButton>
            </Box>
          );
        })}
      </Box>
      <RequestStatus error={action.error} />
      <Box sx={{ mt: 2 }}>
        <PrimaryButton disabled={!allDone || action.busy} endIcon={<AppIcon name="check" size={17} dark />} onClick={() => setDialog('confirm')}>Завершить тренировку</PrimaryButton>
      </Box>
      <WorkoutStatusDialog
        status={action.busy ? 'loading' : dialog}
        week={workout.weekNumber}
        day={workout.dayNumber}
        onClose={() => dialog === 'success' ? navigate('/home') : setDialog(null)}
        onConfirm={finish}
        onSuccess={() => navigate('/home', { replace: true })}
      />
    </WorkoutShell>
  );
}

async function recoverCompletedCycle(workoutId: string) {
  const [active, history] = await Promise.all([trainingApi.activeCycle(), trainingApi.history(0, 100)]);
  const entry = history.find(item => item.workoutId === workoutId);
  if (!entry || active?.id === entry.cycleId) return null;
  const results = await trainingApi.results(entry.cycleId);
  return results.cycleId;
}
