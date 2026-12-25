import React, { useEffect, useRef, useState } from 'react';

export type RevealVariant = 'rise' | 'scale' | 'slide-right' | 'slide-left' | 'blur';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
  bidirectional?: boolean;
}

/**
 * ظهور سينمائي سلس للعناصر عند التمرير (rise / scale / slide / blur)
 * يدعم الحركة ثنائية الاتجاه (ظهور ورجوع عند التمرير للأعلى والأسفل) مع احترام prefers-reduced-motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  variant = 'rise',
  bidirectional,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const isBidirectional = bidirectional ?? variant === 'blur';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (!isBidirectional) {
              observer.disconnect();
            }
          } else if (isBidirectional) {
            setVisible(false);
          }
        }
      },
      {
        threshold: isBidirectional ? 0.02 : 0.06,
        rootMargin: isBidirectional ? '24px 0px -18px 0px' : '0px 0px -36px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isBidirectional]);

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
