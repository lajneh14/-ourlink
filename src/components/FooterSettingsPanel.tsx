import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Link2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { Category, FooterLinkItem, SiteConfig, SocialLink } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import {
  DEFAULT_FOOTER_BROWSE_LINKS,
  isGroupSocialLink,
  renderFooterBrandIcon,
  resolveFooterLogos,
  safeHexColor,
} from './Footer';

interface FooterSettingsPanelProps {
  config: SiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  categories: Category[];
  socialLinks: SocialLink[];
  onSaveConfig: (nextConfig: SiteConfig) => void;
  onOpenSocialTab: () => void;
  showToast: (msg: string) => void;
}

const INTERNAL_TARGETS = [
  { value: '#departments', label: 'البوصلة (الأقسام الهندسية)' },
  { value: 'specializations', label: 'صفحة التخصصات' },
  { value: 'home', label: 'الرئيسية' },
  { value: '#calculators', label: 'قسم الحاسبات الأكاديمية' },
  { value: '#sections', label: 'قسم الأقسام والمصادر' },
  { value: 'gpa', label: 'حاسبة المعدل (الأوفلاين)' },
  { value: 'loans', label: 'حاسبة القروض والمنح' },
  { value: 'favourites', label: 'المفضلة' },
  { value: '#official-links', label: 'قسم الروابط الرسمية' },
];

