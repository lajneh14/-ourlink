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
      className="bg-[#FFFCF6] border border-[#960112] rounded-[18px] p-4 sm:p-6 shadow-[0_8px_28px_-12px_rgba(31,10,12,0.07)] space-y-5"
    >
      {/* الأحداث الحالية والقادمة فقط */}
      {upcomingEvents.length === 0 ? (
        <div className="rounded-2xl bg-[#FCFBF7] border border-[#960112]/45 p-8 text-center space-y-1.5">
          <p className="text-sm font-black text-[#1F0A0C]">{emptyText}</p>
          <p className="text-xs text-[#5C5253]">
            يمكن إضافة أو تفعيل المواعيد الأكاديمية من لوحة التحكم.
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[#960112]/60 md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4">
          {upcomingEvents.map(({ event, parts }) => {
            const safeUrl = event.actionUrl ? sanitizeExternalUrl(event.actionUrl) : '';
            const formattedDate = formatAcademicEventDate(event.targetDate);
            const hasDescription = Boolean(event.description && event.description.trim() !== '');
            const hasLink = Boolean(safeUrl);

            return (
              <article
                key={event.id}
                className="py-4 first:pt-1 last:pb-1 transition-colors flex flex-col gap-2 md:h-full md:gap-3.5 md:p-5 md:rounded-2xl md:border md:bg-[#F9F1E2] md:border-[#960112] md:shadow-[0_6px_20px_-10px_rgba(150,1,18,0.12)]"
              >
                {/* شارة التاريخ أعلى البطاقة على التابلت واللابتوب */}
                <div className="hidden md:flex flex-wrap items-center gap-2 text-xs font-bold text-[#5C5253]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-[#FFFCF6] border-[#960112]/70 text-[#960112]">
                    <Calendar strokeWidth={1.75} className="w-3.5 h-3.5 shrink-0" />
                    <span>{formattedDate}</span>
                  </span>
                </div>

                {/* الصف العلوي: العنوان وبجانبه العدّاد الموحد */}
                <div className="flex items-center justify-between gap-2.5 md:flex-col md:items-stretch md:gap-4 md:flex-1">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h4 className="text-[14.5px] sm:text-[15.5px] md:text-[16.5px] font-black leading-snug text-[#1F0A0C]">
                      {event.title}
                    </h4>

                    {hasDescription && (
                      <p className="hidden md:block text-xs sm:text-[13px] text-[#5C5253] leading-relaxed">
                        {event.description}
                      </p>
                    )}

                    {hasLink && (
                      <div className="hidden md:block pt-1">
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-black text-[#960112] hover:text-[#68000B] transition-colors"
                        >
                          <span>{event.actionLabel?.trim() || 'فتح التفاصيل'}</span>
                          <ExternalLink strokeWidth={1.8} className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* العدّاد التنازلي داخل مستطيل واحد مفصول بخطوط عمودية */}
                  <div className="shrink-0 md:w-full md:mt-auto md:pt-3.5 md:border-t md:border-[#960112]/20">
                    <div
                      dir="rtl"
                      aria-label={`المتبقي لموعد ${event.title}: ${parts.days} يوم و${parts.hours} ساعة و${parts.minutes} دقيقة`}
                      className="inline-grid grid-cols-3 md:grid md:w-full rounded-xl border border-[#960112] bg-[#F9F1E2] md:bg-[#FFFCF6] overflow-hidden shadow-[0_2px_8px_-4px_rgba(150,1,18,0.16)]"
                    >
                      <div className="px-2 py-1.5 md:px-2.5 md:py-2 text-center min-w-[44px] md:min-w-0 border-l border-[#960112]/35">
                        <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                          {parts.days}
                        </div>
                        <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                          {parts.days >= 3 && parts.days <= 10 ? 'أيام' : 'يوم'}
                        </div>
                      </div>

                      <div className="px-2 py-1.5 md:px-2.5 md:py-2 text-center min-w-[44px] md:min-w-0 border-l border-[#960112]/35">
                        <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                          {padTwo(parts.hours)}
                        </div>
                        <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                          ساعة
                        </div>
                      </div>

                      <div className="px-2 py-1.5 md:px-2.5 md:py-2 text-center min-w-[44px] md:min-w-0">
                        <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                          {padTwo(parts.minutes)}
                        </div>
                        <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                          دقيقة
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* التاريخ واليوم تحت العنوان والعداد على الهاتف بعرض كامل */}
                <div className="flex md:hidden items-center gap-1.5 text-[11.5px] font-bold text-[#960112]">
                  <Calendar strokeWidth={1.75} className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[#5C5253]">
                    {formattedDate}
                  </span>
                </div>

                {/* الوصف والرابط على الهاتف إن وجدا */}
                {(hasDescription || hasLink) && (
                  <div className="md:hidden space-y-1.5">
                    {hasDescription && (
                      <p className="text-xs text-[#5C5253] leading-relaxed">
                        {event.description}
                      </p>
                    )}
                    {hasLink && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-black text-[#960112] hover:text-[#68000B] transition-colors"
                      >
                        <span>{event.actionLabel?.trim() || 'فتح التفاصيل'}</span>
                        <ExternalLink strokeWidth={1.8} className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* خيار عرض الأحداث التي مضت */}
      {pastEvents.length > 0 && (
        <div className="pt-2 border-t border-[#960112]/25">
          <button
            type="button"
            onClick={() => setShowPastEvents((prev) => !prev)}
            aria-expanded={showPastEvents}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F9F1E2] hover:bg-[#F3E6CE] border border-[#960112]/40 transition-colors cursor-pointer text-right"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 strokeWidth={1.85} className="w-4 h-4 text-[#960112] shrink-0" />
              <span className="text-xs sm:text-sm font-black text-[#1F0A0C]">
                أحداث مضت ({pastEvents.length})
              </span>
            </div>
            <ChevronDown
              strokeWidth={1.9}
              className={`w-4 h-4 text-[#960112] shrink-0 transition-transform duration-200 ${
                showPastEvents ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showPastEvents && (
            <div className="mt-3 divide-y divide-[#960112]/15 rounded-xl border border-[#960112]/25 bg-[#FCFBF7]/90 overflow-hidden">
              {pastEvents.map(({ event }) => {
                const formattedDate = formatAcademicEventDate(event.targetDate);
                return (
                  <div
                    key={event.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-right opacity-85"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[13.5px] font-extrabold text-[#1F0A0C]/85">
                        {event.title}
                      </div>
                      {event.description && event.description.trim() !== '' && (
                        <p className="text-[11.5px] text-[#5C5253] leading-relaxed">
                          {event.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C5253] whitespace-nowrap">
                        <Calendar strokeWidth={1.6} className="w-3.5 h-3.5 text-[#960112]/70" />
                        <span>{formattedDate}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#960112]/10 text-[#5C5253] text-[10.5px] font-bold whitespace-nowrap">
                        {endedLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
