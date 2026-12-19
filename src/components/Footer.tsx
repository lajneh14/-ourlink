import React from 'react';
import { SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { sanitizeImageUrl } from '../utils/sanitizeUrl';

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
  const footerSignature =
    config.footerNote?.trim() ||
    PORTAL_CONFIG.footerNote ||
    'لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك';

  return (
    <footer className="w-full mt-0 bg-[#6B0010] text-[#FFF8EE] border-t border-[#E8A800]/35">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-9">
        {/* النص التعريفي أولاً */}
        <p className="w-full text-base sm:text-[17px] font-medium text-[#FFF8EE]/95 leading-relaxed">
          {config.footerText || PORTAL_CONFIG.footerText}
        </p>

        {/* خط أبيض غير مكتمل الأطراف */}
        <div
          className="my-5 sm:my-6 w-[84%] sm:w-[72%] mx-auto h-[1.5px] rounded-full bg-[linear-gradient(90deg,transparent_0%,rgba(255,248,238,0.92)_16%,rgba(255,248,238,0.92)_84%,transparent_100%)]"
          aria-hidden="true"
        />

        {/* الشعاران ونص الهوية أسفل الخط */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLogoSecretClick}
              title="شعار لجنة كلية الهندسة"
              aria-label="شعار لجنة كلية الهندسة"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-[12px] bg-[#FFF8EE] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={sanitizeImageUrl(config.logoUrl, PORTAL_CONFIG.logoUrl)}
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[9px]"
              />
            </button>

            <button
              type="button"
              onClick={onTasharukSecretClick}
              title="شعار تشارك"
              aria-label="شعار تشارك"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-[12px] bg-[#FFF8EE] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={sanitizeImageUrl(config.tasharukLogoUrl, PORTAL_CONFIG.tasharukLogoUrl)}
                alt="شعار تشارك"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[9px]"
              />
            </button>
          </div>

          <p className="text-sm sm:text-base font-extrabold text-[#FFF8EE] text-center sm:text-right leading-relaxed">
            {footerSignature}
          </p>
        </div>
      </div>
    </footer>
  );
};
