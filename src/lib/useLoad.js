import { useCallback, useEffect, useRef, useState } from 'react';

// Runs `load({ signal })` whenever `key` changes and tracks its progress.
export function useLoad(key, load) {
  const [state, setState] = useState({ key: undefined, data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const loader = useRef(load);
  loader.current = load;

  useEffect(() => {
    const controller = new AbortController();
    setState({ key: undefined, data: null, error: null });
    loader.current({ signal: controller.signal }).then(
      (data) => !controller.signal.aborted && setState({ key, data, error: null }),
      (error) => !controller.signal.aborted && setState({ key, data: null, error }),
    );
    return () => controller.abort();
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  return { data: state.data, error: state.error, loading: state.key !== key, reload };
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | PM Market Hub` : 'PM Market Hub';
  }, [title]);
}
