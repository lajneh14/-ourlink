import React, { useEffect, useRef, useState } from 'react';
import { InterlockedRingsIcon } from './InterlockedRingsIcon';

interface AnimatedSectionHeadingProps {
  title: string;
  className?: string;
  disabled?: boolean;
  as?: 'h2' | 'span';
  id?: string;
  showUnderline?: boolean;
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
  as = 'h2',
  id,
  showUnderline = true,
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
    let observer: IntersectionObserver | null = null;

    const cleanup = () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkInView);
      document.removeEventListener('visibilitychange', checkInView);
    };

    const trigger = () => {
      if (triggered || document.hidden) return;
      triggered = true;
      cleanup();
      window.requestAnimationFrame(() => setActive(true));
    };

    const checkInView = () => {
      if (triggered || document.hidden) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 28 && rect.bottom > 12) {
        trigger();
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden) return;
        if (entries.some((e) => e.isIntersecting)) {
          trigger();
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    window.addEventListener('scroll', checkInView, { passive: true });
    document.addEventListener('visibilitychange', checkInView);

    return cleanup;
  }, [disabled]);

  const Tag = as;

  return (
    <Tag
      id={id}
      ref={ref as React.Ref<HTMLHeadingElement>}
      className={`section-heading-animated ${active ? 'is-visible' : ''} ${
        disabled ? 'is-static' : ''
      } relative inline-flex items-center gap-2 sm:gap-2.5 ${
        showUnderline ? 'pb-1.5' : 'pb-0'
      } text-[clamp(0.96rem,4.1vw,1.12rem)] sm:text-2xl font-black text-[#1F0A0C] whitespace-nowrap ${className}`}
    >
      <span className="section-heading-rings-hop inline-flex items-center justify-center shrink-0">
        <InterlockedRingsIcon className="w-[15px] h-[22px] sm:w-[20px] sm:h-[29px] text-[#FFA800] shrink-0" />
      </span>
      <span className="section-heading-text inline-block">{title}</span>
      {showUnderline && (
        <span
          aria-hidden="true"
          className="section-heading-bottom-line pointer-events-none absolute right-0 left-0 bottom-0 h-[3px] rounded-full bg-[#FFA800]"
        />
      )}
    </Tag>
  );
};
