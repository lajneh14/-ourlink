import React, { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  target: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * عدّاد رقمي خفيف يبدأ من الصفر ويعدّ بهدوء عند ظهوره في الشاشة.
 * يحترم prefers-reduced-motion تلقائياً.
 */
export const CountUp: React.FC<CountUpProps> = ({
  target,
  suffix = '',
  durationMs = 1100,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const t0 = performance.now();

      const frame = (now: number) => {
        const p = Math.min((now - t0) / durationMs, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setValue(Math.round(eased * target));
        if (p < 1) requestAnimationFrame(frame);
      };

      requestAnimationFrame(frame);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          start();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {value.toLocaleString('en-US')}
      {suffix}
    </span>
  );
};
