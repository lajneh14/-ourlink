import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ExternalLink, CheckCircle2, ChevronDown } from 'lucide-react';
import { AcademicEvent, SiteConfig } from '../types';
import {
  ACADEMIC_EVENTS,
  formatAcademicEventDate,
  getCountdownParts,
} from '../data/academicEvents';
import { sanitizeExternalUrl } from '../utils/sanitizeUrl';

interface AcademicCalendarSectionProps {
  config?: SiteConfig;
  events?: AcademicEvent[];
}

const REFRESH_INTERVAL_MS = 30_000; // تحديث تلقائي كل 30 ثانية بدون ثوانٍ

const padTwo = (val: number): string => String(val).padStart(2, '0');

/**
 * لوحة المواعيد والتقويم الجامعي المدمجة داخل قسم "التقويم الجامعي":
 * - تعرض الأحداث الحالية والقادمة فقط في الواجهة الرئيسية مع عدّاد موحّد داخل مستطيل واحد مفصول بخطوط.
 * - تضع الأحداث المنتهية في قائمة مطوية مستقلة بعنوان "أحداث مضت".
 */
export const AcademicCalendarSection: React.FC<AcademicCalendarSectionProps> = ({
  config,
  events,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showPastEvents, setShowPastEvents] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  const sourceEvents: AcademicEvent[] =
    events ??
    (Array.isArray(config?.academicEvents) ? config.academicEvents : ACADEMIC_EVENTS);

  const hideEnded = Boolean(config?.calendarHideEnded);
  const endedLabel = (config?.calendarEndedBadgeText || 'انتهى الموعد').trim() || 'انتهى الموعد';
  const headingTitle = (config?.calendarSectionTitle || 'المواعيد والتقويم الجامعي').trim();
  const emptyText = (config?.calendarEmptyText || 'لا توجد أحداث حالية أو قادمة').trim() || 'لا توجد أحداث حالية أو قادمة';

  const { upcomingEvents, pastEvents } = useMemo(() => {
    const processed = sourceEvents
      .filter((ev) => ev && ev.isActive !== false && ev.title.trim() !== '')
      .map((ev) => {
        const parts = getCountdownParts(ev.targetDate, nowMs);
        const ts = Date.parse(ev.targetDate);
        return {
          event: ev,
          parts,
          sortTs: Number.isFinite(ts) ? ts : Number.MAX_SAFE_INTEGER,
        };
      });

    const upcoming = processed
      .filter((entry) => !entry.parts.isEnded)
      .sort((a, b) => a.sortTs - b.sortTs);

    const past = hideEnded
      ? []
      : processed
          .filter((entry) => entry.parts.isEnded)
          .sort((a, b) => b.sortTs - a.sortTs);

    return { upcomingEvents: upcoming, pastEvents: past };
  }, [sourceEvents, nowMs, hideEnded]);

  return (
    <section
      aria-label={headingTitle}
      className="bg-[#FFFCF6] border border-[#6A000C] rounded-[18px] p-4 sm:p-6 shadow-[0_8px_28px_-12px_rgba(31,10,12,0.07)] space-y-5"
    >
      {/* أولاً: خيار عرض الأحداث التي مضت */}
      {pastEvents.length > 0 && (
        <div className="pb-4 border-b border-[#6A000C]/25">
          <button
            type="button"
            onClick={() => setShowPastEvents((prev) => !prev)}
            aria-expanded={showPastEvents}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F9F1E2] hover:bg-[#F3E6CE] border border-[#6A000C]/45 transition-colors cursor-pointer text-right"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 strokeWidth={1.85} className="w-4 h-4 text-[#6A000C] shrink-0" />
              <span className="text-xs sm:text-sm font-black text-[#1F0A0C]">
                أحداث قد مضت ({pastEvents.length})
              </span>
            </div>
            <ChevronDown
              strokeWidth={1.9}
              className={`w-4 h-4 text-[#6A000C] shrink-0 transition-transform duration-200 ${
                showPastEvents ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showPastEvents && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
              {pastEvents.map(({ event }) => {
                const formattedDate = formatAcademicEventDate(event.targetDate);
                const hasDescription = Boolean(event.description && event.description.trim() !== '');
                return (
                  <article
                    key={event.id}
                    className="h-full flex flex-col justify-between gap-3.5 p-4 sm:p-5 rounded-2xl border border-[#6A000C]/45 bg-[#FCFBF7]"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#5C5253]">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-white border-[#6A000C]/35 text-[#5C5253]">
                          <Calendar strokeWidth={1.75} className="w-3.5 h-3.5 shrink-0" />
                          <span>{formattedDate}</span>
                        </span>
                      </div>

                      <h4 className="text-[15px] sm:text-base font-black leading-snug text-[#5C5253] min-h-[2.6rem] line-clamp-2">
                        {event.title}
                      </h4>

                      {hasDescription && (
                        <p className="text-xs text-[#5C5253]/85 leading-relaxed line-clamp-2">
                          {event.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto pt-3 border-t border-[#6A000C]/15 w-full">
                      <div className="w-full min-h-[48px] px-3 py-2 rounded-xl bg-[#6A000C]/10 border border-[#6A000C]/45 flex items-center justify-center gap-2 text-[#5C5253] text-xs sm:text-[13px] font-black">
                        <CheckCircle2 strokeWidth={1.9} className="w-4 h-4 shrink-0 text-[#6A000C]" />
                        <span>{endedLabel}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ثانياً: الأحداث الحالية والقادمة بأبعاد موحّدة وتقسيم متشابه */}
      {upcomingEvents.length === 0 ? (
        <div className="rounded-2xl bg-[#FCFBF7] border border-[#6A000C]/45 p-8 text-center space-y-1.5">
          <p className="text-sm font-black text-[#1F0A0C]">{emptyText}</p>
          <p className="text-xs text-[#5C5253]">
            يمكن إضافة أو تفعيل المواعيد الأكاديمية من لوحة التحكم.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
          {upcomingEvents.map(({ event, parts }) => {
            const safeUrl = event.actionUrl ? sanitizeExternalUrl(event.actionUrl) : '';
            const formattedDate = formatAcademicEventDate(event.targetDate);
            const hasDescription = Boolean(event.description && event.description.trim() !== '');
            const hasLink = Boolean(safeUrl);

            return (
              <article
                key={event.id}
                className="h-full flex flex-col justify-between gap-3.5 p-4 sm:p-5 rounded-2xl border bg-[#F9F1E2] border-[#6A000C] shadow-[0_6px_20px_-10px_rgba(90,0,10,0.12)]"
              >
                <div className="space-y-2.5 flex-1">
                  {/* شارة التاريخ أعلى البطاقة */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#5C5253]">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-[#FFFCF6] border-[#6A000C]/70 text-[#6A000C]">
                      <Calendar strokeWidth={1.75} className="w-3.5 h-3.5 shrink-0" />
                      <span>{formattedDate}</span>
                    </span>
                  </div>

                  {/* العنوان */}
                  <h4 className="text-[15px] sm:text-base font-black leading-snug text-[#1F0A0C] min-h-[2.6rem] line-clamp-2">
                    {event.title}
                  </h4>

                  {hasDescription && (
                    <p className="text-xs sm:text-[13px] text-[#5C5253] leading-relaxed line-clamp-2">
                      {event.description}
                    </p>
                  )}

                  {hasLink && (
                    <div className="pt-0.5">
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-black text-[#6A000C] hover:text-[#440007] transition-colors"
                      >
                        <span>{event.actionLabel?.trim() || 'فتح التفاصيل'}</span>
                        <ExternalLink strokeWidth={1.8} className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                {/* العدّاد التنازلي الموحّد بعرض كامل مع خطوط فاصلة غير متصلة بالإطار */}
                <div className="mt-auto pt-3 border-t border-[#6A000C]/20 w-full">
                  <div
                    dir="rtl"
                    aria-label={`المتبقي لموعد ${event.title}: ${parts.days} يوم و${parts.hours} ساعة و${parts.minutes} دقيقة`}
                    className="grid grid-cols-[1fr_1px_1fr_1px_1fr] items-stretch w-full rounded-xl border border-[#6A000C] bg-[#FFFCF6] overflow-hidden shadow-[0_2px_8px_-4px_rgba(90,0,10,0.16)]"
                  >
                    <div className="px-2 py-2 text-center">
                      <div className="text-base sm:text-lg font-black text-[#6A000C] leading-none tabular-nums">
                        {parts.days}
                      </div>
                      <div className="text-[10.5px] sm:text-[11px] font-bold text-[#5C5253] mt-1 leading-none">
                        {parts.days >= 3 && parts.days <= 10 ? 'أيام' : 'يوم'}
                      </div>
                    </div>

                    <span aria-hidden="true" className="w-px self-stretch my-2.5 bg-[#6A000C]/35" />

                    <div className="px-2 py-2 text-center">
                      <div className="text-base sm:text-lg font-black text-[#6A000C] leading-none tabular-nums">
                        {padTwo(parts.hours)}
                      </div>
                      <div className="text-[10.5px] sm:text-[11px] font-bold text-[#5C5253] mt-1 leading-none">
                        ساعة
                      </div>
                    </div>

                    <span aria-hidden="true" className="w-px self-stretch my-2.5 bg-[#6A000C]/35" />

                    <div className="px-2 py-2 text-center">
                      <div className="text-base sm:text-lg font-black text-[#6A000C] leading-none tabular-nums">
                        {padTwo(parts.minutes)}
                      </div>
                      <div className="text-[10.5px] sm:text-[11px] font-bold text-[#5C5253] mt-1 leading-none">
                        دقيقة
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
