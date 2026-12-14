import React from 'react';
import { Resource } from '../types';
import { 
  X, Download, ExternalLink, FileText, Folder, Share2, 
  Heart, Calendar, CheckCircle2, AlertCircle, Eye
} from 'lucide-react';
import { db } from '../services/db';

interface ResourceModalProps {
  resource: Resource | null;
  onClose: () => void;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
}

export const ResourceModal: React.FC<ResourceModalProps> = ({
  resource,
  onClose,
  isFavourite,
  onToggleFavourite
}) => {
  if (!resource) return null;

  const handleDownloadOrOpen = () => {
    db.trackDownload(resource.id, resource.title);
    window.open(resource.url, '_blank');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: resource.title,
        text: resource.description,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('تم نسخ رابط المورد إلى الحافظة!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFF9EF] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border-2 border-[#FFA800] relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#FBF2E3] hover:bg-[#FFA800] text-[#5E000B] rounded-full transition shadow"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Badge & Type */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-[#960112] text-[#FFA800] rounded-2xl flex items-center justify-center shadow-md">
            {resource.type === 'pdf' ? <FileText className="w-6 h-6" /> :
             resource.type === 'drive' ? <Folder className="w-6 h-6" /> :
             <ExternalLink className="w-6 h-6" />}
          </div>
          <div>
            <span className="bg-[#FFA800]/20 text-[#5E000B] text-xs font-bold px-2.5 py-1 rounded-full border border-[#FFA800]">
              {resource.type.toUpperCase()}
            </span>
            <span className="text-xs text-gray-500 mr-2 flex items-center gap-1 inline-flex">
              <Calendar className="w-3.5 h-3.5" /> {resource.updatedAt}
            </span>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl md:text-2xl font-black text-[#5E000B] mb-3 leading-tight">
          {resource.title}
        </h2>

        {/* Description */}
        <p className="text-sm text-gray-700 leading-relaxed mb-6 bg-[#FBF2E3] p-4 rounded-2xl border border-gray-200">
          {resource.description}
        </p>

        {/* Metadata Details */}
        <div className="grid grid-cols-2 gap-3 mb-6 text-xs font-medium text-gray-600">
          {resource.fileSize && (
            <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between">
              <span>حجم الملف:</span>
              <span className="font-bold text-[#960112]">{resource.fileSize}</span>
            </div>
          )}
          {resource.specialization && (
            <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between">
              <span>التخصص:</span>
              <span className="font-bold text-[#960112]">{resource.specialization}</span>
            </div>
          )}
          {resource.year && (
            <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between">
              <span>السنة الدراسية:</span>
              <span className="font-bold text-[#960112]">{resource.year}</span>
            </div>
          )}
          <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between">
            <span>الحالة:</span>
            <span className={`font-bold flex items-center gap-1 ${resource.isAvailable ? 'text-green-700' : 'text-red-600'}`}>
              {resource.isAvailable ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {resource.isAvailable ? 'متاح' : 'غير متاح'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
          <button
            onClick={handleDownloadOrOpen}
            disabled={!resource.isAvailable}
            className={`flex-1 py-3 px-6 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md transition ${
              resource.isAvailable 
                ? 'bg-[#960112] hover:bg-[#B31224] text-white cursor-pointer' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {resource.type === 'pdf' ? <Download className="w-5 h-5 text-[#FFA800]" /> : <ExternalLink className="w-5 h-5 text-[#FFA800]" />}
            <span>{resource.type === 'pdf' ? 'تحميل الملف' : 'فتح الرابط'}</span>
          </button>

          <button
            onClick={() => onToggleFavourite(resource.id)}
            className={`p-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition ${
              isFavourite 
                ? 'bg-[#FFA800] text-[#5E000B] border-[#FFA800]' 
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
            title="حفظ في المفضلة"
          >
            <Heart className={`w-5 h-5 ${isFavourite ? 'fill-[#5E000B]' : ''}`} />
            <span className="sm:hidden">{isFavourite ? 'مفضلة' : 'حفظ'}</span>
          </button>

          <button
            onClick={handleShare}
            className="p-3 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-xl font-bold flex items-center justify-center gap-2 transition"
            title="مشاركة المورد"
          >
            <Share2 className="w-5 h-5 text-[#960112]" />
            <span className="sm:hidden">مشاركة</span>
          </button>
        </div>

      </div>
    </div>
  );
};
