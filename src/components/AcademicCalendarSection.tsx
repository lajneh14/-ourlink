import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, ExternalLink, CheckCircle2 } from 'lucide-react';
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
 * - تعرض عدّاداً تنازلياً مستقلاً لكل موعد قادم (الأيام، الساعات، الدقائق فقط دون ثوانٍ).
 * - تتحدث تلقائياً كل 30 ثانية.
 * - المواعيد المنتهية تظهر بحالة هادئة مع شارة "انتهى الموعد" دون عدّاد.
 */
export const AcademicCalendarSection: React.FC<AcademicCalendarSectionProps> = ({
  config,
  events,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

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
  const eyebrowText = (config?.calendarEyebrow ?? 'التقويم الأكاديمي التفاعلي').trim();
  const headingTitle = (config?.calendarSectionTitle || 'المواعيد والتقويم الجامعي').trim();
  const headingSubtitle =
    config?.calendarSectionSubtitle ??
    'أهم المواعيد الأكاديمية للفصل الدراسي مع عدّاد تنازلي مباشر بالأيام والساعات والدقائق لكل موعد قادم.';
  const emptyText = (config?.calendarEmptyText || 'لا توجد مواعيد مضافة حالياً').trim() || 'لا توجد مواعيد مضافة حالياً';

  const visibleEvents = useMemo(() => {
    return sourceEvents
      .filter((ev) => ev && ev.isActive !== false && ev.title.trim() !== '')
      .map((ev) => {
        const parts = getCountdownParts(ev.targetDate, nowMs);
        const ts = Date.parse(ev.targetDate);
        return {
          event: ev,
          parts,
          sortTs: Number.isFinite(ts) ? ts : Number.MAX_SAFE_INTEGER,
        };
      })
      .filter((entry) => (hideEnded ? !entry.parts.isEnded : true))
      .sort((a, b) => a.sortTs - b.sortTs);
  }, [sourceEvents, nowMs, hideEnded]);

  const upcomingCount = visibleEvents.filter((e) => !e.parts.isEnded).length;

  return (
    <section
      aria-label={headingTitle}
      className="bg-[#FFFCF6] border border-[#960112] rounded-[18px] p-4 sm:p-6 space-y-5 shadow-[0_8px_28px_-12px_rgba(31,10,12,0.07)]"
    >
      {/* ترويسة القسم */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#960112]/50">
        <div className="space-y-1.5">
          {eyebrowText && (
            <div className="inline-flex items-center gap-2 text-[#960112] font-black text-xs">
              <Calendar strokeWidth={1.85} className="w-4 h-4 text-[#FFA800]" />
              <span>{eyebrowText}</span>
            </div>
          )}
          <h3 className="section-heading-underline text-lg sm:text-xl font-black text-[#1F0A0C]">
            {headingTitle}
          </h3>
          {headingSubtitle && (
            <p className="text-xs sm:text-sm text-[#5C5253] leading-relaxed max-w-2xl pt-0.5">
              {headingSubtitle}
            </p>
          )}
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-[#F9F1E2] border border-[#960112] text-xs font-extrabold text-[#1F0A0C] shrink-0">
          <Clock strokeWidth={1.8} className="w-3.5 h-3.5 text-[#960112]" />
          <span>
            {upcomingCount > 0
              ? `${upcomingCount} ${upcomingCount === 1 ? 'موعد قادم' : upcomingCount === 2 ? 'موعدان قادمان' : 'مواعيد قادمة'}`
              : 'لا توجد مواعيد قادمة حالياً'}
          </span>
        </div>
      </div>

      {/* قائمة بطاقات المواعيد */}
      {visibleEvents.length === 0 ? (
        <div className="rounded-2xl bg-[#FCFBF7] border border-[#960112]/60 p-8 text-center space-y-1.5">
          <p className="text-sm font-black text-[#1F0A0C]">{emptyText}</p>
          <p className="text-xs text-[#5C5253]">
            يمكن إضافة أو تفعيل المواعيد الأكاديمية من لوحة التحكم.
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[#960112]/60 md:divide-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4">
          {visibleEvents.map(({ event, parts }) => {
            const safeUrl = event.actionUrl ? sanitizeExternalUrl(event.actionUrl) : '';
            const formattedDate = formatAcademicEventDate(event.targetDate);
            const hasDescription = Boolean(event.description && event.description.trim() !== '');
            const hasLink = Boolean(safeUrl && !parts.isEnded);

            return (
              <article
                key={event.id}
                className={`py-4 first:pt-1 last:pb-1 transition-colors flex flex-col gap-2 md:h-full md:gap-3.5 md:p-5 md:rounded-2xl md:border ${
                  parts.isEnded
                    ? 'opacity-75 md:bg-[#FCFBF7]/85 md:border-[#960112]/40'
                    : 'md:bg-[#F9F1E2] md:border-[#960112] md:shadow-[0_6px_20px_-10px_rgba(150,1,18,0.12)]'
                }`}
              >
                {/* شارة التاريخ أعلى البطاقة على التابلت واللابتوب */}
                <div className="hidden md:flex flex-wrap items-center gap-2 text-xs font-bold text-[#5C5253]">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                      parts.isEnded
                        ? 'bg-white/75 border-[#960112]/35 text-[#5C5253]'
                        : 'bg-[#FFFCF6] border-[#960112]/70 text-[#960112]'
                    }`}
                  >
                    <Calendar strokeWidth={1.75} className="w-3.5 h-3.5 shrink-0" />
                    <span>{formattedDate}</span>
                  </span>
                </div>

                {/* الصف العلوي: على الهاتف العنوان وبجانبه العداد، وعلى اللابتوب العنوان والوصف أعلى والعداد أسفل */}
                <div className="flex items-center justify-between gap-2.5 md:flex-col md:items-stretch md:gap-4 md:flex-1">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h4
                      className={`text-[14.5px] sm:text-[15.5px] md:text-[16.5px] font-black leading-snug ${
                        parts.isEnded ? 'text-[#5C5253]' : 'text-[#1F0A0C]'
                      }`}
                    >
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

                  {/* العدّاد التنازلي للموعد القادم أو شارة انتهاء الموعد */}
                  <div className="shrink-0 md:w-full md:mt-auto md:pt-3.5 md:border-t md:border-[#960112]/20">
                    {parts.isEnded ? (
                      <div className="inline-flex md:w-full md:justify-center items-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-xl bg-[#960112]/10 border border-[#960112]/40 text-[#5C5253] text-[11px] md:text-xs font-extrabold whitespace-nowrap">
                        <CheckCircle2 strokeWidth={1.8} className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
                        <span>{endedLabel}</span>
                      </div>
                    ) : (
                      <div
                        dir="rtl"
                        aria-label={`المتبقي لموعد ${event.title}: ${parts.days} يوم و${parts.hours} ساعة و${parts.minutes} دقيقة`}
                        className="inline-flex md:grid md:grid-cols-3 items-center gap-1 md:gap-2 md:w-full"
                      >
                        <div className="bg-[#F9F1E2] md:bg-[#FFFCF6] border border-[#960112] rounded-lg md:rounded-xl px-1.5 py-1 md:px-2.5 md:py-2 text-center min-w-[42px] md:min-w-0 shadow-[0_2px_8px_-4px_rgba(150,1,18,0.16)]">
                          <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                            {parts.days}
                          </div>
                          <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                            {parts.days >= 3 && parts.days <= 10 ? 'أيام' : 'يوم'}
                          </div>
                        </div>

                        <div className="bg-[#F9F1E2] md:bg-[#FFFCF6] border border-[#960112] rounded-lg md:rounded-xl px-1.5 py-1 md:px-2.5 md:py-2 text-center min-w-[42px] md:min-w-0 shadow-[0_2px_8px_-4px_rgba(150,1,18,0.16)]">
                          <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                            {padTwo(parts.hours)}
                          </div>
                          <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                            ساعة
                          </div>
                        </div>

                        <div className="bg-[#F9F1E2] md:bg-[#FFFCF6] border border-[#960112] rounded-lg md:rounded-xl px-1.5 py-1 md:px-2.5 md:py-2 text-center min-w-[42px] md:min-w-0 shadow-[0_2px_8px_-4px_rgba(150,1,18,0.16)]">
                          <div className="text-sm md:text-lg font-black text-[#960112] leading-none tabular-nums">
                            {padTwo(parts.minutes)}
                          </div>
                          <div className="text-[9.5px] md:text-[11px] font-bold text-[#5C5253] mt-0.5 md:mt-1 leading-none">
                            دقيقة
                          </div>
                        </div>
                      </div>
                    )}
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
    </section>
  );
};
