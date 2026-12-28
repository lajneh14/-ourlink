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

  const pinnedEvents = useMemo(() => {
    const nowMs = Date.now();
    const resolved = resolveTopCalendarEvents(sourceEvents, nowMs);
    if (resolved.length >= 2) return resolved.slice(0, 3);

    const existingIds = new Set(resolved.map((ev) => ev.id));
    const extras = sourceEvents
      .filter((ev) => ev && ev.isActive !== false && ev.title.trim() !== '' && !existingIds.has(ev.id))
      .sort((a, b) => {
        const ta = Date.parse(a.targetDate);
        const tb = Date.parse(b.targetDate);
        const va = Number.isFinite(ta) ? ta : Number.MAX_SAFE_INTEGER;
        const vb = Number.isFinite(tb) ? tb : Number.MAX_SAFE_INTEGER;
        return va - vb;
      });
    const upcomingExtras = extras.filter((ev) => Date.parse(ev.targetDate) > nowMs);
    const pool = upcomingExtras.length > 0 ? upcomingExtras : extras;
    return [...resolved, ...pool].slice(0, 2);
  }, [sourceEvents]);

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
      className="relative z-10 w-full bg-transparent pt-4 sm:pt-5 pb-1"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal variant="scale" disabled={skipMotion}>
          <div className="bg-[#FFFCF6] border border-[#6A000C]/30 rounded-[18px] shadow-[0_4px_16px_-8px_rgba(31,10,12,0.08)] overflow-hidden">
            {/* رأس البطاقة المدمج والمصغّر */}
            <div className="px-3.5 sm:px-4 py-2 bg-[#F9F1E2]/70 border-b border-[#6A000C]/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-full bg-[#FFA800]/20 text-[#6A000C] flex items-center justify-center shrink-0">
                  <Bell strokeWidth={2.1} className="w-3 h-3" />
                </span>
                <span className="text-xs sm:text-[13px] font-black text-[#480008]">تذكير</span>
              </div>

              <button
                type="button"
                onClick={onOpenCalendar}
                className="text-[11px] font-bold text-[#6A000C]/85 hover:text-[#6A000C] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>التقويم الكامل</span>
                <ArrowLeft strokeWidth={2} className="w-3 h-3" />
              </button>
            </div>

            {/* قائمة التذكيرات مباشرة داخل البطاقة مع خط عمودي فاصل واضح بين الأحداث على اللابتوب */}
            <div
              className={`grid grid-cols-1 ${
                pinnedEvents.length >= 3
                  ? 'md:grid-cols-3'
                  : pinnedEvents.length === 2
                  ? 'md:grid-cols-2'
                  : ''
              }`}
            >
              {pinnedEvents.map((ev, idx) => {
                const fullDateTime = formatAcademicEventDate(ev.targetDate);

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={onOpenCalendar}
                    aria-label={`${ev.title} — الانتقال إلى التقويم الجامعي`}
                    className={`group w-full px-3.5 sm:px-4 py-2.5 sm:py-3 text-right hover:bg-[#F9F1E2]/55 transition-colors cursor-pointer ${
                      idx > 0
                        ? 'border-t border-[#6A000C]/35 md:border-t-0 md:border-r md:border-[#6A000C]/55'
                        : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-[12.5px] sm:text-[14px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                        {ev.title}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-[11.5px] font-semibold text-[#6E5F60]">
                        <Calendar strokeWidth={1.8} className="w-3 h-3 text-[#6A000C]/75 shrink-0" />
                        <span className="leading-snug">{fullDateTime}</span>
                      </span>
                    </div>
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
