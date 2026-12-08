import { useEffect, useState } from 'react';
import { getWorkoutHistory } from '../../../shared/api/trainingApi';
import type { WorkoutHistoryResponse } from '../../../shared/api/trainingApiTypes';

const PAGE_SIZE = 20;

export function useWorkoutHistory() {
  const [workouts, setWorkouts] = useState<WorkoutHistoryResponse[]>([]);
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await getWorkoutHistory(page, PAGE_SIZE);
        if (cancelled) return;

        setWorkouts(previous => {
          const items = page === 0 ? [] : previous;
          const unique = new Map(items.map(item => [item.workoutId, item]));
          result.forEach(item => unique.set(item.workoutId, item));
          return [...unique.values()];
        });
        setHasMore(result.length === PAGE_SIZE);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Не удалось загрузить историю.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [page, attempt]);

  function loadMore() {
    if (loading || error || !hasMore) return;
    setLoading(true);
    setPage(previous => previous + 1);
  }

  function retry() {
    if (loading) return;
    setError(null);
    setLoading(true);
    setAttempt(previous => previous + 1);
  }

  return { workouts, loading, error, hasMore, loadMore, retry };
}