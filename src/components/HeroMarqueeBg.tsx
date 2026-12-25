import React from 'react';

interface HeroMarqueeBgProps {
  enableBlueprint?: boolean;
}

/**
 * خلفية الـ Hero الخمرية المتدرجة:
 * نقاط متناثرة متحركة بنعومة + شبكة مخطط هندسي حي تتفاعل بلطف مع التمرير وحركة المؤشر (60fps GPU).
 */
export const HeroMarqueeBg: React.FC<HeroMarqueeBgProps> = ({ enableBlueprint = true }) => {
  return (
    <div
      aria-hidden="true"
      className="hero-grid-bg absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      {/* شبكة المخطط الهندسي الدقيق الهادئة */}
      {enableBlueprint && (
        <>
          <div className="absolute -inset-12 blueprint-grid-subtle opacity-65" />
          {/* علامات قياس هندسية خفيفة في الزوايا */}
          <span className="hidden sm:block absolute top-4 right-5 w-6 h-6 border-t border-r border-[#FFA800]/35" />
          <span className="hidden sm:block absolute top-4 left-5 w-6 h-6 border-t border-l border-[#FFA800]/35" />
          <span className="hidden sm:block absolute bottom-4 right-5 w-6 h-6 border-b border-r border-[#FFA800]/35" />
          <span className="hidden sm:block absolute bottom-4 left-5 w-6 h-6 border-b border-l border-[#FFA800]/35" />
          {/* خط ضوئي ذهبي ناعم يحدد أسفل الواجهة */}
          <div className="absolute bottom-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_0%,rgba(255,168,0,0.45)_50%,transparent_100%)]" />
        </>
      )}

      <div className="hero-dots-layer hero-dots-layer-main" />
      <div className="hero-dots-layer hero-dots-layer-accent" />
    </div>
  );
};
