import React, { useEffect, useRef } from 'react';

interface ScrollSpineLineProps {
  children: React.ReactNode;
}

/**
 * خط مستقيم بسيط على الجانب الأيسر (بعيد عن المنتصف وعن أقصى الطرف) يتتبع التمرير بسلاسة 1:1 دون تعليق:
 * يبدأ من أسفل الهيدر/الهيرو مباشرةً وينتهي عند أعلى الذيل،
 * ويحمل في رأسه دائرة خمرية بنفس لون الهيدر بداخلها شعار اللجنة الأبيض.
 */
export const ScrollSpineLine: React.FC<ScrollSpineLineProps> = ({ children }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const wrapEl = wrapperRef.current;
      const lineEl = lineRef.current;
      const headEl = headRef.current;
      if (!wrapEl || !lineEl || !headEl) return;

      const wrapHeight = Math.max(120, wrapEl.offsetHeight);
      const pad = 26;
      const usableSpan = Math.max(40, wrapHeight - pad * 2);

      let progress = 1;
      if (!reducedMotion) {
        const scrollY = window.scrollY || window.pageYOffset || 0;
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        progress = Math.max(0, Math.min(1, scrollY / maxScroll));
      }

      const tipY = pad + progress * usableSpan;
      const lineScale = Math.max(0.001, tipY / wrapHeight);

      lineEl.style.transform = `scaleY(${lineScale.toFixed(5)})`;
      headEl.style.transform = `translate3d(-50%, ${tipY.toFixed(2)}px, 0) translateY(-50%)`;
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && wrapperRef.current) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(wrapperRef.current);
      resizeObserver.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resizeObserver?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative w-full">
      {/* خط خمري على الجانب الأيسر يمشي مع التمرير من الهيدر حتى الذيل */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-[5] overflow-visible"
      >
        <div className="relative h-full left-[7%] sm:left-[7.5%] lg:left-[6.5%] w-0">
          {/* الخط المتحرك */}
          <div
            ref={lineRef}
            className="absolute top-0 left-0 -translate-x-1/2 w-[3px] h-full rounded-full bg-[linear-gradient(180deg,#5C000B_0%,#840111_50%,#5C000B_100%)] origin-top will-change-transform"
            style={{ transform: 'scaleY(0.02)' }}
          />

          {/* رأس الخط: دائرة خمرية بنفس لون الهيدر بداخلها شعار اللجنة الأبيض */}
          <div
            ref={headRef}
            className="absolute top-0 left-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[linear-gradient(90deg,#5C000B_0%,#840111_50%,#5C000B_100%)] border border-[#FFFCF6]/85 shadow-[0_6px_16px_-2px_rgba(92,0,11,0.4)] flex items-center justify-center p-1.5 will-change-transform"
            style={{ transform: 'translate3d(-50%, 26px, 0) translateY(-50%)' }}
          >
            <img
              src="/assets/committee-white-logo.png"
              alt=""
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none"
            />
          </div>
        </div>
      </div>

      {children}
    </div>
  );
};
