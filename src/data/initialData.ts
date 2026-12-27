import {
  Category,
  DepartmentConfig,
  Resource,
  SiteConfig,
  SocialLink,
  SubSpecializationConfig,
  UserAccount,
  AuditLog,
  AnalyticsData,
} from '../types';
import { DepartmentItem, PORTAL_CONFIG } from './portalConfig';
import { ACADEMIC_EVENTS } from './academicEvents';

const normalizeArabicKey = (value: string): string =>
  value
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();

const buildSubSpecFromSeed = (
  seed: { id: string; name: string },
  sourceDept?: Partial<DepartmentConfig> | DepartmentItem
): SubSpecializationConfig => {
  const isMain = seed.id.endsWith('-main');
  return {
    id: seed.id,
    name: seed.name,
    description: isMain ? sourceDept?.description || '' : '',
    studies: isMain && Array.isArray(sourceDept?.studies) ? [...sourceDept.studies] : [],
    careers: isMain && Array.isArray(sourceDept?.careers) ? [...sourceDept.careers] : [],
    links:
      isMain && sourceDept?.links
        ? {
            studyPlan: sourceDept.links.studyPlan || '#',
            resources: sourceDept.links.resources || '#',
            group: sourceDept.links.group || '#',
          }
        : { studyPlan: '#', resources: '#', group: '#' },
    displayMode: isMain ? sourceDept && 'displayMode' in sourceDept ? sourceDept.displayMode || 'cards' : 'cards' : 'cards',
    contentFormat: isMain ? sourceDept && 'contentFormat' in sourceDept ? sourceDept.contentFormat || 'all' : 'all' : 'all',
    extraNotes: isMain && sourceDept && 'extraNotes' in sourceDept ? sourceDept.extraNotes : undefined,
    attachments:
      isMain && sourceDept && 'attachments' in sourceDept && Array.isArray(sourceDept.attachments)
        ? sourceDept.attachments.map((att) => ({ ...att }))
        : [],
    isActive: true,
  };
};

/**
 * Ensures every default engineering department contains its required specializations
 * without duplicating or removing any admin-created/edited sub-specializations.
 */
export const ensureDefaultSubSpecializations = (
  departments: DepartmentConfig[]
): { departments: DepartmentConfig[]; changed: boolean } => {
  let changed = false;
  const seedMap = new Map(PORTAL_CONFIG.departments.map((d) => [d.id, d]));

  const nextDepartments = departments.map((dept) => {
    const seedDept = seedMap.get(dept.id);
    const existingSubs = Array.isArray(dept.subSpecializations) ? [...dept.subSpecializations] : [];
    if (!seedDept || !Array.isArray(seedDept.defaultSubSpecs) || seedDept.defaultSubSpecs.length === 0) {
      return dept;
    }

    const toPrepend: SubSpecializationConfig[] = [];
    const toAppend: SubSpecializationConfig[] = [];

    for (const seed of seedDept.defaultSubSpecs) {
      const targetKey = normalizeArabicKey(seed.name);
      const alreadyExists = existingSubs.some(
        (sub) => sub.id === seed.id || normalizeArabicKey(sub.name || '') === targetKey
      );
      if (!alreadyExists) {
        const created = buildSubSpecFromSeed(seed, dept);
        if (seed.id.endsWith('-main')) {
          toPrepend.push(created);
        } else {
          toAppend.push(created);
        }
        changed = true;
      }
    }

    if (toPrepend.length === 0 && toAppend.length === 0) {
      return dept;
    }

    return {
      ...dept,
      subSpecializations: [...toPrepend, ...existingSubs, ...toAppend],
    };
  });

  return { departments: nextDepartments, changed };
};

