import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calculator,
  ChevronDown,
  Download,
  GraduationCap,
  HeartHandshake,
  Info,
  MapPin,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import '../styles/calculators.css';
import { LOANS_GRANTS_DATA } from '../data/loansGrantsData';
import { BRAND_LOGOS } from '../data/defaultConfig';
import { AnimatedSectionHeading } from './AnimatedSectionHeading';
import { resolveFooterLogos } from './Footer';
import {
  ALL_JORDAN_DISTRICTS,
  calculateLoansPoints,
  CertificateType,
  downloadLoansOfflineHtml,
  getInstitutionsByType,
  HumanitarianCaseId,
  INITIAL_LOANS_FORM_STATE,
  InstitutionType,
  LoansFormState,
  MajorType,
  resolveGpaFormulaInfo,
  resolveSelectedBranch,
  resolveSelectedInstitution,
  SiblingsCount,
  StudentStatus,
  YesNo,
} from '../engine/loansCalculator';
import { SiteConfig } from '../types';
import { parseFlexibleNumber, toArabicDigits } from '../utils/arabicNumbers';
import { db } from '../services/db';

interface LoansCalculatorPageProps {
  config: SiteConfig;
  onBackToPortal: () => void;
  onOpenGpaCalculator?: () => void;
}

function useAnimatedPoints(target: number, enabled: boolean, duration = 560) {
  const [display, setDisplay] = useState(target);
  const rafRef = useRef<number | null>(null);
  const prevRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setDisplay(0);
      prevRef.current = 0;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }

    const startVal = prevRef.current;
    const diff = target - startVal;
    if (Math.abs(diff) < 0.01) {
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(startVal + diff * eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [target, enabled, duration]);

  return display;
}

