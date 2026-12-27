import type { AcademicEvent, AcademicEventType, Category } from '../types';

export type { AcademicEvent, AcademicEventType };

/**
 * مصفوفة المواعيد الأكاديمية للفصل الأول 2026/2027 (عدّل أو أضف المواعيد من هنا بسهولة أو من لوحة الإدارة):
 * - يعرض كل موعد عدّاداً تنازلياً مستقلاً (الأيام والساعات، أو الساعات والدقائق عند تبقي أقل من 24 ساعة).
 * - إذا انتهى تاريخ الموعد مقارنة بالوقت الحالي، يظهر بشكله الهادئ مع شارة "انتهى الموعد" دون عدّاد.
 */
export const ACADEMIC_EVENTS: AcademicEvent[] = [
  {
    id: 'classes-start-2026-s1',
    title: 'بداية التدريس للفصل الأول',
    targetDate: '2026-10-11T08:00:00',
    description: 'انطلاق المحاضرات والدراسة الفعلية لطلبة كلية الهندسة للفصل الدراسي الأول 2026/2027.',
    eventType: 'academic',
    isActive: true,
  },
  {
    id: 'midterms-2026-s1',
    title: 'فترة الامتحانات النصفية (Midterms)',
    targetDate: '2026-11-29T08:00:00',
    description: 'بدء عقد الامتحانات النصفية لمواد الكلية وفق الجداول المعلنة من الأقسام.',
    eventType: 'academic',
    isActive: true,
  },
  {
    id: 'finals-start-2026-s1',
    title: 'بداية الامتحانات النهائية (Finals)',
    targetDate: '2027-01-23T08:00:00',
    description: 'انطلاق فترة الامتحانات النهائية للفصل الدراسي الأول — استعد مبكراً عبر الملخصات وبنوك الأسئلة.',
    eventType: 'academic',
    isActive: true,
    pinToTop: true,
  },
  {
    id: 'finals-end-2026-s1',
    title: 'نهاية الامتحانات النهائية',
    targetDate: '2027-02-06T16:00:00',
    description: 'ختام الامتحانات النهائية للفصل الأول وبداية التحضير لإجازة ما بين الفصلين.',
    eventType: 'academic',
    isActive: true,
    pinToTop: true,
  },
];

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  isEnded: boolean;
  totalMs: number;
}

export function resolveAcademicEventType(event: Pick<AcademicEvent, 'eventType' | 'title' | 'description'>): AcademicEventType {
  if (event.eventType === 'academic' || event.eventType === 'islamic' || event.eventType === 'holiday') {
    return event.eventType;
  }
  const text = `${event.title || ''} ${event.description || ''}`;
  if (/رمضان|عيد الفطر|عيد الأضحى|المولد|إسراء|معراج|هجر|عاشوراء|عرفه|عرفة|إسلام|ديني/u.test(text)) {
    return 'islamic';
  }
  if (/عطلة|عطل|إجازة رسمية|استقلال|عمال|رسمية|عطله|رأس السنة/u.test(text)) {
    return 'holiday';
  }
  return 'academic';
}

export function isCalendarCategory(category?: Pick<Category, 'id' | 'name' | 'showAcademicCalendar'> | null): boolean {
  if (!category) return false;
  if (category.showAcademicCalendar === false) return false;
  if (category.showAcademicCalendar === true) return true;
  return category.id === 'university-calendar' || category.name.trim() === 'التقويم الجامعي';
}

export function getCountdownParts(targetDateIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = Date.parse(targetDateIso);
  if (!Number.isFinite(targetMs) || targetMs <= nowMs) {
    return { days: 0, hours: 0, minutes: 0, isEnded: true, totalMs: 0 };
  }

  const diffMs = targetMs - nowMs;
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  return { days, hours, minutes, isEnded: false, totalMs: diffMs };
}

export function formatAcademicEventDate(targetDateIso: string): string {
  const date = new Date(targetDateIso);
  if (Number.isNaN(date.getTime())) return targetDateIso;

  try {
    const weekday = new Intl.DateTimeFormat('ar-JO-u-nu-latn', {
      weekday: 'long',
    }).format(date);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const timePart = new Intl.DateTimeFormat('ar-JO-u-nu-latn', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return `${weekday} ${day}/${month}/${year} · ${timePart}`;
  } catch {
    return targetDateIso.replace('T', ' ').slice(0, 16);
  }
}

export function formatAcademicEventDayDateShort(targetDateIso: string): string {
  const date = new Date(targetDateIso);
  if (Number.isNaN(date.getTime())) return targetDateIso.slice(0, 10);

  try {
    const weekday = new Intl.DateTimeFormat('ar-JO-u-nu-latn', { weekday: 'long' }).format(date);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    return `${weekday} ${day}/${month}/${year}`;
  } catch {
    return targetDateIso.slice(0, 10);
  }
}

export function resolveTopCalendarEvents(
  events: AcademicEvent[],
  nowMs: number = Date.now()
): AcademicEvent[] {
  const active = events
    .filter((ev) => ev && ev.isActive !== false && ev.title.trim() !== '')
    .sort((a, b) => {
      const ta = Date.parse(a.targetDate);
      const tb = Date.parse(b.targetDate);
      const va = Number.isFinite(ta) ? ta : Number.MAX_SAFE_INTEGER;
      const vb = Number.isFinite(tb) ? tb : Number.MAX_SAFE_INTEGER;
      return va - vb;
    });

  const hasExplicitSelection = events.some((ev) => typeof ev.pinToTop === 'boolean');
  if (hasExplicitSelection) {
    return active.filter((ev) => ev.pinToTop === true).slice(0, 3);
  }

  return active
    .filter((ev) => !getCountdownParts(ev.targetDate, nowMs).isEnded)
    .slice(0, 2);
}
