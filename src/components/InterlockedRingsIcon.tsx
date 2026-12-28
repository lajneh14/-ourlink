import React from 'react';

interface InterlockedRingsIconProps {
  className?: string;
  animated?: boolean;
}

/**
 * شعار الحلقتين المتداخلتين العموديتين بلون أصفر (#FFA800 عبر currentColor)
 * مع تفريغ تقاطع التداخل ليظهر بشكل شفاف فوق أي خلفية.
 */
export const InterlockedRingsIcon: React.FC<InterlockedRingsIconProps> = ({
  className = 'w-[18px] h-[26px] sm:w-[22px] sm:h-[32px] text-[#FFA800] shrink-0',
  animated = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const topMaskId = `rings-top-${uid}`;
  const bottomMaskId = `rings-bottom-${uid}`;

  return (
    <svg
      viewBox="0 0 120 176"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* تقص الحلقة السفلية جزءاً صغيراً من الحلقة العلوية عند التقاطع الأيمن */}
        <mask id={topMaskId}>
          <rect x="0" y="0" width="120" height="176" fill="white" />
          <g clipPath={`url(#right-clip-${uid})`}>
            <circle cx="60" cy="118" r="40" stroke="black" strokeWidth="23" fill="none" />
          </g>
        </mask>

        {/* تقص الحلقة العلوية جزءاً صغيراً من الحلقة السفلية عند التقاطع الأيسر */}
        <mask id={bottomMaskId}>
          <rect x="0" y="0" width="120" height="176" fill="white" />
          <g clipPath={`url(#left-clip-${uid})`}>
            <circle cx="60" cy="58" r="40" stroke="black" strokeWidth="23" fill="none" />
          </g>
        </mask>

        <clipPath id={`left-clip-${uid}`}>
          <rect x="0" y="0" width="60" height="176" />
        </clipPath>
        <clipPath id={`right-clip-${uid}`}>
          <rect x="60" y="0" width="60" height="176" />
        </clipPath>
      </defs>

      <circle
        cx="60"
        cy="58"
        r="40"
        stroke="currentColor"
        strokeWidth="15"
        strokeLinecap="round"
        strokeDasharray={animated ? 252 : undefined}
        className={animated ? 'hero-ring-draw-top' : undefined}
        mask={`url(#${topMaskId})`}
      />
      <circle
        cx="60"
        cy="118"
        r="40"
        stroke="currentColor"
        strokeWidth="15"
        strokeLinecap="round"
        strokeDasharray={animated ? 252 : undefined}
        className={animated ? 'hero-ring-draw-bottom' : undefined}
        mask={`url(#${bottomMaskId})`}
      />
    </svg>
  );
};
