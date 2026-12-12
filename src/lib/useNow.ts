import { useEffect, useState } from 'react';

/**
 * Liefert die aktuelle Uhrzeit (in Millisekunden) und aktualisiert sie regelmäßig.
 * Damit bewegt sich der Fortschrittsbalken, ohne den Server zu fragen.
 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
