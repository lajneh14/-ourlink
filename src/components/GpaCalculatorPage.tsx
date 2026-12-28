import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { resolveFooterLogos } from './Footer';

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
  const footerLogosRef = useRef<HTMLDivElement | null>(null);
  const [isFooterUnionUnited, setIsFooterUnionUnited] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });
  const admin = config.gpaCalculatorPage;

  useEffect(() => {
    if (isFooterUnionUnited) return;
    const node = footerLogosRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsFooterUnionUnited(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsFooterUnionUnited(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isFooterUnionUnited]);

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
      subtitle: admin?.subtitle?.trim() || DEFAULT_CALCULATOR_CONFIG.subtitle,
      disclaimerTitle: admin?.disclaimerTitle?.trim() || DEFAULT_CALCULATOR_CONFIG.disclaimerTitle,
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

  const footerLogosLayout: 'between' | 'inside' =
    admin?.footerLogosLayout === 'inside' ? 'inside' : 'between';

  const {
    committeeSrc,
    tasharukSrc,
    mode: footerLogoMode,
    showBadge: footerShowBadge,
  } = resolveFooterLogos(config);
  const showCommitteeLogo = config.footerShowCommitteeLogo !== false;
  const showTasharukLogo = config.footerShowTasharukLogo !== false;
  const footerAccentColor = config.footerAccentColor || '#FFA800';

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

      {/* الترويسة الخمرية */}
      <header className="eng-header text-white no-print relative z-10">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-3 relative z-10">
          {(showHeaderBackButton || (showHeaderLoansButton && config.showLoansCalculator !== false && onOpenLoansCalculator)) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {showHeaderBackButton && (
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="min-h-[38px] px-3 sm:px-4 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 border border-[#FFA800]/55 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowRight className="w-4 h-4 text-[#FFA800] shrink-0" />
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
            <div className="min-w-0 space-y-1">
              <h1 className="text-lg sm:text-2xl lg:text-[1.75rem] font-extrabold text-white leading-snug">
                {mergedConfig.siteName}
              </h1>
              <p className="text-xs sm:text-sm text-[#FFF6E5]/90 leading-relaxed">
                {mergedConfig.subtitle}
              </p>
            </div>

            {admin?.showHeaderLogos !== false && (
              <div className="hidden sm:flex items-center gap-2.5 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-white p-1.5 border border-[#FFA800]/65 shadow-md flex items-center justify-center">
                  <img
                    src={BRAND_LOGOS.engineering}
                    alt="لجنة كلية الهندسة"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="w-12 h-12 rounded-xl bg-white p-1.5 border border-[#FFA800]/65 shadow-md flex items-center justify-center">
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
      <main className="gpa-main-container relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-6">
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

      {/* الذيل النظيف بدون الخط الأصفر الرفيع مع الحلقتين بين الشعارين */}
      <footer className="eng-footer text-white no-print relative z-10 mt-auto">
        <div className="gpa-footer-inner">
          <p className="gpa-footer-credit">{mergedConfig.footerText}</p>
          {mergedConfig.layout.showFooterLogos && (showCommitteeLogo || showTasharukLogo) && (
            <div className="shrink-0 flex items-center justify-center">
              {showCommitteeLogo && showTasharukLogo ? (
                footerLogosLayout === 'inside' ? (
                  <div
                    ref={footerLogosRef}
                    dir="ltr"
                    className={`footer-union-stage relative shrink-0 select-none ${
                      isFooterUnionUnited ? 'is-united' : ''
                    }`}
                  >
                    <svg
                      viewBox="-90 -54 180 108"
                      fill="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                    >
                      <defs>
                        <mask id="gpa-footer-union-mask-top">
                          <rect x="-120" y="-120" width="240" height="240" fill="white" />
                          <g clipPath="url(#gpa-footer-union-clip-right)">
                            <circle cx="0" cy="34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                          </g>
                        </mask>
                        <mask id="gpa-footer-union-mask-bottom">
                          <rect x="-120" y="-120" width="240" height="240" fill="white" />
                          <g clipPath="url(#gpa-footer-union-clip-left)">
                            <circle cx="0" cy="-34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                          </g>
                        </mask>
                        <clipPath id="gpa-footer-union-clip-left">
                          <rect x="-120" y="-120" width="120" height="240" />
                        </clipPath>
                        <clipPath id="gpa-footer-union-clip-right">
                          <rect x="0" y="-120" width="120" height="240" />
                        </clipPath>
                      </defs>

                      <g className="footer-union-pair">
                        <circle
                          cx="0"
                          cy="-34"
                          r="40"
                          stroke={footerAccentColor}
                          strokeWidth="5.6"
                          mask="url(#gpa-footer-union-mask-top)"
                        />
                        <circle
                          cx="0"
                          cy="34"
                          r="40"
                          stroke={footerAccentColor}
                          strokeWidth="5.6"
                          mask="url(#gpa-footer-union-mask-bottom)"
                        />
                      </g>
                    </svg>

                    <div
                      className="absolute flex items-center justify-center"
                      style={{ left: '31.11%', top: '50%', transform: 'translate(-50%, -50%)' }}
                    >
                      <div className="footer-union-logo flex items-center justify-center">
                        <div
                          aria-label="التجمع الشبابي تشارك"
                          className={`flex items-center justify-center ${
                            footerShowBadge
                              ? 'w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                              : 'w-[48px] h-[48px] sm:w-[56px] sm:h-[56px] p-0.5 overflow-visible'
                          }`}
                        >
                          <img
                            src={tasharukSrc}
                            alt="شعار التجمع الشبابي تشارك"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className={`pointer-events-none select-none object-contain w-full h-full ${
                              footerShowBadge ? '' : 'logo-white-outline-sm'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className="absolute flex items-center justify-center"
                      style={{ left: '68.89%', top: '50%', transform: 'translate(-50%, -50%)' }}
                    >
                      <div className="footer-union-logo flex items-center justify-center">
                        <div
                          aria-label="لجنة كلية الهندسة"
                          className={`flex items-center justify-center ${
                            footerShowBadge
                              ? 'w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                              : 'w-[48px] h-[48px] sm:w-[56px] sm:h-[56px] p-0.5 overflow-visible'
                          }`}
                        >
                          <img
                            src={committeeSrc}
                            alt="شعار لجنة كلية الهندسة"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className={`pointer-events-none select-none object-contain w-full h-full ${
                              !footerShowBadge && footerLogoMode !== 'white'
                                ? 'logo-white-outline-sm'
                                : ''
                            } ${footerShowBadge && footerLogoMode === 'colored_full' ? 'rounded-full' : ''}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* الوضع الافتراضي: الحلقتان المتشابكتان بين الشعارين */
                  <div
                    ref={footerLogosRef}
                    className={`gpa-footer-between-stage flex items-center justify-center gap-3 sm:gap-4 select-none ${
                      isFooterUnionUnited ? 'is-united' : ''
                    }`}
                  >
                    <div
                      aria-label="لجنة كلية الهندسة"
                      className={`gpa-footer-between-logo flex items-center justify-center shrink-0 ${
                        footerShowBadge
                          ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                          : 'w-12 h-12 sm:w-14 sm:h-14 p-0.5'
                      }`}
                    >
                      <img
                        src={committeeSrc}
                        alt="شعار لجنة كلية الهندسة"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`pointer-events-none select-none object-contain w-full h-full ${
                          !footerShowBadge && footerLogoMode !== 'white'
                            ? 'logo-white-outline-sm'
                            : ''
                        } ${footerShowBadge && footerLogoMode === 'colored_full' ? 'rounded-full' : ''}`}
                      />
                    </div>

                    <div className="gpa-footer-between-rings shrink-0 flex items-center justify-center">
                      <svg
                        viewBox="-48 -28 96 56"
                        fill="none"
                        aria-hidden="true"
                        className="w-14 h-9 sm:w-16 sm:h-10 overflow-visible"
                      >
                        <defs>
                          <mask id="gpa-between-mask-left">
                            <rect x="-70" y="-50" width="140" height="100" fill="white" />
                            <g clipPath="url(#gpa-between-clip-top)">
                              <circle cx="15" cy="0" r="20" stroke="black" strokeWidth="7" fill="none" />
                            </g>
                          </mask>
                          <mask id="gpa-between-mask-right">
                            <rect x="-70" y="-50" width="140" height="100" fill="white" />
                            <g clipPath="url(#gpa-between-clip-bottom)">
                              <circle cx="-15" cy="0" r="20" stroke="black" strokeWidth="7" fill="none" />
                            </g>
                          </mask>
                          <clipPath id="gpa-between-clip-top">
                            <rect x="-70" y="-50" width="140" height="50" />
                          </clipPath>
                          <clipPath id="gpa-between-clip-bottom">
                            <rect x="-70" y="0" width="140" height="50" />
                          </clipPath>
                        </defs>
                        <circle
                          cx="-15"
                          cy="0"
                          r="20"
                          stroke={footerAccentColor}
                          strokeWidth="4.2"
                          mask="url(#gpa-between-mask-left)"
                        />
                        <circle
                          cx="15"
                          cy="0"
                          r="20"
                          stroke={footerAccentColor}
                          strokeWidth="4.2"
                          mask="url(#gpa-between-mask-right)"
                        />
                      </svg>
                    </div>

                    <div
                      aria-label="التجمع الشبابي تشارك"
                      className={`gpa-footer-between-logo flex items-center justify-center shrink-0 ${
                        footerShowBadge
                          ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                          : 'w-12 h-12 sm:w-14 sm:h-14 p-0.5'
                      }`}
                    >
                      <img
                        src={tasharukSrc}
                        alt="شعار التجمع الشبابي تشارك"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`pointer-events-none select-none object-contain w-full h-full ${
                          footerShowBadge ? '' : 'logo-white-outline-sm'
                        }`}
                      />
                    </div>
                  </div>
                )
              ) : (
                <div
                  ref={footerLogosRef}
                  className={`footer-union-single relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center select-none ${
                    isFooterUnionUnited ? 'is-united' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 124 124"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    <circle cx="62" cy="62" r="52" stroke={footerAccentColor} strokeWidth="7.5" />
                  </svg>
                  <div
                    className={`relative flex items-center justify-center ${
                      footerShowBadge
                        ? 'w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#FCFBF7] p-2 shadow-md'
                        : 'w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] p-1'
                    }`}
                  >
                    <img
                      src={showCommitteeLogo ? committeeSrc : tasharukSrc}
                      alt={showCommitteeLogo ? 'شعار لجنة كلية الهندسة' : 'شعار التجمع الشبابي تشارك'}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className={`pointer-events-none select-none object-contain w-full h-full ${
                        !footerShowBadge && footerLogoMode !== 'white' ? 'logo-white-outline-sm' : ''
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};

export default GpaCalculatorPage;
