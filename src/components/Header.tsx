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
 * - خلفية خمرية متدرجة متصلة مع الهيرو (#480008 -> #6A000C -> #440007)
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
      className={`sticky top-0 z-40 w-full bg-[linear-gradient(90deg,#420007_0%,#4E0008_50%,#420007_100%)] text-[#FFFCF6] border-b border-black transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-[64px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-8">
        {/* المنطقة 1: الشعار الأبيض بدون نص + خط عمودي صغير + اسم البوابة كامل على الهاتف */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <button
            type="button"
            onClick={onLogoSecretClick}
            aria-label="شعار لجنة كلية الهندسة"
            className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 p-0.5 sm:p-1 cursor-pointer overflow-visible flex items-center justify-center"
          >
            {(!config.logoUrl ||
              config.logoUrl === PORTAL_CONFIG.logoUrl ||
              config.logoUrl === '/assets/committee-full.png' ||
              config.logoUrl === '/assets/committee-icon.png') ? (
              <img
                src="/assets/committee-white-icon.png"
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)]"
              />
            ) : (
              <img
                src={sanitizeImageUrl(config.logoUrl, '/assets/committee-white-icon.png')}
                alt="شعار لجنة كلية الهندسة"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain logo-white-outline-sm"
              />
            )}
          </button>
          <span
            aria-hidden="true"
            className="h-5 sm:h-7 w-px bg-[#FFFCF6]/40 shrink-0 rounded-full"
          />
          <button
            type="button"
            onClick={onBrandReset}
            className="text-[13px] min-[380px]:text-[14px] min-[420px]:text-[15px] sm:text-[16.5px] md:text-[17.5px] lg:text-[18.5px] font-black text-[#FFFCF6] hover:text-[#FFA800] transition-colors leading-[1.2] text-right whitespace-normal sm:whitespace-nowrap cursor-pointer"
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
                className="text-[14px] font-bold text-[#FFFCF6]/88 hover:text-[#FFA800] whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:border-[#3F0007] transition-colors cursor-pointer"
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
                    ? 'bg-[#FFA800] border-[#3F0007] text-[#1F0A0C]'
                    : 'bg-[#FFFCF6]/12 hover:bg-[#FFA800] border-[#3F0007]/80 text-[#FFFCF6] hover:text-[#1F0A0C]'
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
                className="h-9 md:h-11 w-9 md:w-auto px-0 md:px-4 shrink-0 rounded-xl bg-[#FFFCF6]/12 hover:bg-[#FFA800] border border-[#3F0007]/80 text-[#FFFCF6] hover:text-[#1F0A0C] inline-flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Menu strokeWidth={2} className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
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
          <div className="w-full max-w-2xl rounded-2xl bg-[#F9F1E2] border border-[#6A000C] shadow-2xl p-3 sm:p-4 flex items-center gap-2.5">
            <div className="relative flex-1 flex items-center bg-[#FCFBF7] border border-[#6A000C]/70 focus-within:border-[#480008] rounded-xl overflow-hidden">
              <Search
                strokeWidth={1.75}
                className="w-4 h-4 text-[#6A000C] mr-3 shrink-0 pointer-events-none"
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
                  className="px-2.5 h-11 text-[#5C5253] hover:text-[#6A000C] flex items-center justify-center cursor-pointer"
                >
                  <X strokeWidth={1.75} className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              {searchQuery.trim() ? 'عرض النتائج' : 'إغلاق'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
