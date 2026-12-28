import React from 'react';

interface HeroMarqueeBgProps {
  enableBlueprint?: boolean;
}

/**
 * خلفية الـ Hero الخمرية الهادئة بدون شبكات أو تدرج مزعج.
 */
export const HeroMarqueeBg: React.FC<HeroMarqueeBgProps> = ({ enableBlueprint = true }) => {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      {enableBlueprint && (
        <div className="absolute bottom-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_0%,rgba(255,168,0,0.4)_50%,transparent_100%)]" />
      )}
    </div>
  );
};
