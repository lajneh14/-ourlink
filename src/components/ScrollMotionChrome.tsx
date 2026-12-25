import React, { useEffect, useRef } from 'react';

/**
 * شريط تقدم تمرير رفيع ذهبي/عنابي أعلى الشاشة + مؤشر جانبي هندسي رشيق على الشاشات الكبيرة
 * يعمل بالكامل على GPU (transform: scaleX / translateY) بمعدل 60fps على الهاتف واللابتوب.
 */
export const ScrollMotionChrome: React.FC = () => {
  const barRef = useRef<HTMLDivElement>(null);
  const railThumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, scrollY / maxScroll));

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (railThumbRef.current) {
        railThumbRef.current.style.transform = `translate3d(0, ${(progress * 96).toFixed(1)}px, 0)`;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      {/* خط التمرير العلوي */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-50 h-[3px] bg-transparent pointer-events-none"
      >
        <div
          ref={barRef}
          className="h-full w-full origin-right bg-[linear-gradient(90deg,#FFA800_0%,#F6A361_45%,#960112_100%)] shadow-[0_0_10px_rgba(255,168,0,0.55)] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* مسار تمرير هندسي خفيف على جانب الشاشة للحواسيب */}
      <div
        aria-hidden="true"
        className="hidden xl:flex fixed left-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center pointer-events-none"
      >
        <div className="relative w-[2px] h-28 rounded-full bg-[#960112]/16 overflow-hidden">
          <div
            ref={railThumbRef}
            className="absolute top-0 left-0 w-full h-7 rounded-full bg-[linear-gradient(180deg,#FFA800_0%,#960112_100%)] will-change-transform"
            style={{ transform: 'translate3d(0, 0, 0)' }}
          />
        </div>
      </div>
    </>
  );
};
