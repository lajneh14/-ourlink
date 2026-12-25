import React, { useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  enabled?: boolean;
  maxTilt?: number;
  glowColor?: string;
}

/**
 * غلاف بطاقة بلمعة ضوئية ذهبية وميلان ثلاثي الأبعاد خفيف (60fps GPU-only).
 * يعمل بدقة على اللابتوب بالماوس فقط ويبقى ثابتاً وسريعاً على شاشات اللمس وتقليل الحركة.
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  enabled = true,
  maxTilt = 4.2,
  glowColor = 'rgba(255, 168, 0, 0.24)',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const canTilt = () => {
    if (!enabled || typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return false;
    return true;
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * (maxTilt * 2);
    const ry = (px - 0.5) * (maxTilt * 2);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (ref.current) {
        ref.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
      }
      setSpot({ x: px * 100, y: py * 100, active: true });
    });
  };

  const handleLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (ref.current) {
      ref.current.style.transform = '';
    }
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative rounded-[20px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${className}`}
    >
      {children}
      {enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(320px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 68%)`,
            boxShadow: spot.active ? 'inset 0 0 0 1px rgba(255, 168, 0, 0.32)' : 'none',
          }}
        />
      )}
    </div>
  );
};
