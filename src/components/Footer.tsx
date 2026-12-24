import React, { useState } from 'react';
import { SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { sanitizeImageUrl } from '../utils/sanitizeUrl';

interface FooterProps {
  config: SiteConfig;
  onLogoSecretClick: () => void;
  onTasharukSecretClick: () => void;
  onNoticeClick?: () => void;
}

/**
 * فوتر عنابي داكن (#74000D) نظيف ومرتب بالشعارين، مع شريط التنويه في أسفل الذيل.
 */
export const Footer: React.FC<FooterProps> = ({
  config,
  onLogoSecretClick,
  onTasharukSecretClick,
  onNoticeClick,
}) => {
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const footerSignature =
    config.footerNote?.trim() ||
    PORTAL_CONFIG.footerNote ||
    'لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك';

  const showNotice = config.showAnnouncement !== false && !noticeDismissed;

  return (
    <footer className="w-full mt-0 bg-[#74000D] text-[#FCFBF7] border-t border-[#520008]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        {/* الشعاران ونص الهوية */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLogoSecretClick}
              title="شعار لجنة كلية الهندسة"
              aria-label="شعار لجنة كلية الهندسة"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FCFBF7] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={sanitizeImageUrl(config.logoUrl, PORTAL_CONFIG.logoUrl)}
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-xl"
              />
            </button>

            <button
              type="button"
              onClick={onTasharukSecretClick}
              title="شعار تشارك"
              aria-label="شعار تشارك"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FCFBF7] p-1 transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <img
                src={sanitizeImageUrl(config.tasharukLogoUrl, PORTAL_CONFIG.tasharukLogoUrl)}
                alt="شعار تشارك"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-xl"
              />
            </button>
          </div>

          <p className="text-sm sm:text-base font-extrabold text-[#FCFBF7] text-center sm:text-right leading-relaxed">
            {footerSignature}
          </p>
        </div>
      </div>

      {/* شريط التنويه في أسفل الذيل */}
      {showNotice && (
        <div className="w-full bg-[#5C000A] text-[#FFF9EF] border-t border-[#460006]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 min-h-[38px] py-1">
            <button
              type="button"
              onClick={onNoticeClick}
              className="flex-1 text-center sm:text-right text-xs font-medium text-[#FFF9EF]/90 py-1 hover:text-[#FFA800] transition-colors cursor-pointer"
              title="تنويه"
            >
              {config.announcementText || PORTAL_CONFIG.announcementText}
            </button>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="إغلاق التنويه"
              className="shrink-0 min-w-[32px] min-h-[30px] flex items-center justify-center text-[#FFF9EF]/75 hover:text-[#FFA800] transition-colors cursor-pointer text-xs font-bold"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
