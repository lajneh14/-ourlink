import React, { useEffect, useRef, useState } from 'react';
import { InterlockedRingsIcon } from './InterlockedRingsIcon';

interface AnimatedSectionHeadingProps {
  title: string;
  className?: string;
  disabled?: boolean;
}

/**
 * عنوان قسم رئيسي متحرك:
 * 1. تظهر الحلقتان الصفراوان والخط السفلي الأصفر.
 * 2. ينعرش النص تدريجياً خارجاً من الحلقتين من اليمين إلى اليسار.
 * 3. فور اكتمال العنوان تنط الحلقتان نطة صغيرة فوق الخط الأصفر السفلي.
 */
export const AnimatedSectionHeading: React.FC<AnimatedSectionHeadingProps> = ({
  title,
  className = '',
  disabled = false,
}) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const [active, setActive] = useState<boolean>(disabled);

  useEffect(() => {
    if (disabled) {
      setActive(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setActive(true);
      return;
    }

    let triggered = false;
    const trigger = () => {
      if (triggered) return;
      triggered = true;
      window.requestAnimationFrame(() => setActive(true));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          trigger();
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -28px 0px' }
    );

    observer.observe(el);

    const onScrollSafety = () => {
      if (triggered) return;
      const rect = el.getBoundingClientRect();
      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
      if (rect.top < window.innerHeight - 20 || atBottom) {
        trigger();
        observer.disconnect();
        window.removeEventListener('scroll', onScrollSafety);
      }
    };

    window.addEventListener('scroll', onScrollSafety, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollSafety);
    };
  }, [disabled]);

  return (
    <h2
      ref={ref}
      className={`section-heading-animated ${active ? 'is-visible' : ''} ${
        disabled ? 'is-static' : ''
      } relative inline-flex items-center gap-2 sm:gap-2.5 pb-1.5 text-[clamp(0.96rem,4.1vw,1.12rem)] sm:text-2xl font-black text-[#1F0A0C] whitespace-nowrap ${className}`}
    >
      <span className="section-heading-rings-hop inline-flex items-center justify-center shrink-0">
        <InterlockedRingsIcon className="w-[15px] h-[22px] sm:w-[20px] sm:h-[29px] text-[#FFA800] shrink-0" />
      </span>
      <span className="section-heading-text inline-block">{title}</span>
      <span
        aria-hidden="true"
        className="section-heading-bottom-line pointer-events-none absolute right-0 left-0 bottom-0 h-[3px] rounded-full bg-[#FFA800]"
      />
    </h2>
  );
};
