import { Category, Resource, SiteConfig, SocialLink, UserAccount, AuditLog, AnalyticsData } from '../types';

export const initialConfig: SiteConfig = {
  siteTitle: 'بوابة لجنة كلية الهندسة',
  siteSubtitle: 'البوابة الرقمية الموحدة لطلبة كلية الهندسة - جميع الروابط، الخطط، والأدلة في مكان واحد',
  announcementText: 'تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة',
  showAnnouncement: true,
  logoUrl: '/assets/committee_logo.jpeg',
  footerText: 'البوابة الرقمية الموحدة لطلبة كلية الهندسة. نجمع لكم الروابط، الخطط، والخدمات لتسهيل مسيرتكم الأكاديمية.',
  primaryColor: '#5E000B',
  accentColor: '#FFA800',
  showGpaCalculator: true,
  showLoansCalculator: true,
  showSidebar: true,
  gpaCalculatorTitle: 'حاسبة المعدل الجامعي',
  gpaCalculatorDesc: 'لجميع الكليات والجامعات الحكومية الأردنية',
  loansCalculatorTitle: 'حاسبة نقاط القروض والمنح',
  loansCalculatorDesc: 'لجميع الكليات والجامعات الحكومية الأردنية',
  socialSectionTitle: '📌 الصفحات والجروبات الرسمية:',
  introText: 'البوابة الرقمية الموحدة لطلبة كلية الهندسة - نضع بين أيديكم أهم الخدمات والحاسبات والخطط الدراسية لتسهيل مسيرتكم الأكاديمية.'
};

export const initialCategories: Category[] = [
  {
    id: 'academic',
    name: 'الخدمات الأكاديمية',
    description: 'الخدمات الدراسية، الأنظمة الجامعية، والتقويم الأكاديمي',
    iconName: 'GraduationCap',
    color: '#5E000B',
    order: 1,
    isActive: true
  },
  {
    id: 'study-plans',
    name: 'الخطط الدراسية والاسترشادية',
    description: 'الخطط الرسمية والاسترشادية لجميع التخصصات الهندسية مع روابط PDF',
    iconName: 'BookOpen',
    color: '#5E000B',
    order: 2,
    isActive: true
  },
  {
    id: 'specializations',
    name: 'التخصصات الهندسية',
    description: 'نبذة عن الأقسام الهندسية، مجالات العمل، وطبيعة الدراسة',
    iconName: 'Cpu',
    color: '#5E000B',
    order: 3,
    isActive: true
  },
  {
    id: 'admission-rates',
    name: 'معدلات القبول السابقة',
    description: 'بيانات ومعدلات قبول التخصصات الهندسية للسنوات السابقة',
    iconName: 'TrendingUp',
    color: '#5E000B',
    order: 4,
    isActive: true
  },
  {
    id: 'registration',
    name: 'القبول والتسجيل',
    description: 'إرشادات التسجيل، التقويم، وخطوات السحب والإضافة',
    iconName: 'FileText',
    color: '#5E000B',
    order: 5,
    isActive: true
  },
  {
    id: 'freshers',
    name: 'السنافر والمكارم',
    description: 'دليل الطالب المستجد، معلومات المكارم، ومجموعات الدعم',
    iconName: 'Smile',
    color: '#5E000B',
    order: 6,
    isActive: true
  },
  {
    id: 'guides',
    name: 'الأدلة والخدمات الطلابية',
    description: 'دليل المصليات، القاعات، والمرافق الجامعية الحيوية',
    iconName: 'MapPin',
    color: '#5E000B',
    order: 7,
    isActive: true
  },
  {
    id: 'news',
    name: 'الأخبار والإعلانات',
    description: 'آخر أخبار اللجنة، الفعاليات، والتعاميم المهمة للطلبة',
    iconName: 'Bell',
    color: '#5E000B',
    order: 8,
    isActive: true
  },
  {
    id: 'resources',
    name: 'مصادر وروابط مهمة',
    description: 'منصات تعليمية، نماذج Google Forms، ومجلدات Drive',
    iconName: 'Folder',
    color: '#5E000B',
    order: 9,
    isActive: true
  },
  {
    id: 'social',
    name: 'حسابات التواصل الاجتماعي',
    description: 'قنوات ومجموعات التواصل الرسمية التابعة للجنة',
    iconName: 'Share2',
    color: '#5E000B',
    order: 10,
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
    title: 'جروب الفيسبوك الأول (مجتمع طلبة الهندسة)',
    url: 'https://facebook.com/groups/eng.group1',
    icon: 'Facebook',
    order: 3
  },
  {
    id: 'soc-4',
    platform: 'facebook',
    title: 'جروب الفيسبوك الثاني (استفسارات ومواد الهندسة)',
    url: 'https://facebook.com/groups/eng.group2',
    icon: 'Facebook',
    order: 4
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

export const initialUsers: UserAccount[] = [
  {
    username: 'admin',
    passwordHash: 'admin123',
    plainPassword: 'admin123',
    role: 'admin',
    fullName: 'مشرف التحليلات والتقارير',
    lastLogin: '2026-12-14 10:30'
  },
  {
    username: 'superadmin',
    passwordHash: 'super2026!',
    plainPassword: 'super2026!',
    role: 'super_admin',
    fullName: 'المشرف العام (السوبر أدمن)',
    lastLogin: '2026-12-14 12:15'
  },
  {
    username: 'master',
    passwordHash: 'rootVault#99!',
    plainPassword: 'rootVault#99!',
    role: 'master_owner',
    fullName: 'مالك النظام الرئيسي (Root Master)',
    lastLogin: '2026-12-13 22:00'
  }
];

export const initialAuditLogs: AuditLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-12-14 12:15:00',
    username: 'superadmin',
    action: 'تحديث إعدادات الموقع',
    details: 'تم تحديث نص الإعلان والترحيب في الصفحة الرئيسية'
  },
  {
    id: 'log-2',
    timestamp: '2026-12-14 10:30:22',
    username: 'admin',
    action: 'تسجيل دخول ناجح',
    details: 'تم تسجيل الدخول للوحة التحليلات بنجاح من متصفح سطح المكتب'
  },
  {
    id: 'log-3',
    timestamp: '2026-12-13 18:40:10',
    username: 'superadmin',
    action: 'إضافة مورد جديد',
    details: 'إضافة رابط خطة هندسة الحاسوب 2024/2025'
  }
];

export const initialAnalytics: AnalyticsData = {
  totalVisits: 18450,
  deviceStats: { mobile: 14200, desktop: 3800, tablet: 450 },
  loginAttempts: { success: 124, failed: 3 },
  downloadsCount: 4850,
  printsCount: 620,
  popularItems: [
    { itemId: 'res-7', title: 'رابط النظام الأكاديمي لتسجيل المواد', count: 9200 },
    { itemId: 'res-6', title: 'مجلد محرك Google Drive لبنك السكاشن', count: 7400 },
    { itemId: 'res-3', title: 'معدلات القبول في التخصصات الهندسية', count: 5120 },
    { itemId: 'res-4', title: 'دليل الطالب المستجد (سنافر الهندسة)', count: 4600 }
  ],
  categoryVisits: [
    { categoryId: 'study-plans', count: 5600 },
    { categoryId: 'registration', count: 4800 },
    { categoryId: 'resources', count: 3900 },
    { categoryId: 'freshers', count: 2450 }
  ],
  recentLogs: initialAuditLogs
};
