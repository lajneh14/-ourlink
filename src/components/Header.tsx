import React from 'react';
import { SiteConfig } from '../types';

interface HeaderProps {
  config: SiteConfig;
  onLogoSecretClick: () => void;
  onNoticeTripleClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  onLogoSecretClick,
  onNoticeTripleClick
}) => {
  const primaryColor = config.primaryColor || '#5E000B';
  const accentColor = config.accentColor || '#FFA800';

  return (
    <>
      {/* Main Header: Only Title and Committee Logo */}
      <header 
        className="w-full text-white shadow-md sticky top-0 z-40 transition-colors duration-300"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none min-w-0" 
            onClick={onLogoSecretClick}
            title="شعار لجنة كلية الهندسة"
          >
            <img 
              src={config.logoUrl || '/assets/committee_logo.jpeg'} 
              alt="شعار لجنة كلية الهندسة" 
              className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl object-contain bg-white p-0.5 shadow-md border shrink-0"
              style={{ borderColor: `${accentColor}66` }}
            />
            <h1 className="text-xs sm:text-lg md:text-2xl font-black text-white tracking-normal sm:tracking-wide leading-snug truncate">
              {config.siteTitle || 'البوابة الرقمية للجنة كلية الهندسة'}
            </h1>
          </div>
        </div>
      </header>

      {/* Separate Notice Bar below Header: Dark Beige Background */}
      {config.showAnnouncement !== false && (
        <div 
          className="w-full bg-[#DFCEB4] border-b-2 border-[#C7B393] px-4 py-2 text-center text-xs md:text-sm font-bold shadow-sm select-none"
          style={{ color: primaryColor }}
        >
          <span 
            onClick={onNoticeTripleClick} 
            className="cursor-pointer select-none hover:opacity-80 transition"
            title="تنويه"
          >
            {config.announcementText || 'تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة'}
          </span>
        </div>
      )}
    </>
  );
};
