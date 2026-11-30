import { useEffect, useRef, useState } from 'react';

export function useCountdown(initialSeconds, { enabled = true, onExpire } = {}) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const deadlineRef = useRef(null);
  const expiredFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (initialSeconds === null || initialSeconds === undefined) return;
    deadlineRef.current = Date.now() + Math.max(0, initialSeconds) * 1000;
    expiredFiredRef.current = false;
    setSecondsLeft(Math.max(0, initialSeconds));
  }, [initialSeconds]);

  useEffect(() => {
    if (!enabled || deadlineRef.current === null) return undefined;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [enabled, initialSeconds]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return { secondsLeft, formatted };
}