export const LoansCalculatorPage: React.FC<LoansCalculatorPageProps> = ({
  config,
  onBackToPortal,
  onOpenGpaCalculator,
}) => {
  const [form, setForm] = useState<LoansFormState>(INITIAL_LOANS_FORM_STATE);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [gpaTouched, setGpaTouched] = useState(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
  const [isEligibilityOpen, setIsEligibilityOpen] = useState(false);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);
  const footerLogosRef = useRef<HTMLDivElement | null>(null);
  const [isFooterUnionUnited, setIsFooterUnionUnited] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  const admin = config.loansCalculatorPage;
  const meta = LOANS_GRANTS_DATA.meta;

  const siteTitle = admin?.siteTitle?.trim() || meta.siteTitle;
  const siteSubtitle = admin?.siteSubtitle?.trim() || meta.siteSubtitle;
  const disclaimerTitle = admin?.disclaimerTitle?.trim() || meta.disclaimerTitle;
  const disclaimerText = admin?.disclaimerText?.trim() || meta.disclaimerText;
  const footerLine = admin?.footerLine?.trim() || meta.footerLine;
  const formHeading = admin?.formHeading?.trim() || 'بيانات الطالب';
  const formSubheading =
    admin?.formSubheading?.trim() || 'أجب عن الأسئلة التالية بالترتيب لحساب نقاطك التقديرية.';
  const resultHeading = admin?.resultHeading?.trim() || 'النتيجة التقديرية';
  const schoolDistrictNote = admin?.schoolDistrictNote?.trim() || meta.schoolDistrictNote;
  const foreignDistrictNote = admin?.foreignDistrictNote?.trim() || meta.foreignDistrictNote;
  const foreignGpaEquivalencyNote =
    admin?.foreignGpaEquivalencyNote?.trim() || meta.foreignGpaEquivalencyNote;
  const multiBranchGeneralNote =
    admin?.multiBranchGeneralNote?.trim() || meta.multiBranchGeneralNote;
  const multiBranchSelectedNote =
    admin?.multiBranchSelectedNote?.trim() || meta.multiBranchSelectedNote;
  const siblingsNoteText =
    admin?.siblingsNoteText?.trim() || LOANS_GRANTS_DATA.scoring.siblings.noteText;
  const humanitarianNoteText =
    admin?.humanitarianNoteText?.trim() || LOANS_GRANTS_DATA.scoring.humanitarian.noteText;
  const eligibilityTitle = admin?.eligibilityTitle?.trim() || 'شروط أهلية الطالب';

  // مفاتيح التحكم بالإظهار والإخفاء وطرق العرض (قابلة للتحكم الكامل من السوبر والأدمن المخفي)
  const showSchoolDistrictNote = admin?.showSchoolDistrictNote !== false;
  const showForeignDistrictNote = admin?.showForeignDistrictNote === true;
  const showForeignGpaEquivalencyNote = admin?.showForeignGpaEquivalencyNote !== false;
  const showMultiBranchGeneralNote = admin?.showMultiBranchGeneralNote === true;
  const showMultiBranchSelectedNote = admin?.showMultiBranchSelectedNote !== false;
  const showSelectedDistrictMeta = admin?.showSelectedDistrictMeta === true;
  const showInstitutionMeta = admin?.showInstitutionMeta === true;
  const showSiblingsNote = admin?.showSiblingsNote !== false;
  const showHumanitarianNote = admin?.showHumanitarianNote !== false;

  const showHeaderBackButton = admin?.showHeaderBackButton !== false;
  const showHeaderGpaButton =
    admin?.showHeaderGpaButton === true &&
    config.showGpaCalculator !== false &&
    Boolean(onOpenGpaCalculator);
  const showCalculatorLink =
    admin?.showCalculatorLink === true &&
    config.showGpaCalculator !== false &&
    Boolean(onOpenGpaCalculator);

  const forceBreakdownOpen = admin?.showBreakdownDetails === true;
  const showBreakdownButton = admin?.showBreakdownButton !== false;
  const showScoreMeter = admin?.showScoreMeter === true;
  const showPrintButtons = admin?.showPrintButtons !== false;
  const desktopGridColumns = admin?.desktopGridColumns === '1' ? '1' : '2';
  const mobileUnifiedCard = admin?.mobileUnifiedCard !== false;
  const footerLogosLayout = admin?.footerLogosLayout === 'inside' ? 'inside' : 'between';

  const eligibilityConditions = useMemo(() => {
    if (Array.isArray(admin?.eligibilityConditions) && admin.eligibilityConditions.length > 0) {
      const cleaned = admin.eligibilityConditions.filter((item) => item.trim().length > 0);
      if (cleaned.length > 0) return cleaned;
    }
    return [...LOANS_GRANTS_DATA.eligibilityConditions];
  }, [admin?.eligibilityConditions]);

  const hiddenSet = new Set(admin?.hiddenSections || []);
  const showWatermark = admin?.showWatermark !== false;
  const showFooterLogos = admin?.showFooterLogos !== false;
  const { mode: footerLogoMode, showBadge: footerShowBadge, committeeSrc, tasharukSrc } =
    resolveFooterLogos(config);
  const showCommitteeLogo = config.footerShowCommitteeLogo !== false;
  const showTasharukLogo = config.footerShowTasharukLogo !== false;
  const footerAccentColor = config.footerAccentColor || '#FFA800';

  useEffect(() => {
    if (!showFooterLogos || (!showCommitteeLogo && !showTasharukLogo)) return;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setIsFooterUnionUnited(true);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsFooterUnionUnited(true);
      return;
    }
    const target = footerLogosRef.current;
    if (!target) return;
    let done = false;
    const triggerUnion = () => {
      if (done || document.hidden) return;
      done = true;
      observer.disconnect();
      window.removeEventListener('scroll', checkVisible);
      requestAnimationFrame(() => setIsFooterUnionUnited(true));
    };
    const checkVisible = () => {
      if (done || document.hidden) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < window.innerHeight - 20 && rect.bottom > 12) {
        triggerUnion();
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!document.hidden && entries.some((e) => e.isIntersecting)) {
          triggerUnion();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(target);
    window.addEventListener('scroll', checkVisible, { passive: true });
    checkVisible();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkVisible);
    };
  }, [showFooterLogos, showCommitteeLogo, showTasharukLogo]);

  const selectedInstitution = useMemo(
    () => resolveSelectedInstitution(form.institutionId),
    [form.institutionId]
  );
  const selectedBranch = useMemo(
    () => resolveSelectedBranch(selectedInstitution, form.branchId),
    [selectedInstitution, form.branchId]
  );
  const selectedDistrict = useMemo(
    () => ALL_JORDAN_DISTRICTS.find((d) => d.key === form.schoolDistrictKey) ?? null,
    [form.schoolDistrictKey]
  );
  const institutionsList = useMemo(
    () => getInstitutionsByType(form.institutionType),
    [form.institutionType]
  );
  const gpaInfo = useMemo(
    () => resolveGpaFormulaInfo(form, selectedBranch, admin?.scoring),
    [form, selectedBranch, admin?.scoring]
  );

  const result = useMemo(
    () => calculateLoansPoints(form, admin),
    [form, admin]
  );

  const animatedTotal = useAnimatedPoints(
    result.finalTotalPoints,
    hasSubmitted && result.isFormValid
  );

  const handleReset = () => {
    setForm(INITIAL_LOANS_FORM_STATE);
    setHasSubmitted(false);
    setGpaTouched(false);
    setIsDetailsExpanded(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setGpaTouched(true);
    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleInstitutionTypeChange = (type: InstitutionType) => {
    setForm((prev) => ({
      ...prev,
      institutionType: type,
      institutionId: '',
      branchId: '',
      gpa: prev.studentStatus === 'continuing' ? '' : prev.gpa,
    }));
  };

  const handleInstitutionChange = (institutionId: string) => {
    const inst = resolveSelectedInstitution(institutionId);
    const autoBranchId = inst && inst.branches.length === 1 ? inst.branches[0].id : '';
    const nextBranch = resolveSelectedBranch(inst, autoBranchId);
    const nextInfo = resolveGpaFormulaInfo(
      { ...form, institutionId, branchId: autoBranchId },
      nextBranch,
      admin?.scoring
    );
    const parsed = parseFlexibleNumber(form.gpa);
    const shouldClearGpa =
      parsed !== null &&
      nextInfo.ready &&
      (parsed > nextInfo.max || (parsed < 10 && nextInfo.min >= 50) || (parsed > 10 && nextInfo.max <= 4.2));

    setForm((prev) => ({
      ...prev,
      institutionId,
      branchId: autoBranchId,
      gpa: shouldClearGpa ? '' : prev.gpa,
    }));
  };

  const handleBranchChange = (branchId: string) => {
    const nextBranch = resolveSelectedBranch(selectedInstitution, branchId);
    const nextInfo = resolveGpaFormulaInfo(
      { ...form, branchId },
      nextBranch,
      admin?.scoring
    );
    const parsed = parseFlexibleNumber(form.gpa);
    const shouldClearGpa =
      parsed !== null &&
      nextInfo.ready &&
      (parsed > nextInfo.max || parsed < nextInfo.min);

    setForm((prev) => ({
      ...prev,
      branchId,
      gpa: shouldClearGpa ? '' : prev.gpa,
    }));
  };

  const handleStudentStatusChange = (status: StudentStatus) => {
    setForm((prev) => ({
      ...prev,
      studentStatus: status,
      majorType: status === 'freshman' ? '' : prev.majorType,
      gpa: '',
    }));
    setGpaTouched(false);
  };

  const handleGpaInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9٠-٩.,٫]/g, '');
    const normalizedForCheck = cleaned.replace(/[٠-٩]/g, (d) =>
      String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    ).replace(/[٫,]/g, '.');

    // Allow at most one decimal dot and max 2 decimal digits
    const dotCount = (normalizedForCheck.match(/\./g) || []).length;
    if (dotCount > 1) return;
    if (/\.\d{3,}$/.test(normalizedForCheck)) return;

    if (normalizedForCheck !== '' && gpaInfo.ready) {
      const numVal = Number(normalizedForCheck);
      if (Number.isFinite(numVal) && numVal > gpaInfo.max) {
        return;
      }
    }

    setForm((prev) => ({ ...prev, gpa: cleaned }));
  };

  const handleSiblingsChange = (val: YesNo) => {
    setForm((prev) => ({
      ...prev,
      hasSiblings: val,
      siblingsCount: val === 'no' ? '' : prev.siblingsCount,
    }));
  };

  const renderBreakdownIcon = (
    key: 'academic' | 'siblings' | 'aid' | 'geographic' | 'humanitarian'
  ) => {
    if (key === 'academic') return <GraduationCap />;
    if (key === 'siblings') return <Users />;
    if (key === 'aid') return <Wallet />;
    if (key === 'geographic') return <MapPin />;
    return <HeartHandshake />;
  };

  // Dynamic visual step counter for conditional questions
  let stepCounter = 0;
  const nextStep = () => {
    stepCounter += 1;
    return `${toArabicDigits(stepCounter)}.`;
  };

  return (
    <div className="loans-calc-root" dir="rtl">
      {/* العلامة المائية المكررة بالخلفية */}
      {showWatermark && (
        <div className="site-watermark" aria-hidden="true">
          <div className="site-watermark-grid">
            {[0, 1].map((idx) => (
              <div key={idx} className="site-watermark-stamp">
                <div className="site-watermark-logos">
                  <img src={BRAND_LOGOS.engineering} alt="" referrerPolicy="no-referrer" />
                  <img src={BRAND_LOGOS.tasharak} alt="" referrerPolicy="no-referrer" />
                </div>
                <span className="site-watermark-text">
                  لجنة كلية الهندسة • التجمع الشبابي تشارك
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* الترويسة الخمرية */}
      <header className="site-header">
        <div className="header-inner">
          {(showHeaderBackButton || showHeaderGpaButton) && (
            <div className="calc-back-portal-btn flex flex-wrap items-center justify-between gap-2 mb-2">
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

              {showHeaderGpaButton && (
                <button
                  type="button"
                  onClick={onOpenGpaCalculator}
                  className="min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#FFA800] hover:bg-[#e59700] text-[#3F0007] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <Calculator className="w-3.5 h-3.5 shrink-0" />
                  <span>حاسبة المعدل الجامعي</span>
                </button>
              )}
            </div>
          )}

          <h1 className="site-title">{siteTitle}</h1>
          <p className="site-subtitle">{siteSubtitle}</p>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="page-container">
        {admin?.maintenanceMode ? (
          <section className="panel">
            <div className="flex flex-col items-center text-center gap-3 py-6">
              <div className="w-14 h-14 rounded-2xl bg-[#960112]/10 text-[#960112] flex items-center justify-center">
                <Wrench className="w-7 h-7" />
              </div>
              <h2 className="panel-heading">تحديث طارئ</h2>
              <p className="disclaimer-text max-w-xl">
                {admin.maintenanceMessage?.trim() ||
                  'يتم تحديث حاسبة نقاط القروض والمنح حالياً، يرجى المحاولة بعد قليل.'}
              </p>
              <button
                type="button"
                onClick={onBackToPortal}
                className="btn btn-primary mt-2"
                style={{ flex: 'none' }}
              >
                العودة للبوابة الرئيسية
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* التنويه */}
            {!hiddenSet.has('disclaimer') && (
              <section className="disclaimer-box" aria-labelledby="loans-disclaimer-title">
                <div className="disclaimer-header">
                  <Info className="disclaimer-icon" aria-hidden="true" />
                  <h2 className="disclaimer-title" id="loans-disclaimer-title">
                    {disclaimerTitle}
                  </h2>
                </div>
                <p className="disclaimer-text">{disclaimerText}</p>
              </section>
            )}

            {/* مساحة النموذج والنتيجة المدمجة */}
            {!hiddenSet.has('calculator') && (
              <div className="calculator-layout">
                {/* بطاقة البيانات والنتيجة */}
                <section
                  className={`panel form-panel-wrapper ${
                    mobileUnifiedCard ? 'is-mobile-unified' : ''
                  }`}
                  aria-labelledby="loans-form-heading"
                >
                  <div className="form-panel-header">
                    <div className="mb-2">
                      <AnimatedSectionHeading id="loans-form-heading" title={formHeading} />
                    </div>
                    <p className="panel-subheading">{formSubheading}</p>
                  </div>

                  <form className="calc-form" onSubmit={handleSubmit} noValidate>
                    <div
                      className={`calc-form-grid ${
                        desktopGridColumns === '1' ? 'is-single-col-desktop' : ''
                      } ${mobileUnifiedCard ? 'is-mobile-unified' : ''}`}
                    >
                    {/* 1. نوع شهادة الثانوية العامة */}
                    <div className="question-block">
                      <span className="question-label" id="label-certificate-type">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>نوع شهادة الثانوية العامة</span>
                      </span>
                      <div
                        className="choice-grid"
                        role="radiogroup"
                        aria-labelledby="label-certificate-type"
                      >
                        {(
                          [
                            { value: 'jordanian', label: 'أردنية' },
                            { value: 'non_jordanian', label: 'غير أردنية' },
                          ] as { value: CertificateType; label: string }[]
                        ).map((opt) => (
                          <label key={opt.value} className="choice-option">
                            <input
                              type="radio"
                              name="certificateType"
                              value={opt.value}
                              checked={form.certificateType === opt.value}
                              onChange={() =>
                                setForm((prev) => ({ ...prev, certificateType: opt.value }))
                              }
                            />
                            <span className="choice-card">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      {form.certificateType === 'non_jordanian' && showForeignDistrictNote && (
                        <p className="field-hint">{foreignDistrictNote}</p>
                      )}
                      {hasSubmitted && result.errors.certificateType && (
                        <p className="field-error" role="alert">
                          {result.errors.certificateType}
                        </p>
                      )}
                    </div>

                    {/* 2. لواء مدرسة الثانوية / مكان الإقامة */}
                    {Boolean(form.certificateType) && (
                      <div className="question-block">
                        <label className="question-label" htmlFor="school-district-select">
                          <span className="step-index tabular-nums">{nextStep()}</span>
                          <span>
                            {form.certificateType === 'non_jordanian'
                              ? 'لواء مكان الإقامة الرسمي للأسرة داخل الأردن'
                              : 'لواء مدرسة الثانوية'}
                          </span>
                        </label>
                        <select
                          id="school-district-select"
                          name="schoolDistrict"
                          value={form.schoolDistrictKey}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, schoolDistrictKey: e.target.value }))
                          }
                          className={`field-control ${
                            hasSubmitted && result.errors.schoolDistrictKey ? 'is-invalid' : ''
                          }`}
                        >
                          <option value="">اختر اللواء...</option>
                          {LOANS_GRANTS_DATA.regions.map((region) =>
                            region.governorates.map((gov) => (
                              <optgroup
                                key={gov.id}
                                label={`${gov.name} (${region.name})`}
                              >
                                {gov.districts.map((dist) => {
                                  const key = `${gov.id}::${dist}`;
                                  return (
                                    <option key={key} value={key}>
                                      {dist}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            ))
                          )}
                        </select>
                        {form.certificateType === 'jordanian' && showSchoolDistrictNote && (
                          <p className="field-hint">{schoolDistrictNote}</p>
                        )}
                        {showSelectedDistrictMeta && selectedDistrict && (
                          <p className="field-meta-line">
                            المحافظة: {selectedDistrict.governorate} • الإقليم:{' '}
                            {selectedDistrict.region}
                          </p>
                        )}
                        {hasSubmitted && result.errors.schoolDistrictKey && (
                          <p className="field-error" role="alert">
                            {result.errors.schoolDistrictKey}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 3. نوع المؤسسة */}
                    <div className="question-block">
                      <span className="question-label" id="label-institution-type">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>نوع المؤسسة</span>
                      </span>
                      <div
                        className="choice-grid"
                        role="radiogroup"
                        aria-labelledby="label-institution-type"
                      >
                        {(
                          [
                            { value: 'university', label: 'جامعة حكومية' },
                            { value: 'college', label: 'كلية حكومية' },
                          ] as { value: InstitutionType; label: string }[]
                        ).map((opt) => (
                          <label key={opt.value} className="choice-option">
                            <input
                              type="radio"
                              name="institutionType"
                              value={opt.value}
                              checked={form.institutionType === opt.value}
                              onChange={() => handleInstitutionTypeChange(opt.value)}
                            />
                            <span className="choice-card">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      {hasSubmitted && result.errors.institutionType && (
                        <p className="field-error" role="alert">
                          {result.errors.institutionType}
                        </p>
                      )}
                    </div>

                    {/* 4. المؤسسة التعليمية */}
                    {Boolean(form.institutionType) && (
                      <div className="question-block">
                        <label className="question-label" htmlFor="institution-select">
                          <span className="step-index tabular-nums">{nextStep()}</span>
                          <span>المؤسسة التعليمية</span>
                        </label>
                        <select
                          id="institution-select"
                          name="institutionId"
                          value={form.institutionId}
                          onChange={(e) => handleInstitutionChange(e.target.value)}
                          className={`field-control ${
                            hasSubmitted && result.errors.institutionId ? 'is-invalid' : ''
                          }`}
                        >
                          <option value="">اختر المؤسسة التعليمية...</option>
                          {institutionsList.map((inst) => (
                            <option key={inst.id} value={inst.id}>
                              {inst.name}
                            </option>
                          ))}
                        </select>
                        {showMultiBranchGeneralNote &&
                          !selectedInstitution &&
                          form.institutionType === 'university' && (
                            <p className="field-hint">{multiBranchGeneralNote}</p>
                          )}
                        {showMultiBranchSelectedNote &&
                          selectedInstitution &&
                          selectedInstitution.branches.length > 1 && (
                            <p className="field-hint">{multiBranchSelectedNote}</p>
                          )}
                        {showInstitutionMeta &&
                          selectedInstitution &&
                          selectedInstitution.branches.length === 1 &&
                          selectedBranch && (
                            <p className="field-meta-line">
                              اللواء: {selectedBranch.district} • المحافظة:{' '}
                              {selectedBranch.governorate} • {selectedBranch.gradingLabel}
                            </p>
                          )}
                        {hasSubmitted && result.errors.institutionId && (
                          <p className="field-error" role="alert">
                            {result.errors.institutionId}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 5. الفرع (للمؤسسات متعددة الفروع فقط) */}
                    {selectedInstitution && selectedInstitution.branches.length > 1 && (
                      <div className="question-block">
                        <label className="question-label" htmlFor="branch-select">
                          <span className="step-index tabular-nums">{nextStep()}</span>
                          <span>الفرع</span>
                        </label>
                        <select
                          id="branch-select"
                          name="branchId"
                          value={form.branchId}
                          onChange={(e) => handleBranchChange(e.target.value)}
                          className={`field-control ${
                            hasSubmitted && result.errors.branchId ? 'is-invalid' : ''
                          }`}
                        >
                          <option value="">اختر فرع المؤسسة...</option>
                          {selectedInstitution.branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>
                              {branch.name}
                            </option>
                          ))}
                        </select>
                        {showInstitutionMeta && selectedBranch && (
                          <p className="field-meta-line">
                            اللواء: {selectedBranch.district} • المحافظة:{' '}
                            {selectedBranch.governorate} • {selectedBranch.gradingLabel}
                          </p>
                        )}
                        {hasSubmitted && result.errors.branchId && (
                          <p className="field-error" role="alert">
                            {result.errors.branchId}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 6. حالة الطالب */}
                    <div className="question-block">
                      <span className="question-label" id="label-student-status">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>حالة الطالب</span>
                      </span>
                      <div
                        className="choice-grid"
                        role="radiogroup"
                        aria-labelledby="label-student-status"
                      >
                        {(
                          [
                            { value: 'freshman', label: 'مستجد' },
                            { value: 'continuing', label: 'غير مستجد' },
                          ] as { value: StudentStatus; label: string }[]
                        ).map((opt) => (
                          <label key={opt.value} className="choice-option">
                            <input
                              type="radio"
                              name="studentStatus"
                              value={opt.value}
                              checked={form.studentStatus === opt.value}
                              onChange={() => handleStudentStatusChange(opt.value)}
                            />
                            <span className="choice-card">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      {hasSubmitted && result.errors.studentStatus && (
                        <p className="field-error" role="alert">
                          {result.errors.studentStatus}
                        </p>
                      )}
                    </div>

                    {/* 7. التخصص (لغير المستجدين فقط) */}
                    {form.studentStatus === 'continuing' && (
                      <div className="question-block">
                        <span className="question-label" id="label-major">
                          <span className="step-index tabular-nums">{nextStep()}</span>
                          <span>التخصص</span>
                        </span>
                        <div
                          className="choice-grid single-col-mobile"
                          role="radiogroup"
                          aria-labelledby="label-major"
                        >
                          {(
                            [
                              { value: 'medicine_dentistry', label: 'طب بشري أو طب أسنان' },
                              { value: 'other', label: 'تخصص آخر' },
                            ] as { value: MajorType; label: string }[]
                          ).map((opt) => (
                            <label key={opt.value} className="choice-option">
                              <input
                                type="radio"
                                name="majorType"
                                value={opt.value}
                                checked={form.majorType === opt.value}
                                onChange={() =>
                                  setForm((prev) => ({ ...prev, majorType: opt.value }))
                                }
                              />
                              <span className="choice-card">{opt.label}</span>
                            </label>
                          ))}
                        </div>
                        {hasSubmitted && result.errors.majorType && (
                          <p className="field-error" role="alert">
                            {result.errors.majorType}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 8. المعدل */}
                    <div className="question-block">
                      <label className="question-label" htmlFor="gpa-input">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>{gpaInfo.title}</span>
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        id="gpa-input"
                        name="gpa"
                        disabled={!gpaInfo.ready}
                        value={form.gpa}
                        onChange={(e) => handleGpaInputChange(e.target.value)}
                        onBlur={() => setGpaTouched(true)}
                        className={`field-control tabular-nums ${
                          (hasSubmitted || gpaTouched) && result.errors.gpa ? 'is-invalid' : ''
                        }`}
                        placeholder={
                          !gpaInfo.ready
                            ? 'اختر المؤسسة وحالة الطالب أولاً'
                            : gpaInfo.formulaKey === 'scale_4'
                            ? 'من ٢ إلى ٤ (مثال: ٣٫٢٥)'
                            : gpaInfo.formulaKey === 'scale_4_2'
                            ? 'من ٢ إلى ٤٫٢ (مثال: ٣٫٥)'
                            : `من ${toArabicDigits(gpaInfo.min)} إلى ${toArabicDigits(gpaInfo.max)}`
                        }
                        autoComplete="off"
                      />
                      <p className="field-hint">{gpaInfo.hint}</p>
                      {form.studentStatus === 'freshman' &&
                        form.certificateType === 'non_jordanian' &&
                        showForeignGpaEquivalencyNote && (
                          <p className="field-meta-line">{foreignGpaEquivalencyNote}</p>
                        )}
                      {(hasSubmitted || gpaTouched) && result.errors.gpa && (
                        <p className="field-error" role="alert">
                          {result.errors.gpa}
                        </p>
                      )}
                    </div>

                    {/* 9. الإخوة على مقاعد الدراسة */}
                    <div className="question-block">
                      <span className="question-label" id="label-siblings">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>هل لديك إخوة على مقاعد الدراسة؟</span>
                      </span>
                      <div
                        className="choice-grid"
                        role="radiogroup"
                        aria-labelledby="label-siblings"
                      >
                        {(
                          [
                            { value: 'yes', label: 'نعم' },
                            { value: 'no', label: 'لا' },
                          ] as { value: YesNo; label: string }[]
                        ).map((opt) => (
                          <label key={opt.value} className="choice-option">
                            <input
                              type="radio"
                              name="hasSiblings"
                              value={opt.value}
                              checked={form.hasSiblings === opt.value}
                              onChange={() => handleSiblingsChange(opt.value)}
                            />
                            <span className="choice-card">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      {showSiblingsNote && <p className="field-hint">{siblingsNoteText}</p>}
                      {hasSubmitted && result.errors.hasSiblings && (
                        <p className="field-error" role="alert">
                          {result.errors.hasSiblings}
                        </p>
                      )}

                      {form.hasSiblings === 'yes' && (
                        <div className="sub-question">
                          <span className="sub-label" id="label-siblings-count">
                            عدد الإخوة الدارسين
                          </span>
                          <div
                            className="choice-grid"
                            role="radiogroup"
                            aria-labelledby="label-siblings-count"
                          >
                            {LOANS_GRANTS_DATA.scoring.siblings.options.map((opt) => (
                              <label key={opt.value} className="choice-option">
                                <input
                                  type="radio"
                                  name="siblingsCount"
                                  value={opt.value}
                                  checked={
                                    form.siblingsCount === opt.value ||
                                    (opt.value === '2' && form.siblingsCount === '3plus')
                                  }
                                  onChange={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      siblingsCount: opt.value as SiblingsCount,
                                    }))
                                  }
                                />
                                <span className="choice-card">{opt.label}</span>
                              </label>
                            ))}
                          </div>
                          {hasSubmitted && result.errors.siblingsCount && (
                            <p className="field-error" role="alert">
                              {result.errors.siblingsCount}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 10. المعونة الوطنية / الدعم التكميلي */}
                    <div className="question-block">
                      <span className="question-label" id="label-aid">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>هل تستفيد من المعونة الوطنية أو الدعم التكميلي؟</span>
                      </span>
                      <div className="choice-grid" role="radiogroup" aria-labelledby="label-aid">
                        {(
                          [
                            { value: 'yes', label: 'نعم' },
                            { value: 'no', label: 'لا' },
                          ] as { value: YesNo; label: string }[]
                        ).map((opt) => (
                          <label key={opt.value} className="choice-option">
                            <input
                              type="radio"
                              name="hasAid"
                              value={opt.value}
                              checked={form.hasAid === opt.value}
                              onChange={() => setForm((prev) => ({ ...prev, hasAid: opt.value }))}
                            />
                            <span className="choice-card">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      {hasSubmitted && result.errors.hasAid && (
                        <p className="field-error" role="alert">
                          {result.errors.hasAid}
                        </p>
                      )}
                    </div>

                    {/* 11. الحالة الإنسانية */}
                    <div className="question-block">
                      <label className="question-label" htmlFor="humanitarian-select">
                        <span className="step-index tabular-nums">{nextStep()}</span>
                        <span>
                          الحالة الإنسانية <span className="optional-tag">(اختيارية)</span>
                        </span>
                      </label>
                      <select
                        id="humanitarian-select"
                        name="humanitarianCase"
                        value={form.humanitarianCase}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            humanitarianCase: e.target.value as HumanitarianCaseId,
                          }))
                        }
                        className="field-control"
                      >
                        {LOANS_GRANTS_DATA.scoring.humanitarian.cases.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      {showHumanitarianNote && (
                        <p className="field-hint">{humanitarianNoteText}</p>
                      )}
                    </div>
                    </div>

                    {/* أزرار الحساب والمسح */}
                    <div className="form-actions">
                      <button type="submit" className="btn btn-primary">
                        <Calculator className="btn-icon" aria-hidden="true" />
                        <span>احسب النقاط</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-reset-compact"
                        onClick={handleReset}
                      >
                        مسح البيانات
                      </button>
                    </div>
                  </form>

                  {/* النتيجة المدمجة في بطاقة موحدة مرتبة مع خياري عرض التفاصيل وتنزيل نسخة فقط */}
                  {hasSubmitted && (
                    <div
                      ref={resultSectionRef}
                      className="inline-result-section"
                      aria-live="polite"
                    >
                      {!result.isFormValid ? (
                        <div className="result-error-banner" role="alert">
                          <strong>تعذر احتساب النتيجة بسبب البيانات التالية:</strong>
                          <ul>
                            {result.errorMessages.map((msg, i) => (
                              <li key={i}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="result-unified-card">
                          {showWatermark && (
                            <div className="result-watermark-layer" aria-hidden="true">
                              <div className="result-watermark-stamp">
                                <div className="result-watermark-logos">
                                  <img
                                    src={BRAND_LOGOS.engineering}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                  />
                                  <img
                                    src={BRAND_LOGOS.tasharak}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                <span className="result-watermark-text">
                                  لجنة كلية الهندسة • التجمع الشبابي تشارك
                                </span>
                              </div>
                            </div>
                          )}

                          <div className="print-cert-header" aria-hidden="true">
                            <img
                              src={BRAND_LOGOS.engineering}
                              alt=""
                              className="print-cert-logo"
                              referrerPolicy="no-referrer"
                            />
                            <div className="print-cert-title-wrap">
                              <strong className="print-cert-title">
                                شهادة تقدير نقاط المنح والقروض الداخلية
                              </strong>
                              <span className="print-cert-sub">نتيجة تقديرية غير رسمية</span>
                            </div>
                            <img
                              src={BRAND_LOGOS.tasharak}
                              alt=""
                              className="print-cert-logo"
                              referrerPolicy="no-referrer"
                            />
                          </div>

                          {/* رأس النتيجة التقديرية */}
                          <div className="result-editorial-header">
                            <div className="result-editorial-meta">
                              <p className="result-editorial-title">{resultHeading}</p>
                              <p className="result-editorial-sub">
                                {result.summaryLines.institutionLabel} · {result.summaryLines.statusLabel}
                              </p>
                            </div>
                            <div className="result-editorial-score-wrap">
                              <span className="result-editorial-score tabular-nums">
                                {toArabicDigits(Math.round(animatedTotal))}
                              </span>
                              <span className="result-editorial-scale tabular-nums">
                                من {toArabicDigits(result.maxScalePoints)}
                              </span>
                            </div>
                          </div>

                          {showScoreMeter && (
                            <div className="result-score-meter px-4 pb-3" aria-hidden="true">
                              <div className="result-score-meter-track bg-[#6A000C]/15">
                                <div
                                  className="result-score-meter-fill"
                                  style={{
                                    transform: `scaleX(${Math.max(
                                      0.02,
                                      Math.min(1, result.finalTotalPoints / result.maxScalePoints)
                                    )})`,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {result.hasHumanitarianBonus && (
                            <div className="result-editorial-base-row">
                              <span>المجموع الأساسي (بدون الحالة الإنسانية):</span>
                              <strong className="tabular-nums">
                                {toArabicDigits(result.baseTotalPoints)} من {toArabicDigits(1000)}
                              </strong>
                            </div>
                          )}

                          {/* التفاصيل داخل نفس البطاقة عند الضغط على «عرض التفاصيل» */}
                          {(forceBreakdownOpen || isDetailsExpanded) && (
                            <div className="result-unified-details">
                              <ul className="breakdown-list">
                                {result.breakdown.map((item) => (
                                  <li key={item.key} className="breakdown-item">
                                    <div className="breakdown-main">
                                      <span className="breakdown-icon" aria-hidden="true">
                                        {renderBreakdownIcon(item.key)}
                                      </span>
                                      <div className="breakdown-info">
                                        <span className="breakdown-title">{item.title}</span>
                                        <span className="breakdown-detail">{item.detail}</span>
                                      </div>
                                    </div>
                                    <div className="breakdown-points tabular-nums">
                                      {toArabicDigits(item.points)}{' '}
                                      <span className="breakdown-max">
                                        / {toArabicDigits(item.maxPoints)}
                                      </span>
                                    </div>
                                  </li>
                                ))}
                              </ul>

                              <div className="result-meta-summary mt-3">
                                <div>
                                  <strong>نوع الشهادة:</strong> {result.summaryLines.certificateLabel}
                                </div>
                                <div>
                                  <strong>اللواء المعتمد:</strong> {result.summaryLines.districtLabel} (
                                  {result.summaryLines.districtMetaLabel})
                                </div>
                                <div>
                                  <strong>المؤسسة والفرع:</strong> {result.summaryLines.institutionLabel} —{' '}
                                  {result.summaryLines.branchLabel}
                                </div>
                                <div>
                                  <strong>تفاصيل المؤسسة ونظام التقدير:</strong>{' '}
                                  {result.summaryLines.branchMetaLabel}
                                </div>
                                <div>
                                  <strong>حالة الطالب:</strong> {result.summaryLines.statusLabel} ·{' '}
                                  <strong>العلاقة الجغرافية:</strong>{' '}
                                  {result.summaryLines.geoRelationLabel}
                                </div>
                                <div>
                                  <strong>احتساب الإخوة:</strong> يُحتسب ١٠٠ نقطة للأخ الواحد، و٢٠٠ نقطة لأكثر من أخ (الحد الأقصى أخوين)، للدارسين في الجامعات أو الكليات الحكومية أو الخاصة داخل الأردن أو خارجه.
                                </div>
                                {form.certificateType === 'non_jordanian' && (
                                  <div>
                                    <strong>ملاحظة الشهادة غير الأردنية:</strong> {foreignDistrictNote}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* خياران فقط بالأسفل داخل نفس البطاقة: عرض التفاصيل + تنزيل نسخة */}
                          {(showBreakdownButton || showPrintButtons) && (
                            <div className="result-actions result-unified-actions">
                              {showBreakdownButton && (
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  onClick={() => setIsDetailsExpanded((prev) => !prev)}
                                  aria-expanded={forceBreakdownOpen || isDetailsExpanded}
                                >
                                  <ChevronDown
                                    className={`btn-icon transition-transform duration-200 ${
                                      forceBreakdownOpen || isDetailsExpanded ? 'rotate-180' : ''
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {forceBreakdownOpen || isDetailsExpanded
                                      ? 'إخفاء التفاصيل'
                                      : 'عرض التفاصيل'}
                                  </span>
                                </button>
                              )}

                              {showPrintButtons && (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  onClick={() =>
                                    void downloadLoansOfflineHtml(result, siteTitle, disclaimerTitle)
                                  }
                                >
                                  <Download className="btn-icon" aria-hidden="true" />
                                  <span>تنزيل نسخة</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* شروط أهلية الطالب */}
            {!hiddenSet.has('eligibility') && (
              <section
                className="eligibility-section"
                aria-labelledby="loans-eligibility-heading"
              >
                <button
                  type="button"
                  className="eligibility-toggle"
                  aria-expanded={isEligibilityOpen}
                  aria-controls="loans-eligibility-content"
                  onClick={() => setIsEligibilityOpen((prev) => !prev)}
                >
                  <AnimatedSectionHeading
                    as="span"
                    id="loans-eligibility-heading"
                    title={eligibilityTitle}
                    className="!text-base sm:!text-xl"
                  />
                  <ChevronDown className="toggle-chevron" aria-hidden="true" />
                </button>
                <div
                  id="loans-eligibility-content"
                  className={`eligibility-content ${isEligibilityOpen ? 'is-open' : ''}`}
                  aria-hidden={!isEligibilityOpen}
                >
                  <div className="eligibility-content-inner">
                    <ol className="eligibility-list">
                      {eligibilityConditions.map((cond, idx) => (
                        <li key={idx}>{cond}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>
            )}
            {/* بطاقة الانتقال إلى حاسبة المعدل (مخفية افتراضياً، مفعلة حسب اختيار الأدمن) */}
            {showCalculatorLink && onOpenGpaCalculator && (
              <div className="featured-calc-link-wrap">
                <button
                  type="button"
                  onClick={onOpenGpaCalculator}
                  className="featured-calc-link-card"
                >
                  <div className="featured-calc-link-main">
                    <span className="featured-calc-link-icon" aria-hidden="true">
                      <Award className="w-5 h-5" />
                    </span>
                    <div className="featured-calc-link-text">
                      <span className="featured-calc-link-title">
                        {admin?.calculatorLinkTitle?.trim() ||
                          config.gpaCalculatorTitle ||
                          'حاسبة المعدل الجامعي الشاملة'}
                      </span>
                      <span className="featured-calc-link-sub">
                        {admin?.calculatorLinkSubtitle?.trim() ||
                          'احسب معدلك الفصلي والتراكمي بدقة لجميع الجامعات والكليات الحكومية الأردنية'}
                      </span>
                    </div>
                  </div>
                  <ArrowLeft className="featured-calc-link-arrow" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* الذيل */}
      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-credit">{footerLine}</p>
          {showFooterLogos && (showCommitteeLogo || showTasharukLogo) && (
            <div className="footer-logos">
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
                        <mask id="loans-footer-union-mask-top">
                          <rect x="-120" y="-120" width="240" height="240" fill="white" />
                          <g clipPath="url(#loans-footer-union-clip-right)">
                            <circle cx="0" cy="34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                          </g>
                        </mask>
                        <mask id="loans-footer-union-mask-bottom">
                          <rect x="-120" y="-120" width="240" height="240" fill="white" />
                          <g clipPath="url(#loans-footer-union-clip-left)">
                            <circle cx="0" cy="-34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                          </g>
                        </mask>
                        <clipPath id="loans-footer-union-clip-left">
                          <rect x="-120" y="-120" width="120" height="240" />
                        </clipPath>
                        <clipPath id="loans-footer-union-clip-right">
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
                          mask="url(#loans-footer-union-mask-top)"
                        />
                        <circle
                          cx="0"
                          cy="34"
                          r="40"
                          stroke={footerAccentColor}
                          strokeWidth="5.6"
                          mask="url(#loans-footer-union-mask-bottom)"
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
                    className={`loans-footer-between-stage flex items-center justify-center gap-3 sm:gap-4 select-none ${
                      isFooterUnionUnited ? 'is-united' : ''
                    }`}
                  >
                    {/* شعار لجنة كلية الهندسة */}
                    <div
                      aria-label="لجنة كلية الهندسة"
                      className={`loans-footer-between-logo flex items-center justify-center shrink-0 ${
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

                    {/* الحلقتان الصفراوان المتشابكتان بين الشعارين */}
                    <div className="loans-footer-between-rings shrink-0 flex items-center justify-center">
                      <svg
                        viewBox="-48 -28 96 56"
                        fill="none"
                        aria-hidden="true"
                        className="w-14 h-9 sm:w-16 sm:h-10 overflow-visible"
                      >
                        <defs>
                          <mask id="loans-between-mask-left">
                            <rect x="-70" y="-50" width="140" height="100" fill="white" />
                            <g clipPath="url(#loans-between-clip-top)">
                              <circle cx="15" cy="0" r="20" stroke="black" strokeWidth="7" fill="none" />
                            </g>
                          </mask>
                          <mask id="loans-between-mask-right">
                            <rect x="-70" y="-50" width="140" height="100" fill="white" />
                            <g clipPath="url(#loans-between-clip-bottom)">
                              <circle cx="-15" cy="0" r="20" stroke="black" strokeWidth="7" fill="none" />
                            </g>
                          </mask>
                          <clipPath id="loans-between-clip-top">
                            <rect x="-70" y="-50" width="140" height="50" />
                          </clipPath>
                          <clipPath id="loans-between-clip-bottom">
                            <rect x="-70" y="0" width="140" height="50" />
                          </clipPath>
                        </defs>
                        <circle
                          cx="-15"
                          cy="0"
                          r="20"
                          stroke={footerAccentColor}
                          strokeWidth="4.2"
                          mask="url(#loans-between-mask-left)"
                        />
                        <circle
                          cx="15"
                          cy="0"
                          r="20"
                          stroke={footerAccentColor}
                          strokeWidth="4.2"
                          mask="url(#loans-between-mask-right)"
                        />
                      </svg>
                    </div>

                    {/* شعار التجمع الشبابي تشارك */}
                    <div
                      aria-label="التجمع الشبابي تشارك"
                      className={`loans-footer-between-logo flex items-center justify-center shrink-0 ${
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

export default LoansCalculatorPage;
