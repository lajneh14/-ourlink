import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, FolderOpen, Users, ArrowLeft, X } from 'lucide-react';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { DepartmentConfig } from '../types';
import { AnimatedDepartmentIcon } from './DepartmentIcons';

interface DepartmentsIndexProps {
  departments?: DepartmentConfig[];
  studiesHeading?: string;
  careersHeading?: string;
  studyPlanLabel?: string;
  resourcesLabel?: string;
  groupLabel?: string;
}

/**
 * شريط التخصصات الأفقي الرفيع + لوحة الشرح المغلقة افتراضياً:
 * - شريط واحد (≤ 88px ارتفاعاً) على الخلفية الخمرية
 * - يتحرك تلقائياً بحلقة لا نهائية (LTR)، ويتوقف عند التمرير/اللمس، ويدعم السحب اليدوي
 * - لوحة الشرح مخفية بارتفاع 0 افتراضياً ولا تأخذ أي مساحة إلا بعد الضغط على أحد التخصصات
 */
export const DepartmentsIndex: React.FC<DepartmentsIndexProps> = ({
  departments = PORTAL_CONFIG.departments,
  studiesHeading = 'ماذا ستدرس',
  careersHeading = 'مجالات العمل',
  studyPlanLabel = 'الخطة الدراسية',
  resourcesLabel = 'المصادر والمذكرات',
  groupLabel = 'جروب التخصص',
}) => {
  const visibleDepartments = departments.filter((d) => d.isActive !== false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastShownId, setLastShownId] = useState<string>(visibleDepartments[0]?.id ?? 'electrical');
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartScrollRef = useRef<number>(0);
  const draggedDistanceRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // حلقة حركة أفقية ناعمة لا نهائية مع احترام prefers-reduced-motion
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // تهيئة موضع التمرير عند المنتصف ليبدأ التدفق فوراً من اليسار إلى اليمين
    if (el.scrollLeft === 0) {
      const initialHalf = el.scrollWidth / 2;
      if (initialHalf > 0) {
        el.scrollLeft = initialHalf;
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    // سرعة هادئة بالبكسل في الثانية — إنقاص scrollLeft يجعل العناصر تتحرك من اليسار إلى اليمين (LTR)
    const speedPxPerSec = 32;

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      if (!isPausedRef.current && !isDraggingRef.current && el) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          let next = el.scrollLeft - (speedPxPerSec * dt) / 1000;
          if (next <= 0) {
            next += halfWidth;
          }
          el.scrollLeft = next;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleChipClick = (id: string) => {
    // منع فتح اللوحة عند انتهاء حركة سحب يدوية
    if (draggedDistanceRef.current > 8) {
      draggedDistanceRef.current = 0;
      return;
    }

    if (selectedId === id) {
      setSelectedId(null);
      return;
    }

    setLastShownId(id);
    setSelectedId(id);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      // على الجوال نسمح بالتمرير الأصلي السلس ونوقف الحركة التلقائية فقط
      setIsPaused(true);
      draggedDistanceRef.current = 0;
      return;
    }
    const el = scrollerRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    setIsPaused(true);
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = el.scrollLeft;
    draggedDistanceRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStartXRef.current;
    draggedDistanceRef.current = Math.abs(dx);
    let next = dragStartScrollRef.current - dx;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth > 0) {
      if (next < 0) next += halfWidth;
      if (next >= halfWidth) next -= halfWidth;
    }
    el.scrollLeft = next;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const activeDept =
    visibleDepartments.find((d) => d.id === (selectedId ?? lastShownId)) ?? visibleDepartments[0];
  const isOpen = selectedId !== null && Boolean(visibleDepartments.find((d) => d.id === selectedId));

  // نكرّر التخصصات مرتين في dir="ltr" لحلقة لانهائية سلسة
  const loopDepartments = [...visibleDepartments, ...visibleDepartments];

  if (visibleDepartments.length === 0) {
    return null;
  }

  const actionLinks = activeDept
    ? [
        {
          key: 'studyPlan',
          label: studyPlanLabel,
          href: activeDept.links.studyPlan,
          icon: <BookOpen strokeWidth={1.7} className="w-3.5 h-3.5 shrink-0" />,
          primary: true,
        },
        {
          key: 'resources',
          label: resourcesLabel,
          href: activeDept.links.resources,
          icon: <FolderOpen strokeWidth={1.7} className="w-3.5 h-3.5 shrink-0" />,
          primary: false,
        },
        {
          key: 'group',
          label: groupLabel,
          href: activeDept.links.group,
          icon: <Users strokeWidth={1.7} className="w-3.5 h-3.5 shrink-0" />,
          primary: false,
        },
      ]
    : [];

  return (
    <section
      id="departments"
      className="relative z-20 w-full scroll-mt-24"
      aria-label="تخصصات كلية الهندسة"
    >
      {/* شريط التخصصات الأفقي الرفيع (≤ 88px) على الخلفية الخمرية مع تلاشٍ ناعم على الطرفين */}
      <div className="relative w-full bg-[#8F0012] border-t border-[#FFF8EE]/12 pb-1">
        {/* تلاشي ناعم على اليمين واليسار لمنع القصّ الحاد للعناصر */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-20 bg-gradient-to-l from-[#8F0012] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-20 bg-gradient-to-r from-[#8F0012] to-transparent"
        />

        <div
          ref={scrollerRef}
          dir="ltr"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            isDraggingRef.current = false;
            setIsPaused(false);
          }}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => {
            window.setTimeout(() => setIsPaused(false), 1800);
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="dept-strip-scroller w-full h-[76px] sm:h-[84px] overflow-x-auto overflow-y-hidden flex items-center cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2.5 sm:gap-3 px-8 sm:px-14 w-max">
            {loopDepartments.map((dept, idx) => {
              const isSelected = selectedId === dept.id;
              const isDuplicate = idx >= visibleDepartments.length;
              return (
                <button
                  key={`${dept.id}-${idx}`}
                  type="button"
                  dir="rtl"
                  aria-pressed={isSelected}
                  aria-hidden={isDuplicate ? true : undefined}
                  tabIndex={isDuplicate ? -1 : 0}
                  onClick={() => handleChipClick(dept.id)}
                  className="dept-chip h-[48px] sm:h-[52px] min-h-[44px] px-4 sm:px-5 rounded-full inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="dept-chip-icon flex items-center justify-center shrink-0">
                    <AnimatedDepartmentIcon type={dept.icon} className="w-6 h-6 sm:w-7 sm:h-7" />
                  </span>
                  <span className="text-[14px] sm:text-[15px] font-black leading-none">
                    {dept.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* لوحة شرح التخصص: ارتفاع صفر ومخفية بالكامل عند فتح الصفحة */}
      <div
        id="dept-detail-panel"
        aria-hidden={!isOpen}
        className={`dept-drawer ${isOpen ? 'is-open' : ''}`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-3 pb-5">
          {activeDept && (
            <div className="relative bg-[#FFF8EE] border border-[#6B0010]/20 rounded-[14px] p-4 sm:p-6 shadow-[0_6px_18px_rgba(107,0,16,0.08)] max-h-[300px] sm:max-h-none overflow-y-auto">
              {/* زر الإغلاق (×) بمساحة لمس ≥ 44px */}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="إغلاق شرح التخصص"
                className="absolute top-2 left-2 w-11 h-11 rounded-full inline-flex items-center justify-center text-[#6B0010] hover:text-[#8F0012] hover:bg-[#6B0010]/10 transition-colors cursor-pointer"
              >
                <X strokeWidth={1.9} className="w-5 h-5" />
              </button>

              <div key={activeDept.id} className="dept-panel-animate space-y-3.5 sm:space-y-4">
                {/* الرأس المضغوط: أيقونة + اسم + فقرة قصيرة */}
                <div className="flex items-start gap-3 pl-10">
                  <div className="dept-panel-icon w-11 h-11 sm:w-13 sm:h-13 rounded-[12px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
                    <AnimatedDepartmentIcon
                      type={activeDept.icon}
                      className="w-8 h-8 sm:w-9 sm:h-9"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-lg sm:text-xl font-black text-[#6B0010] leading-snug">
                      {activeDept.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6B0010]/80 leading-relaxed line-clamp-2 sm:line-clamp-none">
                      {activeDept.description}
                    </p>
                  </div>
                </div>

                {/* ماذا ستدرس + مجالات العمل (مضغوط بعمودين) */}
                <div className="grid grid-cols-2 gap-3 sm:gap-6 pt-2 border-t border-[#6B0010]/12">
                  <div className="space-y-1.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#6B0010]">
                      {studiesHeading}
                    </h3>
                    <ul className="space-y-1 text-[11px] sm:text-xs text-[#6B0010]/80 leading-snug">
                      {activeDept.studies.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#8F0012] mt-1.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#6B0010]">
                      {careersHeading}
                    </h3>
                    <ul className="space-y-1 text-[11px] sm:text-xs text-[#6B0010]/80 leading-snug">
                      {activeDept.careers.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#E8A800] mt-1.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* الأزرار الثلاثة الصغيرة (ارتفاع لمس ≥ 44px) */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#6B0010]/12">
                  {actionLinks.map((link) => {
                    const isPlaceholder = !link.href || link.href === '#';
                    return (
                      <a
                        key={link.key}
                        href={link.href || '#'}
                        target={isPlaceholder ? undefined : '_blank'}
                        rel={isPlaceholder ? undefined : 'noopener noreferrer'}
                        tabIndex={isOpen ? 0 : -1}
                        onClick={(e) => {
                          if (isPlaceholder) {
                            e.preventDefault();
                          }
                        }}
                        className={
                          link.primary
                            ? 'btn-burgundy min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold'
                            : 'min-h-[44px] px-3.5 rounded-[10px] border border-[#6B0010]/20 bg-[#FFF8EE] hover:bg-[#6B0010]/8 text-[#6B0010] inline-flex items-center gap-1.5 text-xs font-bold transition-colors'
                        }
                      >
                        <span className={link.primary ? 'text-[#E8A800]' : 'text-[#8F0012]'}>
                          {link.icon}
                        </span>
                        <span>{link.label}</span>
                        {!isPlaceholder && (
                          <ArrowLeft strokeWidth={1.8} className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
