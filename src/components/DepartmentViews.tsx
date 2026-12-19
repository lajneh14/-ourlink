import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  Layers,
  Users,
} from 'lucide-react';
import {
  ContentFormatMode,
  DepartmentConfig,
  Resource,
  SiteConfig,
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
}

/**
 * صفحة "تخصصات كلية الهندسة" تعرض الأقسام الثمانية.
 */
export const SpecializationsHubView: React.FC<SpecializationsHubViewProps> = ({
  config,
  departments,
  categoryResources,
  onBackHome,
  onSelectDepartment,
  onSelectResource,
}) => {
  const visibleDepartments = departments.filter((d) => d.isActive !== false);
  const title = config.deptHubTitle || 'تخصصات كلية الهندسة';
  const subtitle =
    config.deptHubSubtitle ||
    'اختر القسم الهندسي للاطلاع على التخصصات التابعة له أو الدخول مباشرة إلى التعريف بالتخصص.';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#8F0012]/30 hover:bg-[#8F0012] hover:text-[#FFF8EE] text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer group"
        >
          <ArrowRight
            strokeWidth={1.8}
            className="w-4 h-4 text-[#8F0012] group-hover:text-[#E8A800] transition-colors"
          />
          <span>العودة للرئيسية</span>
        </button>

        <div className="text-xs sm:text-sm font-bold text-[#6B0010]/75 flex items-center gap-1.5">
          <span>الرئيسية</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#8F0012] font-black">{title}</span>
        </div>
      </div>

      <div className="space-y-2 pb-5 border-b border-[#8F0012]/25">
        <div className="inline-block">
          <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">{title}</h2>
          <div
            className="w-full h-[3px] bg-[#E8A800] mt-1.5 section-underline-grow"
            aria-hidden="true"
          />
        </div>
        <p className="text-xs sm:text-sm text-[#6B0010]/80 max-w-3xl leading-relaxed pt-1">
          {subtitle}
        </p>
      </div>

      {visibleDepartments.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
          {visibleDepartments.map((dept) => {
            const activeSubs = (dept.subSpecializations || []).filter(
              (s) => s.isActive !== false
            );
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => onSelectDepartment(dept)}
                className="portal-card w-full h-full min-h-[156px] p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[10px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
                      <AnimatedDepartmentIcon type={dept.icon} className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-black text-[#6B0010] group-hover:text-[#8F0012] transition-colors leading-snug">
                      {dept.name}
                    </h3>
                  </div>
                  <p className="text-xs text-[#6B0010]/75 line-clamp-2 leading-relaxed">
                    {dept.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-2.5 border-t border-[#8F0012] text-[#6B0010]/80 font-bold">
                  <span>
                    {activeSubs.length > 0
                      ? `${activeSubs.length} تخصصات تابعة`
                      : 'التعريف بالتخصص'}
                  </span>
                  <ArrowLeft
                    strokeWidth={1.8}
                    className="w-4 h-4 text-[#8F0012] transition-transform duration-150 group-hover:-translate-x-1"
                  />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="portal-card p-8 text-center text-sm font-bold text-[#6B0010]/75">
          لا توجد أقسام هندسية مفعّلة حالياً.
        </div>
      )}

      {categoryResources.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-[#6B0010]/15">
          <div className="inline-block">
            <h3 className="text-lg font-black text-[#6B0010]">ملفات وأدلة القسم</h3>
            <div className="w-full h-[3px] bg-[#E8A800] mt-1.5" aria-hidden="true" />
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
                  <span className="text-[11px] font-bold text-[#8F0012]">
                    {getResourceTypeLabel(res.type)}
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#6B0010] mt-1">
                    {res.title}
                  </h4>
                  <p className="text-xs text-[#6B0010]/75 line-clamp-2 mt-1 leading-relaxed">
                    {res.description}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#8F0012] inline-flex items-center gap-1 pt-2 border-t border-[#8F0012]">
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
}

/**
 * صفحة القسم الهندسي:
 * - إذا كان للقسم تخصصات فرعية تابعة ولم يُختر تخصص فرعي بعد: يعرض التخصصات التابعة للقسم.
 * - إذا لم يكن للقسم تخصصات فرعية أو تم اختيار تخصص فرعي: يعرض صفحة التعريف بالتخصص مباشرة،
 *   مع دعم كامل لطريقة عرض المعلومات (بطاقات / عرض مباشر / أكورديون / جميع الطرق) + مرفقات وملفات ونصوص وروابط.
 */
export const DepartmentDetailView: React.FC<DepartmentDetailViewProps> = ({
  config,
  department,
  selectedSub,
  onSelectSub,
  onBack,
  onBackToHub,
}) => {
  const activeSubs = (department.subSpecializations || []).filter(
    (s) => s.isActive !== false
  );

  const studiesHeading = config.deptStudiesHeading || 'ماذا ستدرس';
  const careersHeading = config.deptCareersHeading || 'مجالات العمل';
  const studyPlanLabel = config.deptStudyPlanLabel || 'الخطة الدراسية';
  const resourcesLabel = config.deptResourcesLabel || 'المصادر والمذكرات';
  const groupLabel = config.deptGroupLabel || 'جروب التخصص';

  const target = selectedSub ?? department;
  const targetDisplay = target.displayMode || 'cards';
  const targetFormat: ContentFormatMode = target.contentFormat || 'all';

  const [viewMode, setViewMode] = useState<'cards' | 'inline_full' | 'accordion'>(
    targetDisplay === 'all' ? 'cards' : targetDisplay
  );
  const [formatMode, setFormatMode] = useState<ContentFormatMode>(targetFormat);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    studies: true,
    careers: false,
    notes: true,
    attachments: true,
  });

  useEffect(() => {
    setViewMode(targetDisplay === 'all' ? 'cards' : targetDisplay);
    setFormatMode(targetFormat);
  }, [department.id, selectedSub?.id, targetDisplay, targetFormat]);

  // إذا كان هناك تخصصات تابعة للقسم ولم يتم اختيار تخصص فرعي بعد
  if (activeSubs.length > 0 && !selectedSub) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#8F0012]/30 hover:bg-[#8F0012] hover:text-[#FFF8EE] text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer group"
          >
            <ArrowRight
              strokeWidth={1.7}
              className="w-4 h-4 text-[#8F0012] group-hover:text-[#E8A800] transition-colors"
            />
            <span>العودة</span>
          </button>

          {onBackToHub && (
            <button
              type="button"
              onClick={onBackToHub}
              className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#8F0012]/30 hover:bg-[#6B0010]/8 text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Layers strokeWidth={1.7} className="w-4 h-4 text-[#8F0012]" />
              <span>جميع الأقسام الثمانية</span>
            </button>
          )}
        </div>

        <div className="space-y-2 pb-5 border-b border-[#8F0012]/25">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-[12px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
              <AnimatedDepartmentIcon type={department.icon} className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-block">
                <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                  {department.name}
                </h2>
                <div
                  className="w-full h-[3px] bg-[#E8A800] mt-1.5 section-underline-grow"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-[#6B0010]/80 max-w-3xl leading-relaxed pt-1">
            {department.description}
          </p>
        </div>

        <div className="space-y-3">
          <div className="inline-block">
            <h3 className="text-lg sm:text-xl font-black text-[#6B0010]">
              التخصصات التابعة للقسم
            </h3>
            <div className="w-full h-[3px] bg-[#E8A800] mt-1.5" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
            {activeSubs.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  onSelectSub(sub);
                }}
                className="portal-card w-full h-full min-h-[144px] p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-2">
                  <h4 className="text-base font-black text-[#6B0010] group-hover:text-[#8F0012] transition-colors">
                    {sub.name}
                  </h4>
                  <p className="text-xs sm:text-[13px] text-[#6B0010]/75 line-clamp-2 leading-relaxed">
                    {sub.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-2.5 border-t border-[#8F0012] text-[#8F0012] font-bold">
                  <span>التعريف بالتخصص</span>
                  <ArrowLeft
                    strokeWidth={1.8}
                    className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1"
                  />
                </div>
              </button>
            ))}
          </div>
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
          className="bg-[#FFF8EE] p-4 rounded-[12px] border border-[#E6D9C6] space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold text-[#8F0012] shrink-0">
                {getResourceTypeLabel(att.kind)}
              </span>
              <span aria-hidden="true" className="text-[#664D4F]/50">
                ·
              </span>
              <span className="text-xs sm:text-sm font-black text-[#6B0010] truncate">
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
                  className="min-h-[36px] px-3 rounded-[8px] border border-[#8F0012]/30 bg-white hover:bg-[#F4E9D8] text-xs font-bold text-[#6B0010] inline-flex items-center gap-1 transition-colors"
                >
                  <ExternalLink strokeWidth={1.6} className="w-3.5 h-3.5 text-[#8F0012]" />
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
              className="w-full max-h-60 object-contain rounded-[8px] bg-white p-1 border border-[#E6D9C6]"
            />
          )}

          {attText && (
            <div className="text-xs sm:text-sm text-[#6B0010]/85 whitespace-pre-wrap leading-relaxed">
              {attText}
            </div>
          )}
        </div>
      );
    })
    .filter(Boolean);

  return (
    <div className="space-y-6">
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
          className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#8F0012]/30 hover:bg-[#8F0012] hover:text-[#FFF8EE] text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer group"
        >
          <ArrowRight
            strokeWidth={1.7}
            className="w-4 h-4 text-[#8F0012] group-hover:text-[#E8A800] transition-colors"
          />
          <span>{selectedSub ? `العودة إلى ${department.name}` : 'العودة'}</span>
        </button>

        {onBackToHub && (
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#8F0012]/30 hover:bg-[#6B0010]/8 text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Layers strokeWidth={1.7} className="w-4 h-4 text-[#8F0012]" />
            <span>جميع الأقسام الثمانية</span>
          </button>
        )}
      </div>

      {/* بطاقة التعريف بالتخصص */}
      <div className="bg-white border-[1.5px] border-[#8F0012] rounded-[16px] p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-4 pb-5 border-b border-[#8F0012]/20">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[14px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
            <AnimatedDepartmentIcon type={department.icon} className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <div className="space-y-2 min-w-0">
            {selectedSub && (
              <span className="text-xs font-bold text-[#8F0012]">
                {department.name}
              </span>
            )}
            <div>
              <div className="inline-block">
                <h2 className="text-xl sm:text-2xl font-black text-[#6B0010] leading-snug">
                  {target.name}
                </h2>
                <div
                  className="w-full h-[3px] bg-[#E8A800] mt-1.5 section-underline-grow"
                  aria-hidden="true"
                />
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#6B0010]/85 leading-relaxed max-w-3xl">
              {target.description}
            </p>
          </div>
        </div>

        {/* شريط التبديل بين طرق العرض عند اختيار "جميع الطرق المتاحة" */}
        {targetDisplay === 'all' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFF8EE] p-2.5 rounded-[12px] border border-[#8F0012]/25">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'cards', label: 'بطاقات' },
                  { id: 'inline_full', label: 'عرض مباشر شامل' },
                  { id: 'accordion', label: 'أكورديون' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`min-h-[36px] px-3 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
                    viewMode === m.id
                      ? 'bg-[#8F0012] text-[#FFF8EE]'
                      : 'bg-white text-[#6B0010] hover:bg-[#8F0012]/10'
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
                      ? 'bg-[#6B0010] text-[#E8A800]'
                      : 'bg-white text-[#6B0010] border border-[#8F0012]/20'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* محتوى ماذا ستدرس + مجالات العمل + الملاحظات حسب طريقة العرض */}
        {showText && viewMode === 'accordion' ? (
          <div className="space-y-3">
            {[
              { id: 'studies', heading: studiesHeading, items: target.studies || [] },
              { id: 'careers', heading: careersHeading, items: target.careers || [] },
            ].map((sec) => {
              const isOpen = Boolean(openSections[sec.id]);
              return (
                <div
                  key={sec.id}
                  className="bg-[#FFF8EE] border border-[#8F0012]/25 rounded-[13px] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                    }
                    className="w-full p-4 flex items-center justify-between gap-3 text-right cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-black text-[#6B0010]">
                      {sec.heading}
                    </span>
                    <ChevronDown
                      strokeWidth={1.8}
                      className={`w-4 h-4 text-[#8F0012] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <ul className="px-4 pb-4 space-y-2 text-xs sm:text-sm text-[#6B0010]/85 leading-relaxed border-t border-[#8F0012]/15 pt-3">
                      {sec.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className="w-2 h-2 rounded-full bg-[#8F0012] mt-2 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          showText && (
            <div
              className={
                viewMode === 'inline_full'
                  ? 'space-y-4'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-6'
              }
            >
              <div className="bg-[#FFF8EE] border border-[#6B0010]/12 rounded-[14px] p-4 sm:p-5 space-y-3">
                <div className="inline-block">
                  <h3 className="text-sm sm:text-base font-black text-[#6B0010]">
                    {studiesHeading}
                  </h3>
                  <div className="w-full h-[2.5px] bg-[#E8A800] mt-1" aria-hidden="true" />
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#6B0010]/85 leading-relaxed">
                  {(target.studies || []).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="w-2 h-2 rounded-full bg-[#8F0012] mt-2 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#FFF8EE] border border-[#6B0010]/12 rounded-[14px] p-4 sm:p-5 space-y-3">
                <div className="inline-block">
                  <h3 className="text-sm sm:text-base font-black text-[#6B0010]">
                    {careersHeading}
                  </h3>
                  <div className="w-full h-[2.5px] bg-[#E8A800] mt-1" aria-hidden="true" />
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#6B0010]/85 leading-relaxed">
                  {(target.careers || []).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="w-2 h-2 rounded-full bg-[#E8A800] mt-2 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )
        )}

        {/* نص وملاحظات إضافية مرفقة للتخصص */}
        {showText && target.extraNotes && target.extraNotes.trim() !== '' && (
          <div className="bg-[#FFF8EE] border border-[#8F0012]/25 rounded-[14px] p-4 sm:p-5 space-y-2">
            <h3 className="text-sm font-black text-[#6B0010]">تفاصيل وملاحظات إضافية</h3>
            <div className="text-xs sm:text-sm text-[#6B0010]/90 whitespace-pre-wrap leading-relaxed">
              {target.extraNotes}
            </div>
          </div>
        )}

        {/* ملفات وروابط ونصوص مخصصة للتخصص */}
        {customAttachments.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="inline-block">
              <h3 className="text-sm sm:text-base font-black text-[#6B0010]">
                ملفات ومرفقات وروابط التخصص
              </h3>
              <div className="w-full h-[2.5px] bg-[#E8A800] mt-1" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {customAttachments}
            </div>
          </div>
        )}

        {/* الأزرار الثلاثة */}
        {showLink && (
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#6B0010]/12">
            {actionLinks.map((link) => {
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
                      : 'min-h-[44px] px-5 rounded-[10px] border border-[#6B0010]/20 bg-[#FFF8EE] hover:bg-[#6B0010]/8 text-[#6B0010] inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors'
                  }
                >
                  <span className={link.primary ? 'text-[#E8A800]' : 'text-[#8F0012]'}>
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
    </div>
  );
};
