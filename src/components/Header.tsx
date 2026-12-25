import React, { useEffect, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { sanitizeImageUrl } from '../utils/sanitizeUrl';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface HeaderProps {
  config: SiteConfig;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  onLogoSecretClick: () => void;
  onBrandReset: () => void;
  onOpenMenu?: () => void;
  onOpenSpotlight?: () => void;
  onJumpToSection?: (sectionId: string) => void;
  hidePublicNav?: boolean;
}

/**
 * شريط التنقل العلوي الخمري المتدرج:
 * - خلفية خمرية متدرجة متصلة مع الهيرو (#74000D -> #960112 -> #6E000C)
 * - شعار البوابة واسمها وروابط التنقل، وأيقونة البحث بجانب زر دليل الموقع
 */
export const Header: React.FC<HeaderProps> = ({
  config,
  searchQuery = '',
  onSearchChange,
  onLogoSecretClick,
  onBrandReset,
  onOpenMenu,
  onOpenSpotlight,
  onJumpToSection,
  hidePublicNav = false,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }
  }, [searchOpen]);

  const navLinks = [
    ...(config.showDepartments !== false
      ? [{ id: 'departments', label: config.navDepartmentsLabel || 'الأقسام' }]
      : []),
    ...(config.showGpaCalculator !== false || config.showLoansCalculator !== false
      ? [{ id: 'calculators', label: config.navCalculatorsLabel || 'الحاسبات' }]
      : []),
    ...(config.showSidebar !== false
      ? [{ id: 'sections', label: config.sectionsTitle || 'الأقسام والمصادر' }]
      : []),
    ...(config.showOfficialLinks !== false
      ? [{ id: 'official-links', label: config.socialSectionTitle || 'الروابط الرسمية' }]
      : []),
  ];

  const isSearchVisible = searchOpen || Boolean(searchQuery.trim());

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[linear-gradient(135deg,#62000C_0%,#880111_52%,#52000A_100%)] text-[#FFFCF6] border-b transition-shadow duration-200 ${
        scrolled
          ? 'border-[#480007] shadow-[0_10px_28px_-10px_rgba(31,10,12,0.45)]'
          : 'border-[#480007]/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[64px] sm:h-[72px] flex items-center justify-between gap-4 sm:gap-8">
        {/* المنطقة 1: الشعار + اسم البوابة */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <button
            type="button"
            onClick={onLogoSecretClick}
            aria-label="شعار لجنة كلية الهندسة"
            className="group w-11 h-11 sm:w-12 sm:h-12 shrink-0 p-1 cursor-pointer overflow-visible transition-transform duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"
          >
            <span className="header-logo-motion w-full h-full flex items-center justify-center overflow-visible transition-transform duration-300 group-hover:-rotate-6">
              {(!config.logoUrl || config.logoUrl === PORTAL_CONFIG.logoUrl || config.logoUrl === '/assets/committee-full.png') ? (
                <>
                  <img
                    src={PORTAL_CONFIG.committeeIconUrl}
                    alt="شعار لجنة كلية الهندسة"
                    referrerPolicy="no-referrer"
                    className="md:hidden w-full h-full object-contain logo-white-outline-sm"
                  />
                  <img
                    src="/assets/committee-full.png"
                    alt="شعار لجنة كلية الهندسة"
                    referrerPolicy="no-referrer"
                    className="hidden md:block w-full h-full object-contain logo-white-outline-sm"
                  />
                </>
              ) : (
                <img
                  src={sanitizeImageUrl(config.logoUrl, '/assets/committee-full.png')}
                  alt="شعار لجنة كلية الهندسة"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain logo-white-outline-sm"
                />
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={onBrandReset}
            className="text-[14px] sm:text-[16px] md:text-[17px] lg:text-[18px] font-black text-[#FFFCF6] hover:text-[#FFA800] transition-colors leading-tight text-right whitespace-nowrap truncate min-w-0 cursor-pointer"
          >
            {config.siteTitle || PORTAL_CONFIG.siteTitle}
          </button>
        </div>

        {/* المنطقة 2: روابط تنقل نصية واضحة أحادية السطر */}
        {!hidePublicNav && onJumpToSection && navLinks.length > 0 && (
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-7"
          >
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpToSection(item.id)}
                className="text-[14px] font-bold text-[#FFFCF6]/88 hover:text-[#FFA800] whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:border-[#5A0009] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* المنطقة 3: تثبيت التطبيق + أيقونة البحث + زر الدليل */}
        {!hidePublicNav && (
          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                aria-label="تثبيت البوابة كتطبيق"
                className="hidden md:inline-flex h-11 px-3.5 rounded-xl bg-[#FFA800] hover:bg-[#F6A361] text-[#1F0A0C] text-xs font-black items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
              >
                تثبيت
              </button>
            )}

            {(onOpenSpotlight || onSearchChange) && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenSpotlight) {
                    onOpenSpotlight();
                    return;
                  }
                  if (isSearchVisible) {
                    onSearchChange?.('');
                    setSearchOpen(false);
                  } else {
                    setSearchOpen(true);
                  }
                }}
                aria-label="البحث في البوابة"
                title="بحث"
                className={`h-10 sm:h-11 w-10 sm:w-11 shrink-0 rounded-xl border ${
                  config.fxEnableMobileDock !== false ? 'hidden md:inline-flex' : 'inline-flex'
                } items-center justify-center active:scale-95 transition-all cursor-pointer ${
                  isSearchVisible && !onOpenSpotlight
                    ? 'bg-[#FFA800] border-[#5A0009] text-[#1F0A0C]'
                    : 'bg-[#FFFCF6]/12 hover:bg-[#FFA800] border-[#5A0009]/80 text-[#FFFCF6] hover:text-[#1F0A0C]'
                }`}
              >
                <Search strokeWidth={2} className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
              </button>
            )}

            {onOpenMenu && config.showMenuDrawer !== false && (
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label={config.menuTitle || 'فتح دليل الموقع'}
                title={config.menuTitle || 'دليل الموقع'}
                className="h-10 md:h-11 w-10 md:w-auto px-0 md:px-4 shrink-0 rounded-xl bg-[#FFFCF6]/12 hover:bg-[#FFA800] border border-[#5A0009]/80 text-[#FFFCF6] hover:text-[#1F0A0C] inline-flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Menu strokeWidth={2} className="w-5 h-5" />
                <span className="hidden md:inline text-[13px] font-bold whitespace-nowrap">
                  {config.menuTitle || 'دليل الموقع'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* نافذة البحث الفورية عند الضغط على أيقونة البحث فقط */}
      {!hidePublicNav && onSearchChange && searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1F0A0C]/50 backdrop-blur-[2px] flex items-start justify-center pt-20 sm:pt-24 px-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSearchOpen(false);
            }
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[#F9F1E2] border border-[#960112] shadow-2xl p-3 sm:p-4 flex items-center gap-2.5">
            <div className="relative flex-1 flex items-center bg-[#FCFBF7] border border-[#960112]/70 focus-within:border-[#74000D] rounded-xl overflow-hidden">
              <Search
                strokeWidth={1.75}
                className="w-4 h-4 text-[#960112] mr-3 shrink-0 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    onSearchChange('');
                    setSearchOpen(false);
                  } else if (e.key === 'Enter' && searchQuery.trim()) {
                    setSearchOpen(false);
                  }
                }}
                placeholder={config.searchPlaceholder || 'اكتب للبحث في الأقسام، التخصصات، أو الملفات...'}
                aria-label="البحث في البوابة"
                className="w-full h-11 px-2.5 bg-transparent text-[#1F0A0C] placeholder:text-[#5C5253]/75 text-sm font-medium focus:outline-none"
              />
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="مسح البحث"
                  className="px-2.5 h-11 text-[#5C5253] hover:text-[#960112] flex items-center justify-center cursor-pointer"
                >
                  <X strokeWidth={1.75} className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#960112] hover:bg-[#74000D] text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              {searchQuery.trim() ? 'عرض النتائج' : 'إغلاق'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
