import React from 'react';
import { Search, Heart } from 'lucide-react';
import { SiteConfig } from '../types';

interface HeaderProps {
  config: SiteConfig;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  favouritesCount: number;
  onShowFavourites: () => void;
  onLogoSecretClick: () => void;
  onNoticeTripleClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  searchQuery,
  onSearchChange,
  favouritesCount,
  onShowFavourites,
  onLogoSecretClick,
  onNoticeTripleClick
}) => {
  return (
    <header className="w-full bg-[#5E000B] text-white shadow-md sticky top-0 z-40">
      {/* Main Top Navigation */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Logo & Title */}
        <div className="flex items-center gap-3 cursor-pointer select-none" onClick={onLogoSecretClick}>
          <img 
            src={config.logoUrl} 
            alt="شعار لجنة كلية الهندسة" 
            className="w-12 h-12 rounded-xl object-contain bg-white p-0.5 shadow-md border border-[#FFA800]/40"
          />
          <div>
            <h1 className="text-xl font-bold text-white">{config.siteTitle}</h1>
            <p className="text-xs text-[#FFF9EF]/80">{config.siteSubtitle}</p>
          </div>
        </div>

        {/* Search Bar & Actions */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
              <Search className="w-4 h-4 text-[#FFA800]" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث في الروابط والخدمات..."
              className="w-full pr-10 pl-4 py-2 bg-white text-[#2D1517] placeholder-gray-500 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA800] font-medium"
            />
          </div>

          {/* Favourites Button */}
          <button
            onClick={onShowFavourites}
            className="relative p-2.5 bg-[#960112] hover:bg-[#B31224] text-white rounded-xl flex items-center gap-1.5 transition shadow border border-[#FFA800]/30 shrink-0"
            title="المفضلة"
          >
            <Heart className="w-5 h-5 text-[#FFA800] fill-[#FFA800]" />
            {favouritesCount > 0 && (
              <span className="absolute -top-1 -left-1 bg-[#FFA800] text-[#5E000B] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                {favouritesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Sub-bar */}
      <div className="bg-[#480007] px-4 py-1 text-center text-[11px] text-[#FFF9EF]/80 border-t border-[#960112]">
        <span onClick={onNoticeTripleClick} className="cursor-pointer">
          تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة 🔒
        </span>
      </div>
    </header>
  );
};
