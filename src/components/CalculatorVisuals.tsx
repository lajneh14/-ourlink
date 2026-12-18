import React from 'react';

/**
 * رسمة متحركة لحاسبة المعدل الجامعي:
 * لوحة أرقام تضيء أزرارها بالتتابع وتتبدل أرقامها على شاشتها الصغيرة.
 */
export const GpaBannerVisual: React.FC = () => {
  const keys = [
    { x: 18, y: 42, delay: '0s' },
    { x: 40, y: 42, delay: '0.45s' },
    { x: 62, y: 42, delay: '0.9s' },
    { x: 18, y: 60, delay: '1.35s' },
    { x: 40, y: 60, delay: '1.8s' },
    { x: 62, y: 60, delay: '2.25s' },
    { x: 18, y: 78, delay: '2.7s' },
    { x: 40, y: 78, delay: '3.15s' },
    { x: 62, y: 78, delay: '0.7s' },
  ];

  return (
    <div className="calc-visual-wrap relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center shrink-0 select-none" aria-hidden="true">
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
          strokeOpacity="0.85"
        />
        {/* شاشة الحاسبة */}
        <rect x="16" y="16" width="66" height="18" rx="4" fill="#6B0010" stroke="#E8A800" strokeOpacity="0.65" />
        {/* أرقام متبدلة بهدوء داخل الشاشة */}
        <text x="74" y="29" textAnchor="end" fill="#E8A800" fontSize="11" fontWeight="700" className="calc-screen-val calc-val-1 tabular-nums">
          3.72
        </text>
        <text x="74" y="29" textAnchor="end" fill="#E8A800" fontSize="11" fontWeight="700" className="calc-screen-val calc-val-2 tabular-nums">
          88.4
        </text>
        <text x="74" y="29" textAnchor="end" fill="#E8A800" fontSize="11" fontWeight="700" className="calc-screen-val calc-val-3 tabular-nums">
          4.00
        </text>

        {/* أزرار لوحة الأرقام تضيء بالتتابع */}
        {keys.map((k, i) => (
          <rect
            key={i}
            x={k.x}
            y={k.y}
            width="18"
            height="12"
            rx="3"
            fill="#FFF8EE"
            fillOpacity="0.18"
            className="calc-key"
            style={{ animationDelay: k.delay }}
          />
        ))}
      </svg>
    </div>
  );
};

/**
 * رسمة متحركة لحاسبة القروض والمنح:
 * حلقة دائرية تمتلئ وتفرغ بحركة هادئة بدون أرقام حقيقية.
 */
export const LoansBannerVisual: React.FC = () => {
  return (
    <div className="calc-visual-wrap relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center shrink-0 select-none" aria-hidden="true">
      <svg viewBox="0 0 110 110" fill="none" className="w-full h-full">
        {/* الحلقة الخلفية */}
        <circle
          cx="55"
          cy="55"
          r="42"
          stroke="#FFF8EE"
          strokeOpacity="0.16"
          strokeWidth="10"
        />
        {/* الحلقة الممتلئة المتحركة */}
        <circle
          cx="55"
          cy="55"
          r="42"
          stroke="#E8A800"
          strokeWidth="10"
          strokeLinecap="round"
          transform="rotate(-90 55 55)"
          pathLength={100}
          className="loans-ring-fill"
        />
        {/* حلقة داخلية رفيعة هادئة */}
        <circle
          cx="55"
          cy="55"
          r="26"
          stroke="#FFF8EE"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <circle cx="55" cy="55" r="7" fill="#E8A800" fillOpacity="0.9" className="loans-core-pulse" />
      </svg>
    </div>
  );
};
