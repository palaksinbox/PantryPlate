import { useCallback, useEffect, useState } from 'react';

/** Loads data for a page. `load` must be stable (module-level or useCallback). Ignores answers that arrive too late. */
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: '', load: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    load().then(
      (data) => !ignore && setState({ data, error: '', load }),
      (err) => !ignore && setState({ data: null, error: err.message, load }),
    );
    return () => {
      ignore = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const setData = useCallback((data) => setState((current) => ({ ...current, data, error: '' })), []);
  // Data from an earlier `load`, such as last week's plan, must not show under the new heading.
  const current = state.load === load;
  return { data: current ? state.data : null, error: current ? state.error : '', reload, setData };
}
