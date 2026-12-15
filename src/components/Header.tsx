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
  return (
    <>
      {/* Main Header: Only Title and Committee Logo */}
      <header className="w-full bg-[#5E000B] text-white shadow-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer select-none" 
            onClick={onLogoSecretClick}
            title="شعار لجنة كلية الهندسة"
          >
            <img 
              src={config.logoUrl || '/assets/committee_logo.jpeg'} 
              alt="شعار لجنة كلية الهندسة" 
              className="w-12 h-12 rounded-xl object-contain bg-white p-0.5 shadow-md border border-[#FFA800]/40"
            />
            <h1 className="text-xl md:text-2xl font-black text-white tracking-wide">
              البوابة الرقمية للجنة كلية الهندسة
            </h1>
          </div>
        </div>
      </header>

      {/* Separate Notice Bar below Header: Dark Beige Background */}
      <div className="w-full bg-[#DFCEB4] border-b-2 border-[#C7B393] px-4 py-2 text-center text-xs md:text-sm font-bold text-[#5E000B] shadow-sm select-none">
        <span 
          onClick={onNoticeTripleClick} 
          className="cursor-pointer select-none hover:opacity-80 transition"
          title="تنويه"
        >
          {config.announcementText || 'تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة'}
        </span>
      </div>
    </>
  );
};
