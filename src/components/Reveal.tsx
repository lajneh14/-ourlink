import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'rise' | 'scale' | 'slide-right' | 'slide-left' | 'blur';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
  /** reserved for compatibility */
  animateOnMount?: boolean;
  /** تعطيل الموشن (يُستخدم بعد العودة من صفحات الأقسام كي يعمل مرة واحدة فقط) */
  disabled?: boolean;
}

/**
 * حركة ظهور تدريجية مشروطة بوجود الزائر ووصول العنصر إلى الشاشة أثناء التمرير:
 * - لا تبدأ الحركة إلا عندما يصبح العنصر مرئياً أمام الزائر.
 * - تُعرض مرة واحدة فقط ثم يبقى العنصر ثابتاً وظاهراً دائماً.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  variant = 'rise',
  disabled = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(disabled);

  useEffect(() => {
    if (disabled) {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    let revealed = false;
    let observer: IntersectionObserver | null = null;

    const cleanup = () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkInView);
      document.removeEventListener('visibilitychange', checkInView);
    };

    const triggerReveal = () => {
      if (revealed || document.hidden) return;
      revealed = true;
      cleanup();
      window.requestAnimationFrame(() => setVisible(true));
    };

    const checkInView = () => {
      if (revealed || document.hidden) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 36 && rect.bottom > 12) {
        triggerReveal();
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden) return;
        if (entries.some((e) => e.isIntersecting)) {
          triggerReveal();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -44px 0px' }
    );

    observer.observe(el);
    window.addEventListener('scroll', checkInView, { passive: true });
    document.addEventListener('visibilitychange', checkInView);

    return cleanup;
  }, [disabled]);

  const variantClass =
    variant === 'scale'
      ? 'reveal-scale'
      : variant === 'slide-right'
      ? 'reveal-slide-right'
      : variant === 'slide-left'
      ? 'reveal-slide-left'
      : variant === 'blur'
      ? 'reveal-blur'
      : '';

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={`reveal-item ${variantClass} ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: visible ? `${delayMs}ms` : '0ms' }}
    >
      {children}
    </div>
  );
};
