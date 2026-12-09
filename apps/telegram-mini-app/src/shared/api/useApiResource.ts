import { useEffect, useEffectEvent, useState } from 'react';

interface ResourceState<T> {
  key: string;
  data?: T;
  error?: string;
  loading: boolean;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось получить данные.';
}

export function useApiResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const fetchData = useEffectEvent(load);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<ResourceState<T>>({ key, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    setState({ key, loading: true });
    void fetchData(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data, loading: false });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, error: errorMessage(error), loading: false });
    });
    return () => controller.abort();
  }, [key, revision]);

  return {
    ...(state.key === key ? state : { loading: true, data: undefined, error: undefined }),
    retry: () => setRevision(value => value + 1),
    replace: (data: T) => setState({ key, data, loading: false }),
  };
}
