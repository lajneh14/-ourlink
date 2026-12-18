import React from 'react';

/**
 * خلفية الـ Hero الجديدة:
 * شبكة مربعات هادئة ومتحركة ببطء من اليسار إلى اليمين بلون خمري أغمق (#6B0010)
 * فوق الخلفية العنابية الأساسية (#8F0012) — بدون أي نصوص أو صور.
 */
export const HeroMarqueeBg: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="hero-grid-bg absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      <div className="hero-grid-layer hero-grid-layer-main" />
      <div className="hero-grid-layer hero-grid-layer-accent" />
    </div>
  );
};
