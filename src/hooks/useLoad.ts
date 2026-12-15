import { useEffect, useState } from 'react';

export interface LoadState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// Runs load() and reruns it whenever load changes, so callers wrap it in useCallback with
// the values it reads. A result from a superseded run is dropped, and the last data stays
// on screen while the next run loads.
export function useLoad<T>(load: () => Promise<T>): LoadState<T> {
  const [state, setState] = useState<LoadState<T>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let ignore = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    load()
      .then((data) => {
        if (!ignore) setState({ data, loading: false, error: null });
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) setState({ data: null, loading: false, error: err instanceof Error ? err.message : 'Failed to load.' });
      });

    return () => {
      ignore = true;
    };
  }, [load]);

  return state;
}
