import React from 'react';

/**
 * أيقونة ثابتة لحاسبة المعدل الجامعي (بدون حركة).
 */
export const GpaBannerVisual: React.FC = () => {
  const keys = [
    { x: 18, y: 42 },
    { x: 40, y: 42 },
    { x: 62, y: 42 },
    { x: 18, y: 60 },
    { x: 40, y: 60 },
    { x: 62, y: 60 },
    { x: 18, y: 78 },
    { x: 40, y: 78 },
    { x: 62, y: 78, accent: true },
  ];

  return (
    <div className="calc-visual-wrap relative w-16 h-16 sm:w-[76px] sm:h-[76px] flex items-center justify-center shrink-0 select-none" aria-hidden="true">
      <svg viewBox="0 0 98 106" fill="none" className="w-full h-full">
        {/* جسم الحاسبة */}
        <rect
          x="6"
          y="6"
          width="86"
          height="94"
          rx="10"
          fill="#6B0010"
          stroke="#E8A800"
          strokeWidth="2"
          strokeOpacity="0.88"
        />
        {/* شاشة الحاسبة */}
        <rect x="16" y="16" width="66" height="18" rx="4" fill="#6B0010" stroke="#E8A800" strokeOpacity="0.7" />
        <text x="74" y="29" textAnchor="end" fill="#E8A800" fontSize="11" fontWeight="700" className="tabular-nums">
          3.72
        </text>

        {/* أزرار ثابتة */}
        {keys.map((k, i) => (
          <rect
            key={i}
            x={k.x}
            y={k.y}
            width="18"
            height="12"
            rx="3"
            fill={k.accent ? '#E8A800' : '#FFF8EE'}
            fillOpacity={k.accent ? 0.92 : 0.24}
          />
        ))}
      </svg>
    </div>
  );
};

/**
 * أيقونة ثابتة لحاسبة القروض والمنح (بدون حركة).
 */
export const LoansBannerVisual: React.FC = () => {
  return (
    <div className="calc-visual-wrap relative w-16 h-16 sm:w-[76px] sm:h-[76px] flex items-center justify-center shrink-0 select-none" aria-hidden="true">
      <svg viewBox="0 0 110 110" fill="none" className="w-full h-full">
        {/* الحلقة الخلفية */}
        <circle
          cx="55"
          cy="55"
          r="42"
          stroke="#FFF8EE"
          strokeOpacity="0.18"
          strokeWidth="10"
        />
        {/* الحلقة الذهبية الثابتة */}
        <circle
          cx="55"
          cy="55"
          r="42"
          stroke="#E8A800"
          strokeWidth="10"
          strokeLinecap="round"
          transform="rotate(-90 55 55)"
          pathLength={100}
          strokeDasharray="72 100"
        />
        {/* حلقة داخلية ثابتة */}
        <circle
          cx="55"
          cy="55"
          r="26"
          stroke="#FFF8EE"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <circle cx="55" cy="55" r="7" fill="#E8A800" fillOpacity="0.92" />
      </svg>
    </div>
  );
};
