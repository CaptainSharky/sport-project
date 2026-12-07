import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { useWorkout } from '../../workout/model/WorkoutContext';
import {
  getActiveTrainingCycle,
  getTrainingProgram,
} from '../../../shared/api/trainingApi';

type ProgramWorkout = Awaited<
  ReturnType<typeof getTrainingProgram>
>['workouts'][number];

export function ProgramPage() {
  const navigate = useNavigate();

  const { selectedWeek, setSelectedWeek } = useWorkout();

  const [workouts, setWorkouts] = useState<ProgramWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasActiveCycle, setHasActiveCycle] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProgram() {
      setLoading(true);
      setError(null);

      try {
        const cycle = await getActiveTrainingCycle();

        if (cancelled) return;

        if (!cycle) {
          setHasActiveCycle(false);
          setWorkouts([]);
          return;
        }

        const program = await getTrainingProgram(cycle.id);

        if (cancelled) return;

        setHasActiveCycle(true);
        setWorkouts(program.workouts);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить программу тренировок.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProgram();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  const weeks = Array.from(
    new Set(workouts.map(workout => workout.weekNumber)),
  ).sort((a, b) => a - b);

  const currentWeek = weeks.includes(selectedWeek)
    ? selectedWeek
    : weeks[0] ?? 1;

  const weekWorkouts = workouts
    .filter(workout => workout.weekNumber === currentWeek)
    .sort((a, b) => a.dayNumber - b.dayNumber);

  return (
    <WorkoutShell>
      <Typography
        component="h1"
        sx={{ fontSize: 25, fontWeight: 700, mb: 1 }}
      >
        Моя программа
      </Typography>

      <Typography
        sx={{
          fontSize: 15,
          color: 'text.secondary',
          lineHeight: 1.45,
          mb: 2,
        }}
      >
        Выбери неделю и тренировку. Пустой кружок станет
        зелёной галочкой после выполнения.
      </Typography>

      {loading ? (
        <Typography sx={{ color: 'text.secondary' }}>
          Загрузка программы...
        </Typography>
      ) : error ? (
        <Box>
          <Typography sx={{ color: 'error.main', mb: 2 }}>
            {error}
          </Typography>

          <Box
            component="button"
            type="button"
            onClick={() => setRetryCount(value => value + 1)}
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              border: 0,
              borderRadius: '16px',
              p: 1.5,
              cursor: 'pointer',
            }}
          >
            Повторить
          </Box>
        </Box>
      ) : !hasActiveCycle ? (
        <Box>
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>
            У тебя пока нет активной программы тренировок.
          </Typography>

          <Box
            component="button"
            type="button"
            onClick={() => navigate('/program/completed')}
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              border: 0,
              borderRadius: '16px',
              p: 1.5,
              cursor: 'pointer',
            }}
          >
            Создать программу
          </Box>
        </Box>
      ) : workouts.length === 0 ? (
        <Typography sx={{ color: 'text.secondary' }}>
          В программе пока нет тренировок.
        </Typography>
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 1.25,
              mb: 2,
            }}
          >
            {weeks.map(week => (
              <Box
                key={week}
                component="button"
                type="button"
                aria-pressed={week === currentWeek}
                onClick={() => setSelectedWeek(week)}
                sx={{
                  minHeight: 63,
                  bgcolor:
                    week === currentWeek
                      ? 'primary.main'
                      : 'background.paper',
                  color:
                    week === currentWeek
                      ? 'primary.contrastText'
                      : 'text.primary',
                  border: 0,
                  borderRadius: '16px',
                  cursor: 'pointer',
                  display: 'grid',
                  placeContent: 'center',
                  gap: '3px',
                  textAlign: 'center',
                }}
              >
                <Typography sx={{ fontSize: 11, opacity: 0.8 }}>
                  НЕДЕЛЯ
                </Typography>

                <Typography
                  sx={{
                    fontSize: 16,
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  {week}
                </Typography>
              </Box>
            ))}
          </Box>

          <Typography
            sx={{
              fontSize: 12,
              color: 'text.secondary',
              mb: 1.25,
            }}
          >
            ТРЕНИРОВКИ НЕДЕЛИ {currentWeek}
          </Typography>

          <Box sx={{ display: 'grid', gap: 1.25 }}>
            {weekWorkouts.map(workout => {
              const done = workout.status === 'COMPLETED';

              return (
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
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    bgcolor: 'background.paper',
                    borderRadius: '17px',
                    border: 0,
                    color: 'text.primary',
                    textAlign: 'left',
                    p: 1.5,
                    minHeight: 70,
                    cursor: 'pointer',
                  }}
                >
                  {done ? (
                    <AppIcon name="circle-check" size={30} />
                  ) : (
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        border: '2px solid #77898A',
                        borderRadius: '50%',
                        flexShrink: 0,
                      }}
                    />
                  )}

                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontSize: 15 }}>
                      Тренировка {workout.dayNumber}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: 13,
                        color: 'text.secondary',
                      }}
                    >
                      {workout.exerciseCount} упражнения
                    </Typography>
                  </Box>

                  <AppIcon name="chevron-right" size={23} />
                </Box>
              );
            })}
          </Box>
        </>
      )}
    </WorkoutShell>
  );
}