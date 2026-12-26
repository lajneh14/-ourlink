import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, Calendar } from 'lucide-react';
import { AcademicEvent, SiteConfig } from '../types';
import {
  ACADEMIC_EVENTS,
  formatAcademicEventDate,
  getCountdownParts,
  resolveTopCalendarEvents,
} from '../data/academicEvents';

import { Reveal } from './Reveal';

interface TopCalendarRemindersProps {
  config: SiteConfig;
  onOpenCalendar: () => void;
  skipMotion?: boolean;
}

/**
 * شريط تذكير بأهم 1 إلى 3 أحداث من التقويم الجامعي:
 * يظهر أسفل الهيرو (العنوان والوصف) وقبل البوصلة الهندسية مع كلمة «تذكير»،
 * وتحت عنوان كل حدث يظهر كم متبقي والتاريخ على نفس السطر وبجانبه مربع السهم المؤدي للتقويم.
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
    }, 60_000);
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

  const gridColsClass =
    pinnedEvents.length === 1
      ? 'grid-cols-1 max-w-2xl mx-auto'
      : pinnedEvents.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-3';

  return (
    <section
      aria-label="تذكير بأهم أحداث التقويم الجامعي"
      className="relative z-10 w-full bg-transparent pt-6 sm:pt-7 pb-1"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
        <div className={`flex items-center gap-2 ${pinnedEvents.length === 1 ? 'max-w-2xl mx-auto' : ''}`}>
          <Bell strokeWidth={2} className="w-4 h-4 text-[#6A000C] shrink-0" />
          <span className="text-xs sm:text-sm font-black text-[#1F0A0C]">تذكير</span>
        </div>

        <div className={`grid ${gridColsClass} gap-3 sm:gap-4`}>
          {pinnedEvents.map((ev, idx) => {
            const parts = getCountdownParts(ev.targetDate, nowMs);
            const dateLabel = formatAcademicEventDate(ev.targetDate).split(' • ')[0];

            const countdownText = parts.isEnded
              ? config.calendarEndedBadgeText?.trim() || 'انتهى الموعد'
              : parts.days >= 1
              ? `متبقي ${parts.days} ${parts.days === 1 ? 'يوم' : parts.days === 2 ? 'يومان' : parts.days <= 10 ? 'أيام' : 'يوماً'}`
              : parts.hours >= 1
              ? `متبقي ${parts.hours} ${parts.hours === 1 ? 'ساعة' : parts.hours <= 10 ? 'ساعات' : 'ساعة'}`
              : `متبقي ${parts.minutes} دقيقة`;

            return (
              <Reveal
                key={ev.id}
                variant="scale"
                delayMs={idx * 70}
                animateOnMount
                disabled={skipMotion}
                className="h-full"
              >
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="portal-card group w-full h-full p-3.5 sm:p-4 text-right flex items-center justify-between gap-3 cursor-pointer"
                  aria-label={`${ev.title} — الانتقال إلى التقويم الجامعي`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="text-[13.5px] sm:text-[15px] font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug line-clamp-1">
                      {ev.title}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#5C5253] whitespace-nowrap overflow-hidden">
                      <span className={`shrink-0 ${parts.isEnded ? 'text-[#5C5253]' : 'text-[#6A000C] font-extrabold'}`}>
                        {countdownText}
                      </span>
                      <span className="text-[#6A000C]/45 shrink-0" aria-hidden="true">|</span>
                      <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        <Calendar strokeWidth={1.85} className="w-3.5 h-3.5 text-[#6A000C] shrink-0" />
                        <span className="truncate">{dateLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* مربع سهم يودي للتقويم */}
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-xl bg-[#6A000C] group-hover:bg-[#480008] text-[#FFFCF6] flex items-center justify-center shrink-0 transition-colors shadow-sm"
                  >
                    <ArrowLeft
                      strokeWidth={2}
                      className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                    />
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
