import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { DepartmentConfig, SiteConfig } from '../types';

interface DepartmentsIndexProps {
  config?: SiteConfig;
  departments?: DepartmentConfig[];
  onSelectDepartment: (dept: DepartmentConfig) => void;
  onOpenHub?: () => void;
}

const SHORT_LABEL_MAP: Record<string, [string, string?]> = {
  electrical: ['الكهربائية'],
  mechanical: ['الميكانيكية'],
  aero: ['الطيران'],
  civil: ['المدنية'],
  biomedical: ['الطبية', 'الحيوية'],
  chemical: ['الكيميائية'],
  industrial: ['الصناعية'],
  nuclear: ['النووية'],
};

const getShortSectorLines = (dept: DepartmentConfig): [string, string?] => {
  if (SHORT_LABEL_MAP[dept.id]) return SHORT_LABEL_MAP[dept.id];
  const cleaned = dept.name.replace(/^الهندسة\s+|^هندسة\s+/u, '').trim();
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    return [words[0], words.slice(1).join(' ')];
  }
  return [cleaned || dept.name];
};

const polarToCartesian = (cx: number, cy: number, r: number, angleDegFromTop: number) => {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};

const describeAnnularSector = (
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
) => {
  const outerStart = polarToCartesian(cx, cy, outerR, startDeg);
  const outerEnd = polarToCartesian(cx, cy, outerR, endDeg);
  const innerEnd = polarToCartesian(cx, cy, innerR, endDeg);
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
};

const describeOuterArc = (cx: number, cy: number, r: number, startDeg: number, endDeg: number) => {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
};

/**
 * الدائرة الهندسية / البوصلة التفاعلية للتخصصات الثمانية (Radial Dial / Compass):
 * - حركة هندسية ناعمة: دوران هادئ لحلقة المنقلة والقطب، مؤشر اتجاه ذهبي يدور بأقصر مسار زاوي،
 *   انتقال تلقائي لطيف بين التخصصات يتوقف فوراً عند تفاعل المستخدم، وارتفاع طفيف للقطاع النشط.
 */
