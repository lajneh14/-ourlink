import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Calculator, Compass, FileText, Layers, Search, X } from 'lucide-react';
import { Category, DepartmentConfig, Resource } from '../types';
import { sanitizeExternalUrl } from '../utils/sanitizeUrl';
import { db } from '../services/db';

const normalizeArabic = (value: string): string =>
  (value || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

interface SpotlightResult {
  id: string;
  kind: 'dept' | 'category' | 'resource' | 'calc';
  title: string;
  subtitle: string;
  action: () => void;
}

interface SpotlightSearchProps {
  isOpen: boolean;
  onClose: () => void;
  departments: DepartmentConfig[];
  categories: Category[];
  resources: Resource[];
  gpaTitle: string;
  loansTitle: string;
  gpaUrl?: string | null;
  loansUrl?: string | null;
  showGpa: boolean;
  showLoans: boolean;
  placeholder?: string;
  onSelectDepartment: (dept: DepartmentConfig) => void;
  onSelectCategory: (cat: Category) => void;
  onSelectResource: (res: Resource) => void;
  onOpenOfflineGpa: () => void;
}

/**
 * نافذة البحث الفوري Spotlight (Ctrl+K / Cmd+K أو من أيقونة البحث / شريط الهاتف)
 * بتصميم زجاجي نظيف ونتائج فورية عبر التخصصات، الأقسام، الملفات، والحاسبات.
 */
export const SpotlightSearch: React.FC<SpotlightSearchProps> = ({
  isOpen,
  onClose,
  departments,
  categories,
  resources,
  gpaTitle,
  loansTitle,
  gpaUrl,
  loansUrl,
  showGpa,
  showLoans,
  placeholder,
  onSelectDepartment,
  onSelectCategory,
  onSelectResource,
  onOpenOfflineGpa,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onGlobalKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const results = useMemo<SpotlightResult[]>(() => {
    const q = normalizeArabic(query);
    const out: SpotlightResult[] = [];

    const activeDepts = departments.filter((d) => d.isActive !== false);
    const activeCats = categories.filter((c) => c.isActive !== false);
    const activeCatIds = new Set(activeCats.map((c) => c.id));
    const safeGpaUrl = sanitizeExternalUrl(gpaUrl || '');
    const safeLoansUrl = sanitizeExternalUrl(loansUrl || '');

    // الحاسبات
    if (
      showGpa &&
      (!q || normalizeArabic(gpaTitle).includes(q) || normalizeArabic('معدل gpa حاسبة تراكمي فصلي').includes(q))
    ) {
      out.push({
        id: 'calc-gpa',
        kind: 'calc',
        title: gpaTitle,
        subtitle: 'حاسبة أكاديمية',
        action: () => {
          db.trackCalculatorUsage('gpa');
          if ((typeof navigator !== 'undefined' && !navigator.onLine) || !safeGpaUrl) {
            onOpenOfflineGpa();
          } else {
            const a = document.createElement('a');
            a.href = safeGpaUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.click();
          }
          onClose();
        },
      });
    }
    if (
      showLoans &&
      safeLoansUrl &&
      (!q || normalizeArabic(loansTitle).includes(q) || normalizeArabic('قروض منح حاسبة نقاط صندوق').includes(q))
    ) {
      out.push({
        id: 'calc-loans',
        kind: 'calc',
        title: loansTitle,
        subtitle: 'حاسبة أكاديمية',
        action: () => {
          db.trackCalculatorUsage('loans');
          const a = document.createElement('a');
          a.href = safeLoansUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.click();
          onClose();
        },
      });
    }

    // التخصصات الهندسية
    for (const dept of activeDepts) {
      const subNames = (dept.subSpecializations || [])
        .filter((s) => s.isActive !== false)
        .map((s) => s.name)
        .join(' ');
      const haystack = normalizeArabic(`${dept.name} ${dept.description || ''} ${subNames}`);
      if (!q || haystack.includes(q)) {
        const subCount = (dept.subSpecializations || []).filter((s) => s.isActive !== false).length;
        out.push({
          id: `dept-${dept.id}`,
          kind: 'dept',
          title: dept.name,
          subtitle: subCount > 0 ? `قسم هندسي · ${subCount} تخصص` : 'قسم هندسي',
          action: () => {
            onSelectDepartment(dept);
            onClose();
          },
        });
      }
    }

    // الأقسام
    for (const cat of activeCats) {
      const haystack = normalizeArabic(`${cat.name} ${cat.description || ''}`);
      if (!q || haystack.includes(q)) {
        out.push({
          id: `cat-${cat.id}`,
          kind: 'category',
          title: cat.name,
          subtitle: 'قسم ومصدر',
          action: () => {
            onSelectCategory(cat);
            onClose();
          },
        });
      }
    }

    // الموارد والملفات (عند وجود بحث أو أول 4 عند الفراغ)
    const matchedRes = resources.filter((r) => {
      if (r.isAvailable === false || !activeCatIds.has(r.categoryId)) return false;
      if (!q) return true;
      return normalizeArabic(
        `${r.title} ${r.description || ''} ${r.specialization || ''}`
      ).includes(q);
    });
    for (const res of matchedRes.slice(0, q ? 12 : 4)) {
      const parentCat = activeCats.find((c) => c.id === res.categoryId);
      out.push({
        id: `res-${res.id}`,
        kind: 'resource',
        title: res.title,
        subtitle: parentCat ? parentCat.name : 'مورد طلابي',
        action: () => {
          onSelectResource(res);
          onClose();
        },
      });
    }

    return out.slice(0, 18);
  }, [
    categories,
    departments,
    gpaTitle,
    gpaUrl,
    loansTitle,
    loansUrl,
    onClose,
    onOpenOfflineGpa,
    onSelectCategory,
    onSelectDepartment,
    onSelectResource,
    query,
    resources,
    showGpa,
    showLoans,
  ]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!isOpen) return null;

  const renderIcon = (kind: SpotlightResult['kind']) => {
    if (kind === 'dept') return <Compass className="w-4 h-4 text-[#960112]" strokeWidth={1.9} />;
    if (kind === 'calc') return <Calculator className="w-4 h-4 text-[#960112]" strokeWidth={1.9} />;
    if (kind === 'resource') return <FileText className="w-4 h-4 text-[#960112]" strokeWidth={1.9} />;
    return <Layers className="w-4 h-4 text-[#960112]" strokeWidth={1.9} />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="البحث الفوري في البوابة"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#1F0A0C]/65 backdrop-blur-md flex items-start justify-center pt-[10dvh] sm:pt-[14dvh] px-3 sm:px-4 animate-fadeIn"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-[#FCFBF7] border border-[#960112]/40 shadow-[0_28px_80px_-16px_rgba(31,10,12,0.5)] overflow-hidden">
        {/* حقل البحث */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#F1E8D8] bg-[#FFFCF6]">
          <Search className="w-5 h-5 text-[#960112] shrink-0" strokeWidth={2} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[selectedIdx]) {
                e.preventDefault();
                results[selectedIdx].action();
              }
            }}
            placeholder={placeholder || 'ابحث عن تخصص، خطة دراسية، حاسبة، أو ملف...'}
            className="flex-1 h-10 bg-transparent text-sm sm:text-[15px] font-medium text-[#1F0A0C] placeholder:text-[#5C5253]/75 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح النص"
              className="p-1.5 text-[#5C5253] hover:text-[#960112] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg bg-[#F9F1E2] hover:bg-[#F3E6D1] text-[#5E000B] text-xs font-bold cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>

        {/* النتائج الفورية */}
        <div className="max-h-[55dvh] overflow-y-auto p-2.5 sm:p-3 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#5C5253] font-medium">
              لا توجد نتائج مطابقة لـ «{query}»
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={item.action}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-right transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F9F1E2]' : 'hover:bg-[#FFF8ED]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-white border border-[#F1E8D8] flex items-center justify-center shrink-0">
                      {renderIcon(item.kind)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#1F0A0C] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#5C5253] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowLeft
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected ? 'text-[#960112] -translate-x-1' : 'text-[#5C5253]/50'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
