import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ExternalLink, CheckCircle2, ChevronDown } from 'lucide-react';
import { AcademicEvent, AcademicEventType, SiteConfig } from '../types';
import {
  ACADEMIC_EVENTS,
  formatAcademicEventDate,
  getCountdownParts,
  resolveAcademicEventType,
} from '../data/academicEvents';
import { sanitizeExternalUrl } from '../utils/sanitizeUrl';

interface AcademicCalendarSectionProps {
  config?: SiteConfig;
  events?: AcademicEvent[];
}

type EventFilter = 'all' | AcademicEventType;

const FILTER_OPTIONS: { id: EventFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'academic', label: 'أكاديمية' },
  { id: 'islamic', label: 'مناسبات إسلامية' },
  { id: 'holiday', label: 'عطل رسمية' },
];

const REFRESH_INTERVAL_MS = 30_000;

const padTwo = (val: number): string => String(val).padStart(2, '0');

export const CalendarCountdownRect: React.FC<{
  title: string;
  parts: ReturnType<typeof getCountdownParts>;
  endedLabel?: string;
}> = ({ title, parts, endedLabel = 'انتهى الموعد' }) => {
  if (parts.isEnded) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-[#6A000C]/10 border border-[#6A000C]/45 text-[#5C5253] text-[10.5px] sm:text-xs font-black shrink-0 whitespace-nowrap">
        <CheckCircle2 strokeWidth={1.9} className="w-3.5 h-3.5 shrink-0 text-[#6A000C]" />
        <span>{endedLabel}</span>
      </span>
    );
  }

  const isUnder24Hours = parts.days < 1;
  const primaryValue = isUnder24Hours ? padTwo(parts.hours) : String(parts.days);
  const primaryLabel = isUnder24Hours
    ? 'ساعة'
    : parts.days >= 3 && parts.days <= 10
    ? 'أيام'
    : 'يوم';

  const secondaryValue = isUnder24Hours ? padTwo(parts.minutes) : padTwo(parts.hours);
  const secondaryLabel = isUnder24Hours ? 'دقيقة' : 'ساعة';

  const ariaLabel = isUnder24Hours
    ? `المتبقي لموعد ${title}: ${parts.hours} ساعة و${parts.minutes} دقيقة`
    : `المتبقي لموعد ${title}: ${parts.days} يوم و${parts.hours} ساعة`;

  return (
    <div
      dir="rtl"
      aria-label={ariaLabel}
      className="inline-flex items-stretch rounded-xl border border-[#6A000C] bg-[#FFFCF6] overflow-hidden shrink-0 shadow-[0_2px_8px_-4px_rgba(90,0,10,0.16)]"
    >
      <div className="min-w-[40px] sm:min-w-[52px] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-center">
        <div className="text-[12px] sm:text-[15px] font-black text-[#6A000C] leading-none tabular-nums">
          {primaryValue}
        </div>
        <div className="text-[9.5px] sm:text-[10px] font-bold text-[#5C5253] mt-0.5 leading-none">
          {primaryLabel}
        </div>
      </div>

      <span aria-hidden="true" className="w-px self-stretch my-1.5 bg-[#6A000C]/35" />

      <div className="min-w-[40px] sm:min-w-[52px] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-center">
        <div className="text-[12px] sm:text-[15px] font-black text-[#6A000C] leading-none tabular-nums">
          {secondaryValue}
        </div>
        <div className="text-[9.5px] sm:text-[10px] font-bold text-[#5C5253] mt-0.5 leading-none">
          {secondaryLabel}
        </div>
      </div>
    </div>
  );
};

/**
 * لوحة المواعيد والتقويم الجامعي:
 * - كل حدث يُعرض كصف موحّد: العنوان -> خط خفيف -> اليوم والتاريخ والوقت وبجانبه العدّاد -> خط خمري واضح يفصله عن الحدث التالي.
 * - العدّاد يعرض (أيام وساعات) أو (ساعات ودقائق) تلقائياً عند تبقي أقل من 24 ساعة.
 * - خيار فرعي للتصفية: الكل / أكاديمية / مناسبات إسلامية / عطل رسمية.
 */
