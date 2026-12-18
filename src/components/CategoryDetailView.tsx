import React, { useState } from 'react';
import { Category, Resource } from '../types';
import {
  ArrowRight,
  Search,
  ExternalLink,
  Download,
  Calendar,
  Heart,
  Filter,
} from 'lucide-react';
import { db } from '../services/db';
import { getResourceTypeLabel } from './ResourceModal';

interface CategoryDetailViewProps {
  category: Category;
  resources: Resource[];
  onBack: () => void;
  onSelectResource: (resource: Resource) => void;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
}

/**
 * واجهة عرض محتويات القسم المختار بنفس الأسلوب الكريمي النظيف والهادئ
 */
export const CategoryDetailView: React.FC<CategoryDetailViewProps> = ({
  category,
  resources,
  onBack,
  onSelectResource,
  favourites,
  onToggleFavourite,
}) => {
  const [filterSpec, setFilterSpec] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const availableCategoryResources = resources.filter(
    (res) => res.categoryId === category.id && res.isAvailable !== false
  );

  const filteredResources = availableCategoryResources.filter((res) => {
    const matchesSpec = filterSpec === 'all' || res.specialization === filterSpec;
    const matchesSearch =
      res.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSpec && matchesSearch;
  });

  const specializations = Array.from(
    new Set(
      availableCategoryResources
        .filter((r) => r.specialization)
        .map((r) => r.specialization!)
    )
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* زر الرجوع */}
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#E6D9C6] hover:bg-[#F4E9D8] text-sm font-bold text-[#2B1416] inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        <ArrowRight strokeWidth={1.6} className="w-4 h-4 text-[#8F0012]" />
        <span>العودة للرئيسية</span>
      </button>

      {/* عنوان القسم ووصفه */}
      <div className="space-y-2 pb-6 border-b border-[#E6D9C6]">
        <h2 className="text-2xl sm:text-3xl font-black text-[#2B1416]">
          {category.name}
        </h2>
        <div className="w-10 h-[3px] bg-[#E8A800]" aria-hidden="true" />
        <p className="text-sm sm:text-base text-[#664D4F] max-w-2xl leading-relaxed pt-1">
          {category.description}
        </p>
      </div>

      {/* شريط البحث والتصفية */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            strokeWidth={1.6}
            className="w-4 h-4 text-[#664D4F] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث داخل هذا القسم..."
            className="w-full h-11 pr-10 pl-4 bg-white text-[#2B1416] placeholder:text-[#664D4F]/70 text-sm border border-[#E6D9C6] focus:border-[#8F0012] rounded-[10px] focus:outline-none"
          />
        </div>

        {specializations.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <Filter strokeWidth={1.6} className="w-4 h-4 text-[#664D4F]" />
            <select
              value={filterSpec}
              onChange={(e) => setFilterSpec(e.target.value)}
              className="h-11 bg-white text-[#2B1416] border border-[#E6D9C6] focus:border-[#8F0012] rounded-[10px] px-3.5 text-sm font-medium focus:outline-none w-full sm:w-48"
            >
              <option value="all">جميع التخصصات</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* بطاقات الموارد */}
      {filteredResources.length === 0 ? (
        <div className="portal-card p-10 text-center">
          <h3 className="text-base font-bold text-[#2B1416] mb-1">
            لا توجد ملفات مطابقة
          </h3>
          <p className="text-sm text-[#664D4F]">جرِّب تعديل كلمات البحث أو إزالة التصفية.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredResources.map((res) => {
            const isFav = favourites.includes(res.id);
            const hasUrl = Boolean(res.url && res.url.trim() && res.url.trim() !== '#');
            return (
              <div
                key={res.id}
                className="portal-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-[#664D4F]">
                      {getResourceTypeLabel(res.type)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(res.id)}
                      aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#8F0012] cursor-pointer"
                    >
                      <Heart
                        strokeWidth={1.6}
                        className={`w-4 h-4 ${isFav ? 'fill-[#8F0012]' : 'text-[#664D4F]'}`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectResource(res)}
                    className="text-right w-full cursor-pointer"
                  >
                    <h3 className="text-base font-extrabold text-[#2B1416] hover:text-[#8F0012] transition-colors leading-snug mb-1.5">
                      {res.title}
                    </h3>
                  </button>

                  <p className="text-xs sm:text-[13px] text-[#664D4F] leading-relaxed line-clamp-3">
                    {res.description}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#664D4F] pt-3 border-t border-[#F4E9D8]">
                    <Calendar strokeWidth={1.6} className="w-3.5 h-3.5" />
                    <span>{res.updatedAt}</span>
                    {res.fileSize && (
                      <span className="mr-auto font-medium text-[#2B1416]">{res.fileSize}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        db.trackDownload(res.id, res.title);
                        onSelectResource(res);
                      }}
                      className="btn-burgundy flex-1 min-h-[44px] px-4 text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      عرض التفاصيل
                    </button>
                    {hasUrl && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => db.trackDownload(res.id, res.title)}
                        aria-label="فتح أو تحميل مباشر"
                        className="w-11 h-11 rounded-[10px] border border-[#E6D9C6] bg-white hover:bg-[#F4E9D8] text-[#8F0012] inline-flex items-center justify-center shrink-0 transition-colors"
                      >
                        {res.type === 'pdf' ? (
                          <Download strokeWidth={1.6} className="w-4 h-4" />
                        ) : (
                          <ExternalLink strokeWidth={1.6} className="w-4 h-4" />
                        )}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
