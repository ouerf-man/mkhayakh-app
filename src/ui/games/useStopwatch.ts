import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

/** Whole seconds played; stops while `running` is false or the app is not active. `read()` gives the exact value now. */
export function useStopwatch(running: boolean) {
  const spent = useRef(0);
  const since = useRef<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const read = useCallback(() => Math.floor((spent.current + (since.current === null ? 0 : Date.now() - since.current)) / 1000), []);

  useEffect(() => {
    const pause = () => { if (since.current !== null) { spent.current += Date.now() - since.current; since.current = null; } };
    const resume = () => { if (since.current === null) since.current = Date.now(); };
    if (!running) { pause(); return; }
    if (AppState.currentState !== 'background') resume();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') resume(); else pause(); });
    const id = setInterval(() => setSeconds(read()), 250);
    return () => { clearInterval(id); sub.remove(); pause(); };
  }, [running, read]);

  return { seconds, read };
}
