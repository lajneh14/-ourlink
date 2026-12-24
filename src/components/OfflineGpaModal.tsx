import React, { useMemo, useState } from 'react';
import { Calculator, Plus, Trash2, X } from 'lucide-react';

interface OfflineGpaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CourseRow {
  id: number;
  name: string;
  hours: number;
  grade: string;
}

const GRADE_OPTIONS: { label: string; points: number }[] = [
  { label: 'A+ (4.20)', points: 4.2 },
  { label: 'A (4.00)', points: 4.0 },
  { label: 'A- (3.75)', points: 3.75 },
  { label: 'B+ (3.50)', points: 3.5 },
  { label: 'B (3.25)', points: 3.25 },
  { label: 'B- (3.00)', points: 3.0 },
  { label: 'C+ (2.75)', points: 2.75 },
  { label: 'C (2.50)', points: 2.5 },
  { label: 'C- (2.25)', points: 2.25 },
  { label: 'D+ (2.00)', points: 2.0 },
  { label: 'D (1.75)', points: 1.75 },
  { label: 'D- (1.50)', points: 1.5 },
  { label: 'F (0.50)', points: 0.5 },
];

const DEFAULT_GRADE_MAP = new Map(GRADE_OPTIONS.map((g) => [g.label, g.points]));

/**
 * حاسبة معدل جامعي مدمجة تعمل 100% بدون إنترنت (وفق سلّم التقديرات 4.20 المعتمد لطلبة الهندسة).
 */
