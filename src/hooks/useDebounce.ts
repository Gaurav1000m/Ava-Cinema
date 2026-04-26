import { useEffect, useState } from 'react';

/**
 * A custom hook that returns a debounced version of the provided value.
 * Useful for limiting the rate at which an effect is triggered (e.g., search API calls).
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
