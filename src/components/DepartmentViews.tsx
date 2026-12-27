import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  GitBranch,
  Heart,
  Layers,
  Maximize2,
  Users,
  X,
} from 'lucide-react';
import {
  ContentFormatMode,
  DepartmentConfig,
  Resource,
  SiteConfig,
  SubSpecDisplayMode,
  SubSpecField,
  SubSpecSectionVisibility,
  SubSpecializationConfig,
} from '../types';
import { AnimatedDepartmentIcon } from './DepartmentIcons';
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

interface SpecializationsHubViewProps {
  config: SiteConfig;
  departments: DepartmentConfig[];
  categoryResources: Resource[];
  onBackHome: () => void;
  onSelectDepartment: (dept: DepartmentConfig) => void;
  onSelectResource: (res: Resource) => void;
  favourites?: string[];
  onToggleFavourite?: (id: string) => void;
}

export const formatDeptTitle = (name: string): string => {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('قسم ') || trimmed === 'قسم' ? trimmed : `قسم ${trimmed}`;
};

/**
 * صفحة "أقسام كلية الهندسة" تعرض الأقسام الثمانية.
 */
export const SpecializationsHubView: React.FC<SpecializationsHubViewProps> = ({
  config,
  departments,
  categoryResources,
  onBackHome,
  onSelectDepartment,
  onSelectResource,
  favourites = [],
  onToggleFavourite,
}) => {
  const visibleDepartments = departments.filter((d) => d.isActive !== false);
  const title = config.deptHubTitle || 'أقسام كلية الهندسة';
  const subtitle =
    config.deptHubSubtitle ??
    'اختر القسم الهندسي لعرض التخصصات التابعة له، ثم اختر التخصص للاطلاع على معلوماته وخطته وروابطه.';
  const showDescriptions = config.showDeptDescription === true;
  const noSubsText = (config.deptNoSubsText || 'لا يوجد تخصصات').trim() || 'لا يوجد تخصصات';
  const isRealText = (txt?: string) =>
    Boolean(txt && txt.trim() !== '' && !txt.trim().startsWith('اكتب هنا'));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#6A000C]/65 hover:bg-[#6A000C] hover:text-[#FFFBF5] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer group"
        >
          <ArrowRight
            strokeWidth={1.8}
            className="w-4 h-4 text-[#6A000C] group-hover:text-[#FFA800] transition-colors"
          />
          <span>العودة للرئيسية</span>
        </button>

        <div className="text-xs sm:text-sm font-bold text-[#1F0A0C]/75 flex items-center gap-1.5">
          <span>الرئيسية</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#6A000C] font-black">{title}</span>
        </div>
      </div>

      <div className="space-y-2 pb-5 border-b border-[#6A000C]/60">
        <div className="inline-block">
          <h2 className="text-[17px] sm:text-2xl font-black text-[#1F0A0C]">{title}</h2>
          <div
            className="w-full h-[3px] bg-[#FFA800] mt-1.5 section-underline-grow"
            aria-hidden="true"
          />
        </div>
        {subtitle && (
          <p className="text-[11px] sm:text-sm text-[#1F0A0C]/80 max-w-3xl leading-relaxed pt-1">
            {subtitle}
          </p>
        )}
      </div>

      {visibleDepartments.length > 0 ? (
        <div className="bg-[#F9F1E2] border border-[#6A000C] rounded-[18px] shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)] overflow-hidden divide-y divide-[#6A000C]/65">
          {visibleDepartments.map((dept) => {
            const activeSubs = (dept.subSpecializations || []).filter(
              (s) => s.isActive !== false
            );
            const deptFavId = `dept:${dept.id}`;
            const isFav = favourites.includes(deptFavId);
            return (
              <div
                key={dept.id}
                onClick={() => onSelectDepartment(dept)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDepartment(dept);
                  }
                }}
                className="w-full px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 sm:pb-3 text-right flex flex-col hover:bg-[#F3E6D1] transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="text-[13.5px] sm:text-base font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                      {formatDeptTitle(dept.name)}
                    </h3>
                    {showDescriptions && isRealText(dept.description) && (
                      <p className="text-[11px] sm:text-[13px] font-medium text-[#5C5253] leading-relaxed">
                        {dept.description}
                      </p>
                    )}
                    {activeSubs.length > 0 ? (
                      <ul className="space-y-0.5 text-[11px] sm:text-[13px] font-medium text-[#5C5253] leading-relaxed">
                        {activeSubs.map((s) => (
                          <li key={s.id} className="flex items-start gap-1.5">
                            <span aria-hidden="true" className="shrink-0 font-bold text-[#6A000C]">-</span>
                            <span>{s.name}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] sm:text-[13px] font-medium text-[#5C5253] leading-relaxed">
                        {noSubsText}
                      </p>
                    )}
                  </div>

                  <ArrowLeft
                    strokeWidth={1.9}
                    className="w-5 h-5 text-[#6A000C] shrink-0 transition-transform duration-150 group-hover:-translate-x-1.5"
                  />
                </div>

                {onToggleFavourite && (
                  <div className="flex justify-end -mx-1 mt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavourite(deptFavId);
                      }}
                      aria-label={isFav ? 'إزالة القسم من المفضلة' : 'إضافة القسم إلى المفضلة'}
                      aria-pressed={isFav}
                      title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        isFav
                          ? 'text-[#6A000C]'
                          : 'text-[#6A000C]/40 hover:text-[#6A000C] hover:bg-[#6A000C]/8'
                      }`}
                    >
                      <Heart strokeWidth={1.85} className={`w-3.5 h-3.5 ${isFav ? 'fill-[#6A000C]' : ''}`} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="portal-card p-8 text-center text-sm font-bold text-[#1F0A0C]/75">
          لا توجد أقسام هندسية مفعّلة حالياً.
        </div>
      )}

      {categoryResources.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-[#440007]/15">
          <div className="inline-block">
            <h3 className="text-lg font-black text-[#1F0A0C]">ملفات وأدلة القسم</h3>
            <div className="w-full h-[3px] bg-[#FFA800] mt-1.5" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryResources.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => onSelectResource(res)}
                className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div>
                  <span className="text-[11px] font-bold text-[#6A000C]">
                    {getResourceTypeLabel(res.type)}
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#1F0A0C] mt-1">
                    {res.title}
                  </h4>
                  <p className="text-xs text-[#1F0A0C]/75 line-clamp-2 mt-1 leading-relaxed">
                    {res.description}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#6A000C] inline-flex items-center gap-1 pt-2 border-t border-[#64000B]">
                  <span>عرض التفاصيل</span>
                  <ArrowLeft strokeWidth={1.7} className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface DepartmentDetailViewProps {
  config: SiteConfig;
  department: DepartmentConfig;
  selectedSub: SubSpecializationConfig | null;
  onSelectSub: (sub: SubSpecializationConfig | null) => void;
  onBack: () => void;
  onBackToHub?: () => void;
  favourites?: string[];
  onToggleFavourite?: (id: string) => void;
}

/**
 * صفحة القسم الهندسي:
 * - عند دخول أي قسم (!selectedSub): يعرض دائماً قائمة التخصصات التابعة للقسم فقط
 *   (أو "لا يوجد تخصصات" إذا لم تُضف تخصصات للقسم) دون فتح معلومات القسم مباشرة.
 * - عند اختيار تخصص من القائمة (selectedSub): يعرض صفحة معلومات التخصص كاملة.
 */
export const DepartmentDetailView: React.FC<DepartmentDetailViewProps> = ({
  config,
  department,
  selectedSub,
  onSelectSub,
  onBack,
  onBackToHub,
  favourites = [],
  onToggleFavourite,
}) => {
  const activeSubs = (department.subSpecializations || []).filter(
    (s) => s.isActive !== false
  );

  const showDescriptions = config.showDeptDescription === true;
  const isRealText = (txt?: string) =>
    Boolean(txt && txt.trim() !== '' && !txt.trim().startsWith('اكتب هنا'));

  const deptHeading = formatDeptTitle(department.name);
  const subsHeading = (config.deptSubsHeading || 'التخصصات التابعة للقسم').trim() || 'التخصصات التابعة للقسم';
  const noSubsText = (config.deptNoSubsText || 'لا يوجد تخصصات').trim() || 'لا يوجد تخصصات';
  const subCtaLabel = (config.deptSubCtaLabel || 'عرض معلومات التخصص').trim() || 'عرض معلومات التخصص';
  const studiesHeading = config.deptStudiesHeading || 'ماذا ستدرس';
  const careersHeading = config.deptCareersHeading || 'مجالات العمل';
  const descriptionHeading = (config.deptDescriptionHeading || 'نبذة عن التخصص').trim() || 'نبذة عن التخصص';
  const treePlanHeading = (config.deptTreePlanHeading || 'الخطة الشجرية').trim() || 'الخطة الشجرية';
  const studyPlanLabel = config.deptStudyPlanLabel || 'الخطة الدراسية';
  const resourcesLabel = config.deptResourcesLabel || 'المصادر والمذكرات';
  const groupLabel = config.deptGroupLabel || 'جروب القسم';
  const notesHeading = (config.deptNotesHeading || 'تفاصيل وملاحظات إضافية').trim() || 'تفاصيل وملاحظات إضافية';
  const attachmentsHeading = (config.deptAttachmentsHeading || 'ملفات ومرفقات وروابط القسم').trim() || 'ملفات ومرفقات وروابط القسم';

  const target = selectedSub ?? department;
  const targetDisplay: SubSpecDisplayMode = target.displayMode || 'cards';
  const targetFormat: ContentFormatMode = target.contentFormat || 'all';
  const vis: SubSpecSectionVisibility = selectedSub?.sectionVisibility || {};

  const filteredStudies = (target.studies || []).filter((item) => isRealText(item));
  const filteredCareers = (target.careers || []).filter((item) => isRealText(item));

  type ActiveLayout = Exclude<SubSpecDisplayMode, 'all'>;
  const [viewMode, setViewMode] = useState<ActiveLayout>(
    targetDisplay === 'all' ? 'cards' : targetDisplay
  );
  const [formatMode, setFormatMode] = useState<ContentFormatMode>(targetFormat);
  const [activeTabId, setActiveTabId] = useState<string>('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    description: true,
    treePlan: true,
    studies: true,
    careers: true,
    notes: true,
    attachments: true,
  });
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    setViewMode(targetDisplay === 'all' ? 'cards' : targetDisplay);
    setFormatMode(targetFormat);
    setActiveTabId('');
  }, [department.id, selectedSub?.id, targetDisplay, targetFormat]);

  // الخطوة 1: عند دخول القسم وقبل اختيار تخصص، نعرض دائماً قائمة التخصصات التابعة للقسم فقط
  // (ولا نفتح معلومات القسم مباشرةً). إذا لم توجد تخصصات مضافة نعرض "لا يوجد تخصصات".
  if (!selectedSub) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#6A000C]/65 hover:bg-[#6A000C] hover:text-[#FFFBF5] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer group"
            >
              <ArrowRight
                strokeWidth={1.7}
                className="w-4 h-4 text-[#6A000C] group-hover:text-[#FFA800] transition-colors"
              />
              <span>العودة</span>
            </button>

            {onBackToHub && (
              <button
                type="button"
                onClick={onBackToHub}
                className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#6A000C]/65 hover:bg-[#440007]/8 text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Layers strokeWidth={1.7} className="w-4 h-4 text-[#6A000C]" />
                <span>{config.deptHubTitle || 'أقسام كلية الهندسة'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="text-xs sm:text-sm font-bold text-[#1F0A0C]/75 flex items-center gap-1.5">
              <span>{config.deptHubTitle || 'أقسام كلية الهندسة'}</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#6A000C] font-black">{deptHeading}</span>
            </div>

            {onToggleFavourite && (() => {
              const deptFavId = `dept:${department.id}`;
              const isFav = favourites.includes(deptFavId);
              return (
                <button
                  type="button"
                  onClick={() => onToggleFavourite(deptFavId)}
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

        <div className="flex items-center gap-3.5 pb-5 border-b border-[#6A000C]/60">
          <div className="w-12 h-12 rounded-[12px] bg-[#6A000C] text-white flex items-center justify-center shrink-0">
            <AnimatedDepartmentIcon type={department.icon} className="w-7 h-7" />
          </div>
          <div>
            <div className="inline-block">
              <h2 className="text-[17px] sm:text-2xl font-black text-[#1F0A0C]">
                {deptHeading}
              </h2>
              <div
                className="w-full h-[3px] bg-[#FFA800] mt-1.5 section-underline-grow"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-block">
              <h3 className="text-[15px] sm:text-xl font-black text-[#1F0A0C]">
                {subsHeading}
              </h3>
              <div className="w-full h-[3px] bg-[#FFA800] mt-1.5" aria-hidden="true" />
            </div>
          </div>

          {activeSubs.length > 0 ? (
            <div className="bg-[#F9F1E2] border border-[#6A000C] rounded-[18px] shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)] overflow-hidden divide-y divide-[#6A000C]/65">
              {activeSubs.map((sub) => {
                const subDesc = isRealText(sub.description)
                  ? sub.description
                  : subCtaLabel;
                const subFavId = `sub:${department.id}:${sub.id}`;
                const isFav = favourites.includes(subFavId);
                return (
                  <div
                    key={sub.id}
                    onClick={() => onSelectSub(sub)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSub(sub);
                      }
                    }}
                    className="w-full px-4 sm:px-6 pt-4 sm:pt-5 pb-2.5 sm:pb-3 text-right flex flex-col hover:bg-[#F3E6D1] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <h4 className="text-[13.5px] sm:text-base font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                          {sub.name}
                        </h4>
                        <p className="text-[11px] sm:text-[13px] font-medium text-[#5C5253] leading-relaxed line-clamp-2">
                          {subDesc}
                        </p>
                      </div>

                      <ArrowLeft
                        strokeWidth={1.9}
                        className="w-5 h-5 text-[#6A000C] shrink-0 transition-transform duration-150 group-hover:-translate-x-1.5"
                      />
                    </div>

                    {onToggleFavourite && (
                      <div className="flex justify-end -mx-1 mt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavourite(subFavId);
                          }}
                          aria-label={isFav ? 'إزالة التخصص من المفضلة' : 'إضافة التخصص إلى المفضلة'}
                          aria-pressed={isFav}
                          title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                          className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                            isFav
                              ? 'text-[#6A000C]'
                              : 'text-[#6A000C]/40 hover:text-[#6A000C] hover:bg-[#6A000C]/8'
                          }`}
                        >
                          <Heart strokeWidth={1.85} className={`w-3.5 h-3.5 ${isFav ? 'fill-[#6A000C]' : ''}`} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="portal-card p-8 sm:p-10 text-center space-y-2">
              <p className="text-base font-black text-[#1F0A0C]">{noSubsText}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const showText = formatAllowsText(formatMode);
  const showFile = formatAllowsFile(formatMode);
  const showLink = formatAllowsLink(formatMode);

  const actionLinks = [
    {
      key: 'studyPlan',
      label: studyPlanLabel,
      href: target.links.studyPlan,
      icon: <BookOpen strokeWidth={1.8} className="w-4 h-4 shrink-0" />,
      primary: true,
    },
    {
      key: 'resources',
      label: resourcesLabel,
      href: target.links.resources,
      icon: <FolderOpen strokeWidth={1.8} className="w-4 h-4 shrink-0" />,
      primary: false,
    },
    {
      key: 'group',
      label: groupLabel,
      href: target.links.group,
      icon: <Users strokeWidth={1.8} className="w-4 h-4 shrink-0" />,
      primary: false,
    },
  ];

  const customAttachments = (target.attachments || [])
    .map((att) => {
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
          className="bg-[#FFFCF6] p-4 rounded-[12px] border border-[#6A000C] space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold text-[#6A000C] shrink-0">
                {getResourceTypeLabel(att.kind)}
              </span>
              <span aria-hidden="true" className="text-[#664D4F]/50">
                ·
              </span>
              <span className="text-xs sm:text-sm font-black text-[#1F0A0C] truncate">
                {att.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {safeAttFile && (
                <a
                  href={safeAttFile}
                  download={att.fileName || 'file'}
                  className="btn-burgundy min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Download strokeWidth={1.6} className="w-3.5 h-3.5" />
                  <span>تنزيل</span>
                </a>
              )}
              {safeAttUrl && (
                <a
                  href={safeAttUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 rounded-[8px] border border-[#6A000C]/65 bg-white hover:bg-[#FAF3E8] text-xs font-bold text-[#1F0A0C] inline-flex items-center gap-1 transition-colors"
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
              className="w-full max-h-60 object-contain rounded-[8px] bg-white p-1 border border-[#6A000C]"
            />
          )}

          {attText && (
            <div className="text-xs sm:text-sm text-[#1F0A0C]/85 whitespace-pre-wrap leading-relaxed">
              {attText}
            </div>
          )}
        </div>
      );
    })
    .filter(Boolean);

  // Prepare visibility & content blocks for the chosen specialization
  const showOverview =
    showText &&
    isRealText(target.description) &&
    (vis.description === true || (vis.description !== false && showDescriptions));
  const showStudies =
    showText &&
    filteredStudies.length > 0 &&
    (vis.studies === true || (vis.studies !== false && showDescriptions));
  const showCareers =
    showText &&
    filteredCareers.length > 0 &&
    (vis.careers === true || (vis.careers !== false && showDescriptions));
  const showNotes =
    showText &&
    vis.extraNotes !== false &&
    Boolean(target.extraNotes && target.extraNotes.trim() !== '');
  const showAttachments = vis.attachments !== false && customAttachments.length > 0;

  const treePlan = selectedSub?.treePlan;
  const safeTreeUrl = showLink ? sanitizeExternalUrl(treePlan?.url) : null;
  const safeTreeFile = showFile ? sanitizeDownloadDataUrl(treePlan?.fileDataUrl) : null;
  const isTreeDataImage = Boolean(
    treePlan?.fileDataUrl && treePlan.fileDataUrl.startsWith('data:image/')
  );
  const isTreeUrlImage = Boolean(
    treePlan?.url && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(treePlan.url.trim())
  );
  const safeTreeImg =
    (showFile && isTreeDataImage ? sanitizeImageUrl(treePlan?.fileDataUrl) : '') ||
    (showLink && isTreeUrlImage ? sanitizeImageUrl(treePlan?.url) : '');
  const treeNote = showText && treePlan?.note && treePlan.note.trim() !== '' ? treePlan.note : '';
  const treeTitle = (treePlan?.title || treePlanHeading).trim() || treePlanHeading;
  const showTreePlan =
    Boolean(selectedSub) &&
    vis.treePlan !== false &&
    Boolean(safeTreeUrl || safeTreeFile || safeTreeImg || treeNote);

  const visibleActionLinks = actionLinks.filter((link) => {
    if (link.key === 'studyPlan') return vis.studyPlanLink !== false;
    if (link.key === 'resources') return vis.resourcesLink !== false;
    if (link.key === 'group') return vis.groupLink !== false;
    return true;
  });

  type SpecBlock = {
    id: string;
    title: string;
    layout: 'full' | 'half';
    style: 'card' | 'highlight' | 'plain' | 'collapsed';
    body: React.ReactNode;
  };

  const renderCustomFieldBody = (field: SubSpecField): React.ReactNode | null => {
    const fKind = field.kind || 'text';
    const wantsText =
      showText && (fKind === 'text' || fKind === 'list' || fKind === 'text_and_link' || fKind === 'text_and_file');
    const wantsLink = showLink && (fKind === 'link' || fKind === 'text_and_link');
    const wantsFile = showFile && (fKind === 'file' || fKind === 'text_and_file');

    const textVal = wantsText && field.content ? field.content.trim() : '';
    const listItems =
      wantsText && fKind === 'list' && field.content
        ? field.content
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
        : [];
    const safeUrl = wantsLink ? sanitizeExternalUrl(field.url) : null;
    const safeFile = wantsFile ? sanitizeDownloadDataUrl(field.fileDataUrl) : null;
    const isFileImg = Boolean(
      field.fileDataUrl && field.fileDataUrl.startsWith('data:image/')
    );
    const isUrlImg = Boolean(
      field.url && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(field.url.trim())
    );
    const safeImg =
      (wantsFile && isFileImg ? sanitizeImageUrl(field.fileDataUrl) : '') ||
      (wantsLink && isUrlImg ? sanitizeImageUrl(field.url) : '');

    if (!textVal && listItems.length === 0 && !safeUrl && !safeFile && !safeImg) {
      return null;
    }

    return (
      <div className="space-y-3">
        {fKind === 'list' && listItems.length > 0 && (
          <ul className="space-y-2 text-xs sm:text-sm text-[#1F0A0C]/85 leading-relaxed">
            {listItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className="w-2 h-2 rounded-full bg-[#6A000C] mt-2 shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        {fKind !== 'list' && textVal && (
          <div className="text-xs sm:text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
            {textVal}
          </div>
        )}

        {safeImg && (
          <div className="relative rounded-[12px] overflow-hidden border border-[#6A000C]/60 bg-white p-2">
            <img
              src={safeImg}
              alt={field.title || 'صورة'}
              referrerPolicy="no-referrer"
              className="w-full max-h-[420px] object-contain rounded-[8px] cursor-pointer"
              onClick={() => setPreviewImage({ src: safeImg, title: field.title || 'معاينة' })}
            />
            <button
              type="button"
              onClick={() => setPreviewImage({ src: safeImg, title: field.title || 'معاينة' })}
              className="mt-2 min-h-[36px] px-3 rounded-[8px] border border-[#6A000C]/65 bg-[#FFFCF6] hover:bg-[#6A000C] hover:text-[#FFFBF5] text-xs font-bold text-[#1F0A0C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Maximize2 strokeWidth={1.7} className="w-3.5 h-3.5" />
              <span>تكبير الصورة</span>
            </button>
          </div>
        )}

        {(safeFile || safeUrl) && (
          <div className="flex flex-wrap items-center gap-2">
            {safeFile && (
              <a
                href={safeFile}
                download={field.fileName || 'file'}
                className="btn-burgundy min-h-[38px] px-3.5 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download strokeWidth={1.7} className="w-3.5 h-3.5" />
                <span>{field.fileName ? `تنزيل ${field.fileName}` : 'تنزيل الملف'}</span>
              </a>
            )}
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 rounded-[9px] border border-[#6A000C]/65 bg-white hover:bg-[#FAF3E8] text-xs font-bold text-[#1F0A0C] inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink strokeWidth={1.7} className="w-3.5 h-3.5 text-[#6A000C]" />
                <span>{field.linkLabel?.trim() || 'فتح الرابط'}</span>
              </a>
            )}
          </div>
        )}
      </div>
    );
  };

  const blocks: SpecBlock[] = [];

  if (showOverview) {
    blocks.push({
      id: 'description',
      title: descriptionHeading,
      layout: 'full',
      style: 'highlight',
      body: (
        <p className="text-xs sm:text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
          {target.description}
        </p>
      ),
    });
  }

  if (showTreePlan) {
    blocks.push({
      id: 'treePlan',
      title: treeTitle,
      layout: 'full',
      style: 'card',
      body: (
        <div className="space-y-3">
          {treeNote && (
            <p className="text-xs sm:text-sm text-[#1F0A0C]/85 whitespace-pre-wrap leading-relaxed">
              {treeNote}
            </p>
          )}
          {safeTreeImg && (
            <div className="rounded-[12px] overflow-hidden border border-[#6A000C]/60 bg-white p-2 space-y-2">
              <img
                src={safeTreeImg}
                alt={treeTitle}
                referrerPolicy="no-referrer"
                className="w-full max-h-[480px] object-contain rounded-[8px] cursor-pointer"
                onClick={() => setPreviewImage({ src: safeTreeImg, title: treeTitle })}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewImage({ src: safeTreeImg, title: treeTitle })}
                  className="min-h-[36px] px-3 rounded-[8px] border border-[#6A000C]/65 bg-[#FFFCF6] hover:bg-[#6A000C] hover:text-[#FFFBF5] text-xs font-bold text-[#1F0A0C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Maximize2 strokeWidth={1.7} className="w-3.5 h-3.5" />
                  <span>تكبير الخطة الشجرية</span>
                </button>
              </div>
            </div>
          )}
          {(safeTreeFile || safeTreeUrl) && (
            <div className="flex flex-wrap items-center gap-2">
              {safeTreeFile && (
                <a
                  href={safeTreeFile}
                  download={treePlan?.fileName || 'tree-plan'}
                  className="btn-burgundy min-h-[40px] px-4 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download strokeWidth={1.7} className="w-4 h-4" />
                  <span>{treePlan?.fileName ? `تنزيل ${treePlan.fileName}` : 'تنزيل الخطة الشجرية'}</span>
                </a>
              )}
              {safeTreeUrl && (
                <a
                  href={safeTreeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-4 rounded-[9px] border border-[#6A000C]/65 bg-white hover:bg-[#FAF3E8] text-xs font-bold text-[#1F0A0C] inline-flex items-center gap-1.5 transition-colors"
                >
                  <GitBranch strokeWidth={1.7} className="w-4 h-4 text-[#6A000C]" />
                  <span>فتح الخطة الشجرية</span>
                </a>
              )}
            </div>
          )}
        </div>
      ),
    });
  }

  if (showStudies) {
    blocks.push({
      id: 'studies',
      title: studiesHeading,
      layout: showCareers ? 'half' : 'full',
      style: 'card',
      body: (
        <ul className="space-y-2 text-xs sm:text-sm text-[#1F0A0C]/85 leading-relaxed">
          {filteredStudies.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                className="w-2 h-2 rounded-full bg-[#6A000C] mt-2 shrink-0"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    });
  }

  if (showCareers) {
    blocks.push({
      id: 'careers',
      title: careersHeading,
      layout: showStudies ? 'half' : 'full',
      style: 'card',
      body: (
        <ul className="space-y-2 text-xs sm:text-sm text-[#1F0A0C]/85 leading-relaxed">
          {filteredCareers.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                className="w-2 h-2 rounded-full bg-[#6A000C] mt-2 shrink-0"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    });
  }

  (selectedSub?.customFields || []).forEach((field) => {
    if (field.isActive === false) return;
    const body = renderCustomFieldBody(field);
    if (!body) return;
    blocks.push({
      id: `cf-${field.id}`,
      title: (field.title || 'خانة معلومات').trim() || 'خانة معلومات',
      layout: field.layout === 'half' ? 'half' : 'full',
      style: field.style || 'card',
      body,
    });
  });

  if (showNotes) {
    blocks.push({
      id: 'notes',
      title: notesHeading,
      layout: 'full',
      style: 'card',
      body: (
        <div className="text-xs sm:text-sm text-[#1F0A0C]/90 whitespace-pre-wrap leading-relaxed">
          {target.extraNotes}
        </div>
      ),
    });
  }

  if (showAttachments) {
    blocks.push({
      id: 'attachments',
      title: attachmentsHeading,
      layout: 'full',
      style: 'plain',
      body: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customAttachments}
        </div>
      ),
    });
  }

  const renderStyledBlock = (block: SpecBlock, forceFull = false) => {
    const colSpan =
      !forceFull && (viewMode === 'two_column' || (viewMode === 'cards' && block.layout === 'half'))
        ? ''
        : viewMode === 'cards' || viewMode === 'two_column'
        ? 'md:col-span-2'
        : '';

    if (block.style === 'collapsed' && viewMode !== 'accordion' && viewMode !== 'tabs') {
      const isOpen = openSections[block.id] ?? false;
      return (
        <div
          key={block.id}
          className={`${colSpan} bg-[#FFFCF6] border border-[#6A000C]/60 rounded-[14px] overflow-hidden`}
        >
          <button
            type="button"
            onClick={() => setOpenSections((prev) => ({ ...prev, [block.id]: !isOpen }))}
            className="w-full p-4 flex items-center justify-between gap-3 text-right cursor-pointer"
          >
            <span className="text-sm sm:text-base font-black text-[#1F0A0C]">{block.title}</span>
            <ChevronDown
              strokeWidth={1.8}
              className={`w-4 h-4 text-[#6A000C] transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
          {isOpen && (
            <div className="px-4 pb-4 pt-3 border-t border-[#6A000C]/25">{block.body}</div>
          )}
        </div>
      );
    }

    const wrapperClass =
      block.style === 'highlight'
        ? 'bg-[#FFFCF6] border border-[#6A000C] border-r-4 border-r-[#FFA800] rounded-[14px] p-4 sm:p-5 space-y-3'
        : block.style === 'plain'
        ? 'pt-2 space-y-3'
        : 'bg-[#FFFCF6] border border-[#6A000C]/60 rounded-[14px] p-4 sm:p-5 space-y-3';

    return (
      <div key={block.id} className={`${colSpan} ${wrapperClass}`}>
        <div className="inline-block">
          <h3 className="text-sm sm:text-base font-black text-[#1F0A0C]">{block.title}</h3>
          <div className="w-full h-[2.5px] bg-[#FFA800] mt-1" aria-hidden="true" />
        </div>
        {block.body}
      </div>
    );
  };

  const resolvedTabId =
    blocks.some((b) => b.id === activeTabId) ? activeTabId : blocks[0]?.id || '';
  const activeTabBlock = blocks.find((b) => b.id === resolvedTabId) || blocks[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (selectedSub) {
                onSelectSub(null);
              } else {
                onBack();
              }
            }}
            className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#6A000C]/65 hover:bg-[#6A000C] hover:text-[#FFFBF5] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer group"
          >
            <ArrowRight
              strokeWidth={1.7}
              className="w-4 h-4 text-[#6A000C] group-hover:text-[#FFA800] transition-colors"
            />
            <span>{`العودة إلى ${deptHeading}`}</span>
          </button>

          {onBackToHub && (
            <button
              type="button"
              onClick={onBackToHub}
              className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#6A000C]/65 hover:bg-[#440007]/8 text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Layers strokeWidth={1.7} className="w-4 h-4 text-[#6A000C]" />
              <span>{config.deptHubTitle || 'أقسام كلية الهندسة'}</span>
            </button>
          )}
        </div>

        {onToggleFavourite && selectedSub && (() => {
          const subFavId = `sub:${department.id}:${selectedSub.id}`;
          const isFav = favourites.includes(subFavId);
          return (
            <button
              type="button"
              onClick={() => onToggleFavourite(subFavId)}
              aria-label={isFav ? 'إزالة التخصص من المفضلة' : 'إضافة التخصص إلى المفضلة'}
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

      {/* بطاقة معلومات التخصص المختار */}
      <div className="bg-[#F9F1E2] border border-[#6A000C] rounded-[16px] p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-4 pb-5 border-b border-[#6A000C]/55">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[14px] bg-[#6A000C] text-white flex items-center justify-center shrink-0">
            <AnimatedDepartmentIcon type={department.icon} className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <span className="text-xs font-bold text-[#6A000C]">{deptHeading}</span>
            <div>
              <div className="inline-block">
                <h2 className="text-[17px] sm:text-2xl font-black text-[#1F0A0C] leading-snug">
                  {target.name}
                </h2>
                <div
                  className="w-full h-[3px] bg-[#FFA800] mt-1.5 section-underline-grow"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {/* شريط التبديل بين طرق العرض عند اختيار "جميع الطرق المتاحة" */}
        {targetDisplay === 'all' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFCF6] p-2.5 rounded-[12px] border border-[#6A000C]/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'cards', label: 'بطاقات' },
                  { id: 'two_column', label: 'عمودين' },
                  { id: 'inline_full', label: 'عرض مباشر' },
                  { id: 'accordion', label: 'أكورديون' },
                  { id: 'tabs', label: 'تبويبات' },
                  { id: 'timeline', label: 'مسار عمودي' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`min-h-[36px] px-3 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
                    viewMode === m.id
                      ? 'bg-[#6A000C] text-[#FFFBF5]'
                      : 'bg-white text-[#1F0A0C] hover:bg-[#6A000C]/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'text', label: 'نصوص' },
                  { id: 'file', label: 'ملفات' },
                  { id: 'link', label: 'روابط' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormatMode(f.id)}
                  className={`min-h-[34px] px-2.5 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
                    formatMode === f.id
                      ? 'bg-[#440007] text-[#FFA800]'
                      : 'bg-white text-[#1F0A0C] border border-[#6A000C]/55'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* محتوى تفاصيل التخصص حسب شكل الطرح المختار */}
        {blocks.length > 0 && (
          <>
            {viewMode === 'accordion' && (
              <div className="space-y-3">
                {blocks.map((block, idx) => {
                  const isOpen = openSections[block.id] ?? idx === 0;
                  return (
                    <div
                      key={block.id}
                      className="bg-[#FFFCF6] border border-[#6A000C]/60 rounded-[13px] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSections((prev) => ({ ...prev, [block.id]: !isOpen }))
                        }
                        className="w-full p-4 flex items-center justify-between gap-3 text-right cursor-pointer"
                      >
                        <span className="text-sm sm:text-base font-black text-[#1F0A0C]">
                          {block.title}
                        </span>
                        <ChevronDown
                          strokeWidth={1.8}
                          className={`w-4 h-4 text-[#6A000C] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-3 border-t border-[#6A000C]/20">
                          {block.body}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === 'tabs' && activeTabBlock && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 border-b border-[#6A000C]/45 pb-3">
                  {blocks.map((block) => {
                    const isCurrent = block.id === activeTabBlock.id;
                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => setActiveTabId(block.id)}
                        className={`min-h-[40px] px-4 rounded-[10px] text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-[#6A000C] text-[#FFFBF5] border border-[#6A000C] shadow-sm'
                            : 'bg-[#FFFCF6] text-[#1F0A0C] border border-[#6A000C]/55 hover:bg-[#F3E6D1]'
                        }`}
                      >
                        {block.title}
                      </button>
                    );
                  })}
                </div>
                <div className="bg-[#FFFCF6] border border-[#6A000C]/60 rounded-[14px] p-5 space-y-3">
                  <div className="inline-block">
                    <h3 className="text-base font-black text-[#1F0A0C]">
                      {activeTabBlock.title}
                    </h3>
                    <div className="w-full h-[2.5px] bg-[#FFA800] mt-1" aria-hidden="true" />
                  </div>
                  {activeTabBlock.body}
                </div>
              </div>
            )}

            {viewMode === 'timeline' && (
              <div className="relative pr-6 space-y-5">
                <div
                  className="absolute right-2 top-2 bottom-2 w-[2px] bg-[#6A000C]/55"
                  aria-hidden="true"
                />
                {blocks.map((block) => (
                  <div key={block.id} className="relative">
                    <span
                      className="absolute -right-[21px] top-4 w-3.5 h-3.5 rounded-full bg-[#6A000C] border-2 border-[#FFA800]"
                      aria-hidden="true"
                    />
                    {renderStyledBlock(block, true)}
                  </div>
                ))}
              </div>
            )}

            {viewMode === 'inline_full' && (
              <div className="space-y-4">
                {blocks.map((block) => renderStyledBlock(block, true))}
              </div>
            )}

            {(viewMode === 'cards' || viewMode === 'two_column') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
                {blocks.map((block) => renderStyledBlock(block, false))}
              </div>
            )}
          </>
        )}

        {/* الأزرار الثلاثة */}
        {showLink && visibleActionLinks.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#6A000C]/55">
            {visibleActionLinks.map((link) => {
              const safeHref = sanitizeExternalUrl(link.href);
              const isPlaceholder = !safeHref;
              return (
                <a
                  key={link.key}
                  href={safeHref || '#'}
                  target={isPlaceholder ? undefined : '_blank'}
                  rel={isPlaceholder ? undefined : 'noopener noreferrer'}
                  onClick={(e) => {
                    if (isPlaceholder) {
                      e.preventDefault();
                    }
                  }}
                  className={
                    link.primary
                      ? 'btn-burgundy min-h-[44px] px-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold'
                      : 'min-h-[44px] px-5 rounded-[10px] border border-[#6A000C]/55 bg-[#FFFCF6] hover:bg-[#440007]/8 text-[#1F0A0C] inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors'
                  }
                >
                  <span className={link.primary ? 'text-[#FFA800]' : 'text-[#6A000C]'}>
                    {link.icon}
                  </span>
                  <span>{link.label}</span>
                  {!isPlaceholder && (
                    <ArrowLeft strokeWidth={1.8} className="w-4 h-4 shrink-0" />
                  )}
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* معاينة صورة الخطة الشجرية / المرفق داخل الصفحة */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.title}
        >
          <div
            className="bg-[#FFFCF6] border-2 border-[#6A000C] rounded-[16px] p-4 max-w-4xl w-full max-h-[90vh] flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#6A000C]/40 pb-2.5">
              <h3 className="text-sm sm:text-base font-black text-[#1F0A0C]">
                {previewImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="إغلاق المعاينة"
                className="w-9 h-9 rounded-[10px] bg-white border border-[#6A000C]/60 hover:bg-[#6A000C] hover:text-[#FFFBF5] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X strokeWidth={2} className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto flex-1 flex items-center justify-center bg-white rounded-[10px] p-2">
              <img
                src={previewImage.src}
                alt={previewImage.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
