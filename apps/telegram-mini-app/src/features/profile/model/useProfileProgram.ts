import { useEffect, useState } from 'react';

import {
  getActiveTrainingCycle,
  getTrainingProgram,
} from '../../../shared/api/trainingApi';

type ProfileProgram = {
  currentWeek: number;
  totalWeeks: number;
};

export function useProfileProgram() {
  const [program, setProgram] =
    useState<ProfileProgram | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProgram() {
      setIsLoading(true);
      setError(null);
      setProgram(null);

      try {
        const cycle = await getActiveTrainingCycle();

        if (cancelled) return;

        if (!cycle) {
          setProgram(null);
          return;
        }

        const { workouts } =
          await getTrainingProgram(cycle.id);

        if (cancelled) return;

        if (workouts.length === 0) {
          throw new Error(
            'В активном цикле нет тренировок.',
          );
        }

        const sorted = [...workouts].sort(
          (a, b) =>
            a.weekNumber - b.weekNumber ||
            a.dayNumber - b.dayNumber,
        );

        const totalWeeks = Math.max(
          ...sorted.map(workout => workout.weekNumber),
        );

        const nextWorkout = sorted.find(
          workout => workout.status !== 'COMPLETED',
        );

        setProgram({
          currentWeek:
            nextWorkout?.weekNumber ?? totalWeeks,
          totalWeeks,
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить программу.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadProgram();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  return {
    program,
    isLoading,
    error,
    retry: () => setRetryCount(value => value + 1),
  };
}