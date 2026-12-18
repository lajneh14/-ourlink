import React from 'react';
import { SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';

interface FooterProps {
  config: SiteConfig;
  onLogoSecretClick: () => void;
  onTasharukSecretClick: () => void;
}

/**
 * فوتر عنابي داكن (#6B0010) نظيف ومرتب بالشعارين ونبذة البوابة القابلة للتعديل.
 */
export const Footer: React.FC<FooterProps> = ({
  config,
  onLogoSecretClick,
  onTasharukSecretClick,
}) => {
  return (
    <footer className="w-full mt-0 bg-[#6B0010] text-[#FFF8EE] border-t border-[#E8A800]/35">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-9">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onLogoSecretClick}
              title="شعار لجنة كلية الهندسة"
              aria-label="شعار لجنة كلية الهندسة"
              className="w-14 h-14 rounded-[12px] bg-[#FFF8EE] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={config.logoUrl || PORTAL_CONFIG.logoUrl}
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[9px]"
              />
            </button>

            <button
              type="button"
              onClick={onTasharukSecretClick}
              title="شعار نشارك"
              aria-label="شعار نشارك"
              className="w-14 h-14 rounded-[12px] bg-[#FFF8EE] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={config.tasharukLogoUrl || PORTAL_CONFIG.tasharukLogoUrl}
                alt="شعار نشارك"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[9px]"
              />
            </button>
          </div>

          <p className="text-sm text-[#FFF8EE]/90 leading-relaxed max-w-2xl">
            {config.footerText || PORTAL_CONFIG.footerText}
          </p>
        </div>
      </div>
    </footer>
  );
};
