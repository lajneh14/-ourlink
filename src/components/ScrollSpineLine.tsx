import React, { useEffect, useRef } from 'react';

interface ScrollSpineLineProps {
  children: React.ReactNode;
}

const SPINE_PATH_D =
  'M 600 0 C 940 120, 960 230, 600 340 C 240 450, 240 560, 600 680 C 940 790, 900 905, 600 1000';

/**
 * خط هندسي منحني انسيابي باللون العنابي الداكن يتتبع التمرير:
 * يبدأ من منتصف أسفل الهيدر/الهيرو مباشرةً وينحني بفخامة عبر خلفية الصفحة حتى ينتهي عند منتصف أعلى الذيل.
 */
export const ScrollSpineLine: React.FC<ScrollSpineLineProps> = ({ children }) => {
  const activePathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pathEl = activePathRef.current;
    if (!pathEl) return;

    const totalGeomLen = pathEl.getTotalLength();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyFraction = (fraction: number) => {
      const clamped = Math.max(0.02, Math.min(1, fraction));
      pathEl.style.strokeDashoffset = String((1000 * (1 - clamped)).toFixed(2));

      if (dotRef.current && totalGeomLen > 0) {
        const pt = pathEl.getPointAtLength(totalGeomLen * clamped);
        dotRef.current.style.left = `${((pt.x / 1200) * 100).toFixed(3)}%`;
        dotRef.current.style.top = `${((pt.y / 1000) * 100).toFixed(3)}%`;
      }
    };

    if (reducedMotion) {
      applyFraction(1);
      return;
    }

    let rafId = 0;
    let currentY = window.scrollY || 0;
    let targetY = currentY;
    let active = true;

    const update = () => {
      rafId = 0;
      if (!active) return;

      const delta = targetY - currentY;
      currentY = Math.abs(delta) < 0.3 ? targetY : currentY + delta * 0.14;

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, currentY / maxScroll));
      const fraction = 0.032 + progress * (1 - 0.032);
      applyFraction(fraction);

      if (Math.abs(targetY - currentY) >= 0.3) {
        rafId = requestAnimationFrame(update);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    const onScroll = () => {
      targetY = window.scrollY || 0;
      schedule();
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      active = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative w-full">
      {/* خط هندسي منحني باللون العنابي الداكن يبدأ عند الهيدر/الهيرو وينتهي عند الذيل */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-[1] overflow-hidden"
      >
        <svg
          viewBox="0 0 1200 1000"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="spineBurgundyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4D0008" />
              <stop offset="50%" stopColor="#5E000B" />
              <stop offset="100%" stopColor="#74000D" />
            </linearGradient>
            <filter id="spineSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#5E000B" floodOpacity="0.24" />
            </filter>
          </defs>

          {/* مسار خافت يرشد العين عبر الانحناءات من الأعلى إلى الذيل */}
          <path
            d={SPINE_PATH_D}
            fill="none"
            stroke="rgba(94, 0, 11, 0.13)"
            strokeWidth="1.6"
            strokeDasharray="6 8"
            vectorEffect="non-scaling-stroke"
          />

          {/* الخط الرئيسي المنحني باللون العنابي الداكن الذي يُرسم مع التمرير */}
          <path
            ref={activePathRef}
            d={SPINE_PATH_D}
            pathLength={1000}
            fill="none"
            stroke="url(#spineBurgundyGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="1000"
            strokeDashoffset="968"
            vectorEffect="non-scaling-stroke"
            filter="url(#spineSoftGlow)"
          />
        </svg>

        {/* نقطة انسيابية تتحرك على رأس الخط المنحني */}
        <div
          ref={dotRef}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#5E000B] ring-4 ring-[#FFFCF6]/85 shadow-sm"
          style={{ left: '50%', top: '3%' }}
        />
      </div>

      {children}
    </div>
  );
};
