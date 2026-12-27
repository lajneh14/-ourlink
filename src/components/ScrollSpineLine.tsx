import React, { useEffect, useRef } from 'react';

interface ScrollSpineLineProps {
  children: React.ReactNode;
}

/**
 * خط مستقيم عمودي باللون العنابي الداكن على يسار الموقع (مبتعد قليلاً عن الحافة اليسرى):
 * يقيس موقع الزائر الفعلي في الصفحة بدقة 1:1 — يبدأ من بداية الخط (0%) في أعلى الصفحة،
 * وينزل تدريجياً مع حركة التمرير حتى يصل إلى نهاية الخط (100%) عند الوصول لأسفل الموقع.
 */
export const ScrollSpineLine: React.FC<ScrollSpineLineProps> = ({ children }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeBarRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const wrapperEl = wrapperRef.current;
    const trackEl = trackRef.current;
    const barEl = activeBarRef.current;
    const headEl = headRef.current;
    if (!wrapperEl || !trackEl || !barEl || !headEl) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let trackHeight = Math.max(1, trackEl.clientHeight);

    const applyProgress = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      barEl.style.transform = `translate3d(-50%, 0, 0) scaleY(${clamped.toFixed(5)})`;
      const yPx = clamped * trackHeight;
      headEl.style.transform = `translate3d(-50%, calc(${yPx.toFixed(2)}px - 50%), 0)`;
    };

    if (reducedMotion) {
      applyProgress(1);
      return;
    }

    const getTargetProgress = () => {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      return Math.max(0, Math.min(1, scrollY / maxScroll));
    };

    let target = getTargetProgress();
    let current = target;
    let rafId = 0;

    const measureTrack = () => {
      trackHeight = Math.max(1, trackEl.clientHeight);
    };

    const tick = () => {
      rafId = 0;
      const diff = target - current;
      if (Math.abs(diff) < 0.0005) {
        current = target;
        applyProgress(current);
        return;
      }
      current += diff * 0.22;
      applyProgress(current);
      rafId = requestAnimationFrame(tick);
    };

    const schedule = () => {
      measureTrack();
      target = getTargetProgress();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    measureTrack();
    applyProgress(current);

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
        ref={trackRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-y-6 left-5 sm:left-9 lg:left-14 w-10 z-[12] -translate-x-1/2"
      >
        {/* المسار الكامل الخافت من بداية الخط حتى نهايته */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] border-l-2 border-dashed border-[#3D0006]/20" />

        {/* الخط النشط المتصل مباشرة بالدائرة — محرك GPU بدون اهتزاز أو بطء على الهاتف */}
        <div
          ref={activeBarRef}
          className="absolute inset-y-0 left-1/2 w-[3.5px] bg-[#3D0006] rounded-full shadow-[0_0_8px_rgba(46,0,5,0.28)] origin-top will-change-transform"
          style={{ transform: 'translate3d(-50%, 0, 0) scaleY(0)' }}
        />

        {/* الدائرة المتحركة بشعار اللجنة الأبيض بدون كتابة */}
        <div
          ref={headRef}
          className="absolute top-0 left-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#3D0006] ring-2 ring-[#FFFCF6]/95 shadow-[0_6px_16px_-2px_rgba(46,0,5,0.45)] flex items-center justify-center p-2 will-change-transform"
          style={{ transform: 'translate3d(-50%, -50%, 0)' }}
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
