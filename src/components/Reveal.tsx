import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'rise' | 'scale' | 'slide-right' | 'slide-left' | 'blur';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
  /** عند التفعيل يظهر بموشن هادئ عند أول فتح للموقع حتى إن كان داخل الشاشة */
  animateOnMount?: boolean;
  /** تعطيل الموشن (يُستخدم بعد العودة من صفحات الأقسام كي يعمل مرة واحدة فقط عند أول فتح) */
  disabled?: boolean;
}

/**
 * ظهور سينمائي هادئ للبطاقات لأول مرة فقط عند فتح الموقع،
 * مع ضمان عدم إخفاء العناوين أبداً واحترام كامل لـ prefers-reduced-motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  variant = 'rise',
  animateOnMount = false,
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

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    const isInitiallyInView = rect.top < window.innerHeight + 60 && rect.bottom > -60;
    if (isInitiallyInView) {
      if (animateOnMount) {
        const raf = window.requestAnimationFrame(() => setVisible(true));
        return () => window.cancelAnimationFrame(raf);
      }
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '60px 0px -10px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [animateOnMount, disabled]);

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
