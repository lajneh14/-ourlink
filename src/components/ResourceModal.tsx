import React, { useState } from 'react';
import { Resource, ResourceType } from '../types';
import {
  X, Download, ExternalLink, FileText, Folder, Share2,
  Heart, Calendar, CheckCircle2, AlertCircle, FileSpreadsheet, AlignRight, Paperclip, Check
} from 'lucide-react';
import { db } from '../services/db';

interface ResourceModalProps {
  resource: Resource | null;
  onClose: () => void;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
}

export const getResourceTypeLabel = (type: ResourceType): string => {
  switch (type) {
    case 'text': return 'نص ومحتوى';
    case 'pdf': return 'ملف PDF';
    case 'word': return 'ملف Word';
    case 'excel': return 'ملف Excel';
    case 'docs': return 'Google Docs';
    case 'drive': return 'Google Drive';
    case 'form': return 'نموذج Form';
    case 'image': return 'صورة';
    case 'video': return 'فيديو';
    case 'channel': return 'قناة';
    case 'internal': return 'محتوى داخلي';
    default: return 'رابط';
  }
};

const getTypeIcon = (type: ResourceType, className = 'w-6 h-6') => {
  switch (type) {
    case 'text': return <AlignRight className={className} />;
    case 'excel': return <FileSpreadsheet className={className} />;
    case 'pdf':
    case 'word':
    case 'docs':
      return <FileText className={className} />;
    case 'drive':
      return <Folder className={className} />;
    default:
      return <ExternalLink className={className} />;
  }
};

export const ResourceModal: React.FC<ResourceModalProps> = ({
  resource,
  onClose,
  isFavourite,
  onToggleFavourite
}) => {
  const [copied, setCopied] = useState(false);

  if (!resource) return null;

  const hasValidUrl = Boolean(resource.url && resource.url.trim() && resource.url.trim() !== '#');
  const attachments = resource.attachments || [];

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: resource.title,
        text: resource.description,
        url: hasValidUrl ? resource.url : window.location.href
      }).catch(() => {});
    } else if (navigator.clipboard) {
      void navigator.clipboard.writeText(hasValidUrl ? resource.url : window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFF9EF] rounded-3xl max-w-xl w-full p-6 md:p-8 shadow-2xl border-2 border-[#FFA800] relative max-h-[90vh] overflow-y-auto">
        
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
          <div className="w-12 h-12 bg-[#960112] text-[#FFA800] rounded-2xl flex items-center justify-center shadow-md shrink-0">
            {getTypeIcon(resource.type)}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#FFA800]/20 text-[#5E000B] text-xs font-bold px-2.5 py-1 rounded-full border border-[#FFA800]">
              {getResourceTypeLabel(resource.type)}
            </span>
            <span className="text-xs text-gray-500 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {resource.updatedAt}
            </span>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl md:text-2xl font-black text-[#5E000B] mb-3 leading-tight">
          {resource.title}
        </h2>

        {/* Description */}
        {resource.description && (
          <p className="text-sm text-gray-700 leading-relaxed mb-4 bg-[#FBF2E3] p-4 rounded-2xl border border-gray-200">
            {resource.description}
          </p>
        )}

        {/* Direct Embedded Text Content */}
        {resource.textContent && resource.textContent.trim() !== '' && (
          <div className="mb-5 bg-white p-4 rounded-2xl border border-[#DFCEB4] shadow-xs">
            <div className="text-xs font-black text-[#5E000B] mb-2 flex items-center gap-1.5">
              <AlignRight className="w-4 h-4 text-[#FFA800]" />
              <span>النص والمحتوى المرفق:</span>
            </div>
            <div className="text-xs sm:text-sm text-[#2D1517] whitespace-pre-wrap leading-relaxed">
              {resource.textContent}
            </div>
          </div>
        )}

        {/* Direct Local Uploaded File */}
        {resource.fileDataUrl && (
          <div className="mb-5">
            <a
              href={resource.fileDataUrl}
              download={resource.fileName || `${resource.title}.file`}
              onClick={() => db.trackDownload(resource.id, resource.title)}
              className="w-full py-3 px-4 bg-[#5E000B] hover:bg-[#74000E] text-white rounded-2xl text-xs font-bold flex items-center justify-between shadow"
            >
              <div className="flex items-center gap-2 truncate">
                <Download className="w-4 h-4 text-[#FFA800] shrink-0" />
                <span className="truncate">تحميل الملف: {resource.fileName || resource.title}</span>
              </div>
              {resource.fileSize && (
                <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded shrink-0">{resource.fileSize}</span>
              )}
            </a>
          </div>
        )}

        {/* Multiple Attachments List */}
        {attachments.length > 0 && (
          <div className="mb-5 space-y-2.5">
            <div className="text-xs font-black text-[#5E000B] flex items-center gap-1.5">
              <Paperclip className="w-4 h-4 text-[#FFA800]" />
              <span>المرفقات الإضافية ({attachments.length}):</span>
            </div>
            {attachments.map((att) => (
              <div key={att.id} className="bg-white p-3.5 rounded-2xl border border-[#DFCEB4] space-y-2 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#F3E5CE] text-[#5E000B] flex items-center justify-center shrink-0">
                      {getTypeIcon(att.kind, 'w-4 h-4')}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#5E000B] truncate">{att.label || 'مرفق'}</div>
                      <div className="text-[10px] text-gray-500 font-bold">{getResourceTypeLabel(att.kind)}</div>
                    </div>
                  </div>

                  {att.fileDataUrl ? (
                    <a
                      href={att.fileDataUrl}
                      download={att.fileName || att.label || 'attachment'}
                      onClick={() => db.trackDownload(resource.id, att.label || resource.title)}
                      className="px-3 py-1.5 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FFA800]" />
                      <span>تحميل</span>
                    </a>
                  ) : att.url && att.url.trim() && att.url.trim() !== '#' ? (
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => db.trackDownload(resource.id, att.label || resource.title)}
                      className="px-3 py-1.5 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#FFA800]" />
                      <span>فتح</span>
                    </a>
                  ) : null}
                </div>

                {att.textContent && att.textContent.trim() !== '' && (
                  <div className="text-xs text-[#2D1517] bg-[#FFF9EF] p-3 rounded-xl border border-[#EEDDBF] whitespace-pre-wrap leading-relaxed">
                    {att.textContent}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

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
          {hasValidUrl && (
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 py-3 px-6 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md transition ${
                resource.isAvailable
                  ? 'bg-[#960112] hover:bg-[#B31224] text-white cursor-pointer'
                  : 'bg-gray-300 text-gray-500 pointer-events-none'
              }`}
            >
              {['pdf', 'word', 'excel'].includes(resource.type) ? (
                <Download className="w-5 h-5 text-[#FFA800]" />
              ) : (
                <ExternalLink className="w-5 h-5 text-[#FFA800]" />
              )}
              <span>{['pdf', 'word', 'excel'].includes(resource.type) ? 'فتح / تحميل الملف' : 'فتح الرابط'}</span>
            </a>
          )}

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
            {copied ? <Check className="w-5 h-5 text-green-600" /> : <Share2 className="w-5 h-5 text-[#960112]" />}
            <span className="sm:hidden">{copied ? 'تم النسخ' : 'مشاركة'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
