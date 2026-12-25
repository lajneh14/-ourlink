import React, { useEffect, useState } from 'react';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { sanitizeImageUrl } from '../utils/sanitizeUrl';

interface CinematicIntroProps {
  logoUrl?: string;
  enabled: boolean;
}

const INTRO_SESSION_KEY = 'eng_portal_intro_seen_v2';

/**
 * شاشة افتتاحية هندسية سريعة (مرة واحدة في الجلسة فقط)
 * ترسم دائرة قياس حول شعار اللجنة الملون ثم تنسحب بنعومة للكشف عن البوابة.
 * تحترم تفضيل تقليل الحركة ويمكن تخطيها فوراً بلمسة واحدة.
 */
export const CinematicIntro: React.FC<CinematicIntroProps> = ({ logoUrl, enabled }) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'leaving' | 'done'>(() => {
    if (!enabled || typeof window === 'undefined') return 'done';
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'done';
    try {
      if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return 'done';
    } catch {
      return 'done';
    }
    return 'playing';
  });

  useEffect(() => {
    if (phase !== 'playing') return;
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    const leaveTimer = window.setTimeout(() => {
      setPhase('leaving');
    }, 900);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1400);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'done' || phase === 'idle') return null;

  const src = sanitizeImageUrl(logoUrl, PORTAL_CONFIG.committeeIconUrl);

  return (
    <div
      role="presentation"
      onClick={() => setPhase('done')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#3A0309] text-[#FFFCF6] select-none cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
        phase === 'leaving' ? '-translate-y-full opacity-95' : 'translate-y-0 opacity-100'
      }`}
    >
      {/* خلفية شبكة هندسية خفيفة */}
      <div
        aria-hidden="true"
        className="absolute inset-0 blueprint-grid-subtle opacity-35 pointer-events-none"
      />

      {/* حلقة هندسية ترسم نفسها حول الشعار الملون */}
      <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="70"
            cy="70"
            r="60"
            fill="none"
            stroke="rgba(255, 249, 239, 0.14)"
            strokeWidth="1.5"
          />
          <circle
            cx="70"
            cy="70"
            r="60"
            fill="none"
            stroke="#FFA800"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            className="intro-ring-draw"
          />
          <circle
            cx="70"
            cy="70"
            r="51"
            fill="none"
            stroke="rgba(255, 168, 0, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
        </svg>

        <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-[#FCFBF7] p-2.5 shadow-2xl intro-logo-pop flex items-center justify-center">
          <img
            src={src}
            alt="شعار لجنة كلية الهندسة"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      <p className="mt-5 text-xs sm:text-sm font-black tracking-wide text-[#FFFCF6]/90 intro-text-rise">
        البوابة الرقمية لكلية الهندسة
      </p>
    </div>
  );
};
