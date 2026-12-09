import { useEffect, useState, useCallback } from "react";
// Read only after hydration; a write failure never discards the current state.
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setValue(JSON.parse(saved) as T);
    } catch {
      setStorageError(true);
    }
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      setStorageError(true);
    }
  }, [key, value, ready]);
  const update = useCallback((next: T | ((prev: T) => T)) => setValue(next), []);
  return { value, update, ready, storageError };
}
