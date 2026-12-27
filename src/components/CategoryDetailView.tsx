import React, { useEffect, useState } from 'react';
import {
  Category,
  ContentDisplayMode,
  ContentFormatMode,
  Resource,
  ResourceAttachment,
  SiteConfig,
} from '../types';
import {
  ArrowRight,
  Search,
  ExternalLink,
  Download,
  Calendar,
  Heart,
  Filter,
  ChevronDown,
  LayoutGrid,
  List as ListIcon,
  FileText,
  AlignRight,
  Paperclip,
} from 'lucide-react';
import { db } from '../services/db';
import { isCalendarCategory } from '../data/academicEvents';
import { AcademicCalendarSection } from './AcademicCalendarSection';
import {
  formatAllowsFile,
  formatAllowsLink,
  formatAllowsText,
  getResourceTypeLabel,
} from './ResourceModal';
import {
  sanitizeDownloadDataUrl,
  sanitizeExternalUrl,
  sanitizeImageUrl,
} from '../utils/sanitizeUrl';

interface CategoryDetailViewProps {
  category: Category;
  resources: Resource[];
  config?: SiteConfig;
  onBack: () => void;
  onSelectResource: (resource: Resource) => void;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
}

const VIEW_MODES: { id: Exclude<ContentDisplayMode, 'all'>; label: string }[] = [
  { id: 'cards', label: 'بطاقات' },
  { id: 'inline_full', label: 'عرض مباشر شامل' },
  { id: 'list', label: 'قائمة تفصيلية' },
  { id: 'accordion', label: 'أكورديون' },
];

const FORMAT_MODES: { id: ContentFormatMode; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'text', label: 'نصوص' },
  { id: 'file', label: 'ملفات' },
  { id: 'link', label: 'روابط' },
];

