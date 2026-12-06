import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { trainingApi } from '../../../shared/api/trainingApi';
import { useApiResource } from '../../../shared/api/useApiResource';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { RequestStatus } from '../../../shared/ui/RequestStatus';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

export function ProgressPage() {
  const exercises = useApiResource('exercise-catalog', trainingApi.exercises);
  return (
    <WorkoutShell>
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 700, mb: 1 }}>Мой прогресс</Typography>
      <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>Выбери упражнение, чтобы посмотреть график и историю результатов.</Typography>
      <RequestStatus {...exercises} />
      <Box sx={{ display: 'grid', gap: 1.25, mb: 2 }}>
        {exercises.data?.map(exercise => (
          <Box key={exercise.id} component={Link} to={`/progress/${exercise.id}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, minHeight: 86, borderRadius: '20px', bgcolor: 'background.paper', color: 'text.primary', textDecoration: 'none' }}>
            <Box sx={{ width: 54, height: 54, borderRadius: '13px', bgcolor: '#314D36', display: 'grid', placeItems: 'center', flexShrink: 0 }}><AppIcon name="progress-icon" size={28} /></Box>
            <Typography sx={{ flex: 1 }}>{exercise.name}</Typography>
            <AppIcon name="chevron-right" size={16} />
          </Box>
        ))}
        {exercises.data?.length === 0 && <Typography sx={{ color: 'text.secondary' }}>Упражнений пока нет.</Typography>}
      </Box>
      <Button component={Link} to="/profile/history" variant="outlined" color="inherit" fullWidth sx={{ mt: 'auto', borderColor: 'divider', minHeight: 42 }}>История всех тренировок</Button>
    </WorkoutShell>
  );
}
