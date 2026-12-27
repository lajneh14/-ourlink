import React from 'react';

interface ScrollBackgroundProps {
  enabled?: boolean;
}

/**
 * خلفية هندسية هادئة وثابتة تماماً (بدون أي حركة أو parallax)
 * لإبقاء التركيز البصري على البطاقات والبوصلة والخط المتحرك على اليسار فقط.
 */
export const ScrollBackground: React.FC<ScrollBackgroundProps> = ({ enabled = true }) => {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {/* قاعدة كريمية هادئة */}
      <div className="absolute inset-0 bg-[#FCFBF7]" />

      {/* شبكة مخطط هندسي ثابتة تتلاشى نحو الحواف */}
      <div className="absolute inset-0 bg-blueprint-mask opacity-75">
        <div className="absolute inset-0 site-drafting-grid" />
      </div>

      {/* خطوط كنتور هندسية ثابتة وخافتة */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-35"
      >
        <path
          d="M-120 140 C 200 40, 480 280, 820 150 S 1260 20, 1560 130"
          fill="none"
          stroke="rgba(90, 0, 10, 0.09)"
          strokeWidth="1.2"
        />
        <path
          d="M-120 190 C 210 85, 490 325, 830 195 S 1270 65, 1560 175"
          fill="none"
          stroke="rgba(255, 168, 0, 0.18)"
          strokeWidth="1"
          strokeDasharray="6 9"
        />
        <path
          d="M-100 720 C 240 590, 580 820, 940 670 S 1310 560, 1560 695"
          fill="none"
          stroke="rgba(90, 0, 10, 0.08)"
          strokeWidth="1.2"
        />
        <path
          d="M-100 770 C 250 640, 590 865, 950 720 S 1320 605, 1560 745"
          fill="none"
          stroke="rgba(255, 168, 0, 0.16)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
};