export const OfflineGpaModal: React.FC<OfflineGpaModalProps> = ({ isOpen, onClose }) => {
  const [prevGpa, setPrevGpa] = useState<string>('');
  const [prevHours, setPrevHours] = useState<string>('');
  const [courses, setCourses] = useState<CourseRow[]>([
    { id: 1, name: 'مساق 1', hours: 3, grade: 'A (4.00)' },
    { id: 2, name: 'مساق 2', hours: 3, grade: 'B+ (3.50)' },
    { id: 3, name: 'مساق 3', hours: 3, grade: 'B (3.25)' },
  ]);

  const result = useMemo(() => {
    let semHours = 0;
    let semPoints = 0;
    for (const c of courses) {
      const h = Number(c.hours) || 0;
      const p = DEFAULT_GRADE_MAP.get(c.grade) ?? 0;
      if (h > 0) {
        semHours += h;
        semPoints += h * p;
      }
    }

    const semesterGpa = semHours > 0 ? semPoints / semHours : 0;
    const oldH = Number(prevHours) || 0;
    const oldG = Number(prevGpa) || 0;
    const totalH = semHours + oldH;
    const cumulativeGpa = totalH > 0 ? (semPoints + oldH * oldG) / totalH : semesterGpa;

    return {
      semHours,
      semesterGpa: semesterGpa.toFixed(2),
      cumulativeGpa: cumulativeGpa.toFixed(2),
      totalHours: totalH,
    };
  }, [courses, prevGpa, prevHours]);

  if (!isOpen) return null;

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      { id: Date.now(), name: `مساق ${prev.length + 1}`, hours: 3, grade: 'B+ (3.50)' },
    ]);
  };

  const removeCourse = (id: number) => {
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F0A0C]/50 flex items-center justify-center p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-[#1F0A0C] max-w-xl w-full rounded-2xl border border-[#960112]/14 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#960112]/10">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#960112] text-[#FFA800] flex items-center justify-center shrink-0">
              <Calculator strokeWidth={1.75} className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#1F0A0C]">
                حاسبة المعدل الجامعي (بدون إنترنت)
              </h2>
              <p className="text-[11px] text-[#5C5253]">
                تعمل مباشرة على جهازك وفق نظام النقاط 4.20
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-xl hover:bg-[#FFF9EF] text-[#5C5253] flex items-center justify-center cursor-pointer"
          >
            <X strokeWidth={1.75} className="w-5 h-5" />
          </button>
        </div>

        {/* النتيجة الفورية */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#960112]/12 p-3.5 text-center">
            <div className="text-[11px] font-bold text-[#5C5253]">المعدل الفصلي</div>
            <div className="text-2xl font-black text-[#960112] mt-1 tabular-nums">
              {result.semesterGpa}
            </div>
            <div className="text-[11px] text-[#5C5253] mt-0.5">{result.semHours} ساعة</div>
          </div>
          <div className="rounded-2xl bg-[linear-gradient(135deg,#74000D_0%,#960112_100%)] text-[#FFF9EF] p-3.5 text-center">
            <div className="text-[11px] font-bold text-[#FFA800]">المعدل التراكمي المتوقع</div>
            <div className="text-2xl font-black text-white mt-1 tabular-nums">
              {result.cumulativeGpa}
            </div>
            <div className="text-[11px] text-[#FFF9EF]/80 mt-0.5">{result.totalHours} ساعة إجمالية</div>
          </div>
        </div>

        {/* المعدل والساعات السابقة */}
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-bold text-[#5C5253]">
            <span>المعدل التراكمي السابق</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="4.2"
              value={prevGpa}
              onChange={(e) => setPrevGpa(e.target.value)}
              placeholder="مثال: 3.45"
              className="w-full h-10 px-3 rounded-xl bg-[#FCFBF7] border border-[#960112]/14 text-sm text-[#1F0A0C] focus:border-[#960112] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-[#5C5253]">
            <span>الساعات المقطوعة سابقاً</span>
            <input
              type="number"
              min="0"
              max="250"
              value={prevHours}
              onChange={(e) => setPrevHours(e.target.value)}
              placeholder="مثال: 60"
              className="w-full h-10 px-3 rounded-xl bg-[#FCFBF7] border border-[#960112]/14 text-sm text-[#1F0A0C] focus:border-[#960112] focus:outline-none"
            />
          </label>
        </div>

        {/* مواد الفصل الحالي */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#1F0A0C]">مساقات الفصل الحالي</span>
            <button
              type="button"
              onClick={addCourse}
              className="min-h-[34px] px-3 rounded-xl bg-[#FFF9EF] border border-[#960112]/18 text-xs font-bold text-[#960112] inline-flex items-center gap-1 hover:bg-[#960112] hover:text-white transition-colors cursor-pointer"
            >
              <Plus strokeWidth={1.8} className="w-3.5 h-3.5" />
              <span>إضافة مساق</span>
            </button>
          </div>

          <div className="space-y-2">
            {courses.map((course) => (
              <div key={course.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={course.name}
                  onChange={(e) =>
                    setCourses((prev) =>
                      prev.map((c) => (c.id === course.id ? { ...c, name: e.target.value } : c))
                    )
                  }
                  className="col-span-5 h-10 px-2.5 rounded-xl bg-[#FCFBF7] border border-[#960112]/14 text-xs font-medium text-[#1F0A0C]"
                />
                <select
                  value={course.hours}
                  onChange={(e) =>
                    setCourses((prev) =>
                      prev.map((c) =>
                        c.id === course.id ? { ...c, hours: Number(e.target.value) } : c
                      )
                    )
                  }
                  aria-label="عدد الساعات"
                  className="col-span-3 h-10 px-2 rounded-xl bg-[#FCFBF7] border border-[#960112]/14 text-xs font-bold text-[#1F0A0C]"
                >
                  {[1, 2, 3, 4, 5, 6].map((h) => (
                    <option key={h} value={h}>
                      {h} ساعات
                    </option>
                  ))}
                </select>
                <select
                  value={course.grade}
                  onChange={(e) =>
                    setCourses((prev) =>
                      prev.map((c) => (c.id === course.id ? { ...c, grade: e.target.value } : c))
                    )
                  }
                  aria-label="التقدير"
                  className="col-span-3 h-10 px-2 rounded-xl bg-[#FCFBF7] border border-[#960112]/14 text-xs font-bold text-[#1F0A0C]"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g.label} value={g.label}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeCourse(course.id)}
                  aria-label="حذف المساق"
                  className="col-span-1 h-10 flex items-center justify-center text-[#5C5253] hover:text-[#960112] cursor-pointer"
                >
                  <Trash2 strokeWidth={1.75} className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