export const FooterSettingsPanel: React.FC<FooterSettingsPanelProps> = ({
  config,
  setConfig,
  categories,
  socialLinks,
  onSaveConfig,
  onOpenSocialTab,
  showToast,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newTargetMode, setNewTargetMode] = useState<string>('home');
  const [newCustomUrl, setNewCustomUrl] = useState('');

  const links: FooterLinkItem[] = Array.isArray(config.footerBrowseLinks)
    ? config.footerBrowseLinks
    : DEFAULT_FOOTER_BROWSE_LINKS;

  const ensureEditableLinks = (): FooterLinkItem[] =>
    Array.isArray(config.footerBrowseLinks)
      ? [...config.footerBrowseLinks]
      : DEFAULT_FOOTER_BROWSE_LINKS.map((item) => ({ ...item }));

  const updateLinks = (next: FooterLinkItem[]) => {
    setConfig((prev) => ({ ...prev, footerBrowseLinks: next }));
  };

  const handleAddLink = () => {
    const cleanLabel = newLabel.trim();
    const targetValue = newTargetMode === 'custom_url' ? newCustomUrl.trim() : newTargetMode;
    if (!cleanLabel) {
      showToast('يرجى إدخال اسم الرابط أولاً');
      return;
    }
    if (!targetValue) {
      showToast('يرجى إدخال رابط خارجي صحيح أو اختيار وجهة داخلية');
      return;
    }
    const next = ensureEditableLinks();
    next.push({
      id: `flink-${Date.now()}`,
      label: cleanLabel,
      target: targetValue,
      isActive: true,
    });
    updateLinks(next);
    setNewLabel('');
    setNewCustomUrl('');
    showToast('تمت إضافة الرابط — اضغط حفظ التغييرات لاعتماده');
  };

  const handleMoveLink = (idx: number, dir: 'up' | 'down') => {
    const next = ensureEditableLinks();
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    updateLinks(next);
  };

  const handleToggleLink = (idx: number) => {
    const next = ensureEditableLinks();
    next[idx] = { ...next[idx], isActive: next[idx].isActive === false };
    updateLinks(next);
  };

  const handleDeleteLink = (idx: number) => {
    const next = ensureEditableLinks();
    next.splice(idx, 1);
    updateLinks(next);
  };

  const handleEditLink = (idx: number, patch: Partial<FooterLinkItem>) => {
    const next = ensureEditableLinks();
    next[idx] = { ...next[idx], ...patch };
    updateLinks(next);
  };

  const handleUploadLogo = (field: 'footerCommitteeLogoUrl' | 'footerTasharukLogoUrl') => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 450 * 1024) {
      showToast('حجم الصورة كبير؛ يرجى اختيار صورة أقل من 450 كيلوبايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setConfig((prev) => ({
          ...prev,
          footerLogoMode: 'custom',
          [field]: reader.result as string,
        }));
        showToast('تم تحميل الشعار بنجاح — اضغط حفظ لتثبيته');
      }
    };
    reader.readAsDataURL(file);
  };

  const normalizedBg = (config.footerBgColor || '').toUpperCase();
  const isLegacyBg = !normalizedBg || ['#3A0309', '#62000C', '#5C000B'].includes(normalizedBg);
  const bgColor = safeHexColor(isLegacyBg ? '#420007' : config.footerBgColor, '#420007');

  const normalizedNoticeBg = (config.footerNoticeBgColor || '').toUpperCase();
  const isLegacyNotice = !normalizedNoticeBg || ['#2B0207', '#440008'].includes(normalizedNoticeBg);
  const noticeBgColor = safeHexColor(isLegacyNotice ? '#2E0005' : config.footerNoticeBgColor, '#2E0005');
  const accentColor = safeHexColor(config.footerAccentColor, '#FFA800');
  const { mode, showBadge, committeeSrc, tasharukSrc } = resolveFooterLogos(config);
  const currentYear = String(new Date().getFullYear());
  const previewCopyright = ((config.footerCopyrightText || '').trim() || '© {year} لجنة كلية الهندسة - تشارك').replace(
    /\{year\}/g,
    currentYear
  );
  const previewSocials = socialLinks
    .filter((s) => s.isActive !== false && !isGroupSocialLink(s))
    .slice(0, 6);
  const previewExtraCats =
    config.footerShowCategories !== false
      ? [...categories]
          .filter(
            (cat) =>
              cat.isActive !== false &&
              cat.id !== 'specializations' &&
              !cat.name.includes('التخصصات')
          )
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .slice(0, config.footerCategoriesLimit ?? 50)
          .map((cat) => ({ id: `cat-${cat.id}`, label: cat.name }))
      : [];
  const previewLinks = [
    ...links.filter((l) => l.isActive !== false).map((l) => ({ id: l.id, label: l.label })),
    ...previewExtraCats,
  ].slice(0, 12);
  const socialStyle = config.footerSocialStyle || 'circle';

  return (
    <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h2 className="text-xl font-black text-[#3F0007]">التحكم الكامل بتذييل الموقع (الفوتر)</h2>
          <p className="text-xs text-gray-600 mt-1">
            تحكم كامل للسوبر أدمن والأدمن المخفي في الشعارات، الألوان، عناوين وروابط البوابة، أيقونات «تابعنا»، حقوق النشر، النطاق، وشريط التنويه.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSaveConfig(config)}
          className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-black rounded-xl text-xs shadow-lg flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#FFA800]" />
          <span>حفظ وتعميم إعدادات الفوتر</span>
        </button>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl overflow-hidden border-2 border-[#F6EBDA] shadow-sm">
        <div className="bg-[#FFFCF6] px-4 py-2 text-[11px] font-black text-[#3F0007] border-b border-[#F6EBDA]">
          معاينة مباشرة للفوتر قبل الحفظ
        </div>
        <div className="p-6 text-[#FCFBF7]" style={{ backgroundColor: bgColor }}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-right">
              {(config.footerShowCommitteeLogo !== false || config.footerShowTasharukLogo !== false) && (
                <div className="flex items-center gap-3 mb-3">
                  {config.footerShowCommitteeLogo !== false && (
                    <div
                      className={`flex items-center justify-center ${
                        showBadge ? 'w-14 h-14 rounded-2xl bg-[#FCFBF7] p-1.5' : 'h-14 p-1 overflow-visible'
                      }`}
                    >
                      <img
                        src={committeeSrc}
                        alt=""
                        className={`w-full h-full object-contain ${
                          !showBadge && mode !== 'white' ? 'logo-white-outline' : ''
                        }`}
                      />
                    </div>
                  )}
                  {config.footerShowCommitteeLogo !== false && config.footerShowTasharukLogo !== false && (
                    <span className="h-9 w-px bg-white/15" />
                  )}
                  {config.footerShowTasharukLogo !== false && (
                    <div
                      className={`flex items-center justify-center ${
                        showBadge ? 'w-14 h-14 rounded-2xl bg-[#FCFBF7] p-1.5' : 'h-14 p-1 overflow-visible'
                      }`}
                    >
                      <img
                        src={tasharukSrc}
                        alt=""
                        className={`w-full h-full object-contain ${
                          !showBadge ? 'logo-white-outline' : ''
                        }`}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {config.footerShowBrowse !== false && (
              <div className="md:col-span-5">
                <div className="text-xs font-black text-[#FFFCF6] mb-2.5 text-center md:text-right">
                  {(() => {
                    const t = (config.footerBrowseTitle || '').trim();
                    return !t || t === 'تصفّح' || t === 'تصفح' || t === 'روابط البوابة' ? 'في موقعنا' : t;
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] text-[#FCFBF7]/75 justify-items-center md:justify-items-start">
                  {previewLinks.map((item) => (
                    <span key={item.id} className="truncate max-w-full">
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {config.footerShowSocials !== false && (
              <div className="md:col-span-3">
                <div className="text-xs font-black text-[#FFFCF6] mb-2.5 text-center md:text-right">
                  {(config.footerSocialTitle || '').trim() || 'تابعنا'}
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                  {previewSocials.map((s) => (
                    <span
                      key={s.id}
                      className={`w-9 h-9 flex items-center justify-center border border-white/20 text-[#FCFBF7]/90 ${
                        socialStyle === 'rounded'
                          ? 'rounded-xl bg-white/[0.04]'
                          : socialStyle === 'solid'
                          ? 'rounded-full border-transparent bg-white/15'
                          : 'rounded-full bg-white/[0.04]'
                      }`}
                    >
                      {renderFooterBrandIcon(s.icon, s.title)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {(config.footerShowCopyright !== false || config.footerShowDomain !== false) && (
            <div className="border-t border-white/15 mt-6 pt-3.5 flex items-center justify-between text-[11px] text-[#FCFBF7]/75">
              <span>{config.footerShowCopyright !== false ? previewCopyright : ''}</span>
              <span dir="ltr" className="font-mono">
                {config.footerShowDomain !== false ? (config.footerDomainText?.trim() || 'lajneheng.com') : ''}
              </span>
            </div>
          )}
        </div>
        {config.showAnnouncement !== false && (
          <div className="px-4 py-2 text-[11px] text-[#FFFCF6]/80 text-center md:text-right" style={{ backgroundColor: noticeBgColor }}>
            {config.announcementText || PORTAL_CONFIG.announcementText}
          </div>
        )}
      </div>

      {/* 1. Colors */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#FFA800]" />
            <span>ألوان الفوتر</span>
          </h3>
          <button
            type="button"
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                footerBgColor: '#420007',
                footerNoticeBgColor: '#2E0005',
                footerAccentColor: '#FFA800',
              }))
            }
            className="text-[11px] font-bold text-[#6A000C] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الألوان الافتراضية</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#3F0007]">خلفية الفوتر</div>
              <div className="text-[10px] font-mono text-gray-500">{bgColor}</div>
            </div>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerBgColor: e.target.value }))}
              className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
            />
          </label>

          <label className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#3F0007]">خلفية شريط التنويه</div>
              <div className="text-[10px] font-mono text-gray-500">{noticeBgColor}</div>
            </div>
            <input
              type="color"
              value={noticeBgColor}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerNoticeBgColor: e.target.value }))}
              className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
            />
          </label>

          <label className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#3F0007]">لون التمييز عند التمرير</div>
              <div className="text-[10px] font-mono text-gray-500">{accentColor}</div>
            </div>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerAccentColor: e.target.value }))}
              className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* 2. Logos & Brand Identity */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#FFA800]" />
          <span>الشعارات ونص الهوية</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.footerShowCommitteeLogo !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerShowCommitteeLogo: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إظهار شعار اللجنة</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.footerShowTasharukLogo !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerShowTasharukLogo: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إظهار شعار تشارك</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={showBadge}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerLogoBadge: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>خلفية بيضاء أنيقة خلف الشعار</span>
          </label>

          <select
            value={config.footerLogoMode || 'colored_full'}
            onChange={(e) => {
              const mode = e.target.value as SiteConfig['footerLogoMode'];
              setConfig((prev) => ({
                ...prev,
                footerLogoMode: mode,
                footerLogoBadge: false,
              }));
            }}
            className="bg-white p-3 rounded-xl border border-gray-200 text-xs font-bold text-[#3F0007]"
          >
            <option value="colored_full">الشعاران الطبيعيان الأصليان (الافتراضي)</option>
            <option value="colored_icon">ملون بدون كتابة</option>
            <option value="white">شعار اللجنة الأبيض</option>
            <option value="custom">روابط/صور مخصصة</option>
          </select>
        </div>

        {(config.footerLogoMode === 'custom' || config.footerCommitteeLogoUrl || config.footerTasharukLogoUrl) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-2">
              <label className="block text-xs font-bold text-[#3F0007]">شعار اللجنة المخصص (رابط أو رفع)</label>
              <input
                type="text"
                dir="ltr"
                value={config.footerCommitteeLogoUrl || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, footerLogoMode: 'custom', footerCommitteeLogoUrl: e.target.value }))
                }
                placeholder="/assets/committee-icon.png"
                className="w-full px-3 py-2 bg-gray-50 rounded-lg text-xs border border-gray-300 font-mono text-left"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3F0007] text-[#FFA800] rounded-lg text-[11px] font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>رفع صورة من الجهاز</span>
                <input type="file" accept="image/*" onChange={handleUploadLogo('footerCommitteeLogoUrl')} className="hidden" />
              </label>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-2">
              <label className="block text-xs font-bold text-[#3F0007]">شعار تشارك المخصص (رابط أو رفع)</label>
              <input
                type="text"
                dir="ltr"
                value={config.footerTasharukLogoUrl || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, footerLogoMode: 'custom', footerTasharukLogoUrl: e.target.value }))
                }
                placeholder="/assets/tasharuk-icon.png"
                className="w-full px-3 py-2 bg-gray-50 rounded-lg text-xs border border-gray-300 font-mono text-left"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3F0007] text-[#FFA800] rounded-lg text-[11px] font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>رفع صورة من الجهاز</span>
                <input type="file" accept="image/*" onChange={handleUploadLogo('footerTasharukLogoUrl')} className="hidden" />
              </label>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#3F0007] mb-1">اسم/وصف الهوية أسفل الشعار</label>
            <input
              type="text"
              value={config.footerNote || ''}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerNote: e.target.value }))}
              placeholder="لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك"
              className="w-full px-3.5 py-2.5 bg-white rounded-xl text-xs font-bold border border-gray-300"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3F0007] mb-1">سطر تعريفي إضافي (اختياري)</label>
            <input
              type="text"
              value={config.footerText || ''}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerText: e.target.value }))}
              placeholder="اتركه فارغاً لإخفائه"
              className="w-full px-3.5 py-2.5 bg-white rounded-xl text-xs border border-gray-300"
            />
          </div>
        </div>
      </div>

      {/* 3. Browse Links Full CRUD */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#FFA800]" />
            <span>قسم «في موقعنا» والروابط</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              setConfig((prev) => ({
                ...prev,
                footerBrowseLinks: DEFAULT_FOOTER_BROWSE_LINKS.map((item) => ({ ...item })),
              }));
              showToast('تمت استعادة الروابط الافتراضية');
            }}
            className="text-[11px] font-bold text-[#6A000C] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الروابط الافتراضية</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.footerShowBrowse !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerShowBrowse: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إظهار عمود «في موقعنا»</span>
          </label>

          <input
            type="text"
            value={
              !config.footerBrowseTitle ||
              config.footerBrowseTitle === 'تصفّح' ||
              config.footerBrowseTitle === 'تصفح' ||
              config.footerBrowseTitle === 'روابط البوابة'
                ? 'في موقعنا'
                : config.footerBrowseTitle
            }
            onChange={(e) => setConfig((prev) => ({ ...prev, footerBrowseTitle: e.target.value }))}
            placeholder="عنوان العمود (مثال: في موقعنا)"
            className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-[#3F0007]"
          />

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.footerShowCategories !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerShowCategories: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إضافة أقسام الموقع تلقائياً</span>
          </label>

          <label className="bg-white px-3.5 py-2 rounded-xl border border-gray-200 flex items-center justify-between gap-2 text-xs font-bold text-[#3F0007]">
            <span>الحد الأقصى للأقسام</span>
            <input
              type="number"
              min={0}
              max={50}
              value={config.footerCategoriesLimit ?? 50}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  footerCategoriesLimit: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                }))
              }
              className="w-16 px-2 py-1 bg-gray-50 border border-gray-300 rounded-lg text-center font-mono"
            />
          </label>
        </div>

        {/* Editable Links List */}
        <div className="space-y-2.5">
          {links.map((item, idx) => {
            const isHidden = item.isActive === false;
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border flex flex-col md:flex-row md:items-center gap-2.5 ${
                  isHidden ? 'bg-gray-100 border-gray-200 opacity-70' : 'bg-white border-gray-200'
                }`}
              >
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => handleEditLink(idx, { label: e.target.value })}
                  placeholder="اسم الرابط"
                  className="md:w-44 px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={item.target}
                  onChange={(e) => handleEditLink(idx, { target: e.target.value })}
                  placeholder="home أو https://..."
                  className="flex-1 px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-left"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveLink(idx, 'up')}
                    disabled={idx === 0}
                    className="p-2 bg-gray-100 hover:bg-gray-200 disabled:opacity-40 rounded-lg cursor-pointer"
                    title="تحريك لأعلى"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveLink(idx, 'down')}
                    disabled={idx === links.length - 1}
                    className="p-2 bg-gray-100 hover:bg-gray-200 disabled:opacity-40 rounded-lg cursor-pointer"
                    title="تحريك لأسفل"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleLink(idx)}
                    className={`p-2 rounded-lg cursor-pointer ${
                      isHidden ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                    }`}
                    title={isHidden ? 'إظهار' : 'إخفاء'}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLink(idx)}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Footer Link */}
        <div className="bg-white p-4 rounded-xl border border-dashed border-[#ECDBC0] grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-gray-600 mb-1">اسم الرابط الجديد</label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="مثال: دليل الطالب"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-gray-600 mb-1">الوجهة</label>
            <select
              value={newTargetMode}
              onChange={(e) => setNewTargetMode(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-bold"
            >
              {INTERNAL_TARGETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
              {categories.filter((c) => c.isActive !== false).map((cat) => (
                <option key={`cat:${cat.id}`} value={`cat:${cat.id}`}>
                  قسم: {cat.name}
                </option>
              ))}
              <option value="custom_url">رابط خارجي (https://...)</option>
            </select>
          </div>
          {newTargetMode === 'custom_url' ? (
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-gray-600 mb-1">الرابط الخارجي</label>
              <input
                type="text"
                dir="ltr"
                value={newCustomUrl}
                onChange={(e) => setNewCustomUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-left"
              />
            </div>
          ) : (
            <div className="md:col-span-3 hidden md:block" />
          )}
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAddLink}
              className="w-full py-2 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-lg text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة رابط</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Follow Us Section */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#FFA800]" />
            <span>قسم «تابعنا» والأيقونات الاجتماعية</span>
          </h3>
          <button
            type="button"
            onClick={onOpenSocialTab}
            className="px-3.5 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-[11px] font-bold cursor-pointer"
          >
            إضافة وتعديل روابط تابعنا
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.footerShowSocials !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerShowSocials: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إظهار عمود تابعنا</span>
          </label>

          <input
            type="text"
            value={config.footerSocialTitle ?? 'تابعنا'}
            onChange={(e) => setConfig((prev) => ({ ...prev, footerSocialTitle: e.target.value }))}
            placeholder="عنوان العمود (مثال: تابعنا)"
            className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-[#3F0007]"
          />

          <select
            value={config.footerSocialStyle || 'circle'}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, footerSocialStyle: e.target.value as SiteConfig['footerSocialStyle'] }))
            }
            className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-[#3F0007]"
          >
            <option value="circle">أيقونات دائرية مفرغة</option>
            <option value="rounded">أيقونات مربعة ناعمة</option>
            <option value="solid">أيقونات دائرية معبأة</option>
          </select>
        </div>
      </div>

      {/* 5. Bottom Bar & Notice */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <h3 className="text-sm font-black text-[#3F0007]">شريط الحقوق والنطاق والتنويه السفلي</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
              <input
                type="checkbox"
                checked={config.footerShowCopyright !== false}
                onChange={(e) => setConfig((prev) => ({ ...prev, footerShowCopyright: e.target.checked }))}
                className="w-4 h-4 accent-[#6A000C]"
              />
              <span>إظهار نص حقوق النشر</span>
            </label>
            <input
              type="text"
              value={config.footerCopyrightText ?? '© {year} لجنة كلية الهندسة - تشارك'}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerCopyrightText: e.target.value }))}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs"
            />
            <p className="text-[10px] text-gray-500">يمكنك استخدام {'{year}'} لإدراج السنة الحالية تلقائياً.</p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
              <input
                type="checkbox"
                checked={config.footerShowDomain !== false}
                onChange={(e) => setConfig((prev) => ({ ...prev, footerShowDomain: e.target.checked }))}
                className="w-4 h-4 accent-[#6A000C]"
              />
              <span>إظهار اسم النطاق (الدومين)</span>
            </label>
            <input
              type="text"
              dir="ltr"
              value={config.footerDomainText || ''}
              onChange={(e) => setConfig((prev) => ({ ...prev, footerDomainText: e.target.value }))}
              placeholder="lajneheng.com"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-left"
            />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-gray-200 space-y-2">
          <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
            <input
              type="checkbox"
              checked={config.showAnnouncement !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, showAnnouncement: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>إظهار شريط التنويه في أسفل الفوتر</span>
          </label>
          <input
            type="text"
            value={config.announcementText || ''}
            onChange={(e) => setConfig((prev) => ({ ...prev, announcementText: e.target.value }))}
            placeholder={PORTAL_CONFIG.announcementText}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* 6. Cinematic Motion & Experience Controls */}
      <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
        <div>
          <h3 className="text-sm font-black text-[#3F0007]">التجربة البصرية والحركة الاحترافية</h3>
          <p className="text-[11px] text-gray-600 mt-0.5">
            تتحكم هذه الخيارات في المؤثرات السريعة الخفيفة (60fps) المناسبة للهاتف واللابتوب، وتُطبَّق فور الحفظ.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.fxEnableIntro !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, fxEnableIntro: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>شاشة البداية الهندسية السريعة</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.fxEnableBlueprintHero !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, fxEnableBlueprintHero: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>خلفية المخطط الهندسي التفاعلي</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.fxEnableMobileDock !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, fxEnableMobileDock: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>شريط الوصول السريع السفلي للهاتف</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.fxEnableSpotlight !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, fxEnableSpotlight: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>البحث الفوري Spotlight</span>
          </label>

          <label className="flex items-center gap-2.5 bg-white p-3 rounded-xl border border-gray-200 cursor-pointer text-xs font-bold text-[#3F0007]">
            <input
              type="checkbox"
              checked={config.fxEnableTiltCards !== false}
              onChange={(e) => setConfig((prev) => ({ ...prev, fxEnableTiltCards: e.target.checked }))}
              className="w-4 h-4 accent-[#6A000C]"
            />
            <span>العمق واللمعة الذهبية على البطاقات</span>
          </label>
        </div>
      </div>

      {/* Bottom Save */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSaveConfig(config)}
          className="px-7 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-black rounded-xl text-sm shadow-lg flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#FFA800]" />
          <span>حفظ جميع الإعدادات</span>
        </button>
      </div>
    </div>
  );
};
