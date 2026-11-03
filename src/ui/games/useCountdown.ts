import { useCallback, useEffect, useRef, useState } from 'react';

export function useCountdown(seconds: number, opts: { onEnd?: () => void; paused?: boolean } = {}) {
  const [initialEndAt] = useState(() => Date.now() + seconds * 1000);
  const endAt = useRef(initialEndAt);
  const ended = useRef(false);
  const [left, setLeft] = useState(seconds);
  const onEnd = useRef(opts.onEnd);
  useEffect(() => { onEnd.current = opts.onEnd; }, [opts.onEnd]);

  useEffect(() => {
    if (opts.paused) return;
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(l);
      if (l === 0 && !ended.current) { ended.current = true; clearInterval(id); onEnd.current?.(); }
    }, 250);
    return () => clearInterval(id);
  }, [opts.paused]);

  const add = useCallback((delta: number) => { endAt.current += delta * 1000; }, []);
  return { left, add };
}