export const initialConfig: SiteConfig = {
  siteTitle: PORTAL_CONFIG.siteTitle,
  siteSubtitle: 'البوابة الرقمية الموحدة لطلبة كلية الهندسة - جميع الروابط، الخطط، والأدلة في مكان واحد',
  announcementText: PORTAL_CONFIG.announcementText,
  showAnnouncement: true,
  logoUrl: PORTAL_CONFIG.logoUrl,
  tasharukLogoUrl: PORTAL_CONFIG.tasharukLogoUrl,
  footerText: PORTAL_CONFIG.footerText,
  footerNote: PORTAL_CONFIG.footerNote,
  primaryColor: '#64000B',
  accentColor: '#E8A800',
  heroTitleBefore: PORTAL_CONFIG.hero.titleBefore,
  heroTitleHighlight: PORTAL_CONFIG.hero.titleHighlight,
  heroSubtitle: PORTAL_CONFIG.hero.subtitle,
  heroShowStats: PORTAL_CONFIG.hero.showStats,
  heroStats: PORTAL_CONFIG.hero.stats.map((s) => ({ ...s })),
  showAcademicCalendar: true,
  academicEvents: ACADEMIC_EVENTS.map((ev) => ({ ...ev })),
  calendarEyebrow: 'التقويم الأكاديمي التفاعلي',
  calendarSectionTitle: 'المواعيد والتقويم الجامعي',
  calendarSectionSubtitle: 'أهم المواعيد الأكاديمية للفصل الدراسي مع عدّاد تنازلي مباشر بالأيام والساعات والدقائق لكل موعد قادم.',
  calendarHideEnded: false,
  calendarEndedBadgeText: 'انتهى الموعد',
  calendarEmptyText: 'لا توجد مواعيد مضافة حالياً',
  calendarCategoryInitialized: true,
  defaultSubSpecsInitializedV1: true,
  servicesRenamedV1: true,
  customCategoryIcons: [],
  showDepartments: true,
  departments: PORTAL_CONFIG.departments.map((d) => ({
    id: d.id,
    name: d.name,
    icon: d.icon,
    description: d.description,
    studies: [...d.studies],
    careers: [...d.careers],
    links: { ...d.links },
    subSpecializations: (d.defaultSubSpecs || []).map((seed) => buildSubSpecFromSeed(seed, d)),
    isActive: true,
  })),
  deptHubTitle: 'أقسام كلية الهندسة',
  deptHubSubtitle: 'اختر القسم الهندسي لعرض التخصصات التابعة له، ثم اختر التخصص للاطلاع على معلوماته وخطته وروابطه.',
  deptCompassTitle: 'بوصلة الأقسام الهندسية',
  deptCompassSubtitle: 'اضغط على أي قسم لعرض التخصصات التابعة له، ثم اختر التخصص للدخول إلى معلوماته وخطته الدراسية وروابطه.',
  deptCompassAllLabel: 'عرض جميع الأقسام',
  deptCompassDialTitle: 'اختر القسم',
  deptCompassDialHint: 'انقر للدخول',
  deptSubsHeading: 'التخصصات التابعة للقسم',
  deptNoSubsText: 'لا يوجد تخصصات',
  deptSubCtaLabel: 'عرض معلومات التخصص',
  showDeptDescription: false,
  deptStudiesHeading: 'ماذا ستدرس',
  deptCareersHeading: 'مجالات العمل',
  deptDescriptionHeading: 'نبذة عن التخصص',
  deptTreePlanHeading: 'الخطة الشجرية',
  deptStudyPlanLabel: 'الخطة الدراسية',
  deptResourcesLabel: 'المصادر والمذكرات',
  deptGroupLabel: 'جروب القسم',
  deptNotesHeading: 'تفاصيل وملاحظات إضافية',
  deptAttachmentsHeading: 'ملفات ومرفقات وروابط القسم',
  showMenuDrawer: true,
  menuTitle: 'دليل الموقع',
  menuSubtitle: PORTAL_CONFIG.siteTitle,
  menuShowCalculators: true,
  menuCalculatorsTitle: PORTAL_CONFIG.calculators.sectionTitle,
  menuTopicsTitle: 'مواضيع البوابة',
  menuShowTopics: true,
  menuTopics: [
    { id: 'topic-home', label: 'الصفحة الرئيسية', target: 'home', isActive: true },
    { id: 'topic-specs', label: 'أقسام كلية الهندسة', target: 'specializations', isActive: true },
    { id: 'topic-depts', label: 'شريط الأقسام الهندسية', target: '#departments', isActive: true },
    { id: 'topic-calcs', label: PORTAL_CONFIG.calculators.sectionTitle, target: '#calculators', isActive: true },
    { id: 'topic-sections', label: PORTAL_CONFIG.sectionsTitle, target: '#sections', isActive: true },
    { id: 'topic-social', label: PORTAL_CONFIG.officialLinksTitle, target: '#official-links', isActive: true },
  ],
  menuShowFavourites: true,
  menuFavouritesLabel: 'المفضلة',
  menuShowCustomItems: true,
  menuCustomTitle: 'روابط سريعة إضافية',
  menuCustomItems: [],
  menuShowDepartments: false,
  menuDepartmentsTitle: 'أقسام الكلية الثمانية',
  menuShowCategories: true,
  menuCategoriesTitle: PORTAL_CONFIG.sectionsTitle,
  menuShowCategoryResources: true,
  menuShowSocialLinks: true,
  menuSocialTitle: 'الروابط الخاصة باللجنة',
  showGpaCalculator: true,
  showLoansCalculator: true,
  showSidebar: true,
  showOfficialLinks: true,
  calculatorsSectionTitle: PORTAL_CONFIG.calculators.sectionTitle,
  calculatorsSectionSubtitle: PORTAL_CONFIG.calculators.sectionSubtitle,
  gpaCalculatorTitle: PORTAL_CONFIG.calculators.gpa.title,
  gpaCalculatorDesc: PORTAL_CONFIG.calculators.gpa.description,
  gpaCalculatorCta: PORTAL_CONFIG.calculators.gpa.cta,
  gpaCalculatorUrl: PORTAL_CONFIG.calculators.gpa.defaultUrl,
  loansCalculatorTitle: PORTAL_CONFIG.calculators.loans.title,
  loansCalculatorDesc: PORTAL_CONFIG.calculators.loans.description,
  loansCalculatorCta: PORTAL_CONFIG.calculators.loans.cta,
  loansCalculatorUrl: PORTAL_CONFIG.calculators.loans.defaultUrl,
  sectionsTitle: PORTAL_CONFIG.sectionsTitle,
  sectionsSubtitle: 'اختر الخدمة التي تحتاجها للوصول إلى الخطط والأدلة والملفات الأكاديمية المعتمدة.',
  sectionBrowseLabel: 'تصفح القسم',
  sectionSoonLabel: 'قريباً',
  socialSectionTitle: PORTAL_CONFIG.officialLinksTitle,
  socialSectionSubtitle: 'القنوات والمجموعات الرسمية للجنة كلية الهندسة لمتابعة كل جديد.',
  navDepartmentsLabel: 'الأقسام',
  navCalculatorsLabel: 'الحاسبات',
  searchPlaceholder: 'اكتب للبحث في الأقسام، التخصصات، أو الملفات...',
  introText: PORTAL_CONFIG.hero.subtitle,
};

