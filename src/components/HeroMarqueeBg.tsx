import React from 'react';

/**
 * خلفية الـ Hero الخمرية المتدرجة:
 * شبكة مربعات صغيرة متحركة + وميض ضوئي ناعم + أشكال هندسية بسيطة تتحرك بهدوء.
 */
export const HeroMarqueeBg: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="hero-grid-bg absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      <div className="hero-grid-layer hero-grid-layer-main" />
      <div className="hero-grid-layer hero-grid-layer-accent" />
      <div className="hero-shimmer-beam" />

      {/* أشكال هندسية بسيطة وهادئة: دوائر ومعيّنات متحركة */}
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        {/* دائرة هندسية متحدة المركز على اليمين */}
        <g className="geo-drift-slow" style={{ transformOrigin: '1040px 110px' }}>
          <circle
            cx="1040"
            cy="110"
            r="145"
            fill="none"
            stroke="rgba(255, 168, 0, 0.2)"
            strokeWidth="1.2"
          />
          <circle
            cx="1040"
            cy="110"
            r="98"
            fill="none"
            stroke="rgba(255, 249, 239, 0.16)"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          <rect
            x="1018"
            y="88"
            width="44"
            height="44"
            rx="4"
            transform="rotate(45 1040 110)"
            fill="none"
            stroke="rgba(255, 168, 0, 0.22)"
            strokeWidth="1.2"
          />
        </g>

        {/* معيّنات ودائرة ناعمة على اليسار */}
        <g className="geo-drift-reverse" style={{ transformOrigin: '165px 275px' }}>
          <circle
            cx="165"
            cy="275"
            r="120"
            fill="none"
            stroke="rgba(255, 249, 239, 0.16)"
            strokeWidth="1.1"
          />
          <circle
            cx="165"
            cy="275"
            r="72"
            fill="none"
            stroke="rgba(255, 168, 0, 0.2)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <polygon
            points="165,225 215,275 165,325 115,275"
            fill="none"
            stroke="rgba(255, 168, 0, 0.22)"
            strokeWidth="1.2"
          />
        </g>

        {/* معيّن خفيف ينبض في المنتصف الأعلى */}
        <polygon
          points="600,28 622,50 600,72 578,50"
          fill="none"
          stroke="rgba(255, 168, 0, 0.22)"
          strokeWidth="1.2"
          className="hero-diamond-pulse"
        />
        <circle cx="385" cy="95" r="4" fill="rgba(255, 168, 0, 0.28)" className="hero-dot-float" />
        <circle cx="815" cy="295" r="5" fill="rgba(255, 249, 239, 0.22)" className="hero-dot-float-delay" />
        <circle cx="290" cy="185" r="3" fill="rgba(255, 249, 239, 0.2)" className="hero-dot-float-delay" />
        <circle cx="920" cy="235" r="3.5" fill="rgba(255, 168, 0, 0.24)" className="hero-dot-float" />
      </svg>
    </div>
  );
};
