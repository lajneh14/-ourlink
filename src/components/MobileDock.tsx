import React from 'react';
import { Calculator, Compass, Heart, Home, Search } from 'lucide-react';

interface MobileDockProps {
  activeView: 'home' | 'specializations' | 'search' | 'calculators' | 'favourites' | 'other';
  favouritesCount: number;
  showDepartments: boolean;
  showCalculators: boolean;
  onHome: () => void;
  onSpecializations: () => void;
  onSearch: () => void;
  onCalculators: () => void;
  onFavourites: () => void;
}

/**
 * شريط وصول سريع سفلي مخصص للهاتف (md:hidden) بتصميم زجاجي خمري أنيق
 * يضع أهم 5 وجهات تحت إبهام الطالب بشكل موحد مع احترام safe-area للهواتف الحديثة.
 */
export const MobileDock: React.FC<MobileDockProps> = ({
  activeView,
  favouritesCount,
  showDepartments,
  showCalculators,
  onHome,
  onSpecializations,
  onSearch,
  onCalculators,
  onFavourites,
}) => {
  const itemClass = (isActive: boolean) =>
    `flex-1 min-w-0 min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] ${
      isActive ? 'text-[#FFA800]' : 'text-[#FFFCF6]/75 hover:text-[#FFFCF6]'
    }`;

  return (
    <nav
      aria-label="شريط التنقل السريع للهاتف"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto max-w-md rounded-2xl bg-[#3A0309]/92 backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_-6px_rgba(31,10,12,0.55)] px-1.5 py-1 flex items-center justify-between gap-1">
        <button type="button" onClick={onHome} className={itemClass(activeView === 'home')} aria-label="الرئيسية">
          <Home className="w-[18px] h-[18px]" strokeWidth={activeView === 'home' ? 2.25 : 1.75} />
          <span className="truncate">الرئيسية</span>
        </button>

        {showDepartments && (
          <button
            type="button"
            onClick={onSpecializations}
            className={itemClass(activeView === 'specializations')}
            aria-label="التخصصات"
          >
            <Compass className="w-[18px] h-[18px]" strokeWidth={activeView === 'specializations' ? 2.25 : 1.75} />
            <span className="truncate">التخصصات</span>
          </button>
        )}

        <button
          type="button"
          onClick={onSearch}
          className={itemClass(activeView === 'search')}
          aria-label="بحث"
        >
          <Search className="w-[18px] h-[18px]" strokeWidth={activeView === 'search' ? 2.25 : 1.75} />
          <span className="truncate">بحث</span>
        </button>

        {showCalculators && (
          <button
            type="button"
            onClick={onCalculators}
            className={itemClass(activeView === 'calculators')}
            aria-label="الحاسبات"
          >
            <Calculator className="w-[18px] h-[18px]" strokeWidth={activeView === 'calculators' ? 2.25 : 1.75} />
            <span className="truncate">الحاسبات</span>
          </button>
        )}

        <button
          type="button"
          onClick={onFavourites}
          className={itemClass(activeView === 'favourites')}
          aria-label="المفضلة"
        >
          <div className="relative">
            <Heart
              className="w-[18px] h-[18px]"
              strokeWidth={activeView === 'favourites' ? 2.25 : 1.75}
              fill={activeView === 'favourites' ? 'currentColor' : 'none'}
            />
            {favouritesCount > 0 && (
              <span className="absolute -top-1.5 -left-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#FFA800] text-[#1F0A0C] text-[9px] font-black flex items-center justify-center tabular-nums">
                {favouritesCount > 9 ? '9+' : favouritesCount}
              </span>
            )}
          </div>
          <span className="truncate">المفضلة</span>
        </button>
      </div>
    </nav>
  );
};
