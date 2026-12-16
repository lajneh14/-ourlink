import React, { useState } from 'react';
import { Category, Resource } from '../types';
import { 
  ArrowRight, Search, FileText, ExternalLink, Download, 
  Calendar, CheckCircle2, AlertCircle, Heart, Share2, Filter 
} from 'lucide-react';
import { db } from '../services/db';

interface CategoryDetailViewProps {
  category: Category;
  resources: Resource[];
  onBack: () => void;
  onSelectResource: (resource: Resource) => void;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
}

export const CategoryDetailView: React.FC<CategoryDetailViewProps> = ({
  category,
  resources,
  onBack,
  onSelectResource,
  favourites,
  onToggleFavourite
}) => {
  const [filterSpec, setFilterSpec] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const availableCategoryResources = resources.filter(res => res.categoryId === category.id && res.isAvailable !== false);

  const filteredResources = availableCategoryResources.filter(res => {
    const matchesSpec = filterSpec === 'all' || res.specialization === filterSpec;
    const matchesSearch = res.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          res.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSpec && matchesSearch;
  });

  // Unique specializations for filter dropdown
  const specializations = Array.from(new Set(availableCategoryResources.filter(r => r.specialization).map(r => r.specialization!)));

  return (
    <div className="bg-white min-h-[85vh] rounded-3xl p-6 md:p-10 shadow-sm border border-gray-200 animate-fadeIn max-w-7xl mx-auto px-4 py-8">
      {/* Top Navigation Back */}
      <button
        onClick={onBack}
        className="mb-6 px-4 py-2 bg-[#FFF9EF] hover:bg-[#FBF2E3] text-[#5E000B] rounded-xl font-bold flex items-center gap-2 shadow-sm border border-[#EEDDBF] transition"
      >
        <ArrowRight className="w-4 h-4 text-[#FFA800]" />
        <span>العودة للرئيسية</span>
      </button>

      {/* Category Header Banner */}
      <div 
        className="rounded-3xl p-6 md:p-10 text-white mb-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6"
        style={{ backgroundColor: category.color || '#960112' }}
      >
        <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10">
          <span className="bg-[#FFA800] text-[#5E000B] text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block shadow">
            قسم تصنيف رسمي
          </span>
          <h2 className="text-2xl md:text-4xl font-black mb-3">{category.name}</h2>
          <p className="text-sm md:text-base text-[#FFF9EF]/90 max-w-2xl leading-relaxed">
            {category.description}
          </p>
        </div>
        <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/20 text-center shrink-0">
          <div className="text-3xl font-black text-[#FFA800]">{filteredResources.length}</div>
          <div className="text-xs text-[#FFF9EF] font-medium">مورد متاح</div>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-md border border-gray-200 mb-8 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
            <Search className="w-4 h-4 text-[#FFA800]" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث داخل هذا التصنيف..."
            className="w-full pr-10 pl-4 py-2.5 bg-[#FFF9EF] text-[#2D1517] placeholder-gray-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FFA800] font-medium border border-gray-200"
          />
        </div>

        {specializations.length > 0 && (
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-[#960112]" />
            <select
              value={filterSpec}
              onChange={(e) => setFilterSpec(e.target.value)}
              className="bg-[#FFF9EF] text-[#2D1517] border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA800] w-full md:w-48"
            >
              <option value="all">جميع التخصصات</option>
              {specializations.map(spec => (
                <option key={spec} value={spec}>{spec}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Resources Grid */}
      {filteredResources.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-md border border-gray-200 my-8">
          <div className="w-16 h-16 bg-[#FFF9EF] text-[#960112] rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold border border-[#FFA800]">
            📂
          </div>
          <h3 className="text-lg font-bold text-[#5E000B] mb-2">لا توجد موارد مطابقة للبحث</h3>
          <p className="text-sm text-gray-500">جرب تغيير كلمات البحث أو إلغاء التصفية.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((res) => {
            const isFav = favourites.includes(res.id);
            return (
              <div
                key={res.id}
                className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition duration-300 border border-gray-200 hover:border-[#FFA800] flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-[#FFF9EF] text-[#960112] text-xs font-bold px-3 py-1 rounded-full border border-[#FFA800]/50">
                      {res.type.toUpperCase()}
                    </span>
                    <button
                      onClick={() => onToggleFavourite(res.id)}
                      className="p-1.5 hover:bg-red-50 rounded-full transition text-red-600"
                      title="المفضلة"
                    >
                      <Heart className={`w-5 h-5 ${isFav ? 'fill-red-600' : 'text-gray-400'}`} />
                    </button>
                  </div>

                  <h3 
                    onClick={() => onSelectResource(res)}
                    className="text-lg font-bold text-[#5E000B] group-hover:text-[#FFA800] transition cursor-pointer mb-2 leading-tight"
                  >
                    {res.title}
                  </h3>

                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 mb-4">
                    {res.description}
                  </p>
                </div>

                <div>
                  {/* Meta tags */}
                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 pt-3 border-t border-gray-100">
                    <Calendar className="w-3.5 h-3.5 text-[#FFA800]" />
                    <span>{res.updatedAt}</span>
                    {res.fileSize && <span className="mr-auto font-bold text-[#960112]">{res.fileSize}</span>}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelectResource(res)}
                      className="flex-1 bg-[#960112] hover:bg-[#B31224] text-white py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition shadow"
                    >
                      <span>عرض التفاصيل</span>
                    </button>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => db.trackDownload(res.id, res.title)}
                      className="p-2.5 bg-[#FFF9EF] hover:bg-[#FFA800] hover:text-[#5E000B] text-[#960112] rounded-xl border border-[#FFA800]/40 transition"
                      title="فتح أو تحميل مباشر"
                    >
                      {res.type === 'pdf' ? <Download className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                    </a>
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
