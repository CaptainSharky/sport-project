import { Box, Typography } from '@mui/material';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { useWorkoutHistory } from '../model/useWorkoutHistory';
import { useNavigate } from 'react-router-dom';

export function WorkoutHistoryPage() {
  const { workouts, loading, error, hasMore, loadMore, retry } = useWorkoutHistory();
  const navigate = useNavigate();

  return (
    <WorkoutShell>
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, mb: 1.5 }}>
        История тренировок
      </Typography>

      <Typography sx={{ fontSize: 14, color: 'text.secondary', lineHeight: 1.5, mb: 1.5 }}>
        Все завершённые тренировки, включая прошлые программы.
      </Typography>

      {!loading && !error && workouts.length === 0 && (
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
          Пока нет завершённых тренировок.
        </Typography>
      )}

      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {workouts.map(workout => (
          <Box
  key={workout.workoutId}
  component="button"
  type="button"
  onClick={() =>
    navigate(
      `/workout/${workout.dayNumber}/plan?workoutId=${encodeURIComponent(workout.workoutId)}`,
    )
  }
  sx={{
    width: '100%',
    border: 0,
    cursor: 'pointer',
    textAlign: 'left',
    color: 'text.primary',
            display: 'flex', alignItems: 'center', gap: 1.5,
            bgcolor: 'background.paper', borderRadius: '20px',
            px: 2, py: 2.5, minHeight: 92, boxSizing: 'border-box',
          }}>
            <Box sx={{
              width: 22, height: 22, border: '2px solid', borderColor: 'primary.main',
              borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0,
            }}>
              <AppIcon name="check" size={14} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 500 }}>
                Неделя {workout.weekNumber} · День {workout.dayNumber}
              </Typography>
              <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5 }}>
                Тренировка завершена
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>

      {loading && (
        <Typography role="status" sx={{ color: 'text.secondary', fontSize: 14, mt: 2 }}>
          Загрузка истории...
        </Typography>
      )}

      {error && (
        <Box sx={{ mt: 2 }}>
          <Typography role="alert" sx={{ color: 'error.main', fontSize: 14, mb: 1.5 }}>
            {error}
          </Typography>
          <PrimaryButton onClick={retry}>Повторить</PrimaryButton>
        </Box>
      )}

      {!loading && !error && hasMore && (
        <Box sx={{ mt: 2 }}>
          <PrimaryButton onClick={loadMore}>Загрузить ещё</PrimaryButton>
        </Box>
      )}
    </WorkoutShell>
  );
}
