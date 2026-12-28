import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowLeft, Calculator, Info, Wrench } from 'lucide-react';
import '../styles/calculators.css';
import {
  BRAND_LOGOS,
  CalculatorSiteConfig,
  DEFAULT_CALCULATOR_CONFIG,
  QuestionStepKey,
} from '../data/defaultConfig';
import { JORDAN_PUBLIC_UNIVERSITIES } from '../data/universities';
import { CalculatorState, calculateUniversityGpa } from '../engine/gpaCalculator';
import { CalculatorWorkspace } from './CalculatorWorkspace';
import { PrintCertificate } from './PrintCertificate';
import { downloadOfflinePrintableHtml } from '../utils/printExport';
import { SiteConfig } from '../types';
import { db } from '../services/db';

interface GpaCalculatorPageProps {
  config: SiteConfig;
  onBackToPortal: () => void;
  onOpenLoansCalculator?: () => void;
}

function createInitialGpaState(): CalculatorState {
  const defaultUni = JORDAN_PUBLIC_UNIVERSITIES[0]; // just (4.20)
  return {
    universityId: defaultUni.id,
    governorate: '',
    mode: 'semester_only',
    inputFormat: 'letter',
    previousGpa: '',
    previousHours: '',
    courses: [
      {
        id: 'init_1',
        name: 'تفاضل وتكامل (1)',
        credits: 3,
        gradeSymbol: defaultUni.grades[2]?.symbol ?? 'A-',
        percentValue: '84',
        isRetake: false,
        oldGradeSymbol: defaultUni.grades[defaultUni.grades.length - 1]?.symbol ?? 'F',
        oldPercentValue: '45',
      },
      {
        id: 'init_2',
        name: 'فيزياء عامة (1)',
        credits: 3,
        gradeSymbol: defaultUni.grades[3]?.symbol ?? 'B+',
        percentValue: '78',
        isRetake: false,
        oldGradeSymbol: defaultUni.grades[defaultUni.grades.length - 1]?.symbol ?? 'F',
        oldPercentValue: '45',
      },
    ],
    targetPlanner: {
      targetCumulativeGpa: '',
      plannedSemesterCredits: 15,
    },
  };
}

