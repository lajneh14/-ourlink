import React, { useEffect, useRef, useState } from 'react';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { DepartmentConfig } from '../types';
import { AnimatedDepartmentIcon } from './DepartmentIcons';

interface DepartmentsIndexProps {
  departments?: DepartmentConfig[];
  onSelectDepartment: (dept: DepartmentConfig) => void;
}

/**
 * شريط التخصصات الأفقي الرفيع والصغير على الخلفية الخمرية:
 * - يتحرك تلقائياً بحلقة لا نهائية (LTR)، ويتوقف عند التمرير/اللمس، ويدعم السحب اليدوي
 * - عند الضغط على أي قسم ينتقل مباشرة إلى صفحة القسم (التخصصات التابعة له أو التعريف بالتخصص)
 */
export const DepartmentsIndex: React.FC<DepartmentsIndexProps> = ({
  departments = PORTAL_CONFIG.departments,
  onSelectDepartment,
}) => {
  const visibleDepartments = departments.filter((d) => d.isActive !== false);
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

    if (el.scrollLeft === 0) {
      const initialHalf = el.scrollWidth / 2;
      if (initialHalf > 0) {
        el.scrollLeft = initialHalf;
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 30;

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
  }, [visibleDepartments.length]);

  const handleChipClick = (dept: DepartmentConfig) => {
    if (draggedDistanceRef.current > 8) {
      draggedDistanceRef.current = 0;
      return;
    }
    onSelectDepartment(dept);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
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

  if (visibleDepartments.length === 0) {
    return null;
  }

  const loopDepartments = [...visibleDepartments, ...visibleDepartments];

  return (
    <section
      id="departments"
      className="relative z-20 w-full scroll-mt-24"
      aria-label="تخصصات كلية الهندسة"
    >
      {/* شريط التخصصات الأفقي المصغّر على الخلفية الخمرية مع تلاشي الأطراف */}
      <div className="relative w-full bg-[#8F0012] border-t border-[#FFF8EE]/12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-16 bg-gradient-to-l from-[#8F0012] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-16 bg-gradient-to-r from-[#8F0012] to-transparent"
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
          className="dept-strip-scroller w-full h-[54px] sm:h-[60px] overflow-x-auto overflow-y-hidden flex items-center cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 px-6 sm:px-12 w-max">
            {loopDepartments.map((dept, idx) => {
              const isDuplicate = idx >= visibleDepartments.length;
              return (
                <button
                  key={`${dept.id}-${idx}`}
                  type="button"
                  dir="rtl"
                  aria-hidden={isDuplicate ? true : undefined}
                  tabIndex={isDuplicate ? -1 : 0}
                  onClick={() => handleChipClick(dept)}
                  className="dept-chip h-[36px] sm:h-[40px] px-3 sm:px-4 rounded-full inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="dept-chip-icon flex items-center justify-center shrink-0">
                    <AnimatedDepartmentIcon type={dept.icon} className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                  </span>
                  <span className="text-[12px] sm:text-[13.5px] font-extrabold leading-none">
                    {dept.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
