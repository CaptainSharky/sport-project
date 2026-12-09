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
  getWorkoutHistory,
  getTrainingProgram,
  getTrainingCycleResults,
} from '../../../shared/api/trainingApi';

export function ProgramCompletedPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedCycleId = searchParams.get('cycleId');

  const [cycleId, setCycleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);
    setCycleId(null);

    async function loadCompletedCycle() {
      try {
        const activeCycle = await getActiveTrainingCycle();

        if (cancelled) return;

        if (activeCycle) {
          navigate('/home', { replace: true });
          return;
        }

        let id = requestedCycleId;

        if (!id) {
          const history = await getWorkoutHistory(0, 100);

          if (cancelled) return;

          if (history.length === 0) {
            navigate('/setup', { replace: true });
            return;
          }

          const latest = history.reduce((a, b) =>
            a.cycleNumber >= b.cycleNumber ? a : b,
          );

          id = latest.cycleId;
        }

        const program = await getTrainingProgram(id);

        const completed =
          program.workouts.length === 27 &&
          program.workouts.every(
            workout => workout.status === 'COMPLETED',
          );

        if (!completed) {
          throw new Error('Не все тренировки программы завершены.');
        }

        // Проверяем, что цикл действительно завершён на сервере.
        await getTrainingCycleResults(id);

        if (!cancelled) {
          setCycleId(id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить результаты программы.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCompletedCycle();

    return () => {
      cancelled = true;
    };
  }, [requestedCycleId, attempt, navigate]);

  if (loading) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'text.secondary' }}>
          Загружаем результаты программы...
        </Typography>
      </WorkoutShell>
    );
  }

  if (error || !cycleId) {
    return (
      <WorkoutShell>
        <Typography sx={{ color: 'error.main', mb: 2 }}>
          {error ?? 'Программа не найдена.'}
        </Typography>

        <PrimaryButton
          onClick={() => setAttempt(value => value + 1)}
        >
          Повторить
        </PrimaryButton>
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
            bgcolor: '#314D36',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            color: 'primary.main',
            mb: 1.5,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 24 24"
            sx={{ width: 32, height: 32 }}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3h8v8a4 4 0 0 1-8 0V3Z" />
            <path d="M8 5H4v2a4 4 0 0 0 4 4" />
            <path d="M16 5h4v2a4 4 0 0 1-4 4" />
            <path d="M12 15v5M8 21h8" />
          </Box>
        </Box>

        <Typography
          sx={{
            color: 'primary.main',
            fontSize: 12,
            mb: 1,
          }}
        >
          ПОЗДРАВЛЯЕМ!
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontSize: 25,
            fontWeight: 700,
            lineHeight: 1.3,
            mb: 1,
          }}
        >
          Программа завершена!
        </Typography>

        <Typography
          sx={{
            color: 'text.secondary',
            fontSize: 16,
            lineHeight: 1.4,
            mb: 2,
          }}
        >
          Ты прошёл все 9 недель силовой программы.
          Пора обновить показатели и подготовиться
          к следующим тренировкам.
        </Typography>
      </Box>

      <Box
        sx={{
          bgcolor: 'background.paper',
          borderRadius: '18px',
          p: 1.75,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 1.5,
          }}
        >
          <Typography sx={{ color: 'text.secondary' }}>
            Прогресс программы
          </Typography>

          <Typography
            sx={{
              color: 'primary.main',
              fontWeight: 700,
            }}
          >
            100%
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5 }}>
          {Array.from({ length: 9 }, (_, index) => (
            <Box
              key={index}
              sx={{
                flex: 1,
                height: 5,
                borderRadius: 8,
                bgcolor: 'primary.main',
              }}
            />
          ))}
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <AppIcon name="circle-check" size={16} />

          <Typography
            sx={{
              color: 'primary.main',
              fontSize: 14,
            }}
          >
            9 из 9 недель выполнено
          </Typography>
        </Box>
      </Box>

      <Box sx={{ mt: 'auto', pt: 4 }}>
        <PrimaryButton
          onClick={() =>
            navigate(
              `/program/update-strength?cycleId=${encodeURIComponent(cycleId)}`,
            )
          }
          endIcon={<AppIcon name="check" size={16} dark />}
        >
          Обновить силовые показатели
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}