import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { getWorkoutDetails } from '../../../shared/api/trainingApi';

import type {
  WorkoutDetailsResponse,
} from '../../../shared/api/trainingApiTypes';

export function useWorkoutDetails() {
  const [searchParams] = useSearchParams();

  const workoutId = searchParams.get('workoutId');

  const [workout, setWorkout] =
    useState<WorkoutDetailsResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadWorkout() {
      setLoading(true);
      setError(null);

      try {
        if (!workoutId) {
          throw new Error(
            'Не удалось определить тренировку.',
          );
        }

        const data = await getWorkoutDetails(workoutId);

        if (!cancelled) {
          setWorkout(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить тренировку.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadWorkout();

    return () => {
      cancelled = true;
    };
  }, [workoutId, revision]);

  function reload() {
    setRevision(value => value + 1);
  }

  return {
    workoutId,
    workout:
      workout?.id === workoutId ? workout : null,
    loading,
    error,
    reload,
  };
}