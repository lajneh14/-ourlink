import React, { useEffect, useRef } from 'react';

interface ScrollSpineLineProps {
  children: React.ReactNode;
}

const SPINE_PATH_D =
  'M 600 0 C 920 120, 940 230, 600 345 C 260 460, 260 570, 600 685 C 920 795, 890 905, 600 1000';

/**
 * خط هندسي منحني انسيابي باللون العنابي يتتبع التمرير بسلاسة 1:1 دون تعليق:
 * يبدأ من أسفل الهيدر/الهيرو مباشرةً وينتهي عند أعلى الذيل،
 * ويحمل في رأسه دائرة بنفس لون الخط وبداخلها شعار لجنة كلية الهندسة الأبيض.
 */
export const ScrollSpineLine: React.FC<ScrollSpineLineProps> = ({ children }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pathEl = activePathRef.current;
    if (!pathEl) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let totalGeomLen = pathEl.getTotalLength();

    const applyFraction = (fraction: number) => {
      const clamped = Math.max(0.025, Math.min(1, fraction));
      pathEl.style.strokeDashoffset = String((1000 * (1 - clamped)).toFixed(2));

      if (headRef.current && totalGeomLen > 0) {
        const pt = pathEl.getPointAtLength(totalGeomLen * clamped);
        headRef.current.style.left = `${((pt.x / 1200) * 100).toFixed(3)}%`;
        headRef.current.style.top = `${((pt.y / 1000) * 100).toFixed(3)}%`;
      }
    };

    if (reducedMotion) {
      applyFraction(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      totalGeomLen = pathEl.getTotalLength() || totalGeomLen;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, scrollY / maxScroll));
      const fraction = 0.025 + progress * (1 - 0.025);
      applyFraction(fraction);
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedule);
      if (wrapperRef.current) resizeObserver.observe(wrapperRef.current);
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
      {/* خط هندسي منحني باللون العنابي يبدأ من الهيدر/الهيرو وينتهي عند الذيل */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-[2] overflow-visible"
      >
        <svg
          viewBox="0 0 1200 1000"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="spineBurgundyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5C000B" />
              <stop offset="50%" stopColor="#7A000E" />
              <stop offset="100%" stopColor="#5C000B" />
            </linearGradient>
            <filter id="spineSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#5C000B" floodOpacity="0.22" />
            </filter>
          </defs>

          {/* مسار خافت يرشد العين عبر الانحناء من الهيدر حتى الذيل */}
          <path
            d={SPINE_PATH_D}
            fill="none"
            stroke="rgba(92, 0, 11, 0.13)"
            strokeWidth="1.6"
            strokeDasharray="6 8"
            vectorEffect="non-scaling-stroke"
          />

          {/* الخط الرئيسي المنحني باللون العنابي الذي يُرسم مع التمرير */}
          <path
            ref={activePathRef}
            d={SPINE_PATH_D}
            pathLength={1000}
            fill="none"
            stroke="url(#spineBurgundyGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="1000"
            strokeDashoffset="975"
            vectorEffect="non-scaling-stroke"
            filter="url(#spineSoftGlow)"
          />
        </svg>

        {/* دائرة رأس الخط بنفس لون الخط بداخلها شعار لجنة كلية الهندسة الأبيض */}
        <div
          ref={headRef}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#68000C] border border-[#FFFCF6]/85 shadow-[0_6px_16px_-2px_rgba(92,0,11,0.38)] flex items-center justify-center p-1.5 will-change-[top,left]"
          style={{ left: '50%', top: '2.5%' }}
        >
          <img
            src="/assets/committee-white-logo.png"
            alt=""
            draggable={false}
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
      </div>

      {children}
    </div>
  );
};
