import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ImagePlus,
  Link2,
  Palette,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CustomCategoryIcon } from '../types';
import {
  CATEGORY_ICON_OPTIONS,
  isSafeCustomIconUrl,
  processUploadedCategoryIcon,
  renderCategoryIcon,
  resolveCategoryIconKey,
} from '../utils/categoryIcons';

interface AddCustomIconFormProps {
  onAddIcon: (icon: CustomCategoryIcon) => void;
  onError: (message: string) => void;
  compact?: boolean;
}

const AddCustomIconForm: React.FC<AddCustomIconFormProps> = ({
  onAddIcon,
  onError,
  compact = false,
}) => {
  const [label, setLabel] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [tintable, setTintable] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const processed = await processUploadedCategoryIcon(file);
      const nextIcon: CustomCategoryIcon = {
        id: `ci-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: label.trim() || processed.suggestedLabel,
        dataUrl: processed.dataUrl,
        tintable: processed.tintable,
      };
      onAddIcon(nextIcon);
      setLabel('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر إضافة الأيقونة');
    } finally {
      setUploading(false);
    }
  };

  const handleAddFromUrl = () => {
    const safeUrl = isSafeCustomIconUrl(urlInput);
    if (!safeUrl) {
      onError('يُرجى إدخال رابط صورة صحيح يبدأ بـ https://');
      return;
    }
    const nextIcon: CustomCategoryIcon = {
      id: `ci-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: label.trim() || 'أيقونة مخصصة',
      dataUrl: safeUrl,
      tintable,
    };
    onAddIcon(nextIcon);
    setLabel('');
    setUrlInput('');
  };

  return (
    <div className={`space-y-3 ${compact ? 'p-3 rounded-xl bg-[#F9F1E2] border border-[#6A000C]/25' : ''}`}>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-center">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="اسم الأيقونة (مثال: مختبر، نادي، دليل...)"
          className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300 font-bold"
        />

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,image/svg+xml,image/png,image/webp,image/jpeg"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto px-3.5 py-2 bg-[#6A000C] hover:bg-[#480008] disabled:opacity-60 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#FFA800]" />
            <span>{uploading ? 'جاري المعالجة...' : 'رفع أيقونة (SVG/PNG)'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            dir="ltr"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="أو الصق رابط أيقونة مباشر https://..."
            className="w-full pr-8 pl-3 py-2 bg-white rounded-xl text-xs border border-gray-300 text-left"
          />
        </div>

        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold text-[#3F0007] cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={tintable}
            onChange={(e) => setTintable(e.target.checked)}
            className="w-3.5 h-3.5 accent-[#6A000C] rounded"
          />
          <span>تلوين بالخمري</span>
        </label>

        <button
          type="button"
          onClick={handleAddFromUrl}
          className="px-3.5 py-2 bg-white hover:bg-[#F9F1E2] border border-[#6A000C] text-[#6A000C] rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إضافة بالرابط</span>
        </button>
      </div>
    </div>
  );
};

interface CustomIconsLibraryPanelProps {
  customIcons: CustomCategoryIcon[];
  onSaveCustomIcons: (nextIcons: CustomCategoryIcon[]) => void;
  onError: (message: string) => void;
}

export const CustomIconsLibraryPanel: React.FC<CustomIconsLibraryPanelProps> = ({
  customIcons,
  onSaveCustomIcons,
  onError,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl bg-[#FFFCF6] border border-[#ECDBC0] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full p-4 flex items-center justify-between gap-3 hover:bg-[#F9F1E2]/70 transition-colors cursor-pointer text-right"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ImagePlus className="w-5 h-5 text-[#6A000C] shrink-0" strokeWidth={1.8} />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-[#3F0007]">
              مكتبة الأيقونات المخصصة ({customIcons.length})
            </div>
            <p className="text-[11px] text-gray-600">
              أضف أيقونات جديدة مفرغة الخلفية (SVG أو PNG أو رابط) لاستخدامها في أي خدمة أو قسم.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#6A000C] shrink-0 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-[#ECDBC0] space-y-4 bg-white">
          <AddCustomIconForm
            onAddIcon={(icon) => onSaveCustomIcons([...customIcons, icon])}
            onError={onError}
          />

          {customIcons.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {customIcons.map((icon) => (
                <div
                  key={icon.id}
                  className="p-2.5 rounded-xl border border-[#ECDBC0] bg-[#FFFCF6] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 flex items-center justify-center shrink-0 text-[#6A000C]">
                      {renderCategoryIcon(`custom:${icon.id}`, 'w-6 h-6 text-[#6A000C]', {
                        customIcons,
                      })}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#1F0A0C] truncate">{icon.label}</p>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCustomIcons(
                            customIcons.map((item) =>
                              item.id === icon.id
                                ? { ...item, tintable: item.tintable === false }
                                : item
                            )
                          )
                        }
                        className="text-[10.5px] font-bold text-[#6A000C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Palette className="w-3 h-3" />
                        <span>{icon.tintable === false ? 'بألوانها الأصلية' : 'ملوّنة بالخمري'}</span>
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveCustomIcons(customIcons.filter((item) => item.id !== icon.id))}
                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer shrink-0"
                    title="حذف الأيقونة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 text-center py-2">
              لا توجد أيقونات مخصصة مضافة بعد — يمكنك رفع SVG أو PNG مفرغ الخلفية أو لصق رابط مباشر.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface CategoryIconPickerModalProps {
  categoryName: string;
  categoryId: string;
  currentIconName: string;
  customIcons: CustomCategoryIcon[];
  onSelectIcon: (iconName: string) => void;
  onAddCustomIcon: (icon: CustomCategoryIcon, selectImmediately: boolean) => void;
  onDeleteCustomIcon: (iconId: string) => void;
  onToggleCustomTint: (iconId: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

export const CategoryIconPickerModal: React.FC<CategoryIconPickerModalProps> = ({
  categoryName,
  categoryId,
  currentIconName,
  customIcons,
  onSelectIcon,
  onAddCustomIcon,
  onDeleteCustomIcon,
  onToggleCustomTint,
  onError,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const activeKey = resolveCategoryIconKey(categoryId, currentIconName).toLowerCase();

  const filteredBuiltIn = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATEGORY_ICON_OPTIONS;
    return CATEGORY_ICON_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.key.toLowerCase().includes(q) ||
        opt.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredCustom = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customIcons;
    return customIcons.filter((icon) => icon.label.toLowerCase().includes(q));
  }, [customIcons, query]);

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="bg-[#FFFCF6] border-2 border-[#6A000C] rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[linear-gradient(90deg,#420007_0%,#4E0008_50%,#420007_100%)] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black truncate">
              اختيار أيقونة «{categoryName}»
            </h3>
            <p className="text-[11px] text-[#FFFCF6]/80">
              جميع الأيقونات مفرغة الخلفية باللون الخمري ويمكنك إضافة أيقونة جديدة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[#6A000C]/15 space-y-3 bg-white">
          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن أيقونة (تقويم، خطط، مختبر، جروب...)"
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#FFFCF6] border border-gray-300 text-xs font-bold"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <ImagePlus className="w-4 h-4 text-[#FFA800]" />
              <span>{showAddForm ? 'إخفاء نموذج الإضافة' : 'إضافة أيقونة جديدة'}</span>
            </button>
          </div>

          {showAddForm && (
            <AddCustomIconForm
              compact
              onAddIcon={(icon) => {
                onAddCustomIcon(icon, true);
                setShowAddForm(false);
              }}
              onError={onError}
            />
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {filteredCustom.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#3F0007]">
                <Sparkles className="w-3.5 h-3.5 text-[#FFA800]" />
                <span>أيقوناتك المخصصة ({filteredCustom.length})</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {filteredCustom.map((icon) => {
                  const key = `custom:${icon.id}`;
                  const isSelected = activeKey === key.toLowerCase();
                  return (
                    <div
                      key={icon.id}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition-colors ${
                        isSelected
                          ? 'border-[#6A000C] bg-[#F9F1E2] ring-2 ring-[#6A000C]/25'
                          : 'border-gray-200 bg-white hover:border-[#6A000C]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectIcon(key);
                          onClose();
                        }}
                        className="w-full flex flex-col items-center gap-1.5 cursor-pointer"
                      >
                        <span className="h-9 w-9 flex items-center justify-center text-[#6A000C]">
                          {renderCategoryIcon(key, 'w-7 h-7 text-[#6A000C]', { customIcons })}
                        </span>
                        <span className="text-[11px] font-bold text-[#1F0A0C] text-center leading-tight line-clamp-1">
                          {icon.label}
                        </span>
                      </button>
                      <div className="flex items-center gap-2 pt-1 border-t border-gray-100 w-full justify-center">
                        <button
                          type="button"
                          onClick={() => onToggleCustomTint(icon.id)}
                          className="text-[10px] font-bold text-[#6A000C] hover:underline cursor-pointer"
                          title="تبديل التلوين بالخمري"
                        >
                          {icon.tintable === false ? 'أصلي' : 'خمري'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomIcon(icon.id)}
                          className="text-red-600 hover:text-red-800 cursor-pointer"
                          title="حذف الأيقونة"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="text-xs font-black text-[#3F0007]">
              الأيقونات الجاهزة ({filteredBuiltIn.length})
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {filteredBuiltIn.map((opt) => {
                const isSelected = activeKey === opt.key.toLowerCase();
                const IconComp = opt.Component;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      onSelectIcon(opt.key);
                      onClose();
                    }}
                    className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#6A000C] bg-[#F9F1E2] ring-2 ring-[#6A000C]/25'
                        : 'border-gray-200 bg-white hover:bg-[#F9F1E2]/55 hover:border-[#6A000C]/50'
                    }`}
                  >
                    <IconComp
                      strokeWidth={1.75}
                      className="w-6 h-6 text-[#6A000C] shrink-0"
                      aria-hidden
                    />
                    <span className="text-[10.5px] font-bold text-[#1F0A0C] text-center leading-tight line-clamp-2">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