export const initialCategories: Category[] = [
  {
    id: 'academic',
    name: 'الخدمات الأكاديمية',
    description: 'الخدمات الدراسية، الأنظمة الجامعية، والأدلة الأكاديمية',
    iconName: 'GraduationCap',
    color: '#3F0007',
    order: 1,
    isActive: true
  },
  {
    id: 'university-calendar',
    name: 'التقويم الجامعي',
    description: 'مواعيد بدء التدريس والامتحانات النصفية والنهائية مع عدّاد تنازلي مباشر لكل موعد',
    iconName: 'Calendar',
    color: '#3F0007',
    order: 2,
    isActive: true,
    showAcademicCalendar: true,
  },
  {
    id: 'study-plans',
    name: 'الخطط الدراسية والاسترشادية',
    description: 'الخطط الرسمية والاسترشادية لجميع التخصصات الهندسية مع روابط PDF',
    iconName: 'BookOpen',
    color: '#3F0007',
    order: 3,
    isActive: true
  },
  {
    id: 'specializations',
    name: 'الأقسام الهندسية',
    description: 'نبذة عن الأقسام الهندسية، مجالات العمل، وطبيعة الدراسة',
    iconName: 'Cpu',
    color: '#3F0007',
    order: 4,
    isActive: true
  },
  {
    id: 'admission-rates',
    name: 'معدلات القبول السابقة',
    description: 'بيانات ومعدلات قبول التخصصات الهندسية للسنوات السابقة',
    iconName: 'TrendingUp',
    color: '#3F0007',
    order: 5,
    isActive: true
  },
  {
    id: 'registration',
    name: 'القبول والتسجيل',
    description: 'إرشادات التسجيل، التقويم، وخطوات السحب والإضافة',
    iconName: 'FileText',
    color: '#3F0007',
    order: 6,
    isActive: true
  },
  {
    id: 'freshers',
    name: 'السنافر والمكارم',
    description: 'دليل الطالب المستجد، معلومات المكارم، ومجموعات الدعم',
    iconName: 'Smile',
    color: '#3F0007',
    order: 7,
    isActive: true
  },
  {
    id: 'guides',
    name: 'الأدلة والخدمات الطلابية',
    description: 'دليل المصليات، القاعات، والمرافق الجامعية الحيوية',
    iconName: 'MapPin',
    color: '#3F0007',
    order: 8,
    isActive: true
  },
  {
    id: 'news',
    name: 'الأخبار والإعلانات',
    description: 'آخر أخبار اللجنة، الفعاليات، والتعاميم المهمة للطلبة',
    iconName: 'Bell',
    color: '#3F0007',
    order: 9,
    isActive: true
  },
  {
    id: 'resources',
    name: 'مصادر وروابط مهمة',
    description: 'منصات تعليمية، نماذج Google Forms، ومجلدات Drive',
    iconName: 'Folder',
    color: '#3F0007',
    order: 10,
    isActive: true
  },
  {
    id: 'social',
    name: 'حسابات التواصل الاجتماعي',
    description: 'قنوات ومجموعات التواصل الرسمية التابعة للجنة',
    iconName: 'Share2',
    color: '#3F0007',
    order: 11,
    isActive: true
  }
];

