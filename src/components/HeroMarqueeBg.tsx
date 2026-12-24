import React from 'react';

/**
 * خلفية الـ Hero الخمرية المتدرجة:
 * نقاط متناثرة متحركة بنعومة (طبقات نقاط صغيرة + نقاط ذهبية متباعدة) مع وميض ضوئي هادئ ونقاط عائمة.
 */
export const HeroMarqueeBg: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="hero-grid-bg absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      <div className="hero-dots-layer hero-dots-layer-main" />
      <div className="hero-dots-layer hero-dots-layer-accent" />
      <div className="hero-shimmer-beam" />

      {/* نقاط ضوئية عائمة وهادئة لإضفاء حركة ناعمة وحيوية */}
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <circle cx="140" cy="90" r="3.5" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="260" cy="240" r="2.6" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="385" cy="115" r="4" fill="rgba(255, 168, 0, 0.32)" className="hero-dot-float" />
        <circle cx="495" cy="310" r="2.8" fill="rgba(255, 249, 239, 0.28)" className="hero-dot-float-delay" />
        <circle cx="620" cy="70" r="3" fill="rgba(255, 249, 239, 0.3)" className="hero-dot-float" />
        <circle cx="745" cy="210" r="3.4" fill="rgba(255, 168, 0, 0.3)" className="hero-dot-float-delay" />
        <circle cx="840" cy="315" r="4.2" fill="rgba(255, 249, 239, 0.26)" className="hero-dot-float" />
        <circle cx="940" cy="135" r="3.2" fill="rgba(255, 168, 0, 0.36)" className="hero-dot-float-delay" />
        <circle cx="1060" cy="260" r="3.8" fill="rgba(255, 249, 239, 0.32)" className="hero-dot-float" />
        <circle cx="1115" cy="85" r="2.4" fill="rgba(255, 168, 0, 0.34)" className="hero-dot-float-delay" />
      </svg>
    </div>
  );
};
