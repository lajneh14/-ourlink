import React, { useMemo } from 'react';
import { ArrowLeft, Bell, Calendar } from 'lucide-react';
import { AcademicEvent, SiteConfig } from '../types';
import {
  ACADEMIC_EVENTS,
  formatAcademicEventDate,
  resolveTopCalendarEvents,
} from '../data/academicEvents';
import { Reveal } from './Reveal';

interface TopCalendarRemindersProps {
  config: SiteConfig;
  onOpenCalendar: () => void;
  skipMotion?: boolean;
}

/**
 * بطاقة تذكير هادئة ومريحة للعين بأهم أحداث التقويم الجامعي:
 * كلمة "تذكير" مدمجة داخل البطاقة، مع أسلوب عرض ناعم ومختلف عن بطاقات التقويم.
 */
export const TopCalendarReminders: React.FC<TopCalendarRemindersProps> = ({
  config,
  onOpenCalendar,
  skipMotion = false,
}) => {
  const sourceEvents: AcademicEvent[] = Array.isArray(config.academicEvents)
    ? config.academicEvents
    : ACADEMIC_EVENTS;

  const pinnedEvents = useMemo(
    () => resolveTopCalendarEvents(sourceEvents, Date.now()),
    [sourceEvents]
  );

  if (
    config.showAcademicCalendar === false ||
    config.showTopCalendarReminders === false ||
    pinnedEvents.length === 0
  ) {
    return null;
  }

  return (
    <section
      aria-label="تذكير بأهم أحداث التقويم الجامعي"
      className="relative z-10 w-full bg-transparent pt-5 sm:pt-7 pb-1"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="scale" disabled={skipMotion}>
          <div className="bg-[#FFFCF6] border border-[#6A000C]/35 rounded-[22px] shadow-[0_6px_22px_-8px_rgba(31,10,12,0.08)] overflow-hidden">
            {/* رأس البطاقة المدمج: كلمة "تذكير" داخل البطاقة */}
            <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-[#F9F1E2]/70 border-b border-[#6A000C]/12 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#FFA800]/20 text-[#6A000C] flex items-center justify-center shrink-0">
                  <Bell strokeWidth={2.1} className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px] sm:text-sm font-black text-[#480008]">تذكير</span>
              </div>

              <button
                type="button"
                onClick={onOpenCalendar}
                className="text-[11px] sm:text-xs font-bold text-[#6A000C]/80 hover:text-[#6A000C] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>التقويم الكامل</span>
                <ArrowLeft strokeWidth={2} className="w-3 h-3" />
              </button>
            </div>

            {/* قائمة التذكيرات بأسلوب ناعم ومريح للعين داخل مساحات مفصولة بلطف */}
            <div
              className={`p-3 sm:p-4 grid grid-cols-1 gap-2.5 sm:gap-3 ${
                pinnedEvents.length >= 3
                  ? 'lg:grid-cols-3'
                  : pinnedEvents.length === 2
                  ? 'md:grid-cols-2'
                  : ''
              }`}
            >
              {pinnedEvents.map((ev) => {
                const fullDateTime = formatAcademicEventDate(ev.targetDate);

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={onOpenCalendar}
                    aria-label={`${ev.title} — الانتقال إلى التقويم الجامعي`}
                    className="group w-full px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl bg-[#FCFBF7] hover:bg-[#F9F1E2]/75 border border-[#6A000C]/14 border-r-[3.5px] border-r-[#FFA800] text-right transition-all cursor-pointer flex items-center justify-between gap-3 shadow-[0_1px_4px_rgba(31,10,12,0.03)]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-[13px] sm:text-[15px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                        {ev.title}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-[12px] font-semibold text-[#6E5F60]">
                        <Calendar strokeWidth={1.8} className="w-3.5 h-3.5 text-[#6A000C]/75 shrink-0" />
                        <span className="leading-snug">{fullDateTime}</span>
                      </span>
                    </div>

                    <span
                      aria-hidden="true"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#6A000C]/8 group-hover:bg-[#6A000C] text-[#6A000C] group-hover:text-[#FFFCF6] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <ArrowLeft
                        strokeWidth={2}
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
