/**
 * إعدادات البوابة الرقمية للجنة كلية الهندسة
 * جميع النصوص، والروابط، وتفاصيل التخصصات الثمانية، وإعداد showStats
 * موجودة هنا لسهولة التعديل المباشر.
 */

export interface QuickLinkConfig {
  id: string;
  label: string;
  subtitle: string;
  url: string;
  icon: 'Instagram' | 'Facebook' | 'Users' | 'MessageSquare';
}

export interface DefaultSubSpecSeed {
  id: string;
  name: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  icon: 'electrical' | 'mechanical' | 'aero' | 'civil' | 'biomedical' | 'chemical' | 'industrial' | 'nuclear';
  description: string;
  studies: string[];
  careers: string[];
  links: {
    studyPlan: string;
    resources: string;
    group: string;
  };
  defaultSubSpecs?: DefaultSubSpecSeed[];
  isActive?: boolean;
}

export const PORTAL_CONFIG = {
  // الهوية والنصوص العامة
  siteTitle: 'البوابة الرقمية للجنة كلية الهندسة',
  announcementText: 'تنويه: موقع طلابي غير رسمي يخدم طلبة كلية الهندسة',
  logoUrl: '/assets/committee_logo.jpeg',
  committeeIconUrl: '/assets/committee-icon.png',
  transitionLogoUrl: '/assets/committee-white-logo.png',
  tasharukLogoUrl: '/assets/tasharuk_logo.png',
  tasharukIconUrl: '/assets/tasharuk-icon.png',

  // قسم الواجهة الرئيسية (Hero) — بدون صورة مبنى
  hero: {
    titleBefore: 'كل ما تحتاجه في',
    titleHighlight: 'مكان واحد',
    subtitle:
      'منصة طلابية موحدة تهدف إلى خدمة طلبة الكلية وتسهيل مسيرتهم الأكاديمية، من خلال جمع أهم الروابط الرسمية، والخطط الدراسية والاسترشادية، والأدلة الإرشادية، والحاسبات الأكاديمية، ومختلف المصادر والخدمات الطلابية في مكان واحد منظم وسهل الوصول.',
    // غيّر القيمة إلى true لإظهار صف الإحصائيات وتعديل الأرقام أدناه
    showStats: false,
    stats: [
      { id: 'courses', label: 'مادة دراسية', value: 180, suffix: '+' },
      { id: 'resources', label: 'مصدر وملف', value: 420, suffix: '+' },
      { id: 'students', label: 'طالب مستفيد', value: 3800, suffix: '+' },
    ],
  },

  // الأقسام الثمانية وتخصصاتها التابعة: عدّل الشرح والقوائم والروابط من هنا أو من لوحة التحكم
  departments: [
    {
      id: 'electrical',
      name: 'الهندسة الكهربائية',
      icon: 'electrical',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'electrical-main', name: 'الهندسة الكهربائية' },
        { id: 'electrical-smart-systems', name: 'تكنولوجيا الأنظمة الكهربائية الذكية' },
        { id: 'electrical-semiconductors', name: 'هندسة أشباه الموصلات' },
      ],
    },
    {
      id: 'mechanical',
      name: 'الهندسة الميكانيكية',
      icon: 'mechanical',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'mechanical-main', name: 'الهندسة الميكانيكية' },
        { id: 'mechanical-ev-hybrid', name: 'تكنولوجيا السيارات الكهربائية والهجينة' },
      ],
    },
    {
      id: 'aero',
      name: 'هندسة الطيران',
      icon: 'aero',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'aero-main', name: 'هندسة الطيران' },
        { id: 'aero-drones', name: 'تكنولوجيا الطائرات المسيرة' },
        { id: 'aero-maintenance', name: 'تكنولوجيا صيانة الطائرات' },
      ],
    },
    {
      id: 'civil',
      name: 'الهندسة المدنية',
      icon: 'civil',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'civil-main', name: 'الهندسة المدنية' },
      ],
    },
    {
      id: 'biomedical',
      name: 'الهندسة الطبية الحيوية',
      icon: 'biomedical',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'biomedical-main', name: 'الهندسة الطبية الحيوية' },
      ],
    },
    {
      id: 'chemical',
      name: 'الهندسة الكيميائية',
      icon: 'chemical',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'chemical-main', name: 'الهندسة الكيميائية' },
      ],
    },
    {
      id: 'industrial',
      name: 'الهندسة الصناعية',
      icon: 'industrial',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'industrial-main', name: 'الهندسة الصناعية' },
        { id: 'industrial-product-design', name: 'هندسة تصميم وتطوير المنتج' },
      ],
    },
    {
      id: 'nuclear',
      name: 'الهندسة النووية',
      icon: 'nuclear',
      description: '',
      studies: [],
      careers: [],
      links: { studyPlan: '#', resources: '#', group: '#' },
      defaultSubSpecs: [
        { id: 'nuclear-main', name: 'الهندسة النووية' },
      ],
    },
  ] as DepartmentItem[],

  // الحاسبتان الرئيسيتان
  calculators: {
    sectionTitle: 'الحاسبات الأكاديمية',
    sectionSubtitle: 'الأداتان الأكثر استخداماً لدى طلبة الكلية يومياً.',
    gpa: {
      title: 'حاسبة المعدل الجامعي',
      description: 'احسب معدلك الفصلي والتراكمي بدقة لجميع التخصصات والجامعات الحكومية الأردنية.',
      cta: 'دخول',
      defaultUrl: 'https://gpacalculator-blond.vercel.app/',
    },
    loans: {
      title: 'حاسبة نقاط القروض والمنح',
      description: 'تعرَّف على مجموع نقاطك التقديري في مفاضلة صندوق دعم الطالب للجامعات الحكومية.',
      cta: 'دخول',
      defaultUrl: 'https://2-lajneh2.vercel.app/',
    },
  },

  // قسم التصنيفات والأقسام
  sectionsTitle: 'الأقسام والمصادر',

  // الروابط الرسمية الأربعة (شبكة 2×2)
  officialLinksTitle: 'الروابط الرسمية',
  officialLinksSubtitle: 'تابع أخبار اللجنة وانضم إلى مجموعات الطلبة الرسمية.',
  officialLinks: [
    {
      id: 'soc-1',
      label: 'انستغرام',
      subtitle: 'الحساب الرسمي للجنة',
      url: 'https://instagram.com/eng_committee',
      icon: 'Instagram',
    },
    {
      id: 'soc-2',
      label: 'فيسبوك',
      subtitle: 'الصفحة الرسمية والإعلانات',
      url: 'https://facebook.com/eng.committee',
      icon: 'Facebook',
    },
    {
      id: 'soc-3',
      label: 'مجموعة الطلبة المستجدين 2026',
      subtitle: 'إرشاد واستفسارات دفعة 2026',
      url: 'https://facebook.com/groups/eng.group1',
      icon: 'Users',
    },
    {
      id: 'soc-4',
      label: 'مجموعة اللجنة العامة',
      subtitle: 'ملتقى طلبة كلية الهندسة',
      url: 'https://facebook.com/groups/eng.group2',
      icon: 'MessageSquare',
    },
  ] as QuickLinkConfig[],

  // الفوتر
  footerText: '',
  footerNote: 'لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك',

  // مسارات الدخول الإدارية الخاصة
  routes: {
    adminHash: '#/sys-ctrl-9x4k7m2q-j0rd4n',
    masterHash: '#/root-vault-8z3p6w9n-master',
  },
} as const;
