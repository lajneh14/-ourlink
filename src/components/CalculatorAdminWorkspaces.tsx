import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Calculator,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_CALCULATOR_CONFIG,
  QuestionStepKey,
} from '../data/defaultConfig';
import { LOANS_GRANTS_DATA } from '../data/loansGrantsData';
import {
  GpaCalculatorAdminConfig,
  LoansCalculatorAdminConfig,
  SiteConfig,
} from '../types';

export type AdminWorkspaceTarget = 'picker' | 'portal' | 'loans' | 'gpa';

interface WorkspacePickerProps {
  config: SiteConfig;
  onSelect: (workspace: 'portal' | 'loans' | 'gpa') => void;
}

export const AdminWorkspacePicker: React.FC<WorkspacePickerProps> = ({
  config,
  onSelect,
}) => {
  const portalMaint = Boolean(config.maintenanceMode);
  const loansMaint = Boolean(config.loansCalculatorPage?.maintenanceMode);
  const gpaMaint = Boolean(config.gpaCalculatorPage?.maintenanceMode);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-[#FFFCF6] border-2 border-[#ECDBC0] rounded-3xl p-6 text-center shadow-sm">
        <h2 className="text-xl md:text-2xl font-black text-[#3F0007]">
          اختر القسم الذي تريد إدارته الآن
        </h2>
        <p className="text-xs md:text-sm text-[#593A3D] mt-1.5 font-medium">
          يمكنك التبديل بين الواجهة الرئيسية للبوابة وحاسبة القروض والمنح وحاسبة المعدل الجامعي في أي وقت من الشريط العلوي.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Portal Main Dashboard */}
        <button
          type="button"
          onClick={() => onSelect('portal')}
          className="group text-right bg-white hover:bg-[#FFFDF8] rounded-3xl p-6 border-2 border-[#ECDBC0] hover:border-[#6A000C] shadow-md hover:shadow-xl transition-all flex flex-col justify-between gap-5 cursor-pointer"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="w-14 h-14 rounded-2xl bg-[#3F0007] text-[#FFA800] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Layers className="w-7 h-7" />
              </div>
              <span
                className={`text-[11px] font-black px-3 py-1 rounded-lg ${
                  portalMaint
                    ? 'bg-red-100 text-[#6A000C]'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {portalMaint ? 'تحت الصيانة' : 'تعمل بشكل طبيعي'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-black text-[#3F0007]">
                الواجهة الرئيسية للبوابة
              </h3>
              <p className="text-xs text-[#593A3D] leading-relaxed mt-1.5">
                إدارة الخدمات والمصادر، التخصصات الهندسية، التقويم الجامعي، الدليل الجانبي، الفوتر، التحليلات، وإدارة المشرفين والنسخ.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F6EBDA] flex items-center justify-between text-xs font-black text-[#6A000C]">
            <span className="whitespace-nowrap">الدخول لإدارة البوابة</span>
            <ArrowRight className="w-4 h-4 rotate-180 text-[#FFA800] group-hover:-translate-x-1 transition-transform" />
          </div>
        </button>

        {/* 2. Loans & Grants Calculator */}
        <button
          type="button"
          onClick={() => onSelect('loans')}
          className="group text-right bg-white hover:bg-[#FFFDF8] rounded-3xl p-6 border-2 border-[#ECDBC0] hover:border-[#6A000C] shadow-md hover:shadow-xl transition-all flex flex-col justify-between gap-5 cursor-pointer"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="w-14 h-14 rounded-2xl bg-[#6A000C] text-[#FFA800] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Wallet className="w-7 h-7" />
              </div>
              <span
                className={`text-[11px] font-black px-3 py-1 rounded-lg ${
                  loansMaint
                    ? 'bg-red-100 text-[#6A000C]'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {loansMaint ? 'تحت الصيانة' : 'تعمل بشكل طبيعي'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-black text-[#3F0007]">
                حاسبة القروض والمنح
              </h3>
              <p className="text-xs text-[#593A3D] leading-relaxed mt-1.5">
                التحكم في نصوص التنويه والملاحظات، أوزان احتساب النقاط (المعدل، الإخوة، المعونة، الجغرافيا، الإنسانية)، وشروط الأهلية.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F6EBDA] flex items-center justify-between text-xs font-black text-[#6A000C]">
            <span className="whitespace-nowrap">إدارة حاسبة القروض والمنح</span>
            <ArrowRight className="w-4 h-4 rotate-180 text-[#FFA800] group-hover:-translate-x-1 transition-transform" />
          </div>
        </button>

        {/* 3. GPA Calculator */}
        <button
          type="button"
          onClick={() => onSelect('gpa')}
          className="group text-right bg-white hover:bg-[#FFFDF8] rounded-3xl p-6 border-2 border-[#ECDBC0] hover:border-[#6A000C] shadow-md hover:shadow-xl transition-all flex flex-col justify-between gap-5 cursor-pointer"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="w-14 h-14 rounded-2xl bg-[#FFA800] text-[#3F0007] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <GraduationCap className="w-7 h-7" />
              </div>
              <span
                className={`text-[11px] font-black px-3 py-1 rounded-lg ${
                  gpaMaint
                    ? 'bg-red-100 text-[#6A000C]'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {gpaMaint ? 'تحت الصيانة' : 'تعمل بشكل طبيعي'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-black text-[#3F0007]">
                حاسبة المعدل الجامعي
              </h3>
              <p className="text-xs text-[#593A3D] leading-relaxed mt-1.5">
                إدارة العناوين والتنويهات، ترتيب خطوات الحساب الأربع، الأقسام الظاهرة والمخفية، شروط الأهلية، ووضع الصيانة.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F6EBDA] flex items-center justify-between text-xs font-black text-[#6A000C]">
            <span className="whitespace-nowrap">إدارة حاسبة المعدل الجامعي</span>
            <ArrowRight className="w-4 h-4 rotate-180 text-[#FFA800] group-hover:-translate-x-1 transition-transform" />
          </div>
        </button>
      </div>
    </div>
  );
};

interface LoansWorkspaceProps {
  config: SiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSaveConfig: (nextConfig: SiteConfig, message?: string) => void;
  onRequestConfirm: (title: string, message: string, onConfirm: () => void) => void;
  onBackToPicker: () => void;
}

export const LoansCalculatorAdminWorkspace: React.FC<LoansWorkspaceProps> = ({
  config,
  setConfig,
  onSaveConfig,
  onRequestConfirm,
  onBackToPicker,
}) => {
  const [subTab, setSubTab] = useState<'texts' | 'scoring' | 'structure'>('texts');

  const meta = LOANS_GRANTS_DATA.meta;
  const defaultScoring = LOANS_GRANTS_DATA.scoring;
  const loans: LoansCalculatorAdminConfig = config.loansCalculatorPage || {};
  const scoring = loans.scoring || {};
  const hiddenSet = new Set(loans.hiddenSections || []);
  const eligibilityList =
    Array.isArray(loans.eligibilityConditions) && loans.eligibilityConditions.length > 0
      ? loans.eligibilityConditions
      : [...LOANS_GRANTS_DATA.eligibilityConditions];

  const patchLoans = (patch: Partial<LoansCalculatorAdminConfig>) => {
    setConfig((prev) => ({
      ...prev,
      loansCalculatorPage: {
        ...(prev.loansCalculatorPage || {}),
        ...patch,
      },
    }));
  };

  const patchScoring = (patch: NonNullable<LoansCalculatorAdminConfig['scoring']>) => {
    setConfig((prev) => ({
      ...prev,
      loansCalculatorPage: {
        ...(prev.loansCalculatorPage || {}),
        scoring: {
          ...(prev.loansCalculatorPage?.scoring || {}),
          ...patch,
        },
      },
    }));
  };

  const toggleHiddenSection = (key: 'disclaimer' | 'calculator' | 'eligibility') => {
    const next = new Set(loans.hiddenSections || []);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    patchLoans({ hiddenSections: Array.from(next) });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Workspace Header & Sub-tabs */}
      <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F6EBDA] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#6A000C] text-[#FFA800] flex items-center justify-center shadow">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black text-[#3F0007]">
                إدارة حاسبة القروض والمنح الداخلية
              </h2>
              <p className="text-xs text-[#593A3D]">
                تعديل النصوص والملاحظات ومعادلات النقاط وشروط الأهلية الظاهرة للطلبة داخل البوابة.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToPicker}
            className="px-4 py-2 bg-[#FFFCF6] hover:bg-[#F9F1E2] border border-[#ECDBC0] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#6A000C]" />
            <span>العودة لاختيار الواجهة</span>
          </button>
        </div>

        {/* Maintenance banner inside Loans workspace */}
        <div
          className={`rounded-2xl p-4 border transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
            loans.maintenanceMode
              ? 'bg-red-50 border-[#6A000C]'
              : 'bg-[#FFFCF6] border-[#ECDBC0]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Wrench className="w-4 h-4 text-[#6A000C] shrink-0" />
            <div>
              <div className="text-xs font-black text-[#3F0007]">
                وضع الصيانة الخاص بحاسبة القروض والمنح
              </div>
              <p className="text-[11px] text-gray-600">
                عند تفعيله تتوقف الحاسبة مؤقتاً وتظهر رسالة الصيانة للطلبة مع زر الرجوع للبوابة.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-lg">
            <input
              type="text"
              value={
                loans.maintenanceMessage ??
                'حاسبة القروض والمنح تحت التحديث حالياً، نعود قريباً لخدمتكم.'
              }
              onChange={(e) => patchLoans({ maintenanceMessage: e.target.value })}
              placeholder="رسالة الصيانة الخاصة بالحاسبة..."
              className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
            />
            <label className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-[#ECDBC0] text-xs font-black text-[#3F0007] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={Boolean(loans.maintenanceMode)}
                onChange={(e) => patchLoans({ maintenanceMode: e.target.checked })}
                className="w-4 h-4 text-[#6A000C] rounded"
              />
              <span>{loans.maintenanceMode ? 'الصيانة مفعّلة' : 'تفعيل الصيانة'}</span>
            </label>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('texts')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              subTab === 'texts'
                ? 'bg-[#6A000C] text-white shadow'
                : 'bg-[#FFFCF6] text-[#3F0007] border border-[#ECDBC0] hover:bg-[#F9F1E2]'
            }`}
          >
            <FileText className="w-4 h-4 text-[#FFA800]" />
            <span>النصوص والتنويهات والملاحظات</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('scoring')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              subTab === 'scoring'
                ? 'bg-[#6A000C] text-white shadow'
                : 'bg-[#FFFCF6] text-[#3F0007] border border-[#ECDBC0] hover:bg-[#F9F1E2]'
            }`}
          >
            <Sliders className="w-4 h-4 text-[#FFA800]" />
            <span>أوزان ونقاط الاحتساب</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('structure')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              subTab === 'structure'
                ? 'bg-[#6A000C] text-white shadow'
                : 'bg-[#FFFCF6] text-[#3F0007] border border-[#ECDBC0] hover:bg-[#F9F1E2]'
            }`}
          >
            <Eye className="w-4 h-4 text-[#FFA800]" />
            <span>شروط الأهلية والعرض</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Texts */}
      {subTab === 'texts' && (
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-5">
          <h3 className="text-sm font-black text-[#3F0007] border-b border-[#F6EBDA] pb-2">
            العناوين والتنويهات داخل صفحة حاسبة القروض والمنح
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                العنوان الرئيسي في الترويسة
              </label>
              <input
                type="text"
                value={loans.siteTitle ?? meta.siteTitle}
                onChange={(e) => patchLoans({ siteTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                العنوان الفرعي في الترويسة
              </label>
              <input
                type="text"
                value={loans.siteSubtitle ?? meta.siteSubtitle}
                onChange={(e) => patchLoans({ siteSubtitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان شريط التنويه
              </label>
              <input
                type="text"
                value={loans.disclaimerTitle ?? meta.disclaimerTitle}
                onChange={(e) => patchLoans({ disclaimerTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان بطاقة إدخال البيانات
              </label>
              <input
                type="text"
                value={loans.formHeading ?? 'بيانات الطالب'}
                onChange={(e) => patchLoans({ formHeading: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                الوصف أسفل عنوان البيانات
              </label>
              <input
                type="text"
                value={
                  loans.formSubheading ??
                  'أجب عن الأسئلة التالية بالترتيب لحساب نقاطك التقديرية.'
                }
                onChange={(e) => patchLoans({ formSubheading: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان صندوق النتيجة
              </label>
              <input
                type="text"
                value={loans.resultHeading ?? 'النتيجة التقديرية'}
                onChange={(e) => patchLoans({ resultHeading: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F0007] mb-1">
              نص التنويه القانوني والاسترشادي
            </label>
            <textarea
              rows={3}
              value={loans.disclaimerText ?? meta.disclaimerText}
              onChange={(e) => patchLoans({ disclaimerText: e.target.value })}
              className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
            />
          </div>

          <h4 className="text-xs font-black text-[#6A000C] pt-2 border-t border-[#F6EBDA]">
            ملاحظات الأسئلة والإرشادات الدقيقة (مع إظهار / إخفاء كل ملاحظة)
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة لواء المدرسة الأردنية
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showSchoolDistrictNote !== false}
                    onChange={(e) => patchLoans({ showSchoolDistrictNote: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showSchoolDistrictNote !== false ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.schoolDistrictNote ?? meta.schoolDistrictNote}
                onChange={(e) => patchLoans({ schoolDistrictNote: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة اللواء للشهادة غير الأردنية
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showForeignDistrictNote === true}
                    onChange={(e) => patchLoans({ showForeignDistrictNote: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showForeignDistrictNote === true ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.foreignDistrictNote ?? meta.foreignDistrictNote}
                onChange={(e) => patchLoans({ foreignDistrictNote: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة معادلة المعدل الأجنبي
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showForeignGpaEquivalencyNote !== false}
                    onChange={(e) =>
                      patchLoans({ showForeignGpaEquivalencyNote: e.target.checked })
                    }
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>
                    {loans.showForeignGpaEquivalencyNote !== false ? 'ظاهرة' : 'مخفية'}
                  </span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.foreignGpaEquivalencyNote ?? meta.foreignGpaEquivalencyNote}
                onChange={(e) => patchLoans({ foreignGpaEquivalencyNote: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة الإخوة الدارسين في الجامعات
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showSiblingsNote !== false}
                    onChange={(e) => patchLoans({ showSiblingsNote: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showSiblingsNote !== false ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.siblingsNoteText ?? defaultScoring.siblings.noteText}
                onChange={(e) => patchLoans({ siblingsNoteText: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة تعدد فروع الجامعة (عام)
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showMultiBranchGeneralNote === true}
                    onChange={(e) => patchLoans({ showMultiBranchGeneralNote: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showMultiBranchGeneralNote === true ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.multiBranchGeneralNote ?? meta.multiBranchGeneralNote}
                onChange={(e) => patchLoans({ multiBranchGeneralNote: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة اختيار الفرع عند التحديد
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showMultiBranchSelectedNote !== false}
                    onChange={(e) =>
                      patchLoans({ showMultiBranchSelectedNote: e.target.checked })
                    }
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showMultiBranchSelectedNote !== false ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.multiBranchSelectedNote ?? meta.multiBranchSelectedNote}
                onChange={(e) => patchLoans({ multiBranchSelectedNote: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="md:col-span-2 bg-[#FFFCF6] p-3 rounded-2xl border border-[#F6EBDA] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3F0007]">
                  ملاحظة الحالات الإنسانية
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#6A000C] cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={loans.showHumanitarianNote !== false}
                    onChange={(e) => patchLoans({ showHumanitarianNote: e.target.checked })}
                    className="w-3.5 h-3.5 accent-[#6A000C] rounded"
                  />
                  <span>{loans.showHumanitarianNote !== false ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={loans.humanitarianNoteText ?? defaultScoring.humanitarian.noteText}
                onChange={(e) => patchLoans({ humanitarianNoteText: e.target.value })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                نص التذييل أسفل الحاسبة
              </label>
              <input
                type="text"
                value={loans.footerLine ?? meta.footerLine}
                onChange={(e) => patchLoans({ footerLine: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Scoring */}
      {subTab === 'scoring' && (
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-5">
          <div className="border-b border-[#F6EBDA] pb-3">
            <h3 className="text-sm font-black text-[#3F0007]">
              أوزان النقاط ومعادلة الاحتساب
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              تعديلات الأرقام هنا تنعكس فوراً على الحساب الفعلي للنقاط داخل حاسبة القروض والمنح.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                الحد الأعلى لنقاط المعدل (افتراضي: 300)
              </label>
              <input
                type="number"
                value={scoring.academicMax ?? defaultScoring.academic.maxPoints}
                onChange={(e) => patchScoring({ academicMax: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                الحد الأدنى لنقاط المعدل (افتراضي: 48)
              </label>
              <input
                type="number"
                value={scoring.academicMin ?? defaultScoring.academic.minPoints}
                onChange={(e) => patchScoring({ academicMin: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                نقاط الأخ الدارس الواحد (افتراضي: 100)
              </label>
              <input
                type="number"
                value={scoring.siblingsPerBrother ?? defaultScoring.siblings.pointsPerSibling}
                onChange={(e) => patchScoring({ siblingsPerBrother: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                سقف نقاط الإخوة (افتراضي: 200)
              </label>
              <input
                type="number"
                value={scoring.siblingsMax ?? defaultScoring.siblings.maxPoints}
                onChange={(e) => patchScoring({ siblingsMax: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                نقاط المعونة الوطنية (افتراضي: 400)
              </label>
              <input
                type="number"
                value={scoring.aidPoints ?? defaultScoring.aid.pointsIfBeneficiary}
                onChange={(e) => patchScoring({ aidPoints: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                نقاط الحالة الإنسانية (افتراضي: 100)
              </label>
              <input
                type="number"
                value={scoring.humanitarianPoints ?? defaultScoring.humanitarian.pointsIfSelected}
                onChange={(e) => patchScoring({ humanitarianPoints: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                نفس اللواء (افتراضي: 25)
              </label>
              <input
                type="number"
                value={scoring.geoSameDistrict ?? defaultScoring.geographic.rules.sameDistrict.points}
                onChange={(e) => patchScoring({ geoSameDistrict: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                لواء آخر في نفس المحافظة (افتراضي: 50)
              </label>
              <input
                type="number"
                value={scoring.geoSameGovernorate ?? defaultScoring.geographic.rules.sameGovernorate.points}
                onChange={(e) => patchScoring({ geoSameGovernorate: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                محافظة أخرى في نفس الإقليم (افتراضي: 75)
              </label>
              <input
                type="number"
                value={scoring.geoSameRegion ?? defaultScoring.geographic.rules.sameRegion.points}
                onChange={(e) => patchScoring({ geoSameRegion: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="bg-[#FFFCF6] p-4 rounded-2xl border border-[#F6EBDA]">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                إقليم مختلف (افتراضي: 100)
              </label>
              <input
                type="number"
                value={scoring.geoDifferentRegion ?? defaultScoring.geographic.rules.differentRegion.points}
                onChange={(e) => patchScoring({ geoDifferentRegion: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Structure & Eligibility */}
      {subTab === 'structure' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
            <h3 className="text-sm font-black text-[#3F0007] border-b border-[#F6EBDA] pb-2">
              خيارات العرض والتخطيط والربط
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  طريقة عرض البطاقات على اللابتوب
                </label>
                <select
                  value={loans.desktopGridColumns === '1' ? '1' : '2'}
                  onChange={(e) =>
                    patchLoans({ desktopGridColumns: e.target.value === '1' ? '1' : '2' })
                  }
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                >
                  <option value="2">بطاقتين جنب بعض بكل صف (الافتراضي)</option>
                  <option value="1">بطاقة واحدة بكل سطر</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  طريقة عرض الشعارين والحلقتين بالذيل
                </label>
                <select
                  value={loans.footerLogosLayout === 'inside' ? 'inside' : 'between'}
                  onChange={(e) =>
                    patchLoans({
                      footerLogosLayout: e.target.value === 'inside' ? 'inside' : 'between',
                    })
                  }
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                >
                  <option value="between">الحلقتين بين الشعارين (الافتراضي)</option>
                  <option value="inside">كل شعار داخل حلقة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.mobileUnifiedCard !== false}
                  onChange={(e) => patchLoans({ mobileUnifiedCard: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>التلفون ببطاقة واحدة مع فاصل خط خمري</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showBreakdownButton !== false}
                  onChange={(e) => patchLoans({ showBreakdownButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر «عرض التفاصيل» بالنتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showBreakdownDetails === true}
                  onChange={(e) => patchLoans({ showBreakdownDetails: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>فتح التفاصيل تلقائياً عند ظهور النتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showPrintButtons !== false}
                  onChange={(e) => patchLoans({ showPrintButtons: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر «تنزيل نسخة» بالنتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showSelectedDistrictMeta === true}
                  onChange={(e) => patchLoans({ showSelectedDistrictMeta: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار المحافظة والإقليم أسفل اللواء</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showInstitutionMeta === true}
                  onChange={(e) => patchLoans({ showInstitutionMeta: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار اللواء والتقدير أسفل المؤسسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showScoreMeter === true}
                  onChange={(e) => patchLoans({ showScoreMeter: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار شريط مؤشر النقاط بالنتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showHeaderBackButton !== false}
                  onChange={(e) => patchLoans({ showHeaderBackButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر العودة للبوابة بالترويسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showHeaderGpaButton === true}
                  onChange={(e) => patchLoans({ showHeaderGpaButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر حاسبة المعدل بالترويسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showWatermark !== false}
                  onChange={(e) => patchLoans({ showWatermark: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار العلامة المائية</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showFooterLogos !== false}
                  onChange={(e) => patchLoans({ showFooterLogos: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار الشعارين والحلقتين بالذيل</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={!hiddenSet.has('disclaimer')}
                  onChange={() => toggleHiddenSection('disclaimer')}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار شريط التنويه</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={!hiddenSet.has('eligibility')}
                  onChange={() => toggleHiddenSection('eligibility')}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار قائمة شروط الأهلية</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loans.showCalculatorLink === true}
                  onChange={(e) => patchLoans({ showCalculatorLink: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار بطاقة الانتقال لحاسبة المعدل</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  عنوان بطاقة الانتقال لحاسبة المعدل
                </label>
                <input
                  type="text"
                  value={loans.calculatorLinkTitle ?? meta.calculatorLinkTitle}
                  onChange={(e) => patchLoans({ calculatorLinkTitle: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  وصف بطاقة الانتقال لحاسبة المعدل
                </label>
                <input
                  type="text"
                  value={loans.calculatorLinkSubtitle ?? meta.calculatorLinkSubtitle}
                  onChange={(e) => patchLoans({ calculatorLinkSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
                />
              </div>
            </div>
          </div>

          {/* Eligibility Conditions Editor */}
          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F6EBDA] pb-3">
              <div>
                <h3 className="text-sm font-black text-[#3F0007]">شروط أهلية الطالب</h3>
                <p className="text-xs text-gray-600">
                  إضافة أو تعديل أو ترتيب شروط الأهلية الظاهرة أسفل الحاسبة.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  patchLoans({
                    eligibilityConditions: [...eligibilityList, 'شرط أهلية جديد'],
                  })
                }
                className="px-3.5 py-2 bg-[#FFA800] hover:bg-[#e59800] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة شرط</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان قسم شروط الأهلية
              </label>
              <input
                type="text"
                value={loans.eligibilityTitle ?? 'شروط أهلية الطالب'}
                onChange={(e) => patchLoans({ eligibilityTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="space-y-2">
              {eligibilityList.map((cond, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-[#FFFCF6] p-2.5 rounded-xl border border-[#F6EBDA]"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#3F0007] text-[#FFA800] text-[11px] font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={cond}
                    onChange={(e) => {
                      const next = [...eligibilityList];
                      next[idx] = e.target.value;
                      patchLoans({ eligibilityConditions: next });
                    }}
                    className="flex-1 min-w-0 px-3 py-1.5 bg-white rounded-lg text-xs border border-gray-300"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...eligibilityList];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      patchLoans({ eligibilityConditions: next });
                    }}
                    className="p-1.5 text-[#3F0007] hover:bg-[#FFF6E7] rounded-lg disabled:opacity-30 cursor-pointer"
                    title="لأعلى"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === eligibilityList.length - 1}
                    onClick={() => {
                      const next = [...eligibilityList];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      patchLoans({ eligibilityConditions: next });
                    }}
                    className="p-1.5 text-[#3F0007] hover:bg-[#FFF6E7] rounded-lg disabled:opacity-30 cursor-pointer"
                    title="لأسفل"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = eligibilityList.filter((_, i) => i !== idx);
                      patchLoans({ eligibilityConditions: next });
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Save / Reset Action Bar */}
      <div className="bg-white rounded-3xl p-4 md:p-5 border-2 border-[#ECDBC0] shadow-sm flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onRequestConfirm(
              'استعادة إعدادات حاسبة القروض والمنح',
              'هل تريد استعادة جميع نصوص وأوزان وشروط حاسبة القروض والمنح إلى الوضع الافتراضي؟',
              () => {
                const nextConfig: SiteConfig = {
                  ...config,
                  loansCalculatorPage: {},
                };
                setConfig(nextConfig);
                onSaveConfig(nextConfig, 'تمت استعادة الإعدادات الافتراضية لحاسبة القروض والمنح');
              }
            )
          }
          className="px-4 py-2.5 bg-[#FFF6E7] hover:bg-[#F6EBDA] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-2 border border-[#ECDBC0] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 text-[#6A000C]" />
          <span>استعادة الافتراضي</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onRequestConfirm(
              'حفظ وتعميم تعديلات حاسبة القروض والمنح',
              'هل تريد حفظ التعديلات وتطبيقها مباشرة على حاسبة القروض والمنح؟',
              () => {
                onSaveConfig(config, 'تم حفظ وتعميم تعديلات حاسبة القروض والمنح بنجاح!');
              }
            )
          }
          className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs md:text-sm font-black shadow flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Save className="w-4 h-4 text-[#FFA800]" />
          <span>حفظ وتعميم تعديلات الحاسبة</span>
        </button>
      </div>
    </div>
  );
};

interface GpaWorkspaceProps {
  config: SiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSaveConfig: (nextConfig: SiteConfig, message?: string) => void;
  onRequestConfirm: (title: string, message: string, onConfirm: () => void) => void;
  onBackToPicker: () => void;
}

const GPA_STEP_LABELS: Record<QuestionStepKey, string> = {
  university: '1. اختيار الجامعة ونظام العلامات',
  mode: '2. نوع الحساب وصيغة الإدخال',
  previous: '3. الرصيد الأكاديمي التراكمي السابق',
  courses: '4. مساقات الفصل الحالي',
};

export const GpaCalculatorAdminWorkspace: React.FC<GpaWorkspaceProps> = ({
  config,
  setConfig,
  onSaveConfig,
  onRequestConfirm,
  onBackToPicker,
}) => {
  const [subTab, setSubTab] = useState<'texts' | 'structure'>('texts');

  const gpa: GpaCalculatorAdminConfig = config.gpaCalculatorPage || {};
  const defaults = DEFAULT_CALCULATOR_CONFIG;
  const hiddenSet = new Set(gpa.hiddenSections || []);
  const questionOrder: QuestionStepKey[] =
    Array.isArray(gpa.questionOrder) && gpa.questionOrder.length === 4
      ? gpa.questionOrder
      : defaults.layout.questionOrder;

  const patchGpa = (patch: Partial<GpaCalculatorAdminConfig>) => {
    setConfig((prev) => ({
      ...prev,
      gpaCalculatorPage: {
        ...(prev.gpaCalculatorPage || {}),
        ...patch,
      },
    }));
  };

  const toggleHiddenSection = (key: 'disclaimer' | 'calculator' | 'eligibility' | 'links') => {
    const next = new Set(gpa.hiddenSections || []);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    patchGpa({ hiddenSections: Array.from(next) });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questionOrder.length) return;
    const next = [...questionOrder];
    [next[idx], next[target]] = [next[target], next[idx]];
    patchGpa({ questionOrder: next });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Workspace Header & Sub-tabs */}
      <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F6EBDA] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFA800] text-[#3F0007] flex items-center justify-center shadow">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black text-[#3F0007]">
                إدارة حاسبة المعدل الجامعي الشاملة
              </h2>
              <p className="text-xs text-[#593A3D]">
                تعديل العناوين والتنويهات وترتيب خطوات الحساب للجامعات الحكومية الأردنية.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToPicker}
            className="px-4 py-2 bg-[#FFFCF6] hover:bg-[#F9F1E2] border border-[#ECDBC0] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#6A000C]" />
            <span>العودة لاختيار الواجهة</span>
          </button>
        </div>

        {/* Maintenance banner inside GPA workspace */}
        <div
          className={`rounded-2xl p-4 border transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
            gpa.maintenanceMode
              ? 'bg-red-50 border-[#6A000C]'
              : 'bg-[#FFFCF6] border-[#ECDBC0]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Wrench className="w-4 h-4 text-[#6A000C] shrink-0" />
            <div>
              <div className="text-xs font-black text-[#3F0007]">
                وضع الصيانة الخاص بحاسبة المعدل الجامعي
              </div>
              <p className="text-[11px] text-gray-600">
                عند تفعيله تتوقف الحاسبة مؤقتاً وتظهر رسالة الصيانة مع زر الرجوع للبوابة.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-lg">
            <input
              type="text"
              value={
                gpa.maintenanceMessage ??
                'حاسبة المعدل الجامعي تحت التحديث حالياً، نعود قريباً لخدمتكم.'
              }
              onChange={(e) => patchGpa({ maintenanceMessage: e.target.value })}
              placeholder="رسالة الصيانة الخاصة بالحاسبة..."
              className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
            />
            <label className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-[#ECDBC0] text-xs font-black text-[#3F0007] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={Boolean(gpa.maintenanceMode)}
                onChange={(e) => patchGpa({ maintenanceMode: e.target.checked })}
                className="w-4 h-4 text-[#6A000C] rounded"
              />
              <span>{gpa.maintenanceMode ? 'الصيانة مفعّلة' : 'تفعيل الصيانة'}</span>
            </label>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('texts')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              subTab === 'texts'
                ? 'bg-[#6A000C] text-white shadow'
                : 'bg-[#FFFCF6] text-[#3F0007] border border-[#ECDBC0] hover:bg-[#F9F1E2]'
            }`}
          >
            <FileText className="w-4 h-4 text-[#FFA800]" />
            <span>النصوص والتنويهات</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('structure')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              subTab === 'structure'
                ? 'bg-[#6A000C] text-white shadow'
                : 'bg-[#FFFCF6] text-[#3F0007] border border-[#ECDBC0] hover:bg-[#F9F1E2]'
            }`}
          >
            <Sliders className="w-4 h-4 text-[#FFA800]" />
            <span>الترتيب والعرض والأقسام</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Texts */}
      {subTab === 'texts' && (
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
          <h3 className="text-sm font-black text-[#3F0007] border-b border-[#F6EBDA] pb-2">
            العناوين والتنويهات داخل صفحة حاسبة المعدل الجامعي
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                اسم الحاسبة في الترويسة
              </label>
              <input
                type="text"
                value={gpa.siteName ?? defaults.siteName}
                onChange={(e) => patchGpa({ siteName: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                الوصف في الترويسة
              </label>
              <input
                type="text"
                value={gpa.subtitle ?? defaults.subtitle}
                onChange={(e) => patchGpa({ subtitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                العنوان التعريفي الرئيسي
              </label>
              <input
                type="text"
                value={gpa.heroTitle ?? defaults.sections.heroTitle}
                onChange={(e) => patchGpa({ heroTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان شريط التنويه
              </label>
              <input
                type="text"
                value={gpa.disclaimerTitle ?? defaults.disclaimerTitle}
                onChange={(e) => patchGpa({ disclaimerTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان بطاقة البيانات والمساقات
              </label>
              <input
                type="text"
                value={gpa.calculatorTitle ?? defaults.sections.calculatorTitle}
                onChange={(e) => patchGpa({ calculatorTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان بطاقة النتيجة
              </label>
              <input
                type="text"
                value={gpa.resultTitle ?? defaults.sections.resultTitle}
                onChange={(e) => patchGpa({ resultTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                الوصف أسفل عنوان بطاقة المساقات
              </label>
              <input
                type="text"
                value={
                  gpa.calculatorSubtitle ??
                  'اختر جامعتك وأدخل مساقاتك ثم اضغط «احسب المعدل» لإظهار النتيجة التقديرية.'
                }
                onChange={(e) => patchGpa({ calculatorSubtitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                عنوان خيار حساب المعدل التراكمي
              </label>
              <input
                type="text"
                value={gpa.cumulativeOptionTitle ?? 'أرغب بحساب المعدل التراكمي أيضاً'}
                onChange={(e) => patchGpa({ cumulativeOptionTitle: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                ملاحظة خيار حساب المعدل التراكمي
              </label>
              <input
                type="text"
                value={
                  gpa.cumulativeOptionNote ??
                  'ضع علامة صح لإظهار خانات المعدل والساعات السابقة مع احتساب المواد المعادة'
                }
                onChange={(e) => patchGpa({ cumulativeOptionNote: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#3F0007] mb-1">
                ملاحظة المادة المعادة عند الحساب الفصلي فقط
              </label>
              <input
                type="text"
                value={
                  gpa.retakeSemesterNote ??
                  'لحساب استبدال علامتها في التراكمي فعّل «أرغب بحساب المعدل التراكمي أيضاً» أعلاه.'
                }
                onChange={(e) => patchGpa({ retakeSemesterNote: e.target.value })}
                className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F0007] mb-1">
              نص التنويه
            </label>
            <textarea
              rows={3}
              value={gpa.disclaimerText ?? defaults.disclaimerText}
              onChange={(e) => patchGpa({ disclaimerText: e.target.value })}
              className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F0007] mb-1">
              نص التذييل أسفل الحاسبة
            </label>
            <input
              type="text"
              value={gpa.footerText ?? defaults.footerText}
              onChange={(e) => patchGpa({ footerText: e.target.value })}
              className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
            />
          </div>
        </div>
      )}

      {/* Sub-tab 2: Structure & Order */}
      {subTab === 'structure' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
            <h3 className="text-sm font-black text-[#3F0007] border-b border-[#F6EBDA] pb-2">
              ترتيب الخطوات الأربع في الحاسبة
            </h3>
            <div className="space-y-2">
              {questionOrder.map((stepKey, idx) => (
                <div
                  key={stepKey}
                  className="flex items-center justify-between gap-2 bg-[#FFFCF6] p-3 rounded-xl border border-[#F6EBDA]"
                >
                  <span className="text-xs font-black text-[#3F0007]">
                    {GPA_STEP_LABELS[stepKey] || stepKey}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      className="p-1.5 bg-white border border-[#ECDBC0] text-[#3F0007] hover:bg-[#FFF6E7] rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === questionOrder.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      className="p-1.5 bg-white border border-[#ECDBC0] text-[#3F0007] hover:bg-[#FFF6E7] rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 md:p-6 border border-[#ECDBC0] shadow-sm space-y-4">
            <h3 className="text-sm font-black text-[#3F0007] border-b border-[#F6EBDA] pb-2">
              إظهار وإخفاء العناصر والتخطيط
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  عدد أعمدة البطاقات على اللابتوب
                </label>
                <select
                  value={gpa.desktopGridColumns === '1' || gpa.desktopLayout === 'stacked' ? '1' : '2'}
                  onChange={(e) =>
                    patchGpa({
                      desktopGridColumns: e.target.value === '1' ? '1' : '2',
                      desktopLayout: e.target.value === '1' ? 'stacked' : 'two_columns',
                    })
                  }
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                >
                  <option value="2">بطاقتين جنب بعض (الافتراضي)</option>
                  <option value="1">بطاقة واحدة بالسطر</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  أسلوب عرض الشعارين والحلقتين بالذيل
                </label>
                <select
                  value={gpa.footerLogosLayout === 'inside' ? 'inside' : 'between'}
                  onChange={(e) =>
                    patchGpa({
                      footerLogosLayout: e.target.value === 'inside' ? 'inside' : 'between',
                    })
                  }
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                >
                  <option value="between">الحلقتين بين الشعارين (الافتراضي)</option>
                  <option value="inside">كل شعار داخل حلقة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.mobileUnifiedCard !== false}
                  onChange={(e) => patchGpa({ mobileUnifiedCard: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>دمج الخطوات ببطاقة واحدة على التلفون (خطوط خمرية)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showProgressBar === true}
                  onChange={(e) => patchGpa({ showProgressBar: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار شريط نسبة اكتمال البيانات</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showRetakeOption !== false}
                  onChange={(e) => patchGpa({ showRetakeOption: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر «إعادة» للمساقات</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showResultBreakdown === true}
                  onChange={(e) => patchGpa({ showResultBreakdown: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>فتح التفاصيل تلقائياً عند ظهور النتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showBreakdownButton !== false}
                  onChange={(e) => patchGpa({ showBreakdownButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر «عرض التفاصيل» بالنتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showScoreMeter === true}
                  onChange={(e) => patchGpa({ showScoreMeter: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار شريط المقياس داخل بطاقة النتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showPrintButtons !== false}
                  onChange={(e) => patchGpa({ showPrintButtons: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر «تنزيل نسخة» بالنتيجة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showHeaderBackButton !== false}
                  onChange={(e) => patchGpa({ showHeaderBackButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر العودة للبوابة بالترويسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showHeaderLogos !== false}
                  onChange={(e) => patchGpa({ showHeaderLogos: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار الشعارين بالترويسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showHeaderLoansButton === true}
                  onChange={(e) => patchGpa({ showHeaderLoansButton: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار زر حاسبة القروض بالترويسة</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showWatermark === true}
                  onChange={(e) => patchGpa({ showWatermark: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار العلامة المائية في الخلفية</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showFooterLogos !== false}
                  onChange={(e) => patchGpa({ showFooterLogos: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار الشعارين في التذييل</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={!hiddenSet.has('disclaimer')}
                  onChange={() => toggleHiddenSection('disclaimer')}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار شريط التنويه</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] text-xs font-bold text-[#3F0007] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpa.showLoansLinkCard === true}
                  onChange={(e) => patchGpa({ showLoansLinkCard: e.target.checked })}
                  className="w-4 h-4 text-[#6A000C] rounded"
                />
                <span>إظهار بطاقة الانتقال لحاسبة القروض</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  عنوان بطاقة الانتقال لحاسبة القروض والمنح
                </label>
                <input
                  type="text"
                  value={gpa.loansLinkTitle ?? 'حاسبة نقاط القروض والمنح الداخلية'}
                  onChange={(e) => patchGpa({ loansLinkTitle: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3F0007] mb-1">
                  وصف بطاقة الانتقال لحاسبة القروض والمنح
                </label>
                <input
                  type="text"
                  value={
                    gpa.loansLinkSubtitle ??
                    'الانتقال المباشر إلى حاسبة نقاط المنح والقروض الداخلية'
                  }
                  onChange={(e) => patchGpa({ loansLinkSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFFCF6] rounded-xl text-xs border border-gray-300"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save / Reset Action Bar */}
      <div className="bg-white rounded-3xl p-4 md:p-5 border-2 border-[#ECDBC0] shadow-sm flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onRequestConfirm(
              'استعادة إعدادات حاسبة المعدل الجامعي',
              'هل تريد استعادة جميع نصوص وترتيب وتعليمات حاسبة المعدل الجامعي إلى الوضع الافتراضي؟',
              () => {
                const nextConfig: SiteConfig = {
                  ...config,
                  gpaCalculatorPage: {},
                };
                setConfig(nextConfig);
                onSaveConfig(nextConfig, 'تمت استعادة الإعدادات الافتراضية لحاسبة المعدل الجامعي');
              }
            )
          }
          className="px-4 py-2.5 bg-[#FFF6E7] hover:bg-[#F6EBDA] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-2 border border-[#ECDBC0] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 text-[#6A000C]" />
          <span>استعادة الافتراضي</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onRequestConfirm(
              'حفظ وتعميم تعديلات حاسبة المعدل الجامعي',
              'هل تريد حفظ التعديلات وتطبيقها مباشرة على حاسبة المعدل الجامعي؟',
              () => {
                onSaveConfig(config, 'تم حفظ وتعميم تعديلات حاسبة المعدل الجامعي بنجاح!');
              }
            )
          }
          className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs md:text-sm font-black shadow flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Save className="w-4 h-4 text-[#FFA800]" />
          <span>حفظ وتعميم تعديلات الحاسبة</span>
        </button>
      </div>
    </div>
  );
};
