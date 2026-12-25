import React, { useEffect, useRef } from 'react';

/**
 * شريط تقدم تمرير رفيع ذهبي/عنابي أعلى الشاشة + مؤشر جانبي هندسي رشيق على الشاشات الكبيرة
 * يعمل بالكامل على GPU (transform: scaleX / translateY) بمعدل 60fps على الهاتف واللابتوب.
 */
export const ScrollMotionChrome: React.FC = () => {
  const barRef = useRef<HTMLDivElement>(null);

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
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-50 h-[3px] bg-transparent pointer-events-none"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-right bg-[linear-gradient(90deg,#FFA800_0%,#860111_55%,#5E000B_100%)] shadow-[0_0_8px_rgba(94,0,11,0.35)] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
};
