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

      {/* نقاط ضوئية عائمة ومتحركة لإضفاء حيوية هادئة */}
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <circle cx="75" cy="140" r="2.8" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float" />
        <circle cx="140" cy="85" r="3.6" fill="rgba(255, 249, 239, 0.4)" className="hero-dot-float-slow" />
        <circle cx="195" cy="305" r="2.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-delay" />
        <circle cx="260" cy="225" r="3" fill="rgba(255, 168, 0, 0.44)" className="hero-dot-float" />
        <circle cx="315" cy="68" r="2.2" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float-delay" />
        <circle cx="385" cy="120" r="4" fill="rgba(255, 168, 0, 0.36)" className="hero-dot-float-slow" />
        <circle cx="430" cy="265" r="2.6" fill="rgba(255, 249, 239, 0.35)" className="hero-dot-float" />
        <circle cx="495" cy="320" r="3.1" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float-delay" />
        <circle cx="555" cy="175" r="2.3" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-slow" />
        <circle cx="620" cy="70" r="3.2" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float" />
        <circle cx="680" cy="290" r="2.8" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="745" cy="195" r="3.5" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-slow" />
        <circle cx="795" cy="95" r="2.5" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="845" cy="315" r="4.2" fill="rgba(255, 249, 239, 0.32)" className="hero-dot-float-delay" />
        <circle cx="905" cy="215" r="2.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float" />
        <circle cx="945" cy="128" r="3.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-slow" />
        <circle cx="998" cy="330" r="2.8" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float-delay" />
        <circle cx="1055" cy="245" r="3.8" fill="rgba(255, 249, 239, 0.38)" className="hero-dot-float" />
        <circle cx="1090" cy="150" r="2.6" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-slow" />
        <circle cx="1125" cy="80" r="2.5" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="1160" cy="285" r="3.1" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="50" cy="295" r="3.2" fill="rgba(255, 168, 0, 0.34)" className="hero-dot-float-slow" />
      </svg>
    </div>
  );
};
