import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';
import { AppIcon } from '../../../shared/ui/AppIcon';

import {
  getActiveTrainingCycle,
  getTrainingProgram,
} from '../../../shared/api/trainingApi';

import { useWorkout } from '../../workout/model/WorkoutContext';

export function NewCyclePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { setSelectedWeek } = useWorkout();

  const cycleId = searchParams.get('cycleId');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [totalWeeks, setTotalWeeks] = useState(0);
  const [currentWeek, setCurrentWeek] = useState(1);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    async function loadNewCycle() {
      try {
        const cycle = await getActiveTrainingCycle();

        if (!cycle || cycle.id !== cycleId) {
          throw new Error(
            'Новый тренировочный цикл не найден.',
          );
        }

        const program = await getTrainingProgram(cycle.id);

        if (program.workouts.length === 0) {
          throw new Error(
            'В новом цикле нет тренировок.',
          );
        }

        const sorted = [...program.workouts].sort(
          (a, b) =>
            a.weekNumber - b.weekNumber ||
            a.dayNumber - b.dayNumber,
        );

        const weeks = Math.max(
          ...sorted.map(workout => workout.weekNumber),
        );

        const nextWorkout = sorted.find(
          workout => workout.status !== 'COMPLETED',
        );

        if (!cancelled) {
          setTotalWeeks(weeks);
          setCurrentWeek(
            nextWorkout?.weekNumber ?? weeks,
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить новую программу.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadNewCycle();

    return () => {
      cancelled = true;
    };
  }, [cycleId, attempt]);

  function goHome() {
    setSelectedWeek(currentWeek);
    navigate('/home', { replace: true });
  }

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загружаем новую программу...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'error.main', mb: 2 }}>
          {error}
        </Typography>

        <Box sx={{ display: 'grid', gap: 1 }}>
          <PrimaryButton
            onClick={() => setAttempt(value => value + 1)}
          >
            Повторить
          </PrimaryButton>

          <PrimaryButton
            onClick={() => navigate('/home', { replace: true })}
          >
            На главную
          </PrimaryButton>
        </Box>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          pt: 1,
        }}
      >
        <Box
          sx={{
            width: 88,
            height: 88,
            borderRadius: '50%',
            bgcolor: '#314D36',
            color: 'primary.main',
            display: 'grid',
            placeItems: 'center',
            mb: 1.5,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 24 24"
            sx={{ width: 38, height: 38 }}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 3v6h-6" />
            <path d="M4 21v-6h6" />
            <path d="M4 9a8 8 0 0 1 13-4l3 4" />
            <path d="M20 15a8 8 0 0 1-13 4l-3-4" />
          </Box>
        </Box>

        <Typography
          component="h1"
          sx={{
            fontSize: 26,
            fontWeight: 700,
            lineHeight: 1.3,
            mb: 1.5,
          }}
        >
          Новый тренировочный цикл
        </Typography>

        <Typography
          sx={{
            fontSize: 16,
            color: 'text.secondary',
            lineHeight: 1.4,
            mb: 3,
          }}
        >
          Силовые показатели обновлены.
          Программа готова к следующим
          {' '}{totalWeeks} неделям тренировок.
        </Typography>
      </Box>

      {/* Информация о программе */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '20px',
          px: 2,
          mb: 1.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            py: 1.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography sx={{ color: 'text.secondary' }}>
            Программа
          </Typography>

          <Typography sx={{ fontWeight: 600 }}>
            {totalWeeks} недель
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            py: 1.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography sx={{ color: 'text.secondary' }}>
            Текущая неделя
          </Typography>

          <Typography sx={{ fontWeight: 600 }}>
            {currentWeek} из {totalWeeks}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
            py: 1.75,
          }}
        >
          <Typography sx={{ color: 'text.secondary' }}>
            Силовые показатели
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
            }}
          >
            <AppIcon name="circle-check" size={18} />

            <Typography
              sx={{
                fontSize: 14,
                color: 'primary.main',
              }}
            >
              Обновлены
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Рекомендация по восстановлению */}
      <Box
        sx={{
          bgcolor: '#273E30',
          borderRadius: '20px',
          p: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            mb: 1.5,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 24 24"
            sx={{
              width: 24,
              height: 24,
              color: 'primary.main',
              flexShrink: 0,
            }}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 3C10 3 4 7 4 14a6 6 0 0 0 6 6c7 0 11-7 10-17Z" />
            <path d="M3 21 15 9" />
          </Box>

          <Typography
            sx={{
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            Рекомендация по восстановлению
          </Typography>
        </Box>

        <Typography
          sx={{
            fontSize: 15,
            color: 'text.secondary',
            lineHeight: 1.4,
          }}
        >
          Перед новой программой рекомендуется
          уделить примерно неделю восстановлению.
        </Typography>
      </Box>

      <Box sx={{ mt: 'auto', pt: 4 }}>
        <PrimaryButton
          onClick={goHome}
          endIcon={<AppIcon name="check" size={16} dark />}
        >
          На главную страницу
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}