export const AcademicCalendarSection: React.FC<AcademicCalendarSectionProps> = ({
  config,
  events,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showPastEvents, setShowPastEvents] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<EventFilter>('all');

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
        const eventType = resolveAcademicEventType(ev);
        return {
          event: ev,
          parts,
          eventType,
          sortTs: Number.isFinite(ts) ? ts : Number.MAX_SAFE_INTEGER,
        };
      })
      .filter((entry) => activeFilter === 'all' || entry.eventType === activeFilter);

    const upcoming = processed
      .filter((entry) => !entry.parts.isEnded)
      .sort((a, b) => a.sortTs - b.sortTs);

    const past = hideEnded
      ? []
      : processed
          .filter((entry) => entry.parts.isEnded)
          .sort((a, b) => b.sortTs - a.sortTs);

    return { upcomingEvents: upcoming, pastEvents: past };
  }, [sourceEvents, nowMs, hideEnded, activeFilter]);

  const renderEventRow = (
    event: AcademicEvent,
    parts: ReturnType<typeof getCountdownParts>,
    isPast = false
  ) => {
    const safeUrl = event.actionUrl ? sanitizeExternalUrl(event.actionUrl) : '';
    const fullDateTime = formatAcademicEventDate(event.targetDate);
    const hasDescription = Boolean(event.description && event.description.trim() !== '');
    const hasLink = Boolean(safeUrl);

    return (
      <article
        key={event.id}
        className={`px-4 sm:px-6 py-4 sm:py-5 lg:p-5 flex flex-col justify-between gap-3 ${
          isPast
            ? 'bg-[#FCFBF7] lg:border lg:border-[#6A000C]/60 lg:rounded-[18px]'
            : 'bg-[#F9F1E2] lg:border lg:border-[#6A000C] lg:rounded-[18px] lg:shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)]'
        }`}
      >
        {/* العنوان (مع وصف خفيف أو رابط إن وجد) */}
        <div className="space-y-1.5">
          <h4
            className={`text-[13.5px] sm:text-base font-black leading-snug ${
              isPast ? 'text-[#5C5253]' : 'text-[#1F0A0C]'
            }`}
          >
            {event.title}
          </h4>
          {hasDescription && (
            <p className="text-[11px] sm:text-[13px] text-[#5C5253] leading-relaxed">
              {event.description}
            </p>
          )}
          {hasLink && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-[#6A000C] hover:text-[#440007] transition-colors pt-0.5"
            >
              <span>{event.actionLabel?.trim() || 'فتح التفاصيل'}</span>
              <ExternalLink strokeWidth={1.8} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </a>
          )}
        </div>

        {/* خط خفيف تحت العنوان ثم الوقت باليوم والتاريخ وبجانبه العدّاد */}
        <div className="pt-3 border-t border-[#6A000C]/15 flex items-center justify-between gap-2.5 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[13px] lg:text-[12px] font-bold text-[#1F0A0C] min-w-0">
            <Calendar
              strokeWidth={1.85}
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                isPast ? 'text-[#6A000C]/65' : 'text-[#6A000C]'
              }`}
            />
            <span className="leading-snug">{fullDateTime}</span>
          </span>

          <CalendarCountdownRect
            title={event.title}
            parts={parts}
            endedLabel={endedLabel}
          />
        </div>
      </article>
    );
  };

  return (
    <section
      aria-label={headingTitle}
      className="bg-[#FFFCF6] border border-[#6A000C] rounded-[18px] p-4 sm:p-6 shadow-[0_8px_28px_-12px_rgba(31,10,12,0.07)] space-y-5"
    >
      {/* خيار التصفية الفرعي */}
      <div
        role="tablist"
        aria-label="تصفية أحداث التقويم"
        className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#6A000C]/20"
      >
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = activeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveFilter(opt.id)}
              className={`min-h-[34px] sm:min-h-[38px] px-3 sm:px-4 rounded-xl text-[11px] sm:text-[13px] font-black border transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-[#6A000C] border-[#480008] text-[#FFFCF6] shadow-sm'
                  : 'bg-[#F9F1E2] border-[#6A000C]/45 text-[#1F0A0C] hover:bg-[#F3E6CE]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* أولاً: خيار عرض الأحداث التي مضت */}
      {pastEvents.length > 0 && (
        <div className="space-y-3">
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
            <div className="rounded-2xl border border-[#6A000C]/70 overflow-hidden divide-y-2 divide-[#6A000C]/65 lg:border-0 lg:rounded-none lg:overflow-visible lg:divide-y-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:items-stretch">
              {pastEvents.map(({ event, parts }) => renderEventRow(event, parts, true))}
            </div>
          )}
        </div>
      )}

      {/* ثانياً: الأحداث الحالية والقادمة (قائمة متصلة على الهاتف و3 بطاقات بالصف على اللابتوب) */}
      {upcomingEvents.length === 0 ? (
        <div className="rounded-2xl bg-[#FCFBF7] border border-[#6A000C]/45 p-8 text-center space-y-1.5">
          <p className="text-sm font-black text-[#1F0A0C]">
            {activeFilter === 'all'
              ? emptyText
              : 'لا توجد أحداث قادمة ضمن هذا التصنيف حالياً'}
          </p>
          <p className="text-xs text-[#5C5253]">
            {activeFilter === 'all'
              ? 'يمكن إضافة أو تفعيل المواعيد الأكاديمية من لوحة التحكم.'
              : 'جرّب اختيار «الكل» أو تصنيف آخر من الأعلى.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#6A000C] overflow-hidden divide-y-2 divide-[#6A000C]/80 lg:border-0 lg:rounded-none lg:overflow-visible lg:divide-y-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:items-stretch">
          {upcomingEvents.map(({ event, parts }) => renderEventRow(event, parts, false))}
        </div>
      )}
    </section>
  );
};
