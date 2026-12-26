import React, { useEffect, useRef } from 'react';

interface ScrollSpineLineProps {
  children: React.ReactNode;
}

/**
 * خط مستقيم عمودي باللون العنابي الداكن على يسار الموقع (مبتعداً قليلاً عن الحافة اليسرى):
 * يبدأ من أسفل الهيدر/الهيرو مباشرةً وينزل بسلاسة 1:1 مع حركة التمرير حتى يصل إلى الذيل،
 * متصلاً بدائرة عنابية تحوي شعار اللجنة الأبيض بدون كتابة.
 */
export const ScrollSpineLine: React.FC<ScrollSpineLineProps> = ({ children }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const activeBarRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const wrapperEl = wrapperRef.current;
    const barEl = activeBarRef.current;
    const headEl = headRef.current;
    if (!wrapperEl || !barEl || !headEl) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyPercent = (pct: number) => {
      const clamped = Math.max(1.5, Math.min(100, pct));
      const str = `${clamped.toFixed(3)}%`;
      barEl.style.height = str;
      headEl.style.top = str;
    };

    if (reducedMotion) {
      applyPercent(100);
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = wrapperEl.getBoundingClientRect();
      const wrapHeight = Math.max(1, rect.height);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      if (scrollY >= maxScroll - 4) {
        applyPercent(100);
        return;
      }

      const viewportLeadY = window.innerHeight * 0.58;
      const anchorInWrapper = viewportLeadY - rect.top;
      const pct = (anchorInWrapper / wrapHeight) * 100;
      applyPercent(pct);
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
      resizeObserver.observe(wrapperEl);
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
      {/* خط مستقيم عمودي على الجانب الأيسر بعيد قليلاً عن حافة الموقع */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-y-0 left-5 sm:left-9 lg:left-14 w-10 z-[12] -translate-x-1/2"
      >
        {/* المسار الكامل الخافت من أسفل الهيرو حتى الذيل */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] border-l-2 border-dashed border-[#3D0006]/20" />

        {/* الخط النشط المتصل مباشرة بالدائرة */}
        <div
          ref={activeBarRef}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[3.5px] bg-[#3D0006] rounded-full shadow-[0_0_8px_rgba(46,0,5,0.28)] will-change-[height]"
          style={{ height: '2%' }}
        />

        {/* الدائرة المتحركة بشعار اللجنة الأبيض بدون كتابة */}
        <div
          ref={headRef}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#3D0006] ring-2 ring-[#FFFCF6]/95 shadow-[0_6px_16px_-2px_rgba(46,0,5,0.45)] flex items-center justify-center p-2 will-change-[top]"
          style={{ top: '2%' }}
        >
          <img
            src="/assets/committee-white-icon.png"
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
