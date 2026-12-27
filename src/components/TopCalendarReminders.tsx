import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, Calendar } from 'lucide-react';
import { AcademicEvent, SiteConfig } from '../types';
import {
  ACADEMIC_EVENTS,
  formatAcademicEventDate,
  getCountdownParts,
  resolveTopCalendarEvents,
} from '../data/academicEvents';
import { CalendarCountdownRect } from './AcademicCalendarSection';
import { Reveal } from './Reveal';

interface TopCalendarRemindersProps {
  config: SiteConfig;
  onOpenCalendar: () => void;
  skipMotion?: boolean;
}

/**
 * شريط تذكير بأهم 1 إلى 3 أحداث من التقويم الجامعي بنفس أسلوب التقويم التفاعلي:
 * العنوان + سهم الانتقال -> خط خفيف -> اليوم والتاريخ والوقت وبجانبه العدّاد -> خط خمري واضح بين كل حدث والآخر.
 */
export const TopCalendarReminders: React.FC<TopCalendarRemindersProps> = ({
  config,
  onOpenCalendar,
  skipMotion = false,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const sourceEvents: AcademicEvent[] = Array.isArray(config.academicEvents)
    ? config.academicEvents
    : ACADEMIC_EVENTS;

  const pinnedEvents = useMemo(
    () => resolveTopCalendarEvents(sourceEvents, nowMs),
    [sourceEvents, nowMs]
  );

  if (
    config.showAcademicCalendar === false ||
    config.showTopCalendarReminders === false ||
    pinnedEvents.length === 0
  ) {
    return null;
  }

  const endedLabel = config.calendarEndedBadgeText?.trim() || 'انتهى الموعد';

  return (
    <section
      aria-label="تذكير بأهم أحداث التقويم الجامعي"
      className="relative z-10 w-full bg-transparent pt-6 sm:pt-7 pb-1"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
        <div className="flex items-center gap-2">
          <Bell strokeWidth={2} className="w-4 h-4 text-[#6A000C] shrink-0" />
          <span className="text-[11.5px] sm:text-sm font-black text-[#1F0A0C]">تذكير</span>
        </div>

        <Reveal variant="scale" disabled={skipMotion}>
          <div
            className={`bg-[#F9F1E2] border border-[#6A000C] rounded-[18px] shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)] overflow-hidden divide-y-2 divide-[#6A000C]/80 ${
              pinnedEvents.length >= 3
                ? 'lg:bg-transparent lg:border-0 lg:rounded-none lg:shadow-none lg:overflow-visible lg:divide-y-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:items-stretch'
                : pinnedEvents.length === 2
                ? 'lg:bg-transparent lg:border-0 lg:rounded-none lg:shadow-none lg:overflow-visible lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-stretch'
                : ''
            }`}
          >
            {pinnedEvents.map((ev) => {
              const parts = getCountdownParts(ev.targetDate, nowMs);
              const fullDateTime = formatAcademicEventDate(ev.targetDate);

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={onOpenCalendar}
                  aria-label={`${ev.title} — الانتقال إلى التقويم الجامعي`}
                  className={`group w-full px-4 sm:px-6 py-4 text-right hover:bg-[#F3E6D1] transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                    pinnedEvents.length >= 2
                      ? 'lg:bg-[#F9F1E2] lg:border lg:border-[#6A000C] lg:rounded-[18px] lg:p-5 lg:shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)]'
                      : ''
                  }`}
                >
                  {/* العنوان ومربع السهم */}
                  <div className="w-full flex items-center justify-between gap-3">
                    <h3 className="text-[13px] sm:text-base font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                      {ev.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#6A000C] group-hover:bg-[#480008] text-[#FFFCF6] flex items-center justify-center shrink-0 transition-colors shadow-sm"
                    >
                      <ArrowLeft
                        strokeWidth={2}
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                      />
                    </span>
                  </div>

                  {/* خط خفيف تحت العنوان ثم الوقت باليوم والتاريخ وبجانبه العدّاد */}
                  <div className="w-full pt-2.5 border-t border-[#6A000C]/15 flex items-center justify-between gap-2.5 sm:gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[13px] lg:text-[12px] font-bold text-[#1F0A0C] min-w-0">
                      <Calendar strokeWidth={1.85} className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6A000C] shrink-0" />
                      <span className="leading-snug">{fullDateTime}</span>
                    </span>

                    <CalendarCountdownRect
                      title={ev.title}
                      parts={parts}
                      endedLabel={endedLabel}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
