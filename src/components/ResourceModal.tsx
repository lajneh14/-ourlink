import React, { useState } from 'react';
import { ContentFormatMode, Resource, ResourceType } from '../types';
import {
  X,
  Download,
  ExternalLink,
  FileText,
  Folder,
  Share2,
  Heart,
  Calendar,
  FileSpreadsheet,
  AlignRight,
  Paperclip,
  Check,
  Image as ImageIcon,
  Video,
} from 'lucide-react';
import { db } from '../services/db';
import {
  sanitizeDownloadDataUrl,
  sanitizeExternalUrl,
  sanitizeImageUrl,
} from '../utils/sanitizeUrl';

interface ResourceModalProps {
  resource: Resource | null;
  onClose: () => void;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  contentFormat?: ContentFormatMode;
}

export const getResourceTypeLabel = (type: ResourceType): string => {
  switch (type) {
    case 'text':
      return 'نص ومحتوى';
    case 'pdf':
      return 'PDF';
    case 'word':
      return 'Word';
    case 'excel':
      return 'Excel';
    case 'docs':
      return 'Google Docs';
    case 'drive':
      return 'Google Drive';
    case 'form':
      return 'Form';
    case 'image':
      return 'صورة';
    case 'video':
      return 'فيديو';
    case 'channel':
      return 'قناة';
    case 'internal':
      return 'محتوى داخلي';
    default:
      return 'رابط';
  }
};

export const formatAllowsText = (fmt: ContentFormatMode = 'all'): boolean =>
  fmt === 'all' || fmt === 'text' || fmt === 'text_and_file' || fmt === 'text_and_link';

export const formatAllowsFile = (fmt: ContentFormatMode = 'all'): boolean =>
  fmt === 'all' || fmt === 'file' || fmt === 'text_and_file' || fmt === 'file_and_link';

export const formatAllowsLink = (fmt: ContentFormatMode = 'all'): boolean =>
  fmt === 'all' || fmt === 'link' || fmt === 'text_and_link' || fmt === 'file_and_link';

const getTypeIcon = (type: ResourceType, className = 'w-5 h-5') => {
  const props = { className, strokeWidth: 1.6 };
  switch (type) {
    case 'text':
      return <AlignRight {...props} />;
    case 'excel':
      return <FileSpreadsheet {...props} />;
    case 'pdf':
    case 'word':
    case 'docs':
      return <FileText {...props} />;
    case 'drive':
      return <Folder {...props} />;
    case 'image':
      return <ImageIcon {...props} />;
    case 'video':
      return <Video {...props} />;
    default:
      return <ExternalLink {...props} />;
  }
};

