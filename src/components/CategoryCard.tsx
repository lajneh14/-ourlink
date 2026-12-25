import React from 'react';
import { Category } from '../types';
import { 
  GraduationCap, BookOpen, Cpu, TrendingUp, FileText, 
  Smile, MapPin, Bell, Folder, Share2, Layers, ChevronLeft 
} from 'lucide-react';

interface CategoryCardProps {
  category: Category;
  itemCount: number;
  onClick: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, itemCount, onClick }) => {
  const getCategoryIcon = (iconName: string) => {
    switch (iconName.toLowerCase()) {
      case 'graduationcap': return <GraduationCap className="w-6 h-6 text-[#FFA800]" />;
      case 'bookopen': return <BookOpen className="w-6 h-6 text-[#FFA800]" />;
      case 'cpu': return <Cpu className="w-6 h-6 text-[#FFA800]" />;
      case 'trendingup': return <TrendingUp className="w-6 h-6 text-[#FFA800]" />;
      case 'filetext': return <FileText className="w-6 h-6 text-[#FFA800]" />;
      case 'smile': return <Smile className="w-6 h-6 text-[#FFA800]" />;
      case 'mappin': return <MapPin className="w-6 h-6 text-[#FFA800]" />;
      case 'bell': return <Bell className="w-6 h-6 text-[#FFA800]" />;
      case 'folder': return <Folder className="w-6 h-6 text-[#FFA800]" />;
      case 'share2': return <Share2 className="w-6 h-6 text-[#FFA800]" />;
      default: return <Layers className="w-6 h-6 text-[#FFA800]" />;
    }
  };

  return (
    <div
      onClick={onClick}
      className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-[#960112] hover:border-[#74000D] cursor-pointer flex flex-col justify-between relative overflow-hidden"
    >
      {/* Subtle top warm accent line */}
      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#5E000B] to-[#960112] opacity-80 group-hover:opacity-100 transition" />

      <div>
        {/* Top Icon & Count badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-[#5E000B] rounded-xl flex items-center justify-center shadow-inner border border-[#960112] transition group-hover:scale-105">
            {getCategoryIcon(category.iconName)}
          </div>
          <span className="bg-[#FFFCF6] text-[#5E000B] text-xs font-bold px-3 py-1 rounded-full border border-[#960112]/60">
            {itemCount} موارد
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-base md:text-lg font-bold text-[#2D1517] group-hover:text-[#960112] transition mb-2">
          {category.name}
        </h3>
        <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
          {category.description}
        </p>
      </div>

      {/* Bottom Action Hint */}
      <div className="mt-5 pt-3 border-t border-[#960112]/40 flex items-center justify-between text-xs font-bold text-[#960112]">
        <span>تصفح القسم</span>
        <ChevronLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition text-[#FFA800]" />
      </div>
    </div>
  );
};
