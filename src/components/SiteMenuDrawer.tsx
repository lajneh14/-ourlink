import React, { useEffect, useState } from 'react';
import {
  X,
  ChevronDown,
  ArrowLeft,
  Calculator,
  Heart,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { Category, DepartmentConfig, Resource, SiteConfig, SocialLink } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { ACADEMIC_EVENTS, isCalendarCategory } from '../data/academicEvents';
import { db } from '../services/db';
import { sanitizeExternalUrl, sanitizeImageUrl } from '../utils/sanitizeUrl';

interface SiteMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: SiteConfig;
  departments: DepartmentConfig[];
  categories: Category[];
  resources: Resource[];
  socialLinks: SocialLink[];
  favourites: string[];
  gpaUrl: string;
  loansUrl: string;
  onOpenFavourites: () => void;
  onSelectCategory: (category: Category) => void;
  onSelectDepartment: (dept: DepartmentConfig) => void;
  onSelectResource: (resource: Resource) => void;
  onJumpToSection: (sectionId: string) => void;
}

type DrawerSectionKey = 'calculators' | 'categories' | 'social' | 'custom' | 'favourites';

export const SiteMenuDrawer: React.FC<SiteMenuDrawerProps> = ({
  isOpen,
  onClose,
  config,
  departments,
  categories,
  resources,
  socialLinks,
  favourites,
  gpaUrl,
  loansUrl,
  onOpenFavourites,
  onSelectCategory,
  onSelectDepartment,
  onSelectResource,
  onJumpToSection,
}) => {
  const [expandedSection, setExpandedSection] = useState<DrawerSectionKey | null>(null);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setExpandedSection(null);
      setExpandedCatId(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const activeCustomItems = (config.menuCustomItems || []).filter(
    (item) => item.isActive !== false && item.label.trim() && item.url.trim()
  );
  const activeSocial = socialLinks.filter((s) => s.isActive !== false);
  const activeDepartments = departments.filter((d) => d.isActive !== false);

  const showCalculators =
    config.menuShowCalculators !== false &&
    (config.showGpaCalculator !== false || config.showLoansCalculator !== false);
  const showCategories = config.menuShowCategories !== false && categories.length > 0;
  const showCategoryResources = config.menuShowCategoryResources !== false;
  const showSocial = config.menuShowSocialLinks !== false && activeSocial.length > 0;
  const showCustom = config.menuShowCustomItems !== false && activeCustomItems.length > 0;
  const showFavourites = config.menuShowFavourites !== false;

  const activeCategoryIds = new Set(categories.map((c) => c.id));
  const favouriteItems = resources.filter(
    (r) =>
      favourites.includes(r.id) &&
      r.isAvailable !== false &&
      activeCategoryIds.has(r.categoryId)
  );

  const toggleSection = (key: DrawerSectionKey) => {
    setExpandedSection((prev) => (prev === key ? null : key));
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-250 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      {/* خلفية معتمة */}
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق الدليل"
        tabIndex={isOpen ? 0 : -1}
        className="absolute inset-0 bg-[#6B0010]/45 backdrop-blur-[1px] cursor-pointer"
      />

      {/* اللوحة الجانبية على اليسار */}
      <aside
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={config.menuTitle || 'دليل الموقع'}
        className={`absolute top-0 left-0 h-full w-[min(86vw,350px)] bg-[#FCFBF7] text-[#1F0A0C] border-r border-[#8F0012]/30 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* رأس الدليل */}
        <div className="bg-[#960112] text-[#FFF8EE] px-4 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={sanitizeImageUrl(config.logoUrl, PORTAL_CONFIG.logoUrl)}
              alt="شعار لجنة كلية الهندسة"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-[8px] bg-[#FCFBF7] p-0.5 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[#FFF8EE] truncate">
                {config.menuTitle || 'دليل الموقع'}
              </h2>
              <p className="text-[11px] text-[#FFA800] font-bold truncate">
                {config.menuSubtitle || config.siteTitle || PORTAL_CONFIG.siteTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="w-10 h-10 rounded-[10px] bg-[#6B0010] text-[#FFF8EE] hover:text-[#FFA800] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X strokeWidth={2} className="w-5 h-5" />
          </button>
        </div>

        {/* محتوى الدليل بالترتيب: الحاسبات ← الأقسام والمصادر ← الروابط الخاصة باللجنة ← المفضلة */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
          {/* 1. الحاسبات الأكاديمية */}
          {showCalculators && (
            <div className="rounded-2xl border-[1.5px] border-[#8F0012] bg-[#FCFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('calculators')}
                aria-expanded={expandedSection === 'calculators'}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right font-black text-sm text-[#1F0A0C] hover:bg-[#960112]/6 transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {config.menuCalculatorsTitle ||
                    config.calculatorsSectionTitle ||
                    PORTAL_CONFIG.calculators.sectionTitle}
                </span>
                <ChevronDown
                  strokeWidth={2.2}
                  className={`w-4 h-4 text-[#960112] shrink-0 transition-transform duration-200 ${
                    expandedSection === 'calculators' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expandedSection === 'calculators' && (
                <div className="border-t border-[#8F0012]/25 p-2 space-y-1 bg-white/60">
                  {config.showGpaCalculator !== false && (
                    <a
                      href={sanitizeExternalUrl(gpaUrl) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!sanitizeExternalUrl(gpaUrl)) e.preventDefault();
                        db.trackCalculatorUsage('gpa');
                        onClose();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-[9px] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors group"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Calculator
                          strokeWidth={1.8}
                          className="w-4 h-4 text-[#960112] group-hover:text-[#FFA800] shrink-0"
                        />
                        <span className="truncate">
                          {config.gpaCalculatorTitle || PORTAL_CONFIG.calculators.gpa.title}
                        </span>
                      </span>
                      <ExternalLink
                        strokeWidth={1.7}
                        className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0"
                      />
                    </a>
                  )}

                  {config.showLoansCalculator !== false && (
                    <a
                      href={sanitizeExternalUrl(loansUrl) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!sanitizeExternalUrl(loansUrl)) e.preventDefault();
                        db.trackCalculatorUsage('loans');
                        onClose();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-[9px] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors group"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Calculator
                          strokeWidth={1.8}
                          className="w-4 h-4 text-[#960112] group-hover:text-[#FFA800] shrink-0"
                        />
                        <span className="truncate">
                          {config.loansCalculatorTitle || PORTAL_CONFIG.calculators.loans.title}
                        </span>
                      </span>
                      <ExternalLink
                        strokeWidth={1.7}
                        className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0"
                      />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. الأقسام والمصادر وكل ما هو مرفق فيها */}
          {showCategories && (
            <div className="rounded-2xl border-[1.5px] border-[#8F0012] bg-[#FCFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('categories')}
                aria-expanded={expandedSection === 'categories'}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right font-black text-sm text-[#1F0A0C] hover:bg-[#960112]/6 transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {config.menuCategoriesTitle || config.sectionsTitle || PORTAL_CONFIG.sectionsTitle}
                </span>
                <ChevronDown
                  strokeWidth={2.2}
                  className={`w-4 h-4 text-[#960112] shrink-0 transition-transform duration-200 ${
                    expandedSection === 'categories' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expandedSection === 'categories' && (
                <div className="border-t border-[#8F0012]/25 p-2 space-y-1.5 bg-white/60">
                  {categories.map((cat) => {
                    const isSpecsCat =
                      cat.id === 'specializations' || cat.name.includes('التخصصات') || cat.name.includes('الأقسام الهندسية');
                    const isCalCat =
                      isCalendarCategory(cat) && config.showAcademicCalendar !== false;
                    const activeCalCount = isCalCat
                      ? (Array.isArray(config.academicEvents)
                          ? config.academicEvents
                          : ACADEMIC_EVENTS
                        ).filter((ev) => ev && ev.isActive !== false).length
                      : 0;
                    const catItems = showCategoryResources
                      ? resources.filter(
                          (r) => r.categoryId === cat.id && r.isAvailable !== false
                        )
                      : [];
                    const hasNested =
                      catItems.length > 0 || (isSpecsCat && activeDepartments.length > 0);
                    const isCatExpanded = expandedCatId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className="rounded-[10px] border border-[#8F0012]/25 bg-[#FCFBF7] overflow-hidden"
                      >
                        <div className="flex items-stretch">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCategory(cat);
                              onClose();
                            }}
                            className="flex-1 min-h-[42px] px-3 py-2 text-right flex items-center justify-between gap-2 text-xs sm:text-[13px] font-extrabold text-[#1F0A0C] hover:bg-[#6B0010]/6 transition-colors cursor-pointer min-w-0"
                          >
                            <span className="truncate">{cat.name}</span>
                            {showCategoryResources && (
                              <span className="text-[11px] font-bold text-[#960112]/80 shrink-0">
                                {isSpecsCat
                                  ? activeDepartments.length
                                  : isCalCat
                                  ? activeCalCount
                                  : catItems.length}
                              </span>
                            )}
                          </button>

                          {hasNested && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCatId(isCatExpanded ? null : cat.id)
                              }
                              aria-label={isCatExpanded ? 'إخفاء محتويات القسم' : 'عرض محتويات القسم'}
                              className="w-10 border-r border-[#8F0012]/20 flex items-center justify-center text-[#960112] hover:bg-[#6B0010]/6 transition-colors cursor-pointer shrink-0"
                            >
                              <ChevronDown
                                strokeWidth={2}
                                className={`w-4 h-4 transition-transform duration-200 ${
                                  isCatExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {isCatExpanded && hasNested && (
                          <ul className="border-t border-[#8F0012]/20 bg-[#6B0010]/[0.03] divide-y divide-[#8F0012]/15">
                            {isSpecsCat &&
                              activeDepartments.map((dept) => (
                                <li key={dept.id}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectDepartment(dept);
                                      onClose();
                                    }}
                                    className="w-full min-h-[38px] px-3 py-2 text-right flex items-center justify-between gap-2 text-xs font-bold text-[#1F0A0C] hover:text-[#960112] hover:bg-[#6B0010]/6 transition-colors cursor-pointer"
                                  >
                                    <span className="truncate">{dept.name}</span>
                                    <ArrowLeft strokeWidth={1.7} className="w-3.5 h-3.5 text-[#960112] shrink-0" />
                                  </button>
                                </li>
                              ))}

                            {catItems.map((res) => (
                              <li key={res.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectResource(res);
                                    onClose();
                                  }}
                                  className="w-full min-h-[38px] px-3 py-2 text-right flex items-center gap-2 text-xs font-medium text-[#1F0A0C] hover:text-[#960112] hover:bg-[#6B0010]/6 transition-colors cursor-pointer"
                                >
                                  <FileText strokeWidth={1.6} className="w-3.5 h-3.5 text-[#960112] shrink-0" />
                                  <span className="truncate">{res.title}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. الروابط الخاصة باللجنة */}
          {showSocial && (
            <div className="rounded-2xl border-[1.5px] border-[#8F0012] bg-[#FCFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('social')}
                aria-expanded={expandedSection === 'social'}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right font-black text-sm text-[#1F0A0C] hover:bg-[#960112]/6 transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {config.menuSocialTitle || 'الروابط الخاصة باللجنة'}
                </span>
                <ChevronDown
                  strokeWidth={2.2}
                  className={`w-4 h-4 text-[#960112] shrink-0 transition-transform duration-200 ${
                    expandedSection === 'social' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expandedSection === 'social' && (
                <div className="border-t border-[#8F0012]/25 p-2 space-y-1 bg-white/60">
                  {activeSocial.map((soc) => {
                    const safeSocUrl = sanitizeExternalUrl(soc.url);
                    if (!safeSocUrl) return null;
                    return (
                      <a
                        key={soc.id}
                        href={safeSocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => db.trackSocialClick(soc.id, soc.title)}
                        className="w-full min-h-[40px] px-3 rounded-[9px] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors group"
                      >
                        <span className="truncate">{soc.title}</span>
                        <ExternalLink strokeWidth={1.7} className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. روابط سريعة إضافية مخصصة (إن وجدت) */}
          {showCustom && (
            <div className="rounded-2xl border-[1.5px] border-[#8F0012] bg-[#FCFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('custom')}
                aria-expanded={expandedSection === 'custom'}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right font-black text-sm text-[#1F0A0C] hover:bg-[#960112]/6 transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {config.menuCustomTitle || 'روابط سريعة إضافية'}
                </span>
                <ChevronDown
                  strokeWidth={2.2}
                  className={`w-4 h-4 text-[#960112] shrink-0 transition-transform duration-200 ${
                    expandedSection === 'custom' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expandedSection === 'custom' && (
                <div className="border-t border-[#8F0012]/25 p-2 space-y-1 bg-white/60">
                  {activeCustomItems.map((item) => {
                    const isHash = item.url.startsWith('#') && /^#[a-zA-Z0-9_-]+$/.test(item.url);
                    if (isHash) {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onJumpToSection(item.url.slice(1));
                            onClose();
                          }}
                          className="w-full min-h-[40px] px-3 rounded-[9px] text-right flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors cursor-pointer group"
                        >
                          <span className="truncate">{item.label}</span>
                          <ArrowLeft strokeWidth={1.7} className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0" />
                        </button>
                      );
                    }
                    const safeCustomUrl = sanitizeExternalUrl(item.url);
                    if (!safeCustomUrl) return null;
                    return (
                      <a
                        key={item.id}
                        href={safeCustomUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[40px] px-3 rounded-[9px] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors group"
                      >
                        <span className="truncate">{item.label}</span>
                        <ExternalLink strokeWidth={1.7} className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. قسم المفضلة في الأخير */}
          {showFavourites && (
            <div className="rounded-2xl border-[1.5px] border-[#8F0012] bg-[#FCFBF7] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('favourites')}
                aria-expanded={expandedSection === 'favourites'}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-right font-black text-sm text-[#1F0A0C] hover:bg-[#960112]/6 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Heart strokeWidth={1.9} className="w-4 h-4 text-[#960112] shrink-0" />
                  <span className="truncate">{config.menuFavouritesLabel || 'المفضلة'}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  {favouriteItems.length > 0 && (
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#E8A800]/30 text-[#1F0A0C]">
                      {favouriteItems.length}
                    </span>
                  )}
                  <ChevronDown
                    strokeWidth={2.2}
                    className={`w-4 h-4 text-[#960112] transition-transform duration-200 ${
                      expandedSection === 'favourites' ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {expandedSection === 'favourites' && (
                <div className="border-t border-[#8F0012]/25 p-2 space-y-1.5 bg-white/60">
                  {favouriteItems.length === 0 ? (
                    <p className="text-xs text-[#1F0A0C]/70 text-center py-2 px-2">
                      لم تحفظ أي ملف في المفضلة بعد.
                    </p>
                  ) : (
                    favouriteItems.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => {
                          onSelectResource(res);
                          onClose();
                        }}
                        className="w-full min-h-[38px] px-3 rounded-[9px] text-right flex items-center gap-2 text-xs font-bold text-[#1F0A0C] hover:bg-[#960112] hover:text-[#FFF8EE] transition-colors cursor-pointer group"
                      >
                        <FileText
                          strokeWidth={1.7}
                          className="w-3.5 h-3.5 text-[#960112] group-hover:text-[#FFA800] shrink-0"
                        />
                        <span className="truncate">{res.title}</span>
                      </button>
                    ))
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onOpenFavourites();
                      onClose();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-[9px] bg-[#960112] hover:bg-[#6B0010] text-[#FFF8EE] text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span>عرض صفحة {config.menuFavouritesLabel || 'المفضلة'}</span>
                    <ArrowLeft strokeWidth={1.8} className="w-3.5 h-3.5 text-[#FFA800] shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