export const ResourceModal: React.FC<ResourceModalProps> = ({
  resource,
  onClose,
  isFavourite,
  onToggleFavourite,
  contentFormat = 'all',
}) => {
  const [copied, setCopied] = useState(false);

  if (!resource) return null;

  const showText = formatAllowsText(contentFormat);
  const showFile = formatAllowsFile(contentFormat);
  const showLink = formatAllowsLink(contentFormat);

  const safeResourceUrl = showLink ? sanitizeExternalUrl(resource.url) : null;
  const safeFileDataUrl = showFile ? sanitizeDownloadDataUrl(resource.fileDataUrl) : null;
  const isImagePreviewable =
    showFile &&
    (resource.type === 'image' ||
      Boolean(resource.fileDataUrl && resource.fileDataUrl.startsWith('data:image/')));
  const safePreviewImage = isImagePreviewable
    ? sanitizeImageUrl(resource.fileDataUrl || resource.url)
    : '';
  const hasValidUrl = Boolean(safeResourceUrl);
  const attachments = resource.attachments || [];

  const handleShare = () => {
    const shareUrl = sanitizeExternalUrl(resource.url) || window.location.href;
    if (navigator.share) {
      navigator
        .share({
          title: resource.title,
          text: resource.description,
          url: shareUrl,
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      void navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1416]/45 flex items-center justify-center p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] text-[#1F0A0C] max-w-xl w-full p-6 sm:p-8 rounded-[14px] border border-[#6A000C]/70 shadow-lg relative max-h-[90vh] overflow-y-auto">
        {/* زر الإغلاق */}
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 w-11 h-11 rounded-[10px] hover:bg-[#FAF3E8] text-[#5C5253] hover:text-[#1F0A0C] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X strokeWidth={1.6} className="w-5 h-5" />
        </button>

        {/* الأيقونة ونوع المورد */}
        <div className="flex items-center gap-3 mb-4 pl-12">
          <div className="w-11 h-11 rounded-[10px] bg-[#FAF3E8] text-[#6A000C] flex items-center justify-center shrink-0">
            {getTypeIcon(resource.type)}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5253]">
            <span className="font-bold text-[#1F0A0C]">
              {getResourceTypeLabel(resource.type)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar strokeWidth={1.6} className="w-3.5 h-3.5" />
              {resource.updatedAt}
            </span>
          </div>
        </div>

        {/* العنوان */}
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#1F0A0C] mb-3 leading-snug">
          {resource.title}
        </h2>

        {/* الوصف */}
        {resource.description && (
          <p className="text-sm text-[#5C5253] leading-relaxed mb-5">
            {resource.description}
          </p>
        )}

        {/* معاينة صورة إن وُجدت */}
        {safePreviewImage && (
          <div className="mb-5 bg-[#FFFCF6] p-2.5 rounded-[12px] border border-[#6A000C]/70 overflow-hidden">
            <img
              src={safePreviewImage}
              alt={resource.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-72 object-contain rounded-[8px] mx-auto"
            />
          </div>
        )}

        {/* المحتوى النصي المباشر */}
        {showText && resource.textContent && resource.textContent.trim() !== '' && (
          <div className="mb-5 bg-[#FFFCF6] p-4 rounded-[12px] border border-[#6A000C]/70">
            <div className="text-xs font-bold text-[#1F0A0C] mb-2">النص والمحتوى</div>
            <div className="text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
              {resource.textContent}
            </div>
          </div>
        )}

        {/* ملف مرفق مباشر */}
        {safeFileDataUrl && (
          <div className="mb-5 bg-[#FFFCF6] p-3.5 rounded-[12px] border border-[#6A000C]/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1F0A0C] truncate">
              <Paperclip strokeWidth={1.6} className="w-4 h-4 text-[#6A000C] shrink-0" />
              <span className="truncate">{resource.fileName || 'ملف مرفق'}</span>
              {resource.fileSize && (
                <span className="text-[#5C5253]">({resource.fileSize})</span>
              )}
            </div>
            <a
              href={safeFileDataUrl}
              download={resource.fileName || 'file'}
              onClick={() => db.trackDownload(resource.id, resource.title)}
              className="btn-burgundy min-h-[40px] px-4 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Download strokeWidth={1.6} className="w-3.5 h-3.5" />
              <span>تنزيل</span>
            </a>
          </div>
        )}

        {/* المرفقات المتعددة */}
        {attachments.length > 0 && (
          <div className="mb-6 space-y-2.5">
            <div className="text-xs font-bold text-[#1F0A0C]">
              مرفقات إضافية ({attachments.length})
            </div>
            {attachments.map((att) => {
              const safeAttUrl = showLink ? sanitizeExternalUrl(att.url) : null;
              const safeAttFile = showFile ? sanitizeDownloadDataUrl(att.fileDataUrl) : null;
              const attText = showText ? att.textContent : undefined;
              const safeAttImg =
                showFile &&
                (att.kind === 'image' ||
                  Boolean(att.fileDataUrl && att.fileDataUrl.startsWith('data:image/')))
                  ? sanitizeImageUrl(att.fileDataUrl || att.url)
                  : '';

              if (!safeAttUrl && !safeAttFile && !attText && !safeAttImg) {
                return null;
              }

              return (
                <div
                  key={att.id}
                  className="bg-[#FFFCF6] p-3.5 rounded-[12px] border border-[#6A000C]/70 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] text-[#5C5253] shrink-0">
                        {getResourceTypeLabel(att.kind)}
                      </span>
                      <span aria-hidden="true" className="text-[#5C5253]/50">·</span>
                      <span className="text-xs font-bold text-[#1F0A0C] truncate">
                        {att.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {safeAttFile && (
                        <a
                          href={safeAttFile}
                          download={att.fileName || 'attachment'}
                          className="btn-burgundy min-h-[36px] px-3 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Download strokeWidth={1.6} className="w-3 h-3" />
                          <span>ملف</span>
                        </a>
                      )}
                      {safeAttUrl && (
                        <a
                          href={safeAttUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 rounded-[8px] border border-[#6A000C]/70 bg-white hover:bg-[#FAF3E8] text-[11px] font-bold text-[#1F0A0C] inline-flex items-center gap-1"
                        >
                          <ExternalLink strokeWidth={1.6} className="w-3 h-3 text-[#6A000C]" />
                          <span>فتح</span>
                        </a>
                      )}
                    </div>
                  </div>
                  {safeAttImg && (
                    <img
                      src={safeAttImg}
                      alt={att.label}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-52 object-contain rounded-[8px] bg-white p-1 border border-[#6A000C]/70"
                    />
                  )}
                  {attText && (
                    <div className="text-xs text-[#5C5253] whitespace-pre-wrap leading-relaxed pt-1">
                      {attText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* معلومات التوفر */}
        {resource.specialization && (
          <div className="text-xs text-[#5C5253] mb-5 pt-3 border-t border-[#6A000C]/45">
            التخصص: <span className="font-bold text-[#1F0A0C]">{resource.specialization}</span>
          </div>
        )}

        {/* الأزرار */}
        <div className="flex items-center gap-3 pt-2">
          {hasValidUrl && safeResourceUrl && (
            <a
              href={safeResourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => db.trackDownload(resource.id, resource.title)}
              className="btn-burgundy flex-1 min-h-[46px] px-5 text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              {resource.type === 'pdf' ? (
                <Download strokeWidth={1.6} className="w-4 h-4" />
              ) : (
                <ExternalLink strokeWidth={1.6} className="w-4 h-4" />
              )}
              <span>{resource.type === 'pdf' ? 'تحميل الملف' : 'فتح الرابط'}</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => onToggleFavourite(resource.id)}
            aria-label={isFavourite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            className="min-w-[46px] min-h-[46px] rounded-[10px] border border-[#6A000C]/70 bg-white hover:bg-[#FAF3E8] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Heart
              strokeWidth={1.6}
              className={`w-5 h-5 ${isFavourite ? 'fill-[#64000B] text-[#6A000C]' : 'text-[#5C5253]'}`}
            />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="مشاركة الرابط"
            className="min-w-[46px] min-h-[46px] rounded-[10px] border border-[#6A000C]/70 bg-white hover:bg-[#FAF3E8] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {copied ? (
              <Check strokeWidth={1.6} className="w-5 h-5 text-[#6A000C]" />
            ) : (
              <Share2 strokeWidth={1.6} className="w-5 h-5 text-[#5C5253]" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
