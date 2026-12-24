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

      {/* نقاط ضوئية عائمة ومتحركة لإضفاء حيوية هادئة وغنية */}
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <circle cx="45" cy="95" r="2.5" fill="rgba(255, 249, 239, 0.38)" className="hero-dot-float" />
        <circle cx="75" cy="140" r="2.8" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float-slow" />
        <circle cx="110" cy="270" r="3.2" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-delay" />
        <circle cx="140" cy="85" r="3.6" fill="rgba(255, 249, 239, 0.4)" className="hero-dot-float" />
        <circle cx="175" cy="190" r="2.2" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-slow" />
        <circle cx="195" cy="305" r="2.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-delay" />
        <circle cx="230" cy="115" r="3" fill="rgba(255, 249, 239, 0.42)" className="hero-dot-float" />
        <circle cx="260" cy="225" r="3" fill="rgba(255, 168, 0, 0.44)" className="hero-dot-float-slow" />
        <circle cx="295" cy="360" r="2.6" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float-delay" />
        <circle cx="315" cy="68" r="2.2" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="350" cy="180" r="3.4" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-slow" />
        <circle cx="385" cy="120" r="4" fill="rgba(255, 168, 0, 0.36)" className="hero-dot-float-delay" />
        <circle cx="415" cy="220" r="2.8" fill="rgba(255, 249, 239, 0.4)" className="hero-dot-float" />
        <circle cx="430" cy="265" r="2.6" fill="rgba(255, 249, 239, 0.35)" className="hero-dot-float-slow" />
        <circle cx="470" cy="90" r="3.5" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-delay" />
        <circle cx="495" cy="320" r="3.1" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="530" cy="240" r="2.4" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-slow" />
        <circle cx="555" cy="175" r="2.3" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-delay" />
        <circle cx="590" cy="310" r="3.6" fill="rgba(255, 249, 239, 0.38)" className="hero-dot-float" />
        <circle cx="620" cy="70" r="3.2" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float-slow" />
        <circle cx="650" cy="150" r="2.7" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-delay" />
        <circle cx="680" cy="290" r="2.8" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float" />
        <circle cx="715" cy="110" r="3.2" fill="rgba(255, 249, 239, 0.4)" className="hero-dot-float-slow" />
        <circle cx="745" cy="195" r="3.5" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="770" cy="275" r="2.5" fill="rgba(255, 249, 239, 0.38)" className="hero-dot-float" />
        <circle cx="795" cy="95" r="2.5" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float-slow" />
        <circle cx="820" cy="185" r="3.3" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-delay" />
        <circle cx="845" cy="315" r="4.2" fill="rgba(255, 249, 239, 0.32)" className="hero-dot-float" />
        <circle cx="880" cy="80" r="2.8" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-slow" />
        <circle cx="905" cy="215" r="2.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-delay" />
        <circle cx="925" cy="270" r="3" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float" />
        <circle cx="945" cy="128" r="3.4" fill="rgba(255, 168, 0, 0.42)" className="hero-dot-float-slow" />
        <circle cx="975" cy="195" r="2.6" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="998" cy="330" r="2.8" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float" />
        <circle cx="1025" cy="105" r="3.5" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float-slow" />
        <circle cx="1055" cy="245" r="3.8" fill="rgba(255, 249, 239, 0.38)" className="hero-dot-float-delay" />
        <circle cx="1090" cy="150" r="2.6" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float" />
        <circle cx="1110" cy="220" r="3.2" fill="rgba(255, 249, 239, 0.36)" className="hero-dot-float-slow" />
        <circle cx="1125" cy="80" r="2.5" fill="rgba(255, 168, 0, 0.38)" className="hero-dot-float-delay" />
        <circle cx="1145" cy="170" r="2.8" fill="rgba(255, 168, 0, 0.4)" className="hero-dot-float" />
        <circle cx="1160" cy="285" r="3.1" fill="rgba(255, 249, 239, 0.34)" className="hero-dot-float-slow" />
        <circle cx="50" cy="295" r="3.2" fill="rgba(255, 168, 0, 0.34)" className="hero-dot-float-delay" />
      </svg>
    </div>
  );
};
