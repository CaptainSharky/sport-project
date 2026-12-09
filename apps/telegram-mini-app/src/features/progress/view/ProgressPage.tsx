import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';

import { useExercises } from '../model/useExercises';

export function ProgressPage() {
  const navigate = useNavigate();

  const {
    exercises,
    loading,
    error,
    reload,
  } = useExercises();

  return (
    <WorkoutShell>
      <Typography
        component="h1"
        sx={{
          fontSize: 24,
          fontWeight: 700,
          mb: 1.5,
        }}
      >
        Прогресс
      </Typography>

      <Typography
        sx={{
          fontSize: 14,
          color: 'text.secondary',
          lineHeight: 1.5,
          mb: 2,
        }}
      >
        Выбери упражнение, чтобы посмотреть динамику
        силовых показателей.
      </Typography>

      {loading && (
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка упражнений...
        </Typography>
      )}

      {!loading && error && (
        <Box>
          <Typography sx={{ color: 'error.main', mb: 2 }}>
            {error}
          </Typography>

          <PrimaryButton onClick={reload}>
            Повторить
          </PrimaryButton>
        </Box>
      )}

      {!loading && !error && exercises.length === 0 && (
        <Typography sx={{ color: 'text.secondary' }}>
          Упражнения пока недоступны.
        </Typography>
      )}

      {!loading && !error && (
        <Box sx={{ display: 'grid', gap: 1.25 }}>
          {exercises.map(exercise => (
            <Box
              key={exercise.id}
              component="button"
              type="button"
              onClick={() =>
                navigate(`/progress/${exercise.id}`)
              }
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                width: '100%',
                minHeight: 64,
                bgcolor: 'background.paper',
                color: 'text.primary',
                border: 0,
                borderRadius: '16px',
                px: 1.5,
                py: 1.25,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '12px',
                  bgcolor: '#314D36',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AppIcon
                  name="trending-up"
                  size={24}
                />
              </Box>

              <Typography
                sx={{
                  flex: 1,
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                {exercise.name}
              </Typography>

              <AppIcon
                name="chevron-right"
                size={18}
              />
            </Box>
          ))}
        </Box>
      )}
      <Box sx={{ mt: 2 }}>
  <PrimaryButton
    onClick={() => navigate('/profile/history')}
  >
    История всех тренировок
  </PrimaryButton>
</Box>
    </WorkoutShell>
  );
}