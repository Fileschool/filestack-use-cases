import { useEffect, useState } from 'react';

/**
 * Every distinct URL is a new transformation on your Filestack bill. A slider
 * fires dozens of changes per drag, so the preview only follows the settings
 * once they have been still for `delay` ms.
 */
export function useDebounced<T>(value: T, delay = 450): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return settled;
}
