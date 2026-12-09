import { useEffect, useState } from 'react';

import {
  getActiveTrainingCycle,
  getExerciseProgress,
} from '../../../shared/api/trainingApi';

import type {
  ExerciseProgressResponse,
} from '../../../shared/api/trainingApiTypes';

export function useExerciseProgress(exerciseId: number) {
  const [progress, setProgress] =
    useState<ExerciseProgressResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProgress() {
      setLoading(true);
      setError(null);
      setProgress(null);

      try {
        if (!Number.isInteger(exerciseId) || exerciseId <= 0) {
          throw new Error('Упражнение не найдено.');
        }

        const cycle = await getActiveTrainingCycle();

        if (cancelled) return;

        const data = await getExerciseProgress(
          exerciseId,
          cycle?.id,
        );

        if (!cancelled) {
          setProgress(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить прогресс упражнения.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProgress();

    return () => {
      cancelled = true;
    };
  }, [exerciseId, requestId]);

  function reload() {
    setRequestId(value => value + 1);
  }

  return {
    progress,
    loading,
    error,
    reload,
  };
}