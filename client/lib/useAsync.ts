"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./http";

type State<T> = { key: string | null; version: number; data?: T; error?: string };

/**
 * Loads data for a key (usually built from the URL) and reloads when the key
 * changes. Pass `null` to skip loading. Returns data, loading, error, reload
 * and setData for optimistic updates.
 */
export function useAsync<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ key: null, version: -1 });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (key === null) return;
    let active = true;
    loadRef.current().then(
      (data) => active && setState({ key, version, data }),
      (error) => active && setState({ key, version, error: errorMessage(error) }),
    );
    return () => {
      active = false;
    };
  }, [key, version]);

  const sameKey = state.key === key;
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (update: (data: T | undefined) => T | undefined) => setState((s) => ({ ...s, data: update(s.data) })),
    [],
  );
  return {
    data: sameKey ? state.data : undefined,
    error: sameKey ? state.error : undefined,
    loading: key !== null && (!sameKey || state.version !== version),
    reload,
    setData,
  };
}
