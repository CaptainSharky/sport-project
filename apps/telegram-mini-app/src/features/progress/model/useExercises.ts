import { useEffect, useState } from 'react';

import { getExercises } from '../../../shared/api/trainingApi';
import type { ExerciseResponse } from '../../../shared/api/trainingApiTypes';

export function useExercises() {
  const [exercises, setExercises] = useState<ExerciseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadExercises() {
      setLoading(true);
      setError(null);

      try {
        const data = await getExercises();

        if (!cancelled) {
          setExercises(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить упражнения.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadExercises();

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  function reload() {
    setRequestId(value => value + 1);
  }

  return {
    exercises,
    loading,
    error,
    reload,
  };
}