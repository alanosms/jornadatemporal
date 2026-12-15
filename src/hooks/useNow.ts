import { useEffect, useState } from 'react';
import { Temporal } from '../core';

/**
 * Current instant, refreshed every `intervalMs`. Ticking stops while the tab
 * is hidden (no wasted work or battery) and resyncs as soon as it returns.
 */
export function useNow(intervalMs = 1000): Temporal.Instant {
  const [now, setNow] = useState(() => Temporal.Now.instant());

  useEffect(() => {
    let timer: number | undefined;
    const tick = () => setNow(Temporal.Now.instant());
    const start = () => {
      stop();
      tick();
      timer = window.setInterval(tick, intervalMs);
    };
    const stop = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs]);

  return now;
}

export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}
