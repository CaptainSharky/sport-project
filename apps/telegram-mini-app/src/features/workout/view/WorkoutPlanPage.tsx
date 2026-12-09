import { Box, IconButton, Typography } from '@mui/material';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { useAction } from '../../../shared/api/useAction';
import { useTraining } from '../../program/model/TrainingContext';
import { useWorkout } from '../model/WorkoutContext';
import { orderedSets, plannedSet, usesBodyWeight } from '../model/workoutFlow';

export function WorkoutPlanPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query] = useSearchParams();
  const overview = useTraining();
  const { workout, start } = useWorkout();
  const action = useAction();
  const activeCycle = overview.data?.stage === 'active' ? overview.data.cycle.id : undefined;
  const cycleId = query.get('cycleId') ?? activeCycle;
  const readOnly = workout.status === 'COMPLETED' || workout.status === 'SKIPPED';
  const inProgress = workout.status === 'IN_PROGRESS';

  function openWorkout() {
    if (readOnly) {
      navigate(query.has('cycleId') ? '/profile/history' : '/program');
      return;
    }
    void action.run(async () => {
      if (!inProgress) {
        await start();
        overview.retry();
      }
      navigate(`/workout/${workout.id}/active`);
    });
  }

  return (
    <WorkoutShell>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
        <Typography sx={{ color: 'primary.main', fontSize: 12 }}>НЕДЕЛЯ {workout.weekNumber} · ДЕНЬ {workout.dayNumber}</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{readOnly ? 'Результаты тренировки' : 'План тренировки'}</Typography>
      </Box>
      <Typography component="h1" sx={{ fontSize: 28, fontWeight: 700, mb: 1 }}>Тренировка {workout.dayNumber}</Typography>
      <Typography sx={{ color: 'text.secondary', fontSize: 15, lineHeight: 1.4, mb: 1.5 }}>
        {readOnly ? 'Сохранённые подходы и оценки RPE.' : 'Ознакомься с упражнениями перед началом.'}
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {workout.exercises.map(exercise => (
          <Box key={exercise.id} sx={{ bgcolor: 'background.paper', borderRadius: '14px', p: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 36 }}>
              <Box sx={{ width: 30, height: 30, border: '1px solid #788789', borderRadius: '50%', display: 'grid', placeItems: 'center', color: 'text.secondary', flexShrink: 0 }}>{exercise.position}</Box>
              <Typography sx={{ fontSize: 15, fontWeight: 600, flex: 1 }}>{exercise.exerciseName}</Typography>
              <IconButton aria-label={`Прогресс — ${exercise.exerciseName}`} sx={{ bgcolor: '#314D36', borderRadius: '10px' }} onClick={() => navigate(
                `/progress/${exercise.exerciseId}${cycleId ? `?${new URLSearchParams({ cycleId })}` : ''}`,
                { state: { back: `${location.pathname}${location.search}` } },
              )}><AppIcon name="trending-up" size={22} /></IconButton>
            </Box>
            {exercise.checkpointRpe !== null && <Typography variant="caption" sx={{ color: 'primary.main' }}>RPE {exercise.checkpointRpe}</Typography>}
            {orderedSets(exercise).map(set => (
              <Typography key={set.id} sx={{ color: 'text.secondary', mt: 0.5, fontSize: 12 }}>
                {set.blockNumber === 1 ? 'Тестовый' : 'Рабочий'} {set.setNumber} · {plannedSet(set, usesBodyWeight(exercise.exerciseName))}
                {set.status === 'COMPLETED' && ` · Факт ${set.actualWeight === null ? 'свой вес' : `${set.actualWeight} кг`} × ${set.actualReps ?? '—'}`}
              </Typography>
            ))}
          </Box>
        ))}
      </Box>
      <RequestStatus error={action.error} />
      <Box sx={{ mt: 'auto', pt: 4 }}>
        <PrimaryButton disabled={action.busy} onClick={openWorkout} endIcon={<AppIcon name={readOnly ? 'arrow-left' : 'check'} size={17} dark />}>
          {action.busy ? 'Загрузка…' : readOnly ? 'Назад' : inProgress ? 'Продолжить тренировку' : 'Начать тренировку'}
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}