const renderAttachmentBlock = (
  att: ResourceAttachment,
  showText: boolean,
  showFile: boolean,
  showLink: boolean
) => {
  const safeAttUrl = showLink ? sanitizeExternalUrl(att.url) : null;
  const safeAttFile = showFile ? sanitizeDownloadDataUrl(att.fileDataUrl) : null;
  const attText = showText ? att.textContent : undefined;
  const safeAttImg =
    showFile &&
    (att.kind === 'image' ||
      Boolean(att.fileDataUrl && att.fileDataUrl.startsWith('data:image/')))
      ? sanitizeImageUrl(att.fileDataUrl || att.url)
      : '';

  if (!safeAttUrl && !safeAttFile && !attText && !safeAttImg) return null;

  return (
    <div
      key={att.id}
      className="bg-[#FFFCF6] p-3.5 rounded-[11px] border border-[#6A000C]/12 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-bold text-[#6A000C] shrink-0">
            {getResourceTypeLabel(att.kind)}
          </span>
          <span aria-hidden="true" className="text-[#5C5253]/50">
            ·
          </span>
          <span className="text-xs font-extrabold text-[#1F0A0C] truncate">
            {att.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {safeAttFile && (
            <a
              href={safeAttFile}
              download={att.fileName || 'attachment'}
              className="btn-burgundy min-h-[34px] px-3 text-[11px] font-bold inline-flex items-center gap-1"
            >
              <Download strokeWidth={1.6} className="w-3.5 h-3.5" />
              <span>تنزيل ملف</span>
            </a>
          )}
          {safeAttUrl && (
            <a
              href={safeAttUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-3 rounded-[8px] border border-[#64000B]/30 bg-white hover:bg-[#FAF3E8] text-[11px] font-bold text-[#1F0A0C] inline-flex items-center gap-1 transition-colors"
            >
              <ExternalLink strokeWidth={1.6} className="w-3.5 h-3.5 text-[#6A000C]" />
              <span>فتح الرابط</span>
            </a>
          )}
        </div>
      </div>

      {safeAttImg && (
        <img
          src={safeAttImg}
          alt={att.label}
          referrerPolicy="no-referrer"
          className="w-full max-h-60 object-contain rounded-[8px] bg-white p-1 border border-[#6A000C]/12"
        />
      )}

      {attText && (
        <div className="text-xs sm:text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
          {attText}
        </div>
      )}
    </div>
  );
};

/**
 * واجهة عرض محتويات القسم المختار بجميع طرق العرض (بطاقات / عرض مباشر شامل / قائمة / أكورديون)
 * وبكامل المرونة بين النصوص والملفات والروابط أو جميعها معاً.
 */
export const CategoryDetailView: React.FC<CategoryDetailViewProps> = ({
  category,
  resources,
  config,
  onBack,
  onSelectResource,
  favourites,
  onToggleFavourite,
}) => {
  const showCalendarPanel =
    isCalendarCategory(category) && config?.showAcademicCalendar !== false;
  const configuredDisplay: ContentDisplayMode = category.displayMode || 'cards';
  const configuredFormat: ContentFormatMode = category.contentFormat || 'all';
  const showModeToolbar =
    configuredDisplay === 'all' || category.allowViewerModeSwitch === true;

  const [activeView, setActiveView] = useState<Exclude<ContentDisplayMode, 'all'>>(
    configuredDisplay === 'all' ? 'inline_full' : configuredDisplay
  );
  const [activeFormat, setActiveFormat] = useState<ContentFormatMode>(configuredFormat);
  const [openAccordionIds, setOpenAccordionIds] = useState<Record<string, boolean>>({});
  const [filterSpec, setFilterSpec] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    setActiveView(configuredDisplay === 'all' ? 'inline_full' : configuredDisplay);
    setActiveFormat(configuredFormat);
    setFilterSpec('all');
    setSearchTerm('');
    setOpenAccordionIds({});
  }, [category.id, configuredDisplay, configuredFormat]);

  const showText = formatAllowsText(activeFormat);
  const showFile = formatAllowsFile(activeFormat);
  const showLink = formatAllowsLink(activeFormat);

  const availableCategoryResources = resources.filter(
    (res) => res.categoryId === category.id && res.isAvailable !== false
  );

  const filteredResources = availableCategoryResources.filter((res) => {
    const matchesSpec = filterSpec === 'all' || res.specialization === filterSpec;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      res.title.toLowerCase().includes(q) ||
      (res.description || '').toLowerCase().includes(q) ||
      (res.textContent || '').toLowerCase().includes(q);
    return matchesSpec && matchesSearch;
  });

  const specializations = Array.from(
    new Set(
      availableCategoryResources
        .filter((r) => r.specialization)
        .map((r) => r.specialization!)
    )
  );

  const categoryAttachments = (category.attachments || [])
    .map((att) => renderAttachmentBlock(att, showText, showFile, showLink))
    .filter(Boolean);

  const toggleAccordion = (id: string) => {
    setOpenAccordionIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderResourceFullBody = (res: Resource) => {
    const safeUrl = showLink ? sanitizeExternalUrl(res.url) : null;
    const safeFileDataUrl = showFile ? sanitizeDownloadDataUrl(res.fileDataUrl) : null;
    const isImg =
      showFile &&
      (res.type === 'image' ||
        Boolean(res.fileDataUrl && res.fileDataUrl.startsWith('data:image/')));
    const safeImg = isImg ? sanitizeImageUrl(res.fileDataUrl || res.url) : '';
    const renderedAtts = (res.attachments || [])
      .map((att) => renderAttachmentBlock(att, showText, showFile, showLink))
      .filter(Boolean);

    return (
      <div className="space-y-3">
        {safeImg && (
          <div className="bg-[#FFFCF6] p-2 rounded-[10px] border border-[#6A000C]/12">
            <img
              src={safeImg}
              alt={res.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-72 object-contain rounded-[8px] mx-auto"
            />
          </div>
        )}

        {showText && res.textContent && res.textContent.trim() !== '' && (
          <div className="bg-[#FFFCF6] p-4 rounded-[11px] border border-[#6A000C]/12 text-xs sm:text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
            {res.textContent}
          </div>
        )}

        {safeFileDataUrl && (
          <div className="bg-[#FFFCF6] p-3 rounded-[11px] border border-[#6A000C]/12 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1F0A0C] min-w-0">
              <Paperclip strokeWidth={1.6} className="w-4 h-4 text-[#6A000C] shrink-0" />
              <span className="truncate">{res.fileName || 'ملف مرفق'}</span>
              {res.fileSize && (
                <span className="text-[#5C5253]">({res.fileSize})</span>
              )}
            </div>
            <a
              href={safeFileDataUrl}
              download={res.fileName || 'file'}
              onClick={() => db.trackDownload(res.id, res.title)}
              className="btn-burgundy min-h-[36px] px-4 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download strokeWidth={1.6} className="w-3.5 h-3.5" />
              <span>تنزيل الملف</span>
            </a>
          </div>
        )}

        {renderedAtts.length > 0 && (
          <div className="space-y-2">{renderedAtts}</div>
        )}

        {safeUrl && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => db.trackDownload(res.id, res.title)}
              className="btn-burgundy min-h-[40px] px-4 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              {res.type === 'pdf' ? (
                <Download strokeWidth={1.6} className="w-4 h-4" />
              ) : (
                <ExternalLink strokeWidth={1.6} className="w-4 h-4" />
              )}
              <span>{res.type === 'pdf' ? 'تحميل الملف' : 'فتح الرابط'}</span>
            </a>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* شريط العودة ومسار القسم الواضح */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#64000B]/30 hover:bg-[#6A000C] hover:text-[#FFFBF5] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer group"
        >
          <ArrowRight
            strokeWidth={1.8}
            className="w-4 h-4 text-[#6A000C] group-hover:text-[#E8A800] transition-colors"
          />
          <span>العودة للرئيسية</span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="text-xs sm:text-sm font-bold text-[#1F0A0C]/75 flex items-center gap-1.5">
            <span>الرئيسية</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#6A000C] font-black">{category.name}</span>
          </div>

          {(() => {
            const catFavId = `cat:${category.id}`;
            const isFav = favourites.includes(catFavId);
            return (
              <button
                type="button"
                onClick={() => onToggleFavourite(catFavId)}
                aria-label={isFav ? 'إزالة القسم من المفضلة' : 'إضافة القسم إلى المفضلة'}
                aria-pressed={isFav}
                title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isFav
                    ? 'bg-[#6A000C] border-[#480008] text-[#FFFCF6]'
                    : 'bg-white/80 border-[#6A000C]/30 text-[#6A000C]/70 hover:text-[#6A000C] hover:border-[#6A000C]/65'
                }`}
              >
                <Heart strokeWidth={1.85} className={`w-3.5 h-3.5 ${isFav ? 'fill-current text-[#FFA800]' : ''}`} />
              </button>
            );
          })()}
        </div>
      </div>

      {/* عنوان القسم ووصفه */}
      <div className="space-y-2 pb-6 border-b border-[#64000B]/25">
        <div className="inline-block">
          <h2 className="text-[18px] sm:text-3xl font-black text-[#1F0A0C]">
            {category.name}
          </h2>
          <div
            className="w-full h-[3px] bg-[#FFA800] mt-1.5 section-underline-grow"
            aria-hidden="true"
          />
        </div>
        <p className="text-xs sm:text-base text-[#5C5253] max-w-2xl leading-relaxed pt-1">
          {category.description}
        </p>
      </div>

      {/* نص تمهيدي مخصص للقسم (إذا أضافه الأدمن/السوبر أدمن) */}
      {showText && category.introText && category.introText.trim() !== '' && (
        <div className="bg-[#F9F1E2] border border-[#6A000C] rounded-[13px] p-4 sm:p-5 space-y-2 shadow-xs">
          <div className="text-xs font-black text-[#6A000C]">نبذة وملاحظات القسم</div>
          <div className="text-sm text-[#1F0A0C] whitespace-pre-wrap leading-relaxed">
            {category.introText}
          </div>
        </div>
      )}

      {/* مرفقات وروابط وملفات عامة على مستوى القسم نفسه */}
      {categoryAttachments.length > 0 && (
        <div className="bg-[#F9F1E2] border border-[#6A000C] rounded-[13px] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="text-xs sm:text-sm font-black text-[#1F0A0C]">
            ملفات وروابط عامة للقسم
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {categoryAttachments}
          </div>
        </div>
      )}

      {/* لوحة التقويم الجامعي والعدّادات التنازلية للمواعيد الأكاديمية */}
      {showCalendarPanel && <AcademicCalendarSection config={config} />}

      {/* شريط تبديل طريقة العرض ونوع المعلومات (عند السماح بذلك من لوحة التحكم ووجود موارد) */}
      {showModeToolbar && (availableCategoryResources.length > 0 || !showCalendarPanel) && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#6A000C]/60 rounded-[12px] p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveView(m.id)}
                className={`min-h-[38px] px-3 rounded-[9px] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeView === m.id
                    ? 'bg-[#6A000C] text-[#FFFBF5]'
                    : 'bg-[#FFFCF6] text-[#1F0A0C] hover:bg-[#6A000C]/10'
                }`}
              >
                {m.id === 'cards' && <LayoutGrid strokeWidth={1.7} className="w-3.5 h-3.5" />}
                {m.id === 'inline_full' && <AlignRight strokeWidth={1.7} className="w-3.5 h-3.5" />}
                {m.id === 'list' && <ListIcon strokeWidth={1.7} className="w-3.5 h-3.5" />}
                {m.id === 'accordion' && <FileText strokeWidth={1.7} className="w-3.5 h-3.5" />}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FORMAT_MODES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFormat(f.id)}
                className={`min-h-[36px] px-3 rounded-[9px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeFormat === f.id
                    ? 'bg-[#440007] text-[#E8A800]'
                    : 'bg-[#FFFCF6] text-[#1F0A0C] border border-[#6A000C]/55 hover:bg-[#6A000C]/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* شريط البحث والتصفية (يُخفى دائماً في قسم التقويم الجامعي) */}
      {!showCalendarPanel && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              strokeWidth={1.6}
              className="w-4 h-4 text-[#5C5253] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث داخل هذا القسم..."
              className="w-full h-11 pr-10 pl-4 bg-white text-[#1F0A0C] placeholder:text-[#5C5253]/70 text-sm border border-[#6A000C] focus:border-[#64000B] rounded-[10px] focus:outline-none"
            />
          </div>

          {specializations.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <Filter strokeWidth={1.6} className="w-4 h-4 text-[#5C5253]" />
              <select
                value={filterSpec}
                onChange={(e) => setFilterSpec(e.target.value)}
                className="h-11 bg-white text-[#1F0A0C] border border-[#6A000C] focus:border-[#64000B] rounded-[10px] px-3.5 text-sm font-medium focus:outline-none w-full sm:w-48"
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
      )}

      {/* عرض الموارد حسب طريقة العرض المختارة */}
      {filteredResources.length === 0 ? (
        !showCalendarPanel && (
          <div className="portal-card p-10 text-center">
            <h3 className="text-base font-bold text-[#1F0A0C] mb-1">
              لا توجد محتويات مطابقة
            </h3>
            <p className="text-sm text-[#5C5253]">
              جرِّب تعديل كلمات البحث أو إزالة التصفية.
            </p>
          </div>
        )
      ) : activeView === 'inline_full' ? (
        /* الوضع 1: عرض مباشر شامل لجميع النصوص والملفات والروابط على الصفحة مباشرة */
        <div className="space-y-4">
          {filteredResources.map((res) => {
            const isFav = favourites.includes(res.id);
            return (
              <div
                key={res.id}
                className="bg-[#F9F1E2] border border-[#6A000C] rounded-[14px] p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#6A000C]/55">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5253]">
                      <span className="font-bold text-[#6A000C]">
                        {getResourceTypeLabel(res.type)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{res.updatedAt}</span>
                      {res.specialization && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{res.specialization}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-[#1F0A0C]">
                      {res.title}
                    </h3>
                    {res.description && (
                      <p className="text-xs sm:text-sm text-[#5C5253] leading-relaxed">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(res.id)}
                      aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className="min-w-[42px] min-h-[42px] rounded-[10px] border border-[#6A000C] bg-[#FFFCF6] flex items-center justify-center text-[#6A000C] cursor-pointer"
                    >
                      <Heart
                        strokeWidth={1.6}
                        className={`w-4 h-4 ${isFav ? 'fill-[#64000B]' : 'text-[#5C5253]'}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        db.trackDownload(res.id, res.title);
                        onSelectResource(res);
                      }}
                      className="min-h-[42px] px-3.5 rounded-[10px] border border-[#6A000C]/60 bg-[#FFFCF6] hover:bg-[#6A000C] hover:text-[#FFFBF5] text-xs font-bold text-[#1F0A0C] transition-colors cursor-pointer"
                    >
                      نافذة مستقلة
                    </button>
                  </div>
                </div>

                {renderResourceFullBody(res)}
              </div>
            );
          })}
        </div>
      ) : activeView === 'accordion' ? (
        /* الوضع 2: قوائم أكورديون قابلة للفتح والطي */
        <div className="space-y-3">
          {filteredResources.map((res) => {
            const isOpen = Boolean(openAccordionIds[res.id]);
            const isFav = favourites.includes(res.id);
            return (
              <div
                key={res.id}
                className="bg-[#F9F1E2] border border-[#6A000C] rounded-[13px] overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isOpen) db.trackDownload(res.id, res.title);
                      toggleAccordion(res.id);
                    }}
                    aria-expanded={isOpen}
                    className="flex-1 text-right flex items-center justify-between gap-3 cursor-pointer min-w-0"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] font-bold text-[#6A000C]">
                        {getResourceTypeLabel(res.type)}
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-[#1F0A0C] truncate">
                        {res.title}
                      </h3>
                      {!isOpen && res.description && (
                        <p className="text-xs text-[#5C5253] line-clamp-1">
                          {res.description}
                        </p>
                      )}
                    </div>
                    <ChevronDown
                      strokeWidth={1.8}
                      className={`w-5 h-5 text-[#6A000C] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavourite(res.id)}
                    aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6A000C] shrink-0 cursor-pointer"
                  >
                    <Heart
                      strokeWidth={1.6}
                      className={`w-4 h-4 ${isFav ? 'fill-[#64000B]' : 'text-[#5C5253]'}`}
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="px-4 pb-5 pt-3 border-t border-[#6A000C]/55 space-y-3 animate-fadeIn">
                    {res.description && (
                      <p className="text-xs sm:text-sm text-[#5C5253] leading-relaxed">
                        {res.description}
                      </p>
                    )}
                    {renderResourceFullBody(res)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : activeView === 'list' ? (
        /* الوضع 3: قائمة تفصيلية مدمجة */
        <div className="space-y-2.5">
          {filteredResources.map((res) => {
            const isFav = favourites.includes(res.id);
            const safeUrl = showLink ? sanitizeExternalUrl(res.url) : null;
            const safeFileDataUrl = showFile ? sanitizeDownloadDataUrl(res.fileDataUrl) : null;
            return (
              <div
                key={res.id}
                className="bg-[#F9F1E2] border border-[#6A000C] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C5253]">
                    <span className="font-bold text-[#6A000C]">
                      {getResourceTypeLabel(res.type)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{res.updatedAt}</span>
                    {res.fileSize && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{res.fileSize}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-[#1F0A0C]">
                    {res.title}
                  </h3>
                  {res.description && (
                    <p className="text-xs text-[#5C5253] line-clamp-2 leading-relaxed">
                      {res.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {safeFileDataUrl && (
                    <a
                      href={safeFileDataUrl}
                      download={res.fileName || 'file'}
                      onClick={() => db.trackDownload(res.id, res.title)}
                      aria-label={`تنزيل ${res.title}`}
                      className="min-h-[40px] px-3.5 rounded-[9px] bg-[#6A000C] hover:bg-[#440007] text-[#FFFBF5] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download strokeWidth={1.6} className="w-3.5 h-3.5" />
                      {!showCalendarPanel && <span>تنزيل</span>}
                    </a>
                  )}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => db.trackDownload(res.id, res.title)}
                      aria-label={showCalendarPanel ? `تنزيل ${res.title}` : `فتح ${res.title}`}
                      className={`min-h-[40px] px-3.5 rounded-[9px] text-xs font-bold inline-flex items-center gap-1.5 ${
                        showCalendarPanel && !safeFileDataUrl
                          ? 'bg-[#6A000C] hover:bg-[#440007] text-[#FFFBF5]'
                          : 'border border-[#64000B]/35 bg-[#FFFCF6] hover:bg-[#6A000C]/10 text-[#1F0A0C]'
                      }`}
                    >
                      {showCalendarPanel || res.type === 'pdf' ? (
                        <Download strokeWidth={1.6} className={`w-3.5 h-3.5 ${!safeFileDataUrl ? '' : 'text-[#6A000C]'}`} />
                      ) : (
                        <ExternalLink strokeWidth={1.6} className="w-3.5 h-3.5 text-[#6A000C]" />
                      )}
                      {!showCalendarPanel && <span>فتح الرابط</span>}
                    </a>
                  )}
                  {!showCalendarPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        db.trackDownload(res.id, res.title);
                        onSelectResource(res);
                      }}
                      className="min-h-[40px] px-3.5 rounded-[9px] bg-[#FFFCF6] border border-[#6A000C]/12 hover:bg-[#FAF3E8] text-xs font-bold text-[#1F0A0C] cursor-pointer"
                    >
                      عرض التفاصيل
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleFavourite(res.id)}
                    aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6A000C] cursor-pointer"
                  >
                    <Heart
                      strokeWidth={1.6}
                      className={`w-4 h-4 ${isFav ? 'fill-[#64000B]' : 'text-[#5C5253]'}`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* الوضع 4 (الافتراضي): شبكة البطاقات مع دعم inline/direct/all على مستوى كل عنصر */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredResources.map((res) => {
            const isFav = favourites.includes(res.id);
            const safeUrl = showLink ? sanitizeExternalUrl(res.url) : null;
            const safeFileDataUrl = showFile ? sanitizeDownloadDataUrl(res.fileDataUrl) : null;
            const isInlineItem =
              res.displayStyle === 'inline' || res.displayStyle === 'all';
            const isImgItem =
              showFile &&
              isInlineItem &&
              (res.type === 'image' ||
                Boolean(res.fileDataUrl && res.fileDataUrl.startsWith('data:image/')));
            const safeInlineImg = isImgItem
              ? sanitizeImageUrl(res.fileDataUrl || res.url)
              : '';

            if (showCalendarPanel) {
              return (
                <div
                  key={res.id}
                  className="portal-card p-4 sm:p-5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C5253]">
                      <span className="font-bold text-[#6A000C]">
                        {getResourceTypeLabel(res.type)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{res.updatedAt}</span>
                      {res.fileSize && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1F0A0C]">{res.fileSize}</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base font-extrabold text-[#1F0A0C] leading-snug">
                      {res.title}
                    </h3>

                    {res.description && (
                      <p className="text-xs sm:text-[13px] text-[#5C5253] leading-relaxed line-clamp-2">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 -mt-0.5">
                    {safeFileDataUrl ? (
                      <a
                        href={safeFileDataUrl}
                        download={res.fileName || 'file'}
                        onClick={() => db.trackDownload(res.id, res.title)}
                        aria-label={`تنزيل ${res.title}`}
                        title="تنزيل الملف"
                        className="w-10 h-10 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-[#FFFCF6] inline-flex items-center justify-center transition-colors shadow-sm"
                      >
                        <Download strokeWidth={1.9} className="w-4 h-4" />
                      </a>
                    ) : safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => db.trackDownload(res.id, res.title)}
                        aria-label={`تنزيل ${res.title}`}
                        title="تنزيل الملف"
                        className="w-10 h-10 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-[#FFFCF6] inline-flex items-center justify-center transition-colors shadow-sm"
                      >
                        <Download strokeWidth={1.9} className="w-4 h-4" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          db.trackDownload(res.id, res.title);
                          onSelectResource(res);
                        }}
                        aria-label={`تنزيل ${res.title}`}
                        title="تنزيل الملف"
                        className="w-10 h-10 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-[#FFFCF6] inline-flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                      >
                        <Download strokeWidth={1.9} className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={res.id}
                className="portal-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#5C5253]">
                      {getResourceTypeLabel(res.type)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(res.id)}
                      aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#6A000C] cursor-pointer"
                    >
                      <Heart
                        strokeWidth={1.6}
                        className={`w-4 h-4 ${isFav ? 'fill-[#64000B]' : 'text-[#5C5253]'}`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectResource(res)}
                    className="text-right w-full cursor-pointer"
                  >
                    <h3 className="text-base font-extrabold text-[#1F0A0C] hover:text-[#6A000C] transition-colors leading-snug">
                      {res.title}
                    </h3>
                  </button>

                  {res.description && (
                    <p
                      className={`text-xs sm:text-[13px] text-[#5C5253] leading-relaxed ${
                        isInlineItem ? '' : 'line-clamp-3'
                      }`}
                    >
                      {res.description}
                    </p>
                  )}

                  {safeInlineImg && (
                    <img
                      src={safeInlineImg}
                      alt={res.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-44 object-contain rounded-[8px] bg-white p-1 border border-[#6A000C]/12"
                    />
                  )}

                  {isInlineItem && showText && res.textContent && res.textContent.trim() !== '' && (
                    <div className="bg-white p-3 rounded-[9px] border border-[#6A000C]/12 text-xs text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
                      {res.textContent}
                    </div>
                  )}

                  {isInlineItem && (res.attachments || []).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {(res.attachments || []).map((att) =>
                        renderAttachmentBlock(att, showText, showFile, showLink)
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[#5C5253] pt-3 border-t border-[#FAF3E8]">
                    <Calendar strokeWidth={1.6} className="w-3.5 h-3.5" />
                    <span>{res.updatedAt}</span>
                    {res.fileSize && (
                      <span className="mr-auto font-medium text-[#1F0A0C]">{res.fileSize}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                    {safeFileDataUrl && (
                      <a
                        href={safeFileDataUrl}
                        download={res.fileName || 'file'}
                        onClick={() => db.trackDownload(res.id, res.title)}
                        aria-label="تنزيل الملف المرفق"
                        className="w-11 h-11 rounded-[10px] border border-[#64000B]/35 bg-white hover:bg-[#FAF3E8] text-[#6A000C] inline-flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Download strokeWidth={1.6} className="w-4 h-4" />
                      </a>
                    )}
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => db.trackDownload(res.id, res.title)}
                        aria-label="فتح أو تحميل مباشر"
                        className="w-11 h-11 rounded-[10px] border border-[#6A000C]/12 bg-white hover:bg-[#FAF3E8] text-[#6A000C] inline-flex items-center justify-center shrink-0 transition-colors"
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