export const GpaCalculatorPage: React.FC<GpaCalculatorPageProps> = ({
  config,
  onBackToPortal,
  onOpenLoansCalculator,
}) => {
  const [state, setState] = useState<CalculatorState>(createInitialGpaState);
  const admin = config.gpaCalculatorPage;

  const mergedConfig: CalculatorSiteConfig = useMemo(() => {
    const validOrder: QuestionStepKey[] =
      Array.isArray(admin?.questionOrder) && admin.questionOrder.length === 4
        ? admin.questionOrder
        : DEFAULT_CALCULATOR_CONFIG.layout.questionOrder;

    const validEligibility =
      Array.isArray(admin?.eligibilityItems) && admin.eligibilityItems.length > 0
        ? admin.eligibilityItems.filter((item) => item.trim().length > 0)
        : DEFAULT_CALCULATOR_CONFIG.sections.eligibilityItems;

    const rawDisclaimer = admin?.disclaimerText?.trim() || DEFAULT_CALCULATOR_CONFIG.disclaimerText;
    const cleanDisclaimer = rawDisclaimer
      .replace(/\s*\(بما فيها سلم\s*4\.20\s*لجامعة العلوم والتكنولوجيا الأردنية\)/g, '')
      .replace(/\s*والتجمع الشبابي تشارك/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return {
      ...DEFAULT_CALCULATOR_CONFIG,
      siteName: admin?.siteName?.trim() || DEFAULT_CALCULATOR_CONFIG.siteName,
      subtitle: 'لطلبة الجامعات والكليات الحكومية الأردنية',
      disclaimerTitle:
        !admin?.disclaimerTitle?.trim() ||
        admin.disclaimerTitle.trim() === 'تنويه: هذا موقع غير رسمي'
          ? 'هذا الموقع غير رسمي'
          : admin.disclaimerTitle.trim(),
      disclaimerText: cleanDisclaimer,
      footerText: admin?.footerText?.trim() || DEFAULT_CALCULATOR_CONFIG.footerText,
      sections: {
        ...DEFAULT_CALCULATOR_CONFIG.sections,
        heroTitle: admin?.heroTitle?.trim() || DEFAULT_CALCULATOR_CONFIG.sections.heroTitle,
        calculatorTitle: admin?.calculatorTitle?.trim() || DEFAULT_CALCULATOR_CONFIG.sections.calculatorTitle,
        resultTitle: admin?.resultTitle?.trim() || DEFAULT_CALCULATOR_CONFIG.sections.resultTitle,
        eligibilityTitle: admin?.eligibilityTitle?.trim() || DEFAULT_CALCULATOR_CONFIG.sections.eligibilityTitle,
        eligibilityItems:
          validEligibility.length > 0 ? validEligibility : DEFAULT_CALCULATOR_CONFIG.sections.eligibilityItems,
      },
      layout: {
        ...DEFAULT_CALCULATOR_CONFIG.layout,
        questionOrder: validOrder,
        hiddenSections: Array.isArray(admin?.hiddenSections) ? admin.hiddenSections : [],
        swapColumns: admin?.swapColumns ?? DEFAULT_CALCULATOR_CONFIG.layout.swapColumns,
        showWatermark: admin?.showWatermark === true,
        showFooterLogos: admin?.showFooterLogos ?? DEFAULT_CALCULATOR_CONFIG.layout.showFooterLogos,
      },
    };
  }, [admin]);

  const university = useMemo(
    () =>
      JORDAN_PUBLIC_UNIVERSITIES.find((u) => u.id === state.universityId) ??
      JORDAN_PUBLIC_UNIVERSITIES[0],
    [state.universityId]
  );

  const result = useMemo(
    () => calculateUniversityGpa(state, university),
    [state, university]
  );

  const hidden = new Set(mergedConfig.layout.hiddenSections);
  const showHeaderBackButton = admin?.showHeaderBackButton !== false;
  const showHeaderLoansButton = admin?.showHeaderLoansButton === true;
  const showLoansCrossCard =
    admin?.showLoansLinkCard === true &&
    config.showLoansCalculator !== false &&
    Boolean(onOpenLoansCalculator);

  const handleReset = () => {
    const uni = JORDAN_PUBLIC_UNIVERSITIES.find((u) => u.id === state.universityId) ?? JORDAN_PUBLIC_UNIVERSITIES[0];
    setState({
      universityId: uni.id,
      governorate: '',
      mode: 'semester_only',
      inputFormat: uni.scaleType === 'percentage' ? 'percentage' : 'letter',
      previousGpa: '',
      previousHours: '',
      courses: [
        {
          id: `c_${Date.now()}`,
          name: '',
          credits: 3,
          gradeSymbol: uni.grades[2]?.symbol ?? uni.grades[0]?.symbol ?? '',
          percentValue: '',
          isRetake: false,
          oldGradeSymbol: uni.grades[uni.grades.length - 1]?.symbol ?? '',
          oldPercentValue: '',
        },
      ],
      targetPlanner: {
        targetCumulativeGpa: '',
        plannedSemesterCredits: 15,
      },
    });
  };

  return (
    <div className="gpa-calc-root" dir="rtl">
      {/* العلامة المائية المكررة بالخلفية */}
      {mergedConfig.layout.showWatermark && (
        <div className="eng-page-watermark no-print" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-4">
                <img
                  src={BRAND_LOGOS.engineering}
                  alt=""
                  className="h-16 w-16 object-contain rounded-lg bg-white p-1"
                  referrerPolicy="no-referrer"
                />
                <img
                  src={BRAND_LOGOS.tasharak}
                  alt=""
                  className="h-16 w-16 object-contain rounded-lg bg-white p-1"
                  referrerPolicy="no-referrer"
                />
              </div>
              <span className="text-xs font-extrabold text-[#3F0007]">
                لجنة كلية الهندسة • التجمع الشبابي تشارك
              </span>
            </div>
          ))}
        </div>
      )}

      {/* الترويسة الخمرية الموحدة */}
      <header className="eng-header text-white no-print relative z-10">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-3 relative z-10 text-right">
          {(showHeaderBackButton || (showHeaderLoansButton && config.showLoansCalculator !== false && onOpenLoansCalculator)) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {showHeaderBackButton && (
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="min-h-[38px] px-3 sm:px-4 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowRight className="w-4 h-4 text-[#FFFCF6] shrink-0" />
                  <span>العودة للبوابة الرئيسية</span>
                </button>
              )}

              {showHeaderLoansButton &&
                config.showLoansCalculator !== false &&
                onOpenLoansCalculator && (
                  <button
                    type="button"
                    onClick={onOpenLoansCalculator}
                    className="min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#FFA800] hover:bg-[#e59700] text-[#3F0007] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <Calculator className="w-3.5 h-3.5 shrink-0" />
                    <span>حاسبة القروض والمنح</span>
                  </button>
                )}
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1 text-right">
              <h1 className="text-lg sm:text-2xl lg:text-[1.75rem] font-extrabold text-white leading-snug text-right">
                {mergedConfig.siteName}
              </h1>
              <p className="text-xs sm:text-sm text-[#FFF6E5]/90 leading-relaxed text-right">
                {mergedConfig.subtitle}
              </p>
            </div>

            {admin?.showHeaderLogos !== false && (
              <div className="hidden sm:flex items-center gap-2.5 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center">
                  <img
                    src={BRAND_LOGOS.engineering}
                    alt="لجنة كلية الهندسة"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="w-12 h-12 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center">
                  <img
                    src={BRAND_LOGOS.tasharak}
                    alt="التجمع الشبابي تشارك"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="gpa-main-container relative z-10 flex-1 w-full max-w-4xl mx-auto px-5 sm:px-8 lg:px-10 py-4 sm:py-7 space-y-4 sm:space-y-6">
        {admin?.maintenanceMode ? (
          <section className="eng-card-lg p-6 sm:p-10 text-center space-y-3 no-print bg-white">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#6A000C] text-[#FFA800] flex items-center justify-center">
              <Wrench className="w-7 h-7" />
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#3F0007]">
              الحاسبة قيد التحديث المؤقت
            </h2>
            <p className="text-xs sm:text-sm text-[#5C3A3E] max-w-xl mx-auto leading-relaxed">
              {admin.maintenanceMessage?.trim() ||
                'يتم تحديث حاسبة المعدل الجامعي حالياً، يرجى المحاولة بعد قليل.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onBackToPortal}
                className="min-h-[42px] px-5 py-2 bg-[#6A000C] text-white text-xs sm:text-sm font-bold eng-btn-radius cursor-pointer whitespace-nowrap"
              >
                العودة للبوابة الرئيسية
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* بطاقة التنويه غير الرسمي مطابقة لأسلوب حاسبة النقاط */}
            {!hidden.has('disclaimer') && (
              <section className="disclaimer-box no-print" aria-labelledby="gpa-disclaimer-title">
                <div className="disclaimer-header">
                  <Info className="disclaimer-icon" aria-hidden="true" />
                  <h2 className="disclaimer-title" id="gpa-disclaimer-title">
                    {mergedConfig.disclaimerTitle}
                  </h2>
                </div>
                <p className="disclaimer-text">{mergedConfig.disclaimerText}</p>
              </section>
            )}

            {/* مساحة العمل الرئيسية للحاسبة */}
            {!hidden.has('calculator') && (
              <CalculatorWorkspace
                config={mergedConfig}
                adminConfig={admin}
                state={state}
                university={university}
                result={result}
                onChangeState={setState}
                onPrintCertificate={() => {
                  db.incrementPrint();
                  window.print();
                }}
                onDownloadOfflineHtml={() =>
                  void downloadOfflinePrintableHtml(mergedConfig, university, result)
                }
                onResetForm={handleReset}
              />
            )}

            {/* شهادة الطباعة المنسقة */}
            <PrintCertificate config={mergedConfig} university={university} result={result} />

            {/* بطاقة الانتقال الداخلي إلى حاسبة القروض والمنح (مخفية افتراضياً، مفعلة حسب اختيار الأدمن) */}
            {showLoansCrossCard && onOpenLoansCalculator && (
              <div className="no-print">
                <button
                  type="button"
                  onClick={onOpenLoansCalculator}
                  className="w-full rounded-2xl bg-gradient-to-l from-[#6A000C] via-[#4D0009] to-[#3F0007] border border-[#FFA800]/65 px-4 py-3.5 sm:px-6 sm:py-4 text-right text-white shadow-md hover:-translate-y-0.5 transition-transform flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white/15 border border-[#FFA800]/55 text-[#FFA800] flex items-center justify-center shrink-0">
                      <Calculator className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-extrabold text-white truncate">
                        {admin?.loansLinkTitle?.trim() ||
                          config.loansCalculatorTitle ||
                          'حاسبة نقاط المنح والقروض الداخلية'}
                      </div>
                      <div className="text-[11px] sm:text-xs text-[#FFF6E5]/85 truncate">
                        {admin?.loansLinkSubtitle?.trim() ||
                          'احسب نقاطك التنافسية المقدّرة للمنح والقروض الجامعية داخل البوابة مباشرة'}
                      </div>
                    </div>
                  </div>
                  <ArrowLeft className="w-5 h-5 text-[#FFA800] shrink-0" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

    </div>
  );
};

export default GpaCalculatorPage;
