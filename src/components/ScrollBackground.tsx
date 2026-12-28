import React from 'react';

interface ScrollBackgroundProps {
  enabled?: boolean;
}

/**
 * خلفية هادئة ونقية تماماً باللون الكريمي (#FCFBF7) بدون شبكات أو حركة،
 * لإبقاء التركيز البصري على البطاقات والبوصلة وشريط التمرير على اليسار فقط.
 */
export const ScrollBackground: React.FC<ScrollBackgroundProps> = ({ enabled = true }) => {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#FCFBF7]"
    />
  );
};
