import { useEffect, useRef, useState } from 'react';

/**
 * Counts down to a server-issued deadline. `offsetMs` = serverTime - clientTime at fetch,
 * so a wrong client clock cannot extend the exam. The server still enforces the deadline.
 */
export default function useCountdown(deadlineMs, offsetMs, onExpire) {
  const [remaining, setRemaining] = useState(() => (deadlineMs ? deadlineMs - (Date.now() + offsetMs) : null));
  const expired = useRef(false);
  const cb = useRef(onExpire);
  cb.current = onExpire;

  useEffect(() => {
    if (!deadlineMs) return undefined;
    const tick = () => {
      const left = deadlineMs - (Date.now() + offsetMs);
      setRemaining(Math.max(0, left));
      if (left <= 0 && !expired.current) {
        expired.current = true;
        cb.current();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [deadlineMs, offsetMs]);

  return remaining;
}

export const formatClock = (ms) => {
  const total = Math.max(0, Math.ceil((ms ?? 0) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};
