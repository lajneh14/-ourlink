import React from 'react';
import { DepartmentItem } from '../data/portalConfig';

interface DepartmentIconProps {
  type: DepartmentItem['icon'];
  className?: string;
}

/**
 * أيقونات SVG خطية متحركة للتخصصات الهندسية الثمانية.
 * - ترسم نفسها (stroke-dashoffset) عند الظهور
 * - تنفّذ حركة هادئة مستمرة خاصة بكل تخصص
 * - تتسارع حركتها عند تمرير المؤشر/اللمس عبر الفئة .dept-tile أو .dept-panel-icon
 * - تتوقف تلقائياً عند تفعيل prefers-reduced-motion
 */
export const AnimatedDepartmentIcon: React.FC<DepartmentIconProps> = ({
  type,
  className = 'w-11 h-11',
}) => {
  const baseProps = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 3.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: `dept-svg-icon dept-svg-${type} ${className}`,
  };

  switch (type) {
    /* الكهربائية: برق يومض وتخرج منه شرارات صغيرة */
    case 'electrical':
      return (
        <svg {...baseProps}>
          <path
            d="M36 6 L16 35 H31 L27 58 L48 28 H33 Z"
            pathLength={1}
            className="dept-draw dept-bolt"
          />
          <line x1="50" y1="14" x2="55" y2="9" className="dept-spark dept-spark-1" />
          <line x1="53" y1="22" x2="59" y2="21" className="dept-spark dept-spark-2" />
          <line x1="12" y1="42" x2="7" y2="46" className="dept-spark dept-spark-3" />
          <line x1="11" y1="24" x2="6" y2="20" className="dept-spark dept-spark-2" />
        </svg>
      );

    /* الميكانيكية: مكبس يصعد وينزل داخل الأسطوانة */
    case 'mechanical':
      return (
        <svg {...baseProps}>
          {/* الأسطوانة الثابتة */}
          <path d="M16 10 H48 V40 H16 Z" pathLength={1} className="dept-draw" opacity="0.45" />
          <line x1="12" y1="54" x2="52" y2="54" pathLength={1} className="dept-draw" />
          {/* مجموعة المكبس والذراع المتحركة */}
          <g className="dept-piston">
            <rect x="20" y="18" width="24" height="12" rx="2" pathLength={1} className="dept-draw" />
            <line x1="20" y1="22" x2="44" y2="22" />
            <line x1="32" y1="30" x2="32" y2="48" />
            <circle cx="32" cy="48" r="4" />
          </g>
        </svg>
      );

    /* الطيران: طائرة ركاب جانبية (جسم أسطواني، جناح، ذيل رأسي، محرك) تنطلق نحو اليمين مع مسار متقطع */
    case 'aero':
      return (
        <svg {...baseProps}>
          {/* خط مسار الإقلاع المتقطع خلف الطائرة */}
          <path
            d="M4 47 L21 41"
            strokeDasharray="5 5"
            pathLength={1}
            className="dept-flight-trail"
          />
          <g className="dept-plane">
            {/* الذيل الرأسي */}
            <path d="M16 32 L11 19 H17 L24 31" pathLength={1} className="dept-draw" />
            {/* جسم الطائرة الأسطواني الجانبي */}
            <path
              d="M14 35 C14 32, 16 31, 20 31 H47 C54 31, 59 33, 60 35 C59 37, 54 39, 47 39 H20 C16 39, 14 38, 14 35 Z"
              pathLength={1}
              className="dept-draw"
            />
            {/* الجناح الجانبي */}
            <path d="M31 35 L25 46 H31 L41 35" pathLength={1} className="dept-draw" />
            {/* المحرك أسفل الجناح */}
            <rect x="34" y="39" width="8" height="5" rx="2.5" pathLength={1} className="dept-draw" />
            {/* نافذة قمرة القيادة */}
            <line x1="51" y1="33.5" x2="55" y2="34.5" />
          </g>
        </svg>
      );

    /* المدنية: مبنى وجسر ترتفع خطوطهما من الأسفل */
    case 'civil':
      return (
        <svg {...baseProps}>
          {/* خط الأساس */}
          <line x1="4" y1="54" x2="60" y2="54" pathLength={1} className="dept-draw" />
          {/* المبنى */}
          <g className="dept-rise dept-rise-1">
            <path d="M9 54 V16 H27 V54" pathLength={1} className="dept-draw" />
            <path d="M14 24 H16 M20 24 H22 M14 32 H16 M20 32 H22 M14 40 H16 M20 40 H22" />
          </g>
          {/* الجسر */}
          <g className="dept-rise dept-rise-2">
            <line x1="27" y1="40" x2="58" y2="40" pathLength={1} className="dept-draw" />
            <path d="M29 54 Q 43 31 56 54" pathLength={1} className="dept-draw" />
            <line x1="36" y1="40" x2="36" y2="45" />
            <line x1="43" y1="40" x2="43" y2="42" />
            <line x1="50" y1="40" x2="50" y2="45" />
          </g>
        </svg>
      );

    /* الطبية الحيوية: خط نبض القلب يتحرك باستمرار */
    case 'biomedical':
      return (
        <svg {...baseProps}>
          <path
            d="M32 54 C32 54 10 40 10 23 C10 15 16 10 23 10 C27 10 30 12 32 15 C34 12 37 10 41 10 C48 10 54 15 54 23 C54 40 32 54 32 54 Z"
            pathLength={1}
            className="dept-draw"
            opacity="0.4"
          />
          <path
            d="M6 34 H18 L23 21 L30 43 L37 26 L42 34 H58"
            pathLength={1}
            className="dept-ecg"
          />
        </svg>
      );

    /* الكيميائية: دورق تصعد منه فقاعات */
    case 'chemical':
      return (
        <svg {...baseProps}>
          <path d="M24 10 H40" pathLength={1} className="dept-draw" />
          <path
            d="M27 10 V26 L13 50 C11.5 52.5 13.3 55 16 55 H48 C50.7 55 52.5 52.5 51 50 L37 26 V10"
            pathLength={1}
            className="dept-draw"
          />
          <path d="M18 43 Q 25 40 32 43 T 46 43" opacity="0.6" />
          <circle cx="28" cy="48" r="2.2" className="dept-bubble dept-bubble-1" />
          <circle cx="36" cy="46" r="1.8" className="dept-bubble dept-bubble-2" />
          <circle cx="32" cy="40" r="1.6" className="dept-bubble dept-bubble-3" />
        </svg>
      );

    /* الصناعية: مصنع تخرج من مداخنه سحب دخان خفيفة */
    case 'industrial':
      return (
        <svg {...baseProps}>
          <path
            d="M8 54 V30 L22 39 V30 L36 39 V26 H54 V54 Z"
            pathLength={1}
            className="dept-draw"
          />
          <rect x="44" y="14" width="6" height="12" pathLength={1} className="dept-draw" />
          <rect x="16" y="45" width="6" height="9" opacity="0.55" />
          <rect x="28" y="45" width="6" height="9" opacity="0.55" />
          <rect x="40" y="45" width="6" height="9" opacity="0.55" />
          {/* سحب دخان خفيفة */}
          <circle cx="47" cy="11" r="2.5" className="dept-smoke dept-smoke-1" opacity="0.65" />
          <circle cx="52" cy="8" r="3" className="dept-smoke dept-smoke-2" opacity="0.5" />
          <circle cx="44" cy="7" r="2.2" className="dept-smoke dept-smoke-3" opacity="0.45" />
        </svg>
      );

    /* النووية: ذرة تدور حولها مدارات */
    case 'nuclear':
      return (
        <svg {...baseProps}>
          <circle cx="32" cy="32" r="4.5" fill="currentColor" stroke="none" className="dept-nucleus" />
          <g className="dept-orbit dept-orbit-1">
            <ellipse cx="32" cy="32" rx="24" ry="9" pathLength={1} className="dept-draw" />
            <circle cx="56" cy="32" r="2.2" fill="currentColor" stroke="none" />
          </g>
          <g className="dept-orbit dept-orbit-2" transform="rotate(60 32 32)">
            <ellipse cx="32" cy="32" rx="24" ry="9" pathLength={1} className="dept-draw" />
          </g>
          <g className="dept-orbit dept-orbit-3" transform="rotate(-60 32 32)">
            <ellipse cx="32" cy="32" rx="24" ry="9" pathLength={1} className="dept-draw" />
          </g>
        </svg>
      );
  }
};
