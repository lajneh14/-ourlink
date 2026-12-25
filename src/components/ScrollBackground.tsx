import React, { useEffect, useRef } from 'react';

interface ScrollBackgroundProps {
  enabled?: boolean;
}

/**
 * خلفية هندسية احترافية متكاملة (4 طبقات متناغمة، 60fps GPU-only):
 * 1) شبكة مخطط هندسي متدرجة (تتلاشى نحو الحواف + لمعان ذهبي عابر يرسم فوقها)
 * 2) خطوط كنتور طبوغرافية معمارية رفيعة تنساب وتتغيّر زاويتها بنعومة مع التمرير
 * 3) شفق لوني سائل دافئ (ذهبي / مشمشي / عنابي خافت) يتحرك ببطء وانسيابية
 * 4) ملمس ورق معماري ناعم (Fine Grain) يمنع السطح المسطّح ويبرز فخامة الهوية
 * تعمل بسلاسة على الهاتف واللابتوب وتحترم prefers-reduced-motion بالكامل.
 */
export const ScrollBackground: React.FC<ScrollBackgroundProps> = ({ enabled = true }) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const orbGoldRef = useRef<HTMLDivElement>(null);
  const orbBurgundyRef = useRef<HTMLDivElement>(null);
  const orbWarmRef = useRef<HTMLDivElement>(null);
  const contourFarRef = useRef<SVGSVGElement>(null);
  const contourNearRef = useRef<SVGSVGElement>(null);
  const ringTopRef = useRef<SVGSVGElement>(null);
  const ringBottomRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let currentY = window.scrollY || 0;
    let targetY = currentY;
    let pointerX = 0;
    let pointerY = 0;
    let active = true;

    const renderFrame = () => {
      rafId = 0;
      if (!active) return;

      const delta = targetY - currentY;
      currentY = Math.abs(delta) < 0.2 ? targetY : currentY + delta * 0.12;

      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.max(0, Math.min(1, currentY / docHeight));
      const ySlow = currentY * 0.1;
      const yMid = currentY * 0.18;

      if (gridRef.current) {
        gridRef.current.style.transform = `translate3d(${(pointerX * -12).toFixed(1)}px, ${(-(ySlow % 64)).toFixed(1)}px, 0)`;
      }
      if (orbGoldRef.current) {
        orbGoldRef.current.style.transform = `translate3d(${(pointerX * 30 - progress * 110).toFixed(1)}px, ${(progress * 280 + pointerY * 22).toFixed(1)}px, 0) scale(${(1 + progress * 0.16).toFixed(3)})`;
      }
      if (orbBurgundyRef.current) {
        orbBurgundyRef.current.style.transform = `translate3d(${(pointerX * -24 + progress * 120).toFixed(1)}px, ${(-progress * 230 + pointerY * -18).toFixed(1)}px, 0) scale(${(1.08 - progress * 0.14).toFixed(3)})`;
      }
      if (orbWarmRef.current) {
        orbWarmRef.current.style.transform = `translate3d(${(Math.sin(progress * Math.PI * 2) * 70).toFixed(1)}px, ${(Math.cos(progress * Math.PI) * -105).toFixed(1)}px, 0)`;
      }
      if (contourFarRef.current) {
        contourFarRef.current.style.transform = `translate3d(${(pointerX * 6).toFixed(1)}px, ${(-progress * 42).toFixed(1)}px, 0) rotate(${(progress * -2.6).toFixed(2)}deg) scale(1.04)`;
      }
      if (contourNearRef.current) {
        contourNearRef.current.style.transform = `translate3d(${(pointerX * -10).toFixed(1)}px, ${(-progress * 90).toFixed(1)}px, 0) rotate(${(progress * 3.2).toFixed(2)}deg) scale(1.06)`;
      }
      if (ringTopRef.current) {
        ringTopRef.current.style.transform = `translate3d(0, ${(-yMid * 0.3).toFixed(1)}px, 0) rotate(${(progress * 110).toFixed(2)}deg)`;
      }
      if (ringBottomRef.current) {
        ringBottomRef.current.style.transform = `translate3d(0, ${(ySlow * 0.4).toFixed(1)}px, 0) rotate(${(-progress * 135).toFixed(2)}deg)`;
      }

      if (Math.abs(targetY - currentY) >= 0.2) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(renderFrame);
    };

    const onScroll = () => {
      targetY = window.scrollY || 0;
      schedule();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      schedule();
    };

    renderFrame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      active = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {/* 0) قاعدة كريمية معمارية دافئة متدرجة */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#FFFDF7_0%,#FCFBF7_46%,#FAF3E6_100%)]" />

      {/* 3) شفق لوني سائل خافت (Ambient Silk Gradients) */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          ref={orbGoldRef}
          className="absolute -top-32 -right-28 w-[380px] h-[380px] sm:w-[620px] sm:h-[620px] rounded-full will-change-transform"
        >
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle,rgba(255,168,0,0.22)_0%,rgba(246,163,97,0.10)_42%,transparent_72%)] blur-3xl bg-silk-drift-a" />
        </div>

        <div
          ref={orbBurgundyRef}
          className="absolute top-[36%] -left-32 w-[360px] h-[360px] sm:w-[640px] sm:h-[640px] rounded-full will-change-transform"
        >
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle,rgba(150,1,18,0.13)_0%,rgba(116,0,13,0.05)_48%,transparent_74%)] blur-3xl bg-silk-drift-b" />
        </div>

        <div
          ref={orbWarmRef}
          className="absolute -bottom-36 right-[16%] w-[340px] h-[340px] sm:w-[560px] sm:h-[560px] rounded-full will-change-transform"
        >
          <div className="w-full h-full rounded-full bg-[radial-gradient(circle,rgba(246,163,97,0.20)_0%,rgba(255,168,0,0.08)_46%,transparent_72%)] blur-3xl bg-silk-drift-c" />
        </div>
      </div>

      {/* 1) شبكة مخطط هندسي متدرجة (تتلاشى نحو الحواف + لمعان ذهبي عابر) */}
      <div className="absolute inset-0 bg-blueprint-mask">
        <div
          ref={gridRef}
          className="absolute -inset-x-12 -top-24 -bottom-24 site-drafting-grid will-change-transform"
        />
        {/* لمعان ذهبي هادئ يمر فوق خطوط الشبكة بشكل دوري */}
        <div className="absolute inset-0 bg-blueprint-beam will-change-transform" />
      </div>

      {/* 2) خطوط كنتور طبوغرافية معمارية رفيعة — طبقة بعيدة */}
      <svg
        ref={contourFarRef}
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-60 will-change-transform"
      >
        <path
          d="M-120 140 C 200 40, 480 280, 820 150 S 1260 20, 1560 130"
          fill="none"
          stroke="rgba(150, 1, 18, 0.11)"
          strokeWidth="1.2"
        />
        <path
          d="M-120 190 C 210 85, 490 325, 830 195 S 1270 65, 1560 175"
          fill="none"
          stroke="rgba(255, 168, 0, 0.22)"
          strokeWidth="1"
          strokeDasharray="6 9"
        />
        <path
          d="M-120 245 C 225 140, 505 375, 845 245 S 1285 115, 1560 225"
          fill="none"
          stroke="rgba(150, 1, 18, 0.08)"
          strokeWidth="1"
        />
        <path
          d="M-100 720 C 240 590, 580 820, 940 670 S 1310 560, 1560 695"
          fill="none"
          stroke="rgba(150, 1, 18, 0.10)"
          strokeWidth="1.2"
        />
        <path
          d="M-100 770 C 250 640, 590 865, 950 720 S 1320 605, 1560 745"
          fill="none"
          stroke="rgba(255, 168, 0, 0.19)"
          strokeWidth="1"
        />
      </svg>

      {/* 2) خطوط كنتور طبوغرافية معمارية رفيعة — طبقة قريبة */}
      <svg
        ref={contourNearRef}
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-50 will-change-transform"
      >
        <path
          d="M-90 420 C 260 310, 540 520, 910 390 S 1290 290, 1540 430"
          fill="none"
          stroke="rgba(150, 1, 18, 0.09)"
          strokeWidth="1.15"
        />
        <path
          d="M-90 468 C 275 355, 555 568, 925 438 S 1305 338, 1540 478"
          fill="none"
          stroke="rgba(255, 168, 0, 0.18)"
          strokeWidth="1"
          strokeDasharray="3 8"
        />
        <path
          d="M-90 515 C 290 405, 570 612, 940 482 S 1320 385, 1540 525"
          fill="none"
          stroke="rgba(150, 1, 18, 0.065)"
          strokeWidth="1"
        />
      </svg>

      {/* أقواس قياس هندسية خافتة على الأطراف (تربط الخلفية بهوية بوصلة التخصصات) */}
      <svg
        ref={ringTopRef}
        viewBox="0 0 440 440"
        className="absolute -top-32 -left-24 w-[280px] h-[280px] sm:w-[460px] sm:h-[460px] opacity-55 will-change-transform"
      >
        <circle
          cx="220"
          cy="220"
          r="196"
          fill="none"
          stroke="rgba(150, 1, 18, 0.13)"
          strokeWidth="1.2"
          strokeDasharray="5 9"
        />
        <circle
          cx="220"
          cy="220"
          r="162"
          fill="none"
          stroke="rgba(255, 168, 0, 0.24)"
          strokeWidth="1"
        />
        <line x1="220" y1="12" x2="220" y2="48" stroke="rgba(150, 1, 18, 0.22)" strokeWidth="1.4" />
        <line x1="220" y1="392" x2="220" y2="428" stroke="rgba(150, 1, 18, 0.22)" strokeWidth="1.4" />
        <line x1="12" y1="220" x2="48" y2="220" stroke="rgba(255, 168, 0, 0.30)" strokeWidth="1.4" />
        <line x1="392" y1="220" x2="428" y2="220" stroke="rgba(255, 168, 0, 0.30)" strokeWidth="1.4" />
      </svg>

      <svg
        ref={ringBottomRef}
        viewBox="0 0 420 420"
        className="absolute -bottom-28 -right-24 w-[260px] h-[260px] sm:w-[440px] sm:h-[440px] opacity-55 will-change-transform"
      >
        <circle
          cx="210"
          cy="210"
          r="188"
          fill="none"
          stroke="rgba(150, 1, 18, 0.12)"
          strokeWidth="1.2"
        />
        <circle
          cx="210"
          cy="210"
          r="150"
          fill="none"
          stroke="rgba(255, 168, 0, 0.22)"
          strokeWidth="1.1"
          strokeDasharray="8 10"
        />
        <polygon
          points="210,58 362,210 210,362 58,210"
          fill="none"
          stroke="rgba(150, 1, 18, 0.08)"
          strokeWidth="1"
        />
      </svg>

      {/* 4) ملمس ورق معماري ناعم (Fine Architectural Grain) */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.042] mix-blend-multiply pointer-events-none"
      >
        <filter id="portalArchGrain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#portalArchGrain)" />
      </svg>
    </div>
  );
};