export const DepartmentsIndex: React.FC<DepartmentsIndexProps> = ({
  config,
  departments = PORTAL_CONFIG.departments as unknown as DepartmentConfig[],
  onSelectDepartment,
  onOpenHub,
}) => {
  const visibleDepartments = useMemo(
    () => departments.filter((d) => d.isActive !== false),
    [departments]
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [autoIndex, setAutoIndex] = useState<number>(0);
  const [needleAngle, setNeedleAngle] = useState<number>(() => {
    const count = Math.max(1, visibleDepartments.length);
    return (360 / count) * 0.5;
  });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const count = visibleDepartments.length;
  const sectorSpan = count > 0 ? 360 / count : 45;

  // مراقبة تفضيل تقليل الحركة
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // تفعيل حركة الدخول مرة واحدة عند وصول البوصلة لمجال الرؤية
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // دورة مؤشر تلقائية هادئة بين القطاعات عند عدم التفاعل (تظهر الحركة على الهاتف واللابتوب)
  useEffect(() => {
    if (prefersReducedMotion || !isVisible || hoveredIndex !== null || count <= 1) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setAutoIndex((prev) => (prev + 1) % count);
    }, 2800);
    return () => window.clearInterval(intervalId);
  }, [prefersReducedMotion, isVisible, hoveredIndex, count]);

  const activeIndex =
    hoveredIndex !== null && hoveredIndex < count
      ? hoveredIndex
      : autoIndex % Math.max(1, count);

  // دوران إبرة البوصلة بأقصر مسار زاوي تراكمي حتى لا ترجع بالعكس عند الانتقال من 08 إلى 01
  useEffect(() => {
    if (count === 0) return;
    const targetDeg = (activeIndex + 0.5) * sectorSpan;
    setNeedleAngle((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      let delta = targetDeg - currentMod;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      return prev + delta;
    });
  }, [activeIndex, count, sectorSpan]);

  const ticks = useMemo(() => {
    const arr: { deg: number; major: boolean; sectorEdge: boolean }[] = [];
    for (let d = 0; d < 360; d += 5) {
      arr.push({
        deg: d,
        major: d % 15 === 0,
        sectorEdge: d % 45 === 0,
      });
    }
    return arr;
  }, []);

  if (count === 0) {
    return null;
  }

  const activeDept = visibleDepartments[activeIndex];
  const activeNumber = String(activeIndex + 1).padStart(2, '0');
  const isUserHovering = hoveredIndex !== null;

  const sectorGap = count > 1 ? 1.4 : 0;
  const cx = 290;
  const cy = 290;
  const innerR = 88;
  const outerR = 232;

  const compassTitle = (config?.deptCompassTitle || 'بوصلة الأقسام الهندسية').trim();
  const compassSubtitle =
    config?.deptCompassSubtitle ??
    'اضغط على أي قسم لعرض التخصصات التابعة له، ثم اختر التخصص للدخول إلى معلوماته وخطته الدراسية وروابطه.';
  const compassAllLabel = (config?.deptCompassAllLabel || 'عرض جميع الأقسام').trim();
  const dialTitle = (config?.deptCompassDialTitle || 'اختر القسم').trim();
  const dialHint = (config?.deptCompassDialHint || 'انقر للدخول').trim();

  return (
    <section
      ref={sectionRef}
      id="departments"
      className="w-full bg-[#FCFBF7] py-10 sm:py-14 scroll-mt-24 overflow-hidden"
      aria-label={compassTitle}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* رأس القسم بخط ذهبي تحت العنوان */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-2">
            <h2 className="section-heading-underline text-xl sm:text-2xl font-black text-[#1F0A0C]">
              {compassTitle}
            </h2>
            {compassSubtitle && (
              <p className="text-xs sm:text-sm text-[#5C5253] max-w-2xl">
                {compassSubtitle}
              </p>
            )}
          </div>

          {onOpenHub && (
            <button
              type="button"
              onClick={onOpenHub}
              className="self-start sm:self-auto text-xs sm:text-sm font-bold text-[#960112] hover:text-[#74000D] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <span>{compassAllLabel}</span>
              <ArrowLeft strokeWidth={1.75} className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* الدائرة الهندسية (Radial Dial / Compass) تعرض على الجوال واللابتوب بنفس التصميم الدائري */}
        <div className="flex items-center justify-center pt-1 sm:pt-2">
          <div
            className={`relative w-full max-w-[355px] sm:max-w-[460px] lg:max-w-[540px] aspect-square select-none ${
              isVisible ? 'compass-dial-enter' : 'opacity-0'
            }`}
          >
            <svg
              viewBox="0 0 580 580"
              className="w-full h-full overflow-visible"
              role="group"
              aria-label={compassTitle}
            >
              <defs>
                <linearGradient id="dialActiveSectorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#960112" />
                  <stop offset="100%" stopColor="#74000D" />
                </linearGradient>
                <radialGradient id="dialCenterHubGrad" cx="40%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="#960112" />
                  <stop offset="100%" stopColor="#6D000D" />
                </radialGradient>
                <linearGradient id="dialSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#960112" stopOpacity="0" />
                  <stop offset="65%" stopColor="#960112" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#74000D" stopOpacity="0.95" />
                </linearGradient>
                <filter id="dialSoftShadow" x="-12%" y="-12%" width="124%" height="124%">
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="12"
                    floodColor="#1F0A0C"
                    floodOpacity="0.06"
                  />
                </filter>
                <filter id="dialNeedleGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation="3"
                    floodColor="#FFA800"
                    floodOpacity="0.55"
                  />
                </filter>
              </defs>

              {/* الإطار الخارجي الثابت وعلامات المنقلة الدقيقة */}
              <circle
                cx={cx}
                cy={cy}
                r={254}
                fill="none"
                stroke="#960112"
                strokeOpacity="0.62"
                strokeWidth="1.25"
              />

              {/* قوس المسح الخمري الهادئ حول الإطار الخارجي */}
              <g className="compass-sweep-arc" aria-hidden="true">
                <path
                  d={describeOuterArc(cx, cy, 254, 0, 56)}
                  fill="none"
                  stroke="url(#dialSweepGrad)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle cx={polarToCartesian(cx, cy, 254, 56).x} cy={polarToCartesian(cx, cy, 254, 56).y} r="3" fill="#960112" />
              </g>

              {/* حلقة التقطيع الخارجية تدور ببطء شديد لإحساس أداة القياس الحية */}
              <circle
                cx={cx}
                cy={cy}
                r={241}
                fill="none"
                stroke="rgba(150, 1, 18, 0.42)"
                strokeWidth="1.2"
                strokeDasharray="3 6"
                className="compass-ring-slow"
              />

              {ticks.map((t) => {
                const rInner = t.sectorEdge ? 241 : t.major ? 246 : 250;
                const rOuter = 254;
                const p1 = polarToCartesian(cx, cy, rInner, t.deg);
                const p2 = polarToCartesian(cx, cy, rOuter, t.deg);
                return (
                  <line
                    key={t.deg}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={
                      t.sectorEdge
                        ? 'rgba(150, 1, 18, 0.78)'
                        : t.major
                        ? 'rgba(150, 1, 18, 0.48)'
                        : 'rgba(150, 1, 18, 0.28)'
                    }
                    strokeWidth={t.sectorEdge ? 1.6 : 1}
                  />
                );
              })}

              {/* أرقام الزوايا الهندسية */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const pos = polarToCartesian(cx, cy, 271, deg);
                return (
                  <text
                    key={`deg-${deg}`}
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="rgba(92, 82, 83, 0.68)"
                    fontSize="11"
                    fontWeight="700"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {deg}°
                  </text>
                );
              })}

              {/* طبقة الخلفية الدائرية للقطاعات باللون #F3E5CE */}
              <circle
                cx={cx}
                cy={cy}
                r={235}
                fill="#F3E5CE"
                filter="url(#dialSoftShadow)"
              />

              {/* القطاعات الثمانية */}
              {visibleDepartments.map((dept, idx) => {
                const startDeg = idx * sectorSpan + sectorGap / 2;
                const endDeg = (idx + 1) * sectorSpan - sectorGap / 2;
                const midDeg = (idx + 0.5) * sectorSpan;
                const isActive = idx === activeIndex;
                const pathD = describeAnnularSector(cx, cy, innerR, outerR, startDeg, endDeg);
                const outerRimD = describeOuterArc(cx, cy, outerR - 1.5, startDeg + 1, endDeg - 1);

                const midRad = ((midDeg - 90) * Math.PI) / 180;
                const liftPx = isActive ? (isUserHovering ? 7 : 3.5) : 0;
                const tx = Math.cos(midRad) * liftPx;
                const ty = Math.sin(midRad) * liftPx;

                const numPos = polarToCartesian(cx, cy, 118, midDeg);
                const labelPos = polarToCartesian(cx, cy, 174, midDeg);
                const lines = getShortSectorLines(dept);
                const numStr = String(idx + 1).padStart(2, '0');

                return (
                  <g
                    key={dept.id}
                    className={isVisible ? 'compass-sector-in' : 'opacity-0'}
                    style={
                      isVisible
                        ? { animationDelay: `${140 + idx * 55}ms` }
                        : undefined
                    }
                  >
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label={`${numStr} - ${dept.name}`}
                      onMouseEnter={() => {
                        setHoveredIndex(idx);
                        setAutoIndex(idx);
                      }}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onFocus={() => {
                        setHoveredIndex(idx);
                        setAutoIndex(idx);
                      }}
                      onBlur={() => setHoveredIndex(null)}
                      onClick={() => onSelectDepartment(dept)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDepartment(dept);
                        }
                      }}
                      className="cursor-pointer focus:outline-none touch-manipulation compass-sector-group"
                      style={{
                        WebkitTapHighlightColor: 'transparent',
                        transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`,
                      }}
                    >
                      <path
                        d={pathD}
                        fill={isActive ? 'url(#dialActiveSectorGrad)' : '#F3E5CE'}
                        stroke="#960112"
                        strokeOpacity={isActive ? 1 : 0.62}
                        strokeWidth={isActive ? 1.8 : 1.1}
                        className="transition-[fill,stroke] duration-300 ease-out"
                      />

                      {isActive && (
                        <path
                          key={`rim-${dept.id}-${activeIndex}`}
                          d={outerRimD}
                          fill="none"
                          stroke="#5E000B"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          className="compass-rim-active"
                        />
                      )}

                      {/* رقم القطاع 01..08 */}
                      <text
                        x={numPos.x}
                        y={numPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isActive ? '#FFA800' : 'rgba(150, 1, 18, 0.85)'}
                        fontSize="12.5"
                        fontWeight="900"
                        className="transition-colors duration-300"
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          pointerEvents: 'none',
                        }}
                      >
                        {numStr}
                      </text>

                      {/* اسم القسم داخل القطاع */}
                      <text
                        x={labelPos.x}
                        y={lines[1] ? labelPos.y - 8 : labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isActive ? '#FFFFFF' : '#1F0A0C'}
                        fontSize="13.5"
                        fontWeight="800"
                        className="transition-colors duration-300"
                        style={{ pointerEvents: 'none' }}
                      >
                        <tspan x={labelPos.x}>{lines[0]}</tspan>
                        {lines[1] && (
                          <tspan x={labelPos.x} dy="17">
                            {lines[1]}
                          </tspan>
                        )}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* هالة نبض خمرية خفيفة خلف القطب المركزي */}
              <circle
                cx={cx}
                cy={cy}
                r={83}
                fill="none"
                stroke="#960112"
                strokeWidth="1.5"
                className="compass-hub-halo"
                aria-hidden="true"
              />

              {/* مؤشر إبرة البوصلة يدور بأقصر مسار زاوي نحو القطاع النشط */}
              <g
                className="compass-needle-arm"
                style={{
                  transform: `rotate(${needleAngle}deg)`,
                  pointerEvents: 'none',
                }}
              >
                <polygon
                  points={`${cx},${cy - 93} ${cx - 8},${cy - 76} ${cx + 8},${cy - 76}`}
                  fill="#74000D"
                />
                <circle cx={cx} cy={cy - 82} r="2" fill="#FFF9EF" />
              </g>

              {/* القطب المركزي العنابي */}
              <circle cx={cx} cy={cy} r={77} fill="#FCFBF7" />
              <circle
                cx={cx}
                cy={cy}
                r={73}
                fill="url(#dialCenterHubGrad)"
                stroke="#5E000B"
                strokeWidth="2.5"
              />
              <circle
                cx={cx}
                cy={cy}
                r={64}
                fill="none"
                stroke="rgba(116, 0, 13, 0.55)"
                strokeWidth="1.15"
                strokeDasharray="3 5"
                className="compass-ring-reverse"
              />

              <g key={`center-copy-${activeDept.id}`} className="compass-center-text">
                <text
                  x={cx}
                  y={cy - 22}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FFA800"
                  fontSize="12"
                  fontWeight="900"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {`${activeNumber} / ${String(count).padStart(2, '0')}`}
                </text>
                <text
                  x={cx}
                  y={cy + 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FFFFFF"
                  fontSize="17"
                  fontWeight="900"
                >
                  {dialTitle}
                </text>
                <text
                  x={cx}
                  y={cy + 26}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="rgba(255, 249, 239, 0.9)"
                  fontSize="11.5"
                  fontWeight="700"
                >
                  {isUserHovering ? getShortSectorLines(activeDept).join(' ') : `${getShortSectorLines(activeDept).join(' ')} · ${dialHint}`}
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};