export const initialResources: Resource[] = [
  {
    id: 'res-1',
    categoryId: 'study-plans',
    title: 'خطة هندسة الحاسوب (الرسمية والاسترشادية)',
    description: 'الخطة الدراسية التفصيلية لمعتمدة لتخصص هندسة الحاسوب والشبكات مع توزيع الساعات والمقترحات.',
    type: 'pdf',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileSize: '2.4 MB',
    icon: 'FileText',
    isAvailable: true,
    isFeatured: true,
    specialization: 'هندسة الحاسوب',
    year: '2024/2025',
    updatedAt: '2026-09-01',
    downloadsCount: 1420,
    viewsCount: 3890
  },
  {
    id: 'res-2',
    categoryId: 'study-plans',
    title: 'خطة الهندسة المدنية',
    description: 'الدليل الكامل للمتطلبات الإجبارية والاختيارية لتخصص الهندسة المدنية.',
    type: 'pdf',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileSize: '3.1 MB',
    icon: 'FileText',
    isAvailable: true,
    isFeatured: true,
    specialization: 'الهندسة المدنية',
    year: '2024/2025',
    updatedAt: '2026-09-01',
    downloadsCount: 980,
    viewsCount: 2450
  },
  {
    id: 'res-3',
    categoryId: 'admission-rates',
    title: 'معدلات القبول في التخصصات الهندسية (سنة 2025/2026)',
    description: 'جدول تفصيلي بمعدلات القبول التنافسي والموازي لجميع أقسام كلية الهندسة.',
    type: 'link',
    url: '#',
    icon: 'TrendingUp',
    isAvailable: true,
    isFeatured: true,
    year: '2025',
    updatedAt: '2026-01-15',
    viewsCount: 5120
  },
  {
    id: 'res-4',
    categoryId: 'freshers',
    title: 'دليل الطالب المستجد (سنافر الهندسة)',
    description: 'كل ما يحتاجه الطالب الجديد في أول يوم جامعي: نصائح، خرائط، وتوجيهات.',
    type: 'pdf',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileSize: '5.2 MB',
    icon: 'Smile',
    isAvailable: true,
    isFeatured: true,
    updatedAt: '2026-08-20',
    downloadsCount: 2310,
    viewsCount: 4600
  },
  {
    id: 'res-5',
    categoryId: 'guides',
    title: 'دليل المصليات ومواقع المرافق في كلية الهندسة',
    description: 'أماكن المصليات، استراحات الطلبة، قاعات المحاضرات الرئيسية، ومكاتب الأقسام.',
    type: 'link',
    url: '#',
    icon: 'MapPin',
    isAvailable: true,
    updatedAt: '2026-02-10',
    viewsCount: 1830
  },
  {
    id: 'res-6',
    categoryId: 'resources',
    title: 'مجلد محرك Google Drive لبنك السكاشن والمادة التعليمية',
    description: 'يحتوي على ملخصات، امتحانات سابقة، وتفريغات لجميع المواد الهندسية.',
    type: 'drive',
    url: 'https://drive.google.com',
    icon: 'Folder',
    isAvailable: true,
    isFeatured: true,
    updatedAt: '2026-11-01',
    viewsCount: 7400
  },
  {
    id: 'res-7',
    categoryId: 'registration',
    title: 'رابط النظام الأكاديمي لتسجيل المواد',
    description: 'البوابة الرسمية لتسجيل الساعات الدراسية، متابعة العلامات، والجدول الدراسي.',
    type: 'link',
    url: 'https://sis.university.edu',
    icon: 'ExternalLink',
    isAvailable: true,
    isFeatured: true,
    updatedAt: '2026-10-05',
    viewsCount: 9200
  },
  {
    id: 'res-8',
    categoryId: 'news',
    title: 'إعلان بدء التقديم لأنشطة لجنة كلية الهندسة للفصل الحالي',
    description: 'انضم إلى لجاننا المختلفة (اللجان الأكاديمية، الثقافية، والرياضية).',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800',
    icon: 'Bell',
    isAvailable: true,
    updatedAt: '2026-12-01',
    viewsCount: 1540
  }
];

