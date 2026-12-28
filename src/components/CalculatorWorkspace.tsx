import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Layers,
  Award,
  RefreshCw,
  Calculator,
  ChevronDown,
} from 'lucide-react';
import { BRAND_LOGOS, CalculatorSiteConfig } from '../data/defaultConfig';
import {
  JORDAN_PUBLIC_UNIVERSITIES,
  UniversityProfile,
} from '../data/universities';
import {
  CalculatorState,
  CourseInput,
  GpaCalculationResult,
} from '../engine/gpaCalculator';
import { formatGpaArabic, toArabicDigits } from '../utils/arabicNumbers';
import { GpaCalculatorAdminConfig } from '../types';
import { AnimatedSectionHeading } from './AnimatedSectionHeading';

interface CalculatorWorkspaceProps {
  config: CalculatorSiteConfig;
  adminConfig?: GpaCalculatorAdminConfig;
  state: CalculatorState;
  university: UniversityProfile;
  result: GpaCalculationResult;
  onChangeState: (updater: (prev: CalculatorState) => CalculatorState) => void;
  onPrintCertificate?: () => void;
  onDownloadOfflineHtml: () => void;
  onResetForm: () => void;
}

function useAnimatedCounter(target: number, enabled: boolean, duration = 560) {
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
    if (Math.abs(diff) < 0.0001) {
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const current = startVal + diff * eased;
      setDisplay(current);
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

export function CalculatorWorkspace({
  config,
  adminConfig,
  state,
  university,
  result,
  onChangeState,
  onDownloadOfflineHtml,
  onResetForm,
}: CalculatorWorkspaceProps) {
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const showProgressBar = adminConfig?.showProgressBar === true;
  const showRetakeOption = adminConfig?.showRetakeOption !== false;
  const forceBreakdownOpen = adminConfig?.showResultBreakdown === true;
  const showBreakdownButton = adminConfig?.showBreakdownButton !== false;
  const showScoreMeter = adminConfig?.showScoreMeter === true;
  const showPrintButtons = adminConfig?.showPrintButtons !== false;

  const targetPrimaryScore = !result.isValid
    ? 0
    : result.mode === 'semester_only'
    ? result.semesterGpa
    : result.mode === 'target_planner'
    ? Math.max(0, result.targetRequiredSemesterGpa ?? 0)
    : result.cumulativeGpa;

  const animatedPrimary = useAnimatedCounter(targetPrimaryScore, hasSubmitted && result.isValid);
  const isComplete = result.completionRatio >= 0.999 && result.isValid;
  const includeCumulative = state.mode === 'cumulative_and_semester';
  const usePercentageField = university.scaleType === 'percentage';

  const handleUniversitySelect = (uniId: string) => {
    const nextUni = JORDAN_PUBLIC_UNIVERSITIES.find((u) => u.id === uniId) ?? university;
    onChangeState((prev) => ({
      ...prev,
      universityId: uniId,
      inputFormat: nextUni.scaleType === 'percentage' ? 'percentage' : 'letter',
      courses: prev.courses.map((c) => ({
        ...c,
        gradeSymbol: nextUni.grades[0]?.symbol ?? '',
        oldGradeSymbol: nextUni.grades[nextUni.grades.length - 1]?.symbol ?? '',
      })),
    }));
  };

  const handleAddCourse = () => {
    const nextId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const defaultSymbol = university.grades[2]?.symbol ?? university.grades[0]?.symbol ?? '';
    const defaultOldSymbol = university.grades[university.grades.length - 1]?.symbol ?? '';
    const newCourse: CourseInput = {
      id: nextId,
      name: '',
      credits: 3,
      gradeSymbol: defaultSymbol,
      percentValue: university.scaleType === 'percentage' ? '78' : '',
      isRetake: false,
      oldGradeSymbol: defaultOldSymbol,
      oldPercentValue: university.scaleType === 'percentage' ? '45' : '',
    };
    onChangeState((prev) => ({
      ...prev,
      courses: [...prev.courses, newCourse],
    }));
  };

  const handleRemoveCourse = (courseId: string) => {
    onChangeState((prev) => ({
      ...prev,
      courses: prev.courses.length > 1 ? prev.courses.filter((c) => c.id !== courseId) : prev.courses,
    }));
  };

  const handleCoursePatch = (courseId: string, patch: Partial<CourseInput>) => {
    onChangeState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === courseId ? { ...c, ...patch } : c)),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setIsDetailsExpanded(forceBreakdownOpen);
    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleResetAll = () => {
    setHasSubmitted(false);
    setIsDetailsExpanded(false);
    onResetForm();
  };

  const maxScaleText =
    university.scaleType === 'percentage'
      ? '100%'
      : toArabicDigits(university.maxScale.toFixed(2));
  const modeLabel =
    result.mode === 'semester_only'
      ? 'المعدل الفصلي'
      : result.mode === 'target_planner'
      ? 'المعدل الفصلي المطلوب للهدف'
      : 'المعدل التراكمي الجديد';
  const detailsOpen = forceBreakdownOpen || isDetailsExpanded;

  return (
    <section className="gpa-open-workspace" aria-label="حاسبة المعدل الجامعي">
      <form onSubmit={handleSubmit} noValidate className="space-y-5 sm:space-y-6">
        {/* اختيار الجامعة + مربع حساب المعدل التراكمي مباشرة على الخلفية البيضاء بدون بطاقة */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] md:items-end gap-3 sm:gap-5">
            <div className="space-y-3 min-w-0">
              <AnimatedSectionHeading
                id="gpa-university-heading"
                title="اختر جامعتك"
                className="!text-lg sm:!text-2xl"
              />
              <select
                id="gpa-university-select"
                aria-labelledby="gpa-university-heading"
                value={state.universityId}
                onChange={(e) => handleUniversitySelect(e.target.value)}
                className="w-full h-[46px] px-3.5 bg-white border border-[#6A000C]/45 rounded-xl text-sm font-bold text-[#3F0007] focus:outline-none focus:border-[#6A000C] focus:ring-2 focus:ring-[#FFA800]/35"
              >
                {JORDAN_PUBLIC_UNIVERSITIES.map((uni) => (
                  <option key={uni.id} value={uni.id}>
                    {uni.name} ({uni.scaleType === 'percentage' ? '100%' : toArabicDigits(uni.maxScale.toFixed(2))})
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-2.5 h-[46px] cursor-pointer select-none px-1 whitespace-nowrap">
              <input
                type="checkbox"
                checked={includeCumulative}
                onChange={(e) =>
                  onChangeState((prev) => ({
                    ...prev,
                    mode: e.target.checked ? 'cumulative_and_semester' : 'semester_only',
                  }))
                }
                className="h-5 w-5 accent-[#6A000C] rounded cursor-pointer shrink-0"
              />
              <span className="text-sm sm:text-base font-extrabold text-[#3F0007]">
                {adminConfig?.cumulativeOptionTitle?.trim() || 'حساب المعدل التراكمي'}
              </span>
            </label>
          </div>

          {/* خانات المعدل والساعات السابقة تظهر فقط عند تفعيل حساب المعدل التراكمي */}
          {includeCumulative && (
            <div className="eng-reveal grid grid-cols-2 gap-3 sm:gap-4 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="prev-gpa"
                  className="block text-xs sm:text-sm font-bold text-[#3F0007] truncate"
                >
                  المعدل السابق (من {maxScaleText})
                </label>
                <input
                  id="prev-gpa"
                  type="text"
                  inputMode="decimal"
                  placeholder={university.scaleType === 'percentage' ? '76.5' : '3.25'}
                  value={state.previousGpa}
                  onChange={(e) =>
                    onChangeState((prev) => ({ ...prev, previousGpa: e.target.value }))
                  }
                  className="w-full h-[44px] px-3 bg-white border border-[#6A000C]/35 rounded-xl text-sm font-bold tabular-nums-strict text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="prev-hours"
                  className="block text-xs sm:text-sm font-bold text-[#3F0007] truncate"
                >
                  الساعات المقطوعة سابقاً
                </label>
                <input
                  id="prev-hours"
                  type="text"
                  inputMode="numeric"
                  placeholder="48"
                  value={state.previousHours}
                  onChange={(e) =>
                    onChangeState((prev) => ({ ...prev, previousHours: e.target.value }))
                  }
                  className="w-full h-[44px] px-3 bg-white border border-[#6A000C]/35 rounded-xl text-sm font-bold tabular-nums-strict text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                />
              </div>
            </div>
          )}

          {/* شريط التقدم (مخفي افتراضياً) */}
          {showProgressBar && (
            <div className="eng-progress-wrapper space-y-1 pt-1">
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-[#5C3A3E]">
                <span>اكتمال بيانات الحساب</span>
                <span className="tabular-nums-strict font-bold text-[#3F0007]">
                  {toArabicDigits(Math.round(result.completionRatio * 100))}%
                </span>
              </div>
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-[#F5EAE8] border border-[rgba(63,0,7,0.14)] overflow-hidden">
                <div
                  className="h-full w-full eng-progress-fill rounded-full"
                  style={{
                    transform: `scaleX(${Math.max(0.04, result.completionRatio)})`,
                    background: isComplete
                      ? '#174E2B'
                      : 'linear-gradient(90deg, #6A000C 0%, #FFA800 100%)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* تفاصيل المساقات + بطاقة واحدة فقط للمساقات مفصولة بخط خمري */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <AnimatedSectionHeading
              id="gpa-courses-heading"
              title="تفاصيل المساقات"
              className="!text-lg sm:!text-2xl"
            />

            <button
              type="button"
              onClick={handleAddCourse}
              className="h-[38px] sm:h-[42px] px-3 sm:px-4 bg-[#6A000C] hover:bg-[#3F0007] text-white text-xs sm:text-sm font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>إضافة مساق</span>
            </button>
          </div>

          <div className="gpa-courses-card">
            {state.courses.map((course, idx) => (
              <div
                key={course.id}
                className={`gpa-course-row space-y-2.5 ${course.isRetake ? 'is-retake' : ''}`}
              >
                {/* اسم المساق + إعادة + حذف */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`اسم المساق ${toArabicDigits(idx + 1)} (مثال: تفاضل 1)`}
                    value={course.name}
                    onChange={(e) =>
                      handleCoursePatch(course.id, { name: e.target.value })
                    }
                    aria-label={`اسم المساق ${toArabicDigits(idx + 1)}`}
                    className="flex-1 min-w-0 h-[40px] px-3 bg-white border border-[rgba(63,0,7,0.24)] rounded-lg text-xs sm:text-sm font-semibold text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                  />

                  {showRetakeOption && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCoursePatch(course.id, { isRetake: !course.isRetake })
                      }
                      aria-pressed={course.isRetake}
                      title="تفعيل أو إلغاء احتساب المادة كمعادة"
                      className={`h-[40px] px-2.5 sm:px-3 shrink-0 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                        course.isRetake
                          ? 'bg-[#6A000C] text-white border-[#3F0007]'
                          : 'bg-white text-[#3F0007] border-[rgba(63,0,7,0.24)] hover:bg-[#FDF5E6]'
                      }`}
                    >
                      <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                      <span>إعادة</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemoveCourse(course.id)}
                    disabled={state.courses.length <= 1}
                    aria-label="حذف المساق"
                    className="h-[40px] w-[40px] shrink-0 inline-flex items-center justify-center rounded-lg border border-[rgba(63,0,7,0.24)] bg-white text-[#82000E] hover:bg-[#FFF0F1] disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* العلامة / التقدير وعدد الساعات */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-[#3F0007] mb-1">
                      {usePercentageField ? 'العلامة (%)' : 'التقدير'}
                    </label>
                    {usePercentageField ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="35 - 100"
                        value={course.percentValue}
                        onChange={(e) =>
                          handleCoursePatch(course.id, { percentValue: e.target.value })
                        }
                        className="w-full h-[40px] px-3 bg-white border border-[rgba(63,0,7,0.24)] rounded-lg text-xs sm:text-sm font-bold tabular-nums-strict text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                      />
                    ) : (
                      <select
                        value={course.gradeSymbol}
                        onChange={(e) =>
                          handleCoursePatch(course.id, { gradeSymbol: e.target.value })
                        }
                        className="w-full h-[40px] px-2.5 bg-white border border-[rgba(63,0,7,0.24)] rounded-lg text-xs sm:text-sm font-bold text-[#3F0007] focus:outline-none focus:border-[#6A000C]"
                      >
                        {university.grades.map((g) => (
                          <option key={g.symbol} value={g.symbol}>
                            {g.symbol} ({toArabicDigits(g.points.toFixed(2))})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-[#3F0007] mb-1">
                      عدد الساعات
                    </label>
                    <select
                      value={course.credits}
                      onChange={(e) =>
                        handleCoursePatch(course.id, { credits: Number(e.target.value) })
                      }
                      className="w-full h-[40px] px-2.5 bg-white border border-[rgba(63,0,7,0.24)] rounded-lg text-xs sm:text-sm font-bold tabular-nums-strict text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                    >
                      {[1, 2, 3, 4, 5, 6].map((h) => (
                        <option key={h} value={h}>
                          {toArabicDigits(h)} ساعات
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* خانة العلامة السابقة للمساق المعاد */}
                {course.isRetake && includeCumulative && (
                  <div className="eng-reveal pt-2 border-t border-[rgba(106,0,12,0.18)] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#3F0007]">
                      التقدير السابق المستبدل:
                    </span>
                    {usePercentageField ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="العلامة السابقة (%)"
                        value={course.oldPercentValue}
                        onChange={(e) =>
                          handleCoursePatch(course.id, { oldPercentValue: e.target.value })
                        }
                        className="w-32 sm:w-40 h-[38px] px-2.5 bg-white border border-[#6A000C]/45 rounded-lg text-xs sm:text-sm font-bold tabular-nums-strict text-[#23080B] focus:outline-none focus:border-[#6A000C]"
                      />
                    ) : (
                      <select
                        value={course.oldGradeSymbol}
                        onChange={(e) =>
                          handleCoursePatch(course.id, { oldGradeSymbol: e.target.value })
                        }
                        className="w-36 sm:w-44 h-[38px] px-2 bg-white border border-[#6A000C]/45 rounded-lg text-xs sm:text-sm font-bold text-[#3F0007] focus:outline-none focus:border-[#6A000C]"
                      >
                        {university.grades.map((g) => (
                          <option key={g.symbol} value={g.symbol}>
                            {g.symbol} ({toArabicDigits(g.points.toFixed(2))})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {course.isRetake && !includeCumulative && (
                  <div className="eng-reveal pt-1.5 border-t border-[rgba(106,0,12,0.18)] text-[11px] font-bold text-[#3F0007] line-clamp-2">
                    {adminConfig?.retakeSemesterNote?.trim() ||
                      'لحساب استبدال علامتها في التراكمي فعّل خيار «حساب المعدل التراكمي» أعلاه.'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* أزرار احسب المعدل ومسح البيانات جنب بعض (مسح البيانات أصغر) */}
        <div className="gpa-form-actions no-print">
          <button type="submit" className="gpa-btn gpa-btn-primary">
            <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>احسب المعدل</span>
          </button>
          <button
            type="button"
            className="gpa-btn gpa-btn-secondary gpa-btn-reset-compact"
            onClick={handleResetAll}
          >
            مسح البيانات
          </button>
        </div>
      </form>

      {/* النتيجة التقديرية تظهر بعد الضغط على «احسب المعدل» */}
      {hasSubmitted && (
        <div ref={resultSectionRef} className="gpa-inline-result" aria-live="polite">
          {!result.isValid && result.errors.length > 0 ? (
            <div className="rounded-xl bg-[#FFF0F1] border border-[#82000E]/30 p-3.5 space-y-1.5 text-xs sm:text-sm text-[#82000E]">
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>تعذر احتساب المعدل بسبب البيانات التالية:</span>
              </div>
              <ul className="list-disc pr-5 space-y-0.5 text-xs">
                {result.errors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err.message}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="result-unified-card">
              {config.layout.showWatermark && (
                <div className="eng-card-watermark" aria-hidden="true">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="flex items-center gap-3">
                      <img
                        src={BRAND_LOGOS.engineering}
                        alt=""
                        className="h-14 w-14 object-contain rounded-lg bg-white p-1"
                        referrerPolicy="no-referrer"
                      />
                      <img
                        src={BRAND_LOGOS.tasharak}
                        alt=""
                        className="h-14 w-14 object-contain rounded-lg bg-white p-1"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#3F0007]">
                      لجنة كلية الهندسة
                    </span>
                  </div>
                </div>
              )}

              <div className="result-editorial-header">
                <div className="result-editorial-meta">
                  <p className="result-editorial-title">{config.sections.resultTitle}</p>
                  <p className="result-editorial-sub">
                    {university.name} · {modeLabel} · {result.standingLabel}
                  </p>
                </div>
                <div className="result-editorial-score-wrap">
                  <span className="result-editorial-score tabular-nums-strict">
                    {formatGpaArabic(animatedPrimary, university.scaleType)}
                  </span>
                  <span className="result-editorial-scale tabular-nums-strict">
                    من {maxScaleText}
                  </span>
                </div>
              </div>

              {showScoreMeter && (
                <div className="px-4 py-3 bg-[#FFFCF6] border-b border-[rgba(106,0,12,0.14)]" aria-hidden="true">
                  <div className="h-2 w-full rounded-full bg-[#6A000C]/15 overflow-hidden">
                    <div
                      className="h-full w-full eng-gauge-fill rounded-full bg-gradient-to-l from-[#FFA800] to-[#6A000C]"
                      style={{
                        transform: `scaleX(${Math.max(0.03, result.scalePercent / 100)})`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="result-editorial-base-row">
                <span>
                  {result.mode === 'semester_only'
                    ? 'ساعات الفصل المسجلة:'
                    : 'ساعات الفصل / الإجمالي:'}
                </span>
                <strong className="tabular-nums-strict">
                  {result.mode === 'semester_only'
                    ? `${toArabicDigits(result.semesterCredits)} ساعة`
                    : `${toArabicDigits(result.semesterCredits)} / ${toArabicDigits(result.totalCumulativeCredits)} ساعة`}
                </strong>
              </div>

              {result.warnings.length > 0 && (
                <div className="px-4 py-2.5 bg-[#FFF6E5] border-b border-[#FFA800]/45 space-y-1 text-xs text-[#3F0007]">
                  {result.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2 leading-relaxed">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#6A000C] mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {detailsOpen && (
                <div className="result-unified-details space-y-2">
                  {[
                    {
                      icon: <TrendingUp className="h-4 w-4 text-[#6A000C]" />,
                      label: 'المعدل الفصلي',
                      value:
                        result.mode === 'target_planner'
                          ? formatGpaArabic(result.targetRequiredSemesterGpa ?? 0, university.scaleType)
                          : formatGpaArabic(result.semesterGpa, university.scaleType),
                    },
                    ...(result.mode !== 'semester_only'
                      ? [
                          {
                            icon: <Award className="h-4 w-4 text-[#FFA800]" />,
                            label: 'المعدل التراكمي الجديد',
                            value: formatGpaArabic(result.cumulativeGpa, university.scaleType),
                          },
                        ]
                      : []),
                    {
                      icon: <Layers className="h-4 w-4 text-[#3F0007]" />,
                      label: 'التقدير العام للمعدل',
                      value: result.standingLabel,
                    },
                    ...(result.gpaDelta !== null
                      ? [
                          {
                            icon: <RefreshCw className="h-4 w-4 text-[#174E2B]" />,
                            label: 'مقدار التغير عن التراكمي السابق',
                            value: `${result.gpaDelta >= 0 ? '+' : ''}${toArabicDigits(result.gpaDelta.toFixed(2))}`,
                          },
                        ]
                      : []),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(63,0,7,0.12)] bg-[#FFFCF6] px-3 py-2 sm:px-3.5 sm:py-2.5"
                    >
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#5C3A3E]">
                        {row.icon}
                        <span>{row.label}</span>
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold tabular-nums-strict text-[#3F0007]">
                        {row.value}
                      </span>
                    </div>
                  ))}

                  {result.mode === 'target_planner' && result.targetAchievable !== null && (
                    <div
                      className={`rounded-xl p-2.5 sm:p-3 text-xs font-bold flex items-center gap-2 ${
                        result.targetAchievable
                          ? 'bg-[#EDF8F1] text-[#174E2B] border border-[#174E2B]/20'
                          : 'bg-[#FFF0F1] text-[#82000E] border border-[#82000E]/20'
                      }`}
                    >
                      {result.targetAchievable ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>الهدف قابل للتحقيق ضمن سقف {university.shortName}.</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>الهدف يتجاوز سقف الفصل الواحد الأقصى في هذه الجامعة.</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {(showBreakdownButton || showPrintButtons) && (
                <div className="result-unified-actions no-print">
                  {showBreakdownButton && (
                    <button
                      type="button"
                      className="gpa-btn gpa-btn-secondary"
                      onClick={() => setIsDetailsExpanded((prev) => !prev)}
                      aria-expanded={detailsOpen}
                    >
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          detailsOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{detailsOpen ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}</span>
                    </button>
                  )}

                  {showPrintButtons && (
                    <button
                      type="button"
                      className="gpa-btn gpa-btn-primary"
                      onClick={onDownloadOfflineHtml}
                    >
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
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
  );
}
