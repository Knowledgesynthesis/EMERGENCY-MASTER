import { useEffect, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A running clock in simulated seconds. Stops on unmount, at max, and while the page is hidden.
 *  rate = simulated seconds per real second. Starts paused when the reader asked for less motion. */
export function useClock(o: { rate?: number; max?: number; start?: boolean } = {}) {
  const { rate = 1, max = Number.MAX_SAFE_INTEGER, start = false } = o;
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(() => start && !reducedMotion());
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!running) { last.current = null; return; }
    let id = 0;
    const step = (now: number) => {
      const prev = last.current; last.current = now;
      if (prev !== null && !document.hidden) setT((v) => Math.min(max, v + Math.min(0.25, (now - prev) / 1000) * rate));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [running, rate, max]);
  useEffect(() => { if (t >= max && running) setRunning(false); }, [t, max, running]);
  return { t, setT, running, setRunning, reset: () => { setT(0); setRunning(false); } };
}
