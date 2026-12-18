import React, { useState, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';

interface HeaderProps {
  config: SiteConfig;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onLogoSecretClick: () => void;
  onNoticeTripleClick: () => void;
  onBrandReset: () => void;
  hidePublicNav?: boolean;
}

/**
 * الترتيب:
 * 1) هيدر عنابي ثابت بالشعار وشريط بحث بسيط يتوسع بنعومة
 * 2) تنويه رفيع قابل للإغلاق أسفل الهيدر مباشرة
 */
export const Header: React.FC<HeaderProps> = ({
  config,
  searchQuery,
  onSearchChange,
  onLogoSecretClick,
  onNoticeTripleClick,
  onBrandReset,
  hidePublicNav = false,
}) => {
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const showNotice = config.showAnnouncement !== false && !noticeDismissed;
  const isSearchExpanded = searchFocused || searchQuery.trim().length > 0;

  return (
    <>
      {/* 1) هيدر عنابي ثابت بالشعار واسم البوابة وشريط البحث */}
      <header className="sticky top-0 z-40 w-full bg-[#8F0012] text-[#FFF8EE]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[68px] sm:h-[74px] flex items-center justify-between gap-3 sm:gap-4">
          {/* الشعار واسم البوابة */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={onLogoSecretClick}
              aria-label="شعار لجنة كلية الهندسة"
              className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-[10px] bg-[#FFF8EE] p-0.5 cursor-pointer overflow-hidden transition-transform active:scale-95"
            >
              <img
                src={config.logoUrl || PORTAL_CONFIG.logoUrl}
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-[8px]"
              />
            </button>
            <button
              type="button"
              onClick={onBrandReset}
              className="text-[15.5px] sm:text-[21px] font-black text-[#FFF8EE] leading-tight text-right whitespace-nowrap truncate min-w-0 cursor-pointer"
            >
              {config.siteTitle || PORTAL_CONFIG.siteTitle}
            </button>
          </div>

          {/* شريط بحث بسيط يتوسع بنعومة (سطح المكتب) + زر بحث للجوال */}
          {!hidePublicNav && (
            <div className="flex items-center shrink-0">
              {/* سطح المكتب */}
              <div
                className={`hidden sm:flex items-center relative transition-[width] duration-300 ease-out ${
                  isSearchExpanded ? 'w-72' : 'w-48'
                }`}
              >
                <Search
                  strokeWidth={1.6}
                  className="w-4 h-4 text-[#FFF8EE]/75 absolute right-3.5 pointer-events-none"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder="ابحث..."
                  aria-label="بحث في البوابة"
                  className="w-full h-11 pr-10 pl-9 rounded-[10px] bg-[#6B0010] text-[#FFF8EE] placeholder:text-[#FFF8EE]/70 text-sm font-medium border border-[#FFF8EE]/20 focus:border-[#E8A800] focus:bg-[#6B0010] focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      inputRef.current?.focus();
                    }}
                    aria-label="مسح البحث"
                    className="absolute left-0 w-9 h-11 flex items-center justify-center text-[#FFF8EE]/80 hover:text-[#FFF8EE] cursor-pointer"
                  >
                    <X strokeWidth={1.6} className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* الجوال */}
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label={mobileSearchOpen ? 'إغلاق البحث' : 'فتح البحث'}
                className="sm:hidden w-11 h-11 rounded-[10px] bg-[#6B0010] text-[#FFF8EE] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              >
                {mobileSearchOpen ? (
                  <X strokeWidth={1.6} className="w-5 h-5" />
                ) : (
                  <Search strokeWidth={1.6} className="w-5 h-5" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* شريط البحث للجوال عند الفتح */}
        {!hidePublicNav && (
          <div
            className={`sm:hidden overflow-hidden transition-all duration-250 ease-out bg-[#8F0012] ${
              mobileSearchOpen ? 'max-h-20 border-t border-[#FFF8EE]/15' : 'max-h-0'
            }`}
          >
            <div className="px-4 py-2.5 relative flex items-center">
              <Search
                strokeWidth={1.6}
                className="w-4 h-4 text-[#FFF8EE]/75 absolute right-7 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث عن خطة أو ملف..."
                aria-label="بحث في البوابة"
                className="w-full h-11 pr-10 pl-10 rounded-[10px] bg-[#6B0010] text-[#FFF8EE] placeholder:text-[#FFF8EE]/70 text-sm font-medium border border-[#FFF8EE]/20 focus:border-[#E8A800] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="مسح البحث"
                  className="absolute left-4 w-10 h-11 flex items-center justify-center text-[#FFF8EE]/85"
                >
                  <X strokeWidth={1.6} className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2) تنويه رفيع قابل للإغلاق أسفل الهيدر مباشرة (5 ضغطات تفتح البوابة المخفية) */}
      {showNotice && (
        <div className="w-full bg-[#6B0010] border-b border-[#E8A800]/30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2 min-h-[38px]">
            <button
              type="button"
              onClick={onNoticeTripleClick}
              className="flex-1 text-right text-xs sm:text-[13px] font-medium text-[#FFF8EE] py-1.5 hover:text-[#E8A800] transition-colors cursor-pointer"
              title="تنويه"
            >
              {config.announcementText || PORTAL_CONFIG.announcementText}
            </button>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="إغلاق التنويه"
              className="shrink-0 min-w-[44px] min-h-[38px] flex items-center justify-center text-[#FFF8EE]/80 hover:text-[#E8A800] transition-colors cursor-pointer"
            >
              <X strokeWidth={1.6} className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
