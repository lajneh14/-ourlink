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
  isActive?: boolean;
}

export const PORTAL_CONFIG = {
  // الهوية والنصوص العامة
  siteTitle: 'البوابة الرقمية للجنة كلية الهندسة',
  announcementText: 'تنويه: موقع طلابي غير رسمي يخدم طلبة كلية الهندسة',
  logoUrl: '/assets/committee_logo.jpeg',
  transitionLogoUrl: '/assets/committee-white-logo.png',
  tasharukLogoUrl: '/assets/tasharuk_logo.png',

  // قسم الواجهة الرئيسية (Hero) — بدون صورة مبنى
  hero: {
    titleBefore: 'كل ما تحتاجه في',
    titleHighlight: 'مكان واحد',
    subtitle:
      'حاسبات، وخطط دراسية، وأدلة، ومصادر منظمة لتصل إلى ما تريد بسرعة ودون تعقيد، لطلبة كلية الهندسة في جامعة العلوم والتكنولوجيا.',
    // غيّر القيمة إلى true لإظهار صف الإحصائيات وتعديل الأرقام أدناه
    showStats: false,
    stats: [
      { id: 'courses', label: 'مادة دراسية', value: 180, suffix: '+' },
      { id: 'resources', label: 'مصدر وملف', value: 420, suffix: '+' },
      { id: 'students', label: 'طالب مستفيد', value: 3800, suffix: '+' },
    ],
  },

  // التخصصات الثمانية: عدّل الشرح والقوائم والروابط لكل تخصص مباشرة من هنا
  departments: [
    {
      id: 'electrical',
      name: 'الهندسة الكهربائية',
      icon: 'electrical',
      description: 'اكتب هنا شرح تخصص الهندسة الكهربائية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'mechanical',
      name: 'الهندسة الميكانيكية',
      icon: 'mechanical',
      description: 'اكتب هنا شرح تخصص الهندسة الميكانيكية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'aero',
      name: 'هندسة الطيران',
      icon: 'aero',
      description: 'اكتب هنا شرح تخصص هندسة الطيران ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'civil',
      name: 'الهندسة المدنية',
      icon: 'civil',
      description: 'اكتب هنا شرح تخصص الهندسة المدنية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'biomedical',
      name: 'الهندسة الطبية الحيوية',
      icon: 'biomedical',
      description: 'اكتب هنا شرح تخصص الهندسة الطبية الحيوية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'chemical',
      name: 'الهندسة الكيميائية',
      icon: 'chemical',
      description: 'اكتب هنا شرح تخصص الهندسة الكيميائية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'industrial',
      name: 'الهندسة الصناعية',
      icon: 'industrial',
      description: 'اكتب هنا شرح تخصص الهندسة الصناعية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
    },
    {
      id: 'nuclear',
      name: 'الهندسة النووية',
      icon: 'nuclear',
      description: 'اكتب هنا شرح تخصص الهندسة النووية ونبذة تعريفية موجزة للطلبة.',
      studies: [
        'اكتب هنا المساق أو المجال الأول',
        'اكتب هنا المساق أو المجال الثاني',
        'اكتب هنا المساق أو المجال الثالث',
      ],
      careers: [
        'اكتب هنا مجال العمل الأول',
        'اكتب هنا مجال العمل الثاني',
        'اكتب هنا مجال العمل الثالث',
      ],
      links: { studyPlan: '#', resources: '#', group: '#' },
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
  footerText:
    'البوابة الرقمية للجنة كلية الهندسة، منصة طلابية موحدة تهدف إلى خدمة طلبة الكلية وتسهيل مسيرتهم الأكاديمية، من خلال جمع أهم الروابط، والخطط الدراسية، والأدلة، والحاسبات الأكاديمية في مكان واحد.',
  footerNote: 'لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك',

  // مسارات الدخول الإدارية الخاصة
  routes: {
    adminHash: '#/sys-ctrl-9x4k7m2q-j0rd4n',
    masterHash: '#/root-vault-8z3p6w9n-master',
  },
} as const;