export const initialSocialLinks: SocialLink[] = [
  {
    id: 'soc-1',
    platform: 'instagram',
    title: 'صفحة الإنستغرام الرسمية',
    url: 'https://instagram.com/eng_committee',
    icon: 'Instagram',
    order: 1
  },
  {
    id: 'soc-2',
    platform: 'facebook',
    title: 'صفحة الفيسبوك الرسمية',
    url: 'https://facebook.com/eng.committee',
    icon: 'Facebook',
    order: 2
  },
  {
    id: 'soc-3',
    platform: 'facebook',
    title: 'مجموعة الطلبة المستجدين 2026',
    url: 'https://facebook.com/groups/eng.group1',
    icon: 'Users',
    order: 3,
    isActive: true
  },
  {
    id: 'soc-4',
    platform: 'facebook',
    title: 'مجموعة اللجنة العامة',
    url: 'https://facebook.com/groups/eng.group2',
    icon: 'MessageSquare',
    order: 4,
    isActive: true
  },
  {
    id: 'soc-5',
    platform: 'telegram',
    title: 'قناة التليجرام الرسمية',
    url: 'https://t.me/eng_students_channel',
    icon: 'Send',
    order: 5
  },
  {
    id: 'soc-6',
    platform: 'whatsapp',
    title: 'مجموعات الواتساب الأكاديمية',
    url: 'https://whatsapp.com/group/eng',
    icon: 'MessageCircle',
    order: 6
  }
];

export const initialUsers: UserAccount[] = [];

export const initialAuditLogs: AuditLog[] = [];

export const initialAnalytics: AnalyticsData = {
  totalVisits: 0,
  deviceStats: { mobile: 0, desktop: 0, tablet: 0 },
  loginAttempts: { success: 0, failed: 0 },
  downloadsCount: 0,
  printsCount: 0,
  calculatorUsage: { gpa: 0, loans: 0 },
  socialClicks: [],
  popularItems: [],
  categoryVisits: [],
  departmentVisits: [],
  specializationVisits: [],
  recentLogs: []
};
