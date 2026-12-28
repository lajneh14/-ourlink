import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { UniversityProfile } from '../data/universities';
import { toArabicDigits } from '../utils/arabicNumbers';
import { AnimatedSectionHeading } from './AnimatedSectionHeading';

interface EligibilityAccordionProps {
  title: string;
  generalItems: string[];
  university: UniversityProfile;
  showGradeTable?: boolean;
}

export function EligibilityAccordion({ title, generalItems, university, showGradeTable = true }: EligibilityAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="gpa-eligibility-section no-print" aria-labelledby="gpa-eligibility-heading">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="gpa-eligibility-content"
        className="w-full px-3.5 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 text-right bg-[#F9F1E2] hover:bg-[#F3E6D1] transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <AnimatedSectionHeading
            as="span"
            id="gpa-eligibility-heading"
            title={title}
            className="!text-base sm:!text-xl"
          />
          <p className="text-[11px] sm:text-xs text-[#5C3A3E] pr-1 truncate">
            {university.name} · سلم{' '}
            {university.scaleType === 'percentage'
              ? '100%'
              : toArabicDigits(university.maxScale.toFixed(2))}
          </p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[#6A000C] eng-accordion-chevron ${isOpen ? 'is-open' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div
        id="gpa-eligibility-content"
        className={`eng-accordion-panel border-t border-[rgba(106,0,12,0.28)] ${isOpen ? 'is-open' : ''}`}
        aria-hidden={!isOpen}
      >
        <div className="eng-accordion-inner">
          <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-5 bg-[#F9F1E2]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="rounded-xl border border-[rgba(106,0,12,0.24)] bg-[#FFFCF6] p-3.5 sm:p-4">
                <h3 className="text-xs sm:text-sm font-bold text-[#3F0007] mb-2">
                  قواعد {university.shortName} المعتمدة
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#23080B] leading-relaxed list-disc pr-5">
                  {university.eligibilityRules.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                  <li>{university.retakePolicyNote}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-[rgba(106,0,12,0.24)] bg-[#FFFCF6] p-3.5 sm:p-4">
                <h3 className="text-xs sm:text-sm font-bold text-[#3F0007] mb-2">
                  آلية الاحتساب والإرشادات العامة
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#23080B] leading-relaxed list-disc pr-5">
                  {generalItems.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {showGradeTable && university.grades.length > 0 && (
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[#3F0007] mb-2">
                  جدول التقديرات والنقاط — {university.name}
                </h3>
                <div className="overflow-x-auto rounded-xl border border-[rgba(106,0,12,0.25)] bg-[#FFFCF6]">
                  <table className="w-full text-xs sm:text-sm text-right border-collapse">
                    <thead>
                      <tr className="bg-[#3F0007] text-white">
                        <th className="py-2 px-3 font-semibold">الرمز</th>
                        <th className="py-2 px-3 font-semibold">التقدير / النسبة</th>
                        <th className="py-2 px-3 font-semibold">النقاط</th>
                        <th className="py-2 px-3 font-semibold">الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {university.grades.map((g, i) => (
                        <tr
                          key={g.symbol}
                          className={i % 2 === 0 ? 'bg-white' : 'bg-[#FDF5E6]'}
                        >
                          <td className="py-2 px-3 font-bold text-[#6A000C]">{g.symbol}</td>
                          <td className="py-2 px-3 text-[#23080B]">{g.label}</td>
                          <td className="py-2 px-3 font-bold tabular-nums-strict text-[#3F0007]">
                            {toArabicDigits(g.points.toFixed(2))}
                          </td>
                          <td className="py-2 px-3 text-xs font-semibold">
                            <span className={g.isPassing ? 'text-[#174E2B]' : 'text-[#82000E]'}>
                              {g.isPassing ? 'ناجح' : 'رسوب / دون الحد'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#3F0007] mb-2">
                تصنيف التقدير العام للمعدل
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {university.standings.map((band) => (
                  <div
                    key={band.label}
                    className="rounded-xl border border-[rgba(106,0,12,0.2)] bg-[#FFFCF6] p-2.5 text-center"
                  >
                    <div className="text-xs font-bold text-[#3F0007]">{band.label}</div>
                    <div className="mt-1 text-[11px] sm:text-xs text-[#5C3A3E] tabular-nums-strict">
                      {toArabicDigits(band.min.toFixed(university.scaleType === 'percentage' ? 0 : 2))} —{' '}
                      {toArabicDigits(band.max.toFixed(university.scaleType === 'percentage' ? 0 : 2))}
                      {university.scaleType === 'percentage' ? '%' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
