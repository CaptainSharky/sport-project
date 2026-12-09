import { useEffect, useState } from 'react';

import {
  getTrainingCycleResults,
} from '../../../shared/api/trainingApi';

import type {
  TrainingCycleResultsResponse,
} from '../../../shared/api/trainingApiTypes';

export function useCycleResults(cycleId: string | null) {
  const [results, setResults] =
    useState<TrainingCycleResultsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setResults(null);
    setError(null);
    setLoading(true);

    async function loadResults() {
      try {
        if (!cycleId) {
          throw new Error('Тренировочный цикл не найден.');
        }

        const response =
          await getTrainingCycleResults(cycleId);

        if (!cancelled) {
          setResults(response);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось получить результаты программы.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadResults();

    return () => {
      cancelled = true;
    };
  }, [cycleId, attempt]);

  return {
    results,
    loading,
    error,
    reload: () => setAttempt(value => value + 1),
  };
}