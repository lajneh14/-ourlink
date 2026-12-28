import React, { Suspense, lazy, useState, useEffect, useMemo, useRef } from 'react';
import { db } from './services/db';
import { Category, DepartmentConfig, Resource, SiteConfig, SocialLink, SubSpecializationConfig } from './types';
import { PORTAL_CONFIG } from './data/portalConfig';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Reveal } from './components/Reveal';
import { CountUp } from './components/CountUp';
import { HeroMarqueeBg } from './components/HeroMarqueeBg';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { ResourceModal, getResourceTypeLabel } from './components/ResourceModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { CinematicIntro } from './components/CinematicIntro';
import { MobileDock } from './components/MobileDock';
import { TiltCard } from './components/TiltCard';
import { ScrollBackground } from './components/ScrollBackground';
import { ScrollSpineLine } from './components/ScrollSpineLine';
import { TopCalendarReminders } from './components/TopCalendarReminders';
import { AnimatedSectionHeading } from './components/AnimatedSectionHeading';
import { InterlockedRingsIcon } from './components/InterlockedRingsIcon';
import {
  EngineerHeroAssistant,
  type AssistantAction,
} from './components/EngineerHeroAssistant';
import { ACADEMIC_EVENTS, isCalendarCategory } from './data/academicEvents';
import { renderSocialIcon } from './utils/socialIcons';
import { renderCategoryIcon as renderPortalCategoryIcon } from './utils/categoryIcons';
import { sanitizeExternalUrl, sanitizeImageUrl } from './utils/sanitizeUrl';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Compass,
  Heart,
  MessageCircle,
  Users,
  Wrench,
  X,
} from 'lucide-react';

// تحميل الصفحات الثانوية والحاسبات ولوحة الإدارة عند الطلب فقط (Per-page Lazy Loading)
const GpaCalculatorPage = lazy(() => import('./components/GpaCalculatorPage'));
const LoansCalculatorPage = lazy(() => import('./components/LoansCalculatorPage'));
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const DepartmentsIndex = lazy(() =>
  import('./components/DepartmentsIndex').then((m) => ({ default: m.DepartmentsIndex }))
);
const SpecializationsHubView = lazy(() =>
  import('./components/DepartmentViews').then((m) => ({ default: m.SpecializationsHubView }))
);
const DepartmentDetailView = lazy(() =>
  import('./components/DepartmentViews').then((m) => ({ default: m.DepartmentDetailView }))
);
const CategoryDetailView = lazy(() =>
  import('./components/CategoryDetailView').then((m) => ({ default: m.CategoryDetailView }))
);
const SiteMenuDrawer = lazy(() =>
  import('./components/SiteMenuDrawer').then((m) => ({ default: m.SiteMenuDrawer }))
);
const SpotlightSearch = lazy(() =>
  import('./components/SpotlightSearch').then((m) => ({ default: m.SpotlightSearch }))
);
const OfflineGpaModal = lazy(() =>
  import('./components/OfflineGpaModal').then((m) => ({ default: m.OfflineGpaModal }))
);

const formatDeptTitle = (name: string): string => {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('قسم ') || trimmed === 'قسم' ? trimmed : `قسم ${trimmed}`;
};

const LazyViewFallback: React.FC = () => (
  <div className="min-h-[65vh] w-full flex items-center justify-center p-8 bg-[#FCFBF7]" dir="rtl">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 rounded-full border-[3px] border-[#6A000C]/20 border-t-[#6A000C] animate-spin" />
      <span className="text-xs font-bold text-[#5C5253]">جاري تحميل الصفحة...</span>
    </div>
  </div>
);

/**
 * أيقونات المنصات الحقيقية لشبكة الروابط الرسمية
 */
const renderPlatformBrandIcon = (iconName: string, title = '') => {
  const key = `${iconName} ${title}`.toLowerCase();
  if (key.includes('instagram') || key.includes('انست')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes('facebook') || key.includes('فيسب')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.5-1.5h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
      </svg>
    );
  }
  if (key.includes('users') || key.includes('مستجد')) {
    return <Users strokeWidth={1.75} className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (key.includes('message') || key.includes('عامة') || key.includes('مجموعة')) {
    return <MessageCircle strokeWidth={1.75} className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  return renderSocialIcon(iconName, 'w-5 h-5 sm:w-6 sm:h-6', 1.75);
};

/**
 * عرض أيقونة الخدمة/القسم مفرغة الخلفية باللون الخمري (مع دعم الأيقونات المخصصة من لوحة التحكم)
 */
const renderCategoryIcon = (
  catId: string,
  iconName: string,
  className = 'w-6 h-6 text-[#6A000C]',
  customIcons?: SiteConfig['customCategoryIcons']
) => renderPortalCategoryIcon(iconName, className, { catId, customIcons, strokeWidth: 1.75 });

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [resources, setResources] = useState<Resource[]>(db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());

  // حالات التنقل والبحث والمفضلة والتخصصات
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [showSpecializationsHub, setShowSpecializationsHub] = useState<boolean>(false);
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentConfig | null>(null);
  const [selectedSubSpec, setSelectedSubSpec] = useState<SubSpecializationConfig | null>(null);
  const [deptFromHub, setDeptFromHub] = useState<boolean>(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [showFavouritesView, setShowFavouritesView] = useState<boolean>(false);
  const [activeCalculator, setActiveCalculator] = useState<'gpa' | 'loans' | null>(() => {
    if (typeof window === 'undefined') return null;
    if (window.location.hash === '#gpa') return 'gpa';
    if (window.location.hash === '#loans') return 'loans';
    return null;
  });
  const [showMenuDrawer, setShowMenuDrawer] = useState<boolean>(false);
  const [showOfflineGpa, setShowOfflineGpa] = useState<boolean>(false);
  const [showSpotlight, setShowSpotlight] = useState<boolean>(false);
  const [favourites, setFavourites] = useState<string[]>(db.getFavourites());
  const [sectionEntryKey, setSectionEntryKey] = useState<number>(0);
  const [hasExitedHomeOnce, setHasExitedHomeOnce] = useState<boolean>(false);
  const [curtain, setCurtain] = useState<{
    key: number;
    direction: 'enter' | 'exit';
    label?: string;
  } | null>(null);
  const curtainSwapTimerRef = useRef<number | null>(null);
  const curtainEndTimerRef = useRef<number | null>(null);
  const heroMotionDelayMs = 0;

  useEffect(() => {
    if (
      selectedCategory ||
      showSpecializationsHub ||
      selectedDepartment ||
      selectedSubSpec ||
      showFavouritesView ||
      Boolean(searchQuery.trim())
    ) {
      setHasExitedHomeOnce(true);
    }
  }, [
    selectedCategory,
    showSpecializationsHub,
    selectedDepartment,
    selectedSubSpec,
    showFavouritesView,
    searchQuery,
  ]);

  // حالات الدخول الإداري (محفوظة بالكامل)
  const [adminAuth, setAdminAuth] = useState<{
    role: 'admin' | 'super_admin' | 'master_owner';
    username: string;
  } | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);
  const [showMasterLoginModal, setShowMasterLoginModal] = useState<boolean>(false);

  // تتبع الضغطات السرية على الشعارين والتنويه (باستخدام refs لضمان عدم ضياع النقرات على الهواتف)
  const logoTapTimesRef = useRef<number[]>([]);
  const tasharukTapTimesRef = useRef<number[]>([]);
  const noticeTapTimesRef = useRef<number[]>([]);

  const refreshFromDb = () => {
    setConfig(db.getConfig());
    setCategories(db.getCategories());
    setResources(db.getResources());
    setSocialLinks(db.getSocialLinks());
  };

  useEffect(() => {
    const unsubscribeCloud = db.initCloudSync();
    window.addEventListener('eng_db_updated', refreshFromDb);
    return () => {
      unsubscribeCloud();
      window.removeEventListener('eng_db_updated', refreshFromDb);
      if (curtainSwapTimerRef.current) window.clearTimeout(curtainSwapTimerRef.current);
      if (curtainEndTimerRef.current) window.clearTimeout(curtainEndTimerRef.current);
    };
  }, []);

  // روابط الهاش الخاصة بالدخول الإداري والحاسبات المدمجة
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === PORTAL_CONFIG.routes.adminHash) {
        setShowAdminLoginModal(true);
      } else if (hash === PORTAL_CONFIG.routes.masterHash) {
        setShowMasterLoginModal(true);
      } else if (hash === '#gpa') {
        setActiveCalculator('gpa');
      } else if (hash === '#loans') {
        setActiveCalculator('loans');
      } else {
        setActiveCalculator(null);
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // اختصار لوحة المفاتيح Ctrl+K / Cmd+K لفتح البحث الفوري Spotlight
  useEffect(() => {
    if (adminAuth || config.fxEnableSpotlight === false) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSpotlight((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminAuth, config.fxEnableSpotlight]);


  // تسجيل الخروج التلقائي من لوحة الإدارة بعد 30 دقيقة من عدم النشاط
  useEffect(() => {
    if (!adminAuth) return;
    const IDLE_MS = 30 * 60 * 1000;
    let timer = window.setTimeout(() => {
      void db.signOutCloud();
      setAdminAuth(null);
      window.location.hash = '';
    }, IDLE_MS);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void db.signOutCloud();
        setAdminAuth(null);
        window.location.hash = '';
      }, IDLE_MS);
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [adminAuth]);

  // ضغطتان على شعار اللجنة + ضغطتان على شعار تشارك خلال 6 ثوانٍ لفتح بوابة الإدارة
  const handleLogoSecretClick = () => {
    const now = Date.now();
    logoTapTimesRef.current = [...logoTapTimesRef.current.filter((t) => now - t < 6000), now];
    tasharukTapTimesRef.current = tasharukTapTimesRef.current.filter((t) => now - t < 6000);
    if (logoTapTimesRef.current.length >= 2 && tasharukTapTimesRef.current.length >= 2) {
      logoTapTimesRef.current = [];
      tasharukTapTimesRef.current = [];
      setShowAdminLoginModal(true);
    }
  };

  const handleTasharukSecretClick = () => {
    const now = Date.now();
    tasharukTapTimesRef.current = [...tasharukTapTimesRef.current.filter((t) => now - t < 6000), now];
    logoTapTimesRef.current = logoTapTimesRef.current.filter((t) => now - t < 6000);
    if (logoTapTimesRef.current.length >= 2 && tasharukTapTimesRef.current.length >= 2) {
      logoTapTimesRef.current = [];
      tasharukTapTimesRef.current = [];
      setShowAdminLoginModal(true);
    }
  };

  // 5 ضغطات على شريط التنويه خلال 7 ثوانٍ لفتح بوابة الإدارة المخفية (يعمل بسلاسة على الهواتف)
  const handleNoticeFiveClick = () => {
    const now = Date.now();
    noticeTapTimesRef.current = [...noticeTapTimesRef.current.filter((t) => now - t < 7000), now];
    if (noticeTapTimesRef.current.length >= 5) {
      noticeTapTimesRef.current = [];
      setShowMasterLoginModal(true);
    }
  };

  const handleNoticeLongPress = () => {
    noticeTapTimesRef.current = [];
    setShowMasterLoginModal(true);
  };

  const handleToggleFavourite = (id: string) => {
    const updated = db.toggleFavourite(id);
    setFavourites([...updated]);
  };

  const isInSubView = Boolean(
    activeCalculator ||
      selectedCategory ||
      showSpecializationsHub ||
      selectedDepartment ||
      selectedSubSpec ||
      showFavouritesView
  );

  const runCurtainTransition = (
    direction: 'enter' | 'exit',
    applyViewChange: () => void,
    label?: string,
    scrollTargetId?: string
  ) => {
    if (curtainSwapTimerRef.current) window.clearTimeout(curtainSwapTimerRef.current);
    if (curtainEndTimerRef.current) window.clearTimeout(curtainEndTimerRef.current);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReducedMotion) {
      applyViewChange();
      setSectionEntryKey((k) => k + 1);
      if (scrollTargetId) {
        window.setTimeout(() => {
          document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 40);
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }

    setCurtain({
      key: Date.now() + Math.random(),
      direction,
      label,
    });

    curtainSwapTimerRef.current = window.setTimeout(() => {
      applyViewChange();
      setSectionEntryKey((k) => k + 1);
      if (!scrollTargetId) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        window.setTimeout(() => {
          document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 30);
      }
    }, 255);

    curtainEndTimerRef.current = window.setTimeout(() => {
      setCurtain(null);
    }, 600);
  };

  const clearSubViewsToHome = () => {
    setActiveCalculator(null);
    if (typeof window !== 'undefined' && (window.location.hash === '#gpa' || window.location.hash === '#loans')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setSelectedCategory(null);
    setShowSpecializationsHub(false);
    setSelectedDepartment(null);
    setSelectedSubSpec(null);
    setShowFavouritesView(false);
    setSearchQuery('');
  };

  const handleOpenCalculator = (type: 'gpa' | 'loans') => {
    db.trackCalculatorUsage(type);
    const title = type === 'gpa' ? gpaTitle : loansTitle;
    runCurtainTransition(
      'enter',
      () => {
        setSelectedCategory(null);
        setShowSpecializationsHub(false);
        setSelectedDepartment(null);
        setSelectedSubSpec(null);
        setShowFavouritesView(false);
        setSearchQuery('');
        setActiveCalculator(type);
        const targetHash = type === 'gpa' ? '#gpa' : '#loans';
        if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      },
      title
    );
  };

  const handleCloseCalculator = () => {
    runCurtainTransition(
      'exit',
      clearSubViewsToHome,
      config.siteTitle || PORTAL_CONFIG.siteTitle
    );
  };

  const handleBrandReset = () => {
    if (isInSubView) {
      runCurtainTransition('exit', clearSubViewsToHome, config.siteTitle || PORTAL_CONFIG.siteTitle);
      return;
    }
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearCalculatorState = () => {
    setActiveCalculator(null);
    if (typeof window !== 'undefined' && (window.location.hash === '#gpa' || window.location.hash === '#loans')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleOpenSpecializationsHub = (direction: 'enter' | 'exit' = 'enter', skipTrack = false) => {
    if (direction === 'enter' && !skipTrack) {
      db.trackCategoryVisit('specializations');
    }
    runCurtainTransition(
      direction,
      () => {
        clearCalculatorState();
        setSelectedCategory(null);
        setSelectedDepartment(null);
        setSelectedSubSpec(null);
        setShowFavouritesView(false);
        setSearchQuery('');
        setShowSpecializationsHub(true);
      },
      config.deptHubTitle || 'أقسام كلية الهندسة'
    );
  };

  const handleOpenDepartment = (
    dept: DepartmentConfig,
    fromHub = false,
    sub: SubSpecializationConfig | null = null
  ) => {
    db.trackDepartmentVisit(dept.id, formatDeptTitle(dept.name));
    if (sub) {
      db.trackSpecializationVisit(sub.id, dept.id, sub.name);
    }
    runCurtainTransition(
      'enter',
      () => {
        clearCalculatorState();
        setSelectedCategory(null);
        setShowSpecializationsHub(false);
        setShowFavouritesView(false);
        setSearchQuery('');
        setSelectedDepartment(dept);
        setSelectedSubSpec(sub);
        setDeptFromHub(fromHub);
      },
      sub ? sub.name : formatDeptTitle(dept.name)
    );
  };

  const handleOpenCategory = (cat: Category) => {
    db.trackCategoryVisit(cat.id);
    if (cat.id === 'specializations' || cat.name.includes('التخصصات') || cat.name.includes('الأقسام الهندسية')) {
      handleOpenSpecializationsHub('enter', true);
      return;
    }
    runCurtainTransition(
      'enter',
      () => {
        clearCalculatorState();
        setShowSpecializationsHub(false);
        setSelectedDepartment(null);
        setSelectedSubSpec(null);
        setShowFavouritesView(false);
        setSearchQuery('');
        setSelectedCategory(cat);
      },
      cat.name
    );
  };

  const handleOpenResource = (res: Resource) => {
    db.trackDownload(res.id, res.title);
    setSelectedResource(res);
  };

  const handleJumpToSection = (sectionId: string) => {
    if (isInSubView) {
      runCurtainTransition(
        'exit',
        clearSubViewsToHome,
        config.siteTitle || PORTAL_CONFIG.siteTitle,
        sectionId
      );
      return;
    }
    setSearchQuery('');
    window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const calendarCategory = useMemo(
    () =>
      categories.find((c) => isCalendarCategory(c)) ||
      categories.find((c) => c.id === 'university-calendar') ||
      null,
    [categories]
  );

  const handleOpenCalendar = () => {
    if (calendarCategory) {
      handleOpenCategory(calendarCategory);
      return;
    }
    handleJumpToSection('sections');
  };

  // الأقسام الظاهرة فقط (تخضع لتحكم الأدمن المخفي والسوبر أدمن)
  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive !== false),
    [categories]
  );

  const activeCategoryIds = useMemo(
    () => new Set(activeCategories.map((c) => c.id)),
    [activeCategories]
  );

  const configuredDepartments: DepartmentConfig[] = useMemo(
    () => (config.departments || PORTAL_CONFIG.departments) as unknown as DepartmentConfig[],
    [config.departments]
  );

  const gpaTitle = config.gpaCalculatorTitle || PORTAL_CONFIG.calculators.gpa.title;
  const gpaDesc = config.gpaCalculatorDesc || PORTAL_CONFIG.calculators.gpa.description;
  const loansTitle = config.loansCalculatorTitle || PORTAL_CONFIG.calculators.loans.title;
  const loansDesc = config.loansCalculatorDesc || PORTAL_CONFIG.calculators.loans.description;

  const gpaCta = config.gpaCalculatorCta && config.gpaCalculatorCta !== 'افتح الحاسبة' ? config.gpaCalculatorCta : 'احسب';
  const loansCta = config.loansCalculatorCta && config.loansCalculatorCta !== 'افتح الحاسبة' ? config.loansCalculatorCta : 'احسب';

  // البحث المباشر الموحد (للشاشة الكاملة + البحث الفوري في Hero)
  const runSearchMatch = (queryText: string) => {
    const q = queryText.trim().toLowerCase();
    if (!q) {
      return {
        cats: [] as Category[],
        items: [] as Resource[],
        depts: [] as DepartmentConfig[],
        calcs: [] as { id: 'gpa' | 'loans'; title: string; desc: string }[],
      };
    }

    const cats = activeCategories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
    );

    const items = resources.filter(
      (res) =>
        res.isAvailable !== false &&
        activeCategoryIds.has(res.categoryId) &&
        (res.title.toLowerCase().includes(q) ||
          (res.description || '').toLowerCase().includes(q) ||
          (res.specialization || '').toLowerCase().includes(q))
    );

    const depts = configuredDepartments.filter(
      (d) =>
        d.isActive !== false &&
        (d.name.toLowerCase().includes(q) ||
          (d.description || '').toLowerCase().includes(q) ||
          (d.subSpecializations || []).some((sub) => sub.name.toLowerCase().includes(q)))
    );

    const calcs: { id: 'gpa' | 'loans'; title: string; desc: string }[] = [];
    if (
      config.showGpaCalculator !== false &&
      (gpaTitle.toLowerCase().includes(q) ||
        gpaDesc.toLowerCase().includes(q) ||
        q.includes('معدل') ||
        q.includes('حاسبة') ||
        q.includes('gpa'))
    ) {
      calcs.push({ id: 'gpa', title: gpaTitle, desc: gpaDesc });
    }
    if (
      config.showLoansCalculator !== false &&
      (loansTitle.toLowerCase().includes(q) ||
        loansDesc.toLowerCase().includes(q) ||
        q.includes('قروض') ||
        q.includes('منح') ||
        q.includes('حاسبة') ||
        q.includes('نقاط'))
    ) {
      calcs.push({ id: 'loans', title: loansTitle, desc: loansDesc });
    }

    return { cats, items, depts, calcs };
  };

  const searchResults = useMemo(
    () => runSearchMatch(searchQuery),
    [searchQuery, activeCategories, activeCategoryIds, resources, configuredDepartments, gpaTitle, gpaDesc, loansTitle, loansDesc, config.showGpaCalculator, config.showLoansCalculator]
  );

  // الروابط الرسمية (تخضع لتحكم الأدمن بالكامل)
  const displayedSocialLinks = useMemo(() => {
    const active = socialLinks.filter((s) => s.isActive !== false);
    if (active.length === 0) {
      return PORTAL_CONFIG.officialLinks.map((l) => ({
        id: l.id,
        title: l.label,
        url: sanitizeExternalUrl(l.url),
        icon: l.icon,
      }));
    }
    return active.map((s) => ({
      id: s.id,
      title: s.title,
      url: sanitizeExternalUrl(s.url),
      icon: s.icon,
    }));
  }, [socialLinks]);

  const totalVisibleResources = resources.filter(
    (r) => r.isAvailable !== false && activeCategoryIds.has(r.categoryId)
  ).length;

  const assistantEvents = useMemo(
    () =>
      Array.isArray(config.academicEvents) && config.academicEvents.length > 0
        ? config.academicEvents
        : ACADEMIC_EVENTS,
    [config.academicEvents]
  );

  const assistantCurrentView = activeCalculator === 'gpa'
    ? gpaTitle
    : activeCalculator === 'loans'
    ? loansTitle
    : showFavouritesView
    ? config.menuFavouritesLabel || 'المفضلة'
    : selectedDepartment
    ? selectedSubSpec
      ? `${formatDeptTitle(selectedDepartment.name)} — ${selectedSubSpec.name}`
      : formatDeptTitle(selectedDepartment.name)
    : showSpecializationsHub
    ? config.deptHubTitle || 'أقسام كلية الهندسة'
    : selectedCategory
    ? selectedCategory.name
    : 'الصفحة الرئيسية';

  const handleOpenFavouritesView = () => {
    runCurtainTransition(
      'enter',
      () => {
        clearCalculatorState();
        setSelectedCategory(null);
        setShowSpecializationsHub(false);
        setSelectedDepartment(null);
        setSelectedSubSpec(null);
        setSearchQuery('');
        setShowFavouritesView(true);
      },
      config.menuFavouritesLabel || 'المفضلة'
    );
  };

  const handleAssistantAction = (action: AssistantAction) => {
    switch (action.type) {
      case 'open_gpa':
        if (config.showGpaCalculator !== false) handleOpenCalculator('gpa');
        break;
      case 'open_loans':
        if (config.showLoansCalculator !== false) handleOpenCalculator('loans');
        break;
      case 'open_calendar':
        handleOpenCalendar();
        break;
      case 'open_specializations':
        handleOpenSpecializationsHub('enter');
        break;
      case 'open_favourites':
        handleOpenFavouritesView();
        break;
      case 'open_department': {
        const dept = configuredDepartments.find(
          (d) => d.id === action.targetId && d.isActive !== false
        );
        if (dept) handleOpenDepartment(dept, false);
        break;
      }
      case 'open_category': {
        const cat = activeCategories.find((c) => c.id === action.targetId);
        if (cat) handleOpenCategory(cat);
        break;
      }
      case 'open_resource': {
        const res = resources.find(
          (r) => r.id === action.targetId && r.isAvailable !== false
        );
        if (res) handleOpenResource(res);
        break;
      }
      case 'jump_section':
        handleJumpToSection(action.targetId || 'top');
        break;
      case 'open_url': {
        const safeUrl = sanitizeExternalUrl(action.targetId);
        if (safeUrl) {
          const anchor = document.createElement('a');
          anchor.href = safeUrl;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.click();
        }
        break;
      }
      default:
        break;
    }
  };

  const configuredHeroStats =
    Array.isArray(config.heroStats) && config.heroStats.length > 0
      ? config.heroStats
      : PORTAL_CONFIG.hero.stats;

  const heroStats = configuredHeroStats.map((stat) => ({
    id: stat.id,
    label: stat.label,
    value:
      stat.id === 'courses'
        ? Math.max(Number(stat.value) || 0, activeCategories.length * 18)
        : stat.id === 'resources'
        ? Math.max(Number(stat.value) || 0, totalVisibleResources)
        : Number(stat.value) || 0,
    suffix: stat.suffix || '',
  }));

  const showHeroStats = config.heroShowStats ?? PORTAL_CONFIG.hero.showStats;
  const showDepartments = config.showDepartments !== false;
  const showOfficialLinks = config.showOfficialLinks !== false;

  // واجهة لوحة تحكم الأدمن
  if (adminAuth) {
    return (
      <div className="min-h-screen bg-[#FCFBF7] text-[#1F0A0C] flex flex-col">
        <Header
          config={config}
          searchQuery=""
          onSearchChange={() => {}}
          onLogoSecretClick={handleLogoSecretClick}
          onBrandReset={() => {}}
          hidePublicNav
        />
        <main className="flex-1 w-full">
          <Suspense fallback={<LazyViewFallback />}>
            <AdminDashboard
              role={adminAuth.role}
              username={adminAuth.username}
              onDataUpdated={refreshFromDb}
              onLogout={() => {
                void db.signOutCloud();
                setAdminAuth(null);
                window.location.hash = '';
                refreshFromDb();
              }}
            />
          </Suspense>
        </main>
        <Footer
          config={config}
          socialLinks={displayedSocialLinks}
          onLogoSecretClick={handleLogoSecretClick}
          onTasharukSecretClick={handleTasharukSecretClick}
          onNoticeClick={handleNoticeFiveClick}
          onNoticeLongPress={handleNoticeLongPress}
        />
      </div>
    );
  }

  // وضع تعطيل الموقع: يعرض جملة الموقع تحت الصيانة وروابط اللجنة فقط مع الإبقاء على بوابات الإدارة السرية
  if (config.maintenanceMode) {
    const maintenanceText =
      (config.maintenanceMessage || '').trim() ||
      'الموقع تحت الصيانة حالياً، نعود قريباً لخدمتكم — يمكنكم متابعة روابط اللجنة أدناه.';

    return (
      <div className="relative min-h-screen flex flex-col bg-[#FCFBF7] text-[#1F0A0C]">
        <ScrollBackground enabled={config.fxEnableBlueprintHero !== false} />

        <Header
          config={config}
          searchQuery=""
          onSearchChange={() => {}}
          onLogoSecretClick={handleLogoSecretClick}
          onBrandReset={() => {}}
          hidePublicNav
        />

        <main className="relative z-10 flex-1 w-full">
          {/* لافتة الموقع تحت الصيانة */}
          <section className="relative w-full overflow-hidden bg-[#480008] text-[#FFFCF6]">
            <HeroMarqueeBg enableBlueprint={config.fxEnableBlueprintHero !== false} />
            <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#440007] border border-[#FFA800]/60 flex items-center justify-center shadow-lg">
                <Wrench strokeWidth={1.9} className="w-8 h-8 text-[#FFA800]" />
              </div>
              <h1 className="text-[19px] sm:text-4xl font-black text-white leading-tight">
                الموقع تحت الصيانة
              </h1>
              <p className="text-xs sm:text-base font-medium text-[#FFFCF6]/90 max-w-2xl mx-auto leading-relaxed">
                {maintenanceText}
              </p>
            </div>
          </section>

          {/* عرض روابط اللجنة فقط */}
          {displayedSocialLinks.length > 0 && (
            <section id="official-links" className="relative z-10 w-full py-10 sm:py-14">
              <div className="space-y-6">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-1.5">
                  <AnimatedSectionHeading title={config.socialSectionTitle || 'روابط اللجنة'} />
                </div>

                <div className="max-w-5xl mx-auto px-0 sm:px-6 lg:px-8">
                  {/* عرض الهاتف */}
                  <div className="md:hidden bg-[#F9F1E2] border-y border-x-0 border-[#6A000C] overflow-hidden">
                    <div className="flex flex-col divide-y divide-[#6A000C]/65">
                      {displayedSocialLinks.map((soc) => (
                        <a
                          key={soc.id}
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackSocialClick(soc.id, soc.title)}
                          className="min-h-[70px] py-3.5 px-4 flex items-center justify-between gap-3 group hover:bg-[#F3E6D1] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="w-10 h-10 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {renderPlatformBrandIcon(soc.icon, soc.title)}
                            </span>
                            <span className="text-[12.5px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors truncate">
                              {soc.title}
                            </span>
                          </div>
                          <ArrowLeft
                            strokeWidth={1.75}
                            className="w-4 h-4 text-[#6A000C] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
                          />
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* عرض اللابتوب: بطاقات منفصلة */}
                  <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch">
                    {displayedSocialLinks.map((soc) => (
                      <a
                        key={soc.id}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => db.trackSocialClick(soc.id, soc.title)}
                        className="portal-card min-h-[78px] p-4 px-5 flex items-center justify-between gap-3 group"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-11 h-11 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                            {renderPlatformBrandIcon(soc.icon, soc.title)}
                          </span>
                          <span className="text-[15px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors truncate">
                            {soc.title}
                          </span>
                        </div>
                        <ArrowLeft
                          strokeWidth={1.75}
                          className="w-5 h-5 text-[#6A000C] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>

        <Footer
          config={config}
          socialLinks={displayedSocialLinks}
          onLogoSecretClick={handleLogoSecretClick}
          onTasharukSecretClick={handleTasharukSecretClick}
          onNoticeClick={handleNoticeFiveClick}
          onNoticeLongPress={handleNoticeLongPress}
        />

        {showAdminLoginModal && (
          <AdminLoginModal
            onClose={() => {
              setShowAdminLoginModal(false);
              if (window.location.hash === PORTAL_CONFIG.routes.adminHash) {
                window.location.hash = '';
              }
            }}
            onLoginSuccess={(role, username) => {
              setShowAdminLoginModal(false);
              setAdminAuth({ role, username });
            }}
          />
        )}

        {showMasterLoginModal && (
          <MasterLoginModal
            onClose={() => {
              setShowMasterLoginModal(false);
              if (window.location.hash === PORTAL_CONFIG.routes.masterHash) {
                window.location.hash = '';
              }
            }}
            onLoginSuccess={(role, username) => {
              setShowMasterLoginModal(false);
              setAdminAuth({ role, username });
            }}
          />
        )}
      </div>
    );
  }

  // واجهة الحاسبة المدمجة داخل نفس التبويب (معدل جامعي أو قروض ومنح)
  if (activeCalculator === 'gpa' || activeCalculator === 'loans') {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Suspense fallback={<LazyViewFallback />}>
          {activeCalculator === 'gpa' ? (
            <GpaCalculatorPage
              config={config}
              onBackToPortal={handleCloseCalculator}
              onOpenLoansCalculator={
                config.showLoansCalculator !== false
                  ? () => handleOpenCalculator('loans')
                  : undefined
              }
            />
          ) : (
            <LoansCalculatorPage
              config={config}
              onBackToPortal={handleCloseCalculator}
              onOpenGpaCalculator={
                config.showGpaCalculator !== false
                  ? () => handleOpenCalculator('gpa')
                  : undefined
              }
            />
          )}
        </Suspense>

        <div className="no-print">
          <Footer
            config={config}
            categories={activeCategories}
            socialLinks={displayedSocialLinks}
            onLogoSecretClick={handleLogoSecretClick}
            onTasharukSecretClick={handleTasharukSecretClick}
            onNoticeClick={handleNoticeFiveClick}
            onNoticeLongPress={handleNoticeLongPress}
            onNavigateHome={handleCloseCalculator}
            onOpenSpecializations={() => {
              handleCloseCalculator();
              handleOpenSpecializationsHub('enter');
            }}
            onOpenFavourites={() => {
              handleCloseCalculator();
              runCurtainTransition(
                'enter',
                () => {
                  setSelectedCategory(null);
                  setShowSpecializationsHub(false);
                  setSelectedDepartment(null);
                  setSelectedSubSpec(null);
                  setSearchQuery('');
                  setShowFavouritesView(true);
                },
                config.menuFavouritesLabel || 'المفضلة'
              );
            }}
            onOpenGpaCalculator={() => handleOpenCalculator('gpa')}
            onOpenLoansCalculator={() => handleOpenCalculator('loans')}
            onSelectCategory={(cat) => {
              handleCloseCalculator();
              handleOpenCategory(cat);
            }}
            onJumpToSection={(sectionId) => {
              handleCloseCalculator();
              window.setTimeout(() => handleJumpToSection(sectionId), 80);
            }}
          />
        </div>

        {curtain && (
          <div
            key={curtain.key}
            aria-hidden="true"
            className="fixed inset-0 z-[90] pointer-events-none overflow-hidden"
          >
            <div
              className={`w-full h-full bg-[linear-gradient(135deg,#480008_0%,#6A000C_50%,#480008_100%)] border-x-[4px] border-[#2E0005] flex items-center justify-center px-6 shadow-[0_0_60px_rgba(60,0,7,0.72)] ${
                curtain.direction === 'enter' ? 'burgundy-curtain-enter' : 'burgundy-curtain-exit'
              }`}
            >
              <img
                src={sanitizeImageUrl(config.transitionLogoUrl, PORTAL_CONFIG.transitionLogoUrl)}
                alt=""
                referrerPolicy="no-referrer"
                className="w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 object-contain select-none drop-shadow-[0_14px_34px_rgba(0,0,0,0.4)]"
              />
            </div>
          </div>
        )}

        {/* البطل المهندس المساعد التفاعلي */}
        <EngineerHeroAssistant
          config={config}
          currentView={assistantCurrentView}
          departments={configuredDepartments}
          categories={activeCategories}
          resources={resources}
          events={assistantEvents}
          socialLinks={displayedSocialLinks}
          hasMobileDock={false}
          onExecuteAction={handleAssistantAction}
        />
      </div>
    );
  }

  const mobileDockEnabled = config.fxEnableMobileDock !== false;
  const spotlightEnabled = config.fxEnableSpotlight !== false;
  const tiltEnabled = false;
  const mobileDockActiveView: 'home' | 'specializations' | 'search' | 'calculators' | 'favourites' | 'other' =
    showSpotlight || Boolean(searchQuery.trim())
      ? 'search'
      : showFavouritesView
      ? 'favourites'
      : showSpecializationsHub || Boolean(selectedDepartment)
      ? 'specializations'
      : selectedCategory
      ? 'other'
      : 'home';

  return (
    <div id="top" className={`relative min-h-screen flex flex-col bg-[#FCFBF7] text-[#1F0A0C] ${mobileDockEnabled ? 'pb-[78px] md:pb-0' : ''}`}>
      {/* خلفية هندسية حية متفاعلة مع التمرير عبر كامل الموقع */}
      <ScrollBackground enabled={config.fxEnableBlueprintHero !== false} />

      {/* شاشة البداية الهندسية السريعة (مرة واحدة لكل جلسة) */}
      <CinematicIntro
        logoUrl={config.footerCommitteeLogoUrl || PORTAL_CONFIG.committeeIconUrl}
        enabled={config.fxEnableIntro !== false}
      />

      {/* شريط التنقل العلوي الخمري الثابت */}
      <Header
        config={config}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (val.trim()) {
            setSelectedCategory(null);
            setShowSpecializationsHub(false);
            setSelectedDepartment(null);
            setSelectedSubSpec(null);
            setShowFavouritesView(false);
          }
        }}
        onLogoSecretClick={handleLogoSecretClick}
        onBrandReset={handleBrandReset}
        onOpenMenu={() => setShowMenuDrawer(true)}
        onOpenSpotlight={spotlightEnabled ? () => setShowSpotlight(true) : undefined}
        onJumpToSection={handleJumpToSection}
      />

      <main className="relative z-10 flex-1 w-full overflow-x-clip">
        {searchQuery.trim() ? (
          /* صفحة نتائج البحث الكاملة */
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#6A000C]/12">
              <div>
                <p className="text-xs font-bold text-[#5C5253] mb-1">نتائج البحث</p>
                <h2 className="text-[17px] sm:text-2xl font-black text-[#1F0A0C]">
                  «{searchQuery}»
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-4 rounded-xl border border-[#6A000C] bg-white hover:bg-[#FFFCF6] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <X strokeWidth={1.75} className="w-4 h-4 text-[#6A000C]" />
                <span>مسح</span>
              </button>
            </div>

            {searchResults.calcs.length === 0 &&
            searchResults.depts.length === 0 &&
            searchResults.cats.length === 0 &&
            searchResults.items.length === 0 ? (
              <div className="portal-card p-10 text-center">
                <p className="text-base font-bold text-[#1F0A0C]">لا توجد نتائج مطابقة لهذا البحث.</p>
                <p className="text-sm text-[#5C5253] mt-1.5">جرِّب كلمة بحث أخرى أو تصفَّح الأقسام والبوصلة الهندسية.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {searchResults.calcs.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#5C5253]">الحاسبات</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {searchResults.calcs.map((calc) => (
                        <button
                          key={calc.id}
                          type="button"
                          onClick={() => handleOpenCalculator(calc.id)}
                          className="portal-card p-5 flex items-center justify-between gap-4 text-right cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0">
                              <Calculator strokeWidth={1.75} className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <h4 className="text-base font-bold text-[#1F0A0C] truncate">{calc.title}</h4>
                              <p className="text-xs text-[#5C5253] truncate">{calc.desc}</p>
                            </div>
                          </div>
                          <ArrowLeft strokeWidth={1.75} className="w-4 h-4 text-[#6A000C] shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.depts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#5C5253]">الأقسام الهندسية والتخصصات</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.depts.map((dept) => {
                        const qLower = searchQuery.trim().toLowerCase();
                        const matchedSubs = (dept.subSpecializations || []).filter(
                          (sub) =>
                            sub.isActive !== false &&
                            sub.name.toLowerCase().includes(qLower)
                        );
                        return (
                          <div
                            key={dept.id}
                            className="portal-card p-5 text-right flex flex-col justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenDepartment(dept, false)}
                              className="w-full text-right flex items-center gap-3 cursor-pointer group"
                            >
                              <span className="w-9 h-9 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0">
                                <Compass strokeWidth={1.75} className="w-4 h-4" />
                              </span>
                              <h4 className="text-base font-bold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug">
                                {formatDeptTitle(dept.name)}
                              </h4>
                            </button>
                            {matchedSubs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#6A000C]/40">
                                {matchedSubs.map((sub) => (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => handleOpenDepartment(dept, false, sub)}
                                    className="px-2.5 py-1 rounded-lg bg-[#FFFCF6] border border-[#6A000C]/65 hover:bg-[#6A000C] hover:text-[#FFFBF5] text-xs font-bold text-[#1F0A0C] transition-colors cursor-pointer"
                                  >
                                    {sub.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {searchResults.cats.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#5C5253]">
                      {config.sectionsTitle || PORTAL_CONFIG.sectionsTitle}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.cats.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleOpenCategory(cat)}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            {renderCategoryIcon(
                              cat.id,
                              cat.iconName,
                              'w-6 h-6 text-[#6A000C] shrink-0',
                              config.customCategoryIcons
                            )}
                            <h4 className="text-base font-bold text-[#1F0A0C] leading-snug">{cat.name}</h4>
                          </div>
                          <p className="text-xs text-[#5C5253] line-clamp-2 leading-relaxed">
                            {cat.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.items.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#5C5253]">الملفات والمصادر</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.items.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => handleOpenResource(res)}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#6A000C] mb-1.5">
                              {getResourceTypeLabel(res.type)}
                            </p>
                            <h4 className="text-sm sm:text-base font-bold text-[#1F0A0C] leading-snug">
                              {res.title}
                            </h4>
                            <p className="text-xs text-[#5C5253] line-clamp-2 mt-1.5 leading-relaxed">
                              {res.description}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#6A000C] inline-flex items-center gap-1 pt-2">
                            <span>عرض التفاصيل</span>
                            <ArrowLeft strokeWidth={1.75} className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        ) : showFavouritesView ? (
          /* واجهة المفضلة */
          <section
            key={`fav-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 section-enter-view"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#6A000C]/60">
              <div className="inline-block">
                <h2 className="text-[18px] sm:text-2xl font-black text-[#1F0A0C]">
                  {config.menuFavouritesLabel || 'المفضلة'}
                </h2>
                <div className="w-full h-[3px] bg-[#FFA800] mt-1.5 section-underline-grow" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() =>
                  runCurtainTransition(
                    'exit',
                    () => setShowFavouritesView(false),
                    config.siteTitle || PORTAL_CONFIG.siteTitle
                  )
                }
                className="min-h-[44px] px-4 rounded-xl border border-[#6A000C] bg-white hover:bg-[#FFFCF6] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowRight strokeWidth={1.75} className="w-4 h-4 text-[#6A000C]" />
                <span>العودة</span>
              </button>
            </div>
            {(() => {
              const favCategories = activeCategories.filter((c) =>
                favourites.includes(`cat:${c.id}`)
              );
              const favDepts = configuredDepartments.filter((d) =>
                favourites.includes(`dept:${d.id}`)
              );
              const favSubs = configuredDepartments.flatMap((d) =>
                (d.subSpecializations || [])
                  .filter(
                    (s) =>
                      s.isActive !== false &&
                      favourites.includes(`sub:${d.id}:${s.id}`)
                  )
                  .map((sub) => ({ dept: d, sub }))
              );
              const favResources = resources.filter(
                (r) =>
                  favourites.includes(r.id) &&
                  r.isAvailable !== false &&
                  activeCategoryIds.has(r.categoryId)
              );
              const totalFavs =
                favCategories.length +
                favDepts.length +
                favSubs.length +
                favResources.length;

              if (totalFavs === 0) {
                return (
                  <div className="portal-card p-10 text-center text-sm text-[#5C5253]">
                    لم تحفظ أي عنصر في المفضلة بعد.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favCategories.map((cat) => (
                    <div key={`fav-cat-${cat.id}`} className="portal-card p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#6A000C] inline-flex items-center gap-1.5">
                            {renderCategoryIcon(
                              cat.id,
                              cat.iconName,
                              'w-4 h-4 text-[#6A000C] shrink-0',
                              config.customCategoryIcons
                            )}
                            <span>خدمة</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(`cat:${cat.id}`)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#6A000C] cursor-pointer"
                          >
                            <Heart strokeWidth={1.75} className="w-4 h-4 fill-[#6A000C]" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-[#1F0A0C]">{cat.name}</h3>
                        {cat.description && (
                          <p className="text-xs text-[#5C5253] mt-1.5 line-clamp-2 leading-relaxed">
                            {cat.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenCategory(cat)}
                        className="btn-burgundy min-h-[44px] w-full text-sm font-bold cursor-pointer"
                      >
                        فتح القسم
                      </button>
                    </div>
                  ))}

                  {favDepts.map((dept) => (
                    <div key={`fav-dept-${dept.id}`} className="portal-card p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#6A000C]">قسم هندسي</span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(`dept:${dept.id}`)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#6A000C] cursor-pointer"
                          >
                            <Heart strokeWidth={1.75} className="w-4 h-4 fill-[#6A000C]" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-[#1F0A0C]">
                          {formatDeptTitle(dept.name)}
                        </h3>
                        {dept.description && (
                          <p className="text-xs text-[#5C5253] mt-1.5 line-clamp-2 leading-relaxed">
                            {dept.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenDepartment(dept, false)}
                        className="btn-burgundy min-h-[44px] w-full text-sm font-bold cursor-pointer"
                      >
                        عرض القسم
                      </button>
                    </div>
                  ))}

                  {favSubs.map(({ dept, sub }) => (
                    <div
                      key={`fav-sub-${dept.id}-${sub.id}`}
                      className="portal-card p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#6A000C]">
                            تخصص · {formatDeptTitle(dept.name)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(`sub:${dept.id}:${sub.id}`)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#6A000C] cursor-pointer"
                          >
                            <Heart strokeWidth={1.75} className="w-4 h-4 fill-[#6A000C]" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-[#1F0A0C]">{sub.name}</h3>
                        {sub.description && (
                          <p className="text-xs text-[#5C5253] mt-1.5 line-clamp-2 leading-relaxed">
                            {sub.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenDepartment(dept, false, sub)}
                        className="btn-burgundy min-h-[44px] w-full text-sm font-bold cursor-pointer"
                      >
                        عرض التخصص
                      </button>
                    </div>
                  ))}

                  {favResources.map((res) => (
                    <div key={res.id} className="portal-card p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#6A000C]">
                            {getResourceTypeLabel(res.type)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(res.id)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#6A000C] cursor-pointer"
                          >
                            <Heart strokeWidth={1.75} className="w-4 h-4 fill-[#6A000C]" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-[#1F0A0C]">{res.title}</h3>
                        <p className="text-xs text-[#5C5253] mt-1.5 line-clamp-2 leading-relaxed">
                          {res.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenResource(res)}
                        className="btn-burgundy min-h-[44px] w-full text-sm font-bold cursor-pointer"
                      >
                        عرض التفاصيل
                      </button>
                    </div>
                  ))}
                </div>
              );
            })()}
          </section>
        ) : selectedDepartment ? (
          /* واجهة القسم الهندسي المختار */
          <section
            key={`dept-${selectedDepartment.id}-${selectedSubSpec?.id || 'root'}-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
            <Suspense fallback={<LazyViewFallback />}>
              <DepartmentDetailView
                config={config}
                department={selectedDepartment}
                selectedSub={selectedSubSpec}
                onSelectSub={(sub) => {
                  if (sub) {
                    db.trackSpecializationVisit(sub.id, selectedDepartment.id, sub.name);
                    runCurtainTransition('enter', () => setSelectedSubSpec(sub), sub.name);
                  } else {
                    runCurtainTransition(
                      'exit',
                      () => setSelectedSubSpec(null),
                      formatDeptTitle(selectedDepartment.name)
                    );
                  }
                }}
                onBack={() => {
                  if (deptFromHub) {
                    handleOpenSpecializationsHub('exit');
                  } else {
                    runCurtainTransition(
                      'exit',
                      clearSubViewsToHome,
                      config.siteTitle || PORTAL_CONFIG.siteTitle
                    );
                  }
                }}
                onBackToHub={() => handleOpenSpecializationsHub('exit')}
                favourites={favourites}
                onToggleFavourite={handleToggleFavourite}
              />
            </Suspense>
          </section>
        ) : showSpecializationsHub ? (
          /* واجهة تخصصات كلية الهندسة */
          <section
            key={`hub-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
            <Suspense fallback={<LazyViewFallback />}>
              <SpecializationsHubView
                config={config}
                departments={configuredDepartments}
                categoryResources={resources.filter(
                  (r) => r.categoryId === 'specializations' && r.isAvailable !== false
                )}
                onBackHome={() =>
                  runCurtainTransition(
                    'exit',
                    clearSubViewsToHome,
                    config.siteTitle || PORTAL_CONFIG.siteTitle
                  )
                }
                onSelectDepartment={(dept) => handleOpenDepartment(dept, true)}
                onSelectResource={(res) => handleOpenResource(res)}
                favourites={favourites}
                onToggleFavourite={handleToggleFavourite}
              />
            </Suspense>
          </section>
        ) : selectedCategory ? (
          /* واجهة القسم المختار */
          <section
            key={`cat-${selectedCategory.id}-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
            <Suspense fallback={<LazyViewFallback />}>
              <CategoryDetailView
                category={selectedCategory}
                resources={resources}
                config={config}
                onBack={() =>
                  runCurtainTransition(
                    'exit',
                    () => setSelectedCategory(null),
                    config.siteTitle || PORTAL_CONFIG.siteTitle
                  )
                }
                onSelectResource={(res) => handleOpenResource(res)}
                favourites={favourites}
                onToggleFavourite={handleToggleFavourite}
              />
            </Suspense>
          </section>
        ) : (
          /* ======================== الصفحة الرئيسية 60-30-10 ======================== */
          <>
            {/* 1) قسم البداية (Hero) المندمج بالكامل بنفس درجة ولون الهيدر بدون أي فاصل */}
            <section className="relative z-10 w-full overflow-hidden bg-[#480008] text-[#FFFCF6] border-b border-[#2E0005]">
              <HeroMarqueeBg enableBlueprint={config.fxEnableBlueprintHero !== false} />

              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-13">
                {(() => {
                  const rawBeforeText = (config.heroTitleBefore ?? '').trim();
                  const heroBeforeText =
                    !rawBeforeText || rawBeforeText === 'كل ما تحتاجه في'
                      ? PORTAL_CONFIG.hero.titleBefore
                      : rawBeforeText;
                  const heroHighlightText = (config.heroTitleHighlight ?? PORTAL_CONFIG.hero.titleHighlight).trim();
                  const heroSubtitleText = (config.heroSubtitle ?? config.introText ?? PORTAL_CONFIG.hero.subtitle).trim();
                  const playHeroMotion = !hasExitedHomeOnce;

                  const renderWithGoldRings = (text: string) =>
                    text.split(/([8٨])/).map((part, idx) =>
                      part === '8' || part === '٨' ? (
                        <InterlockedRingsIcon
                          key={`ring-${idx}`}
                          animated
                          className="inline-block w-[1.12em] h-[1.64em] text-[#FFA800] align-middle -mt-[0.16em] mx-[0.12em] shrink-0"
                        />
                      ) : (
                        <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>
                      )
                    );

                  return (
                    <div className="max-w-5xl mx-auto">
                      <div className="relative text-center space-y-3 sm:space-y-3.5">
                        <div
                          className={playHeroMotion ? 'hero-rtl-emerge' : ''}
                          style={playHeroMotion ? { animationDelay: `${heroMotionDelayMs + 80}ms` } : undefined}
                        >
                          <h1
                            aria-label={`${heroBeforeText} ${heroHighlightText}`.trim()}
                            className="text-[clamp(1.3rem,5.5vw,2.6rem)] md:text-[2.25rem] lg:text-[2.45rem] font-black text-white leading-[1.28] whitespace-nowrap"
                          >
                            <span>{renderWithGoldRings(heroBeforeText)}</span>
                            {heroHighlightText && (
                              <>
                                {' '}
                                <span className="text-[#FFA800]">{renderWithGoldRings(heroHighlightText)}</span>
                              </>
                            )}
                          </h1>
                        </div>

                        {heroSubtitleText && (
                          <div
                            className={playHeroMotion ? 'hero-rtl-emerge' : ''}
                            style={playHeroMotion ? { animationDelay: `${heroMotionDelayMs + 210}ms` } : undefined}
                          >
                            <p className="text-[11px] sm:text-[15.5px] md:text-[19px] lg:text-[21px] font-medium md:font-semibold text-[#FFFCF6]/92 leading-[1.7] max-w-4xl mx-auto line-clamp-3">
                              {heroSubtitleText}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* صف الإحصائيات الاختياري في حال تفعيله من لوحة التحكم */}
                {showHeroStats && (
                  <div className="mt-9 pt-6 border-t border-[#3F0007]/80 grid grid-cols-3 gap-4 sm:gap-10 max-w-xl mx-auto text-center">
                    {heroStats.map((stat, idx) => (
                      <div
                        key={stat.id}
                        className={idx > 0 ? 'border-r border-[#3F0007]/80 pr-4 sm:pr-8' : ''}
                      >
                        <div className="text-xl sm:text-3xl font-black text-[#FFA800] leading-none">
                          <CountUp target={stat.value} suffix={stat.suffix} />
                        </div>
                        <div className="mt-1.5 sm:mt-2 text-[10.5px] sm:text-sm font-bold text-[#FFFCF6]/85">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <ScrollSpineLine>
            {/* تذكير بأهم أحداث التقويم الجامعي (1 إلى 3 أحداث) قبل البوصلة */}
            <TopCalendarReminders
              config={config}
              onOpenCalendar={handleOpenCalendar}
              skipMotion={hasExitedHomeOnce}
            />

            {/* 2) الدائرة الهندسية / البوصلة التفاعلية للتخصصات الثمانية */}
            {showDepartments && (
              <Suspense fallback={null}>
                <DepartmentsIndex
                  config={config}
                  departments={configuredDepartments}
                  onSelectDepartment={(dept) => handleOpenDepartment(dept, false)}
                  onOpenHub={() => handleOpenSpecializationsHub('enter')}
                  skipMotion={hasExitedHomeOnce}
                />
              </Suspense>
            )}

            {/* 3) الحاسبات (Spotlight Cards — ممتدة لحواف الشاشة على الهاتف) */}
            {(config.showGpaCalculator !== false || config.showLoansCalculator !== false) && (
              <section id="calculators" className="relative z-10 w-full bg-transparent py-8 sm:py-12 scroll-mt-24">
                <div className="space-y-5">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="space-y-2">
                      <AnimatedSectionHeading
                        title={config.calculatorsSectionTitle || PORTAL_CONFIG.calculators.sectionTitle}
                        disabled={hasExitedHomeOnce}
                      />
                      {(config.calculatorsSectionSubtitle ?? '').trim() && (
                        <p className="text-[11px] sm:text-sm text-[#5C5253]">
                          {(config.calculatorsSectionSubtitle ?? '').trim()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8">

                  {(() => {
                    const showGpa = config.showGpaCalculator !== false;
                    const showLoans = config.showLoansCalculator !== false;
                    const hasBoth = showGpa && showLoans;

                    const renderGpaLink = (isDesktopCard: boolean) => (
                      <button
                        type="button"
                        onClick={() => handleOpenCalculator('gpa')}
                        className={
                          isDesktopCard
                            ? 'calc-banner relative overflow-hidden w-full h-full min-h-[104px] bg-[linear-gradient(135deg,#480008_0%,#6A000C_62%,#440007_100%)] text-[#FFFCF6] border border-[#3F0007] px-6 py-5 flex flex-col justify-center group text-right cursor-pointer'
                            : 'w-full min-h-[92px] px-4 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors group text-right cursor-pointer'
                        }
                      >
                        {isDesktopCard && (
                          <>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 calc-golden-dots opacity-55"
                            />
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 180 180"
                              className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 opacity-70"
                            >
                              <circle
                                cx="90"
                                cy="90"
                                r="64"
                                fill="none"
                                stroke="rgba(255, 168, 0, 0.16)"
                                strokeWidth="1.2"
                              />
                              <polygon
                                points="90,46 134,90 90,134 46,90"
                                fill="none"
                                stroke="rgba(255, 249, 239, 0.14)"
                                strokeWidth="1.1"
                              />
                            </svg>
                          </>
                        )}
                        <div className={isDesktopCard ? 'relative z-10 flex items-center justify-between gap-4' : 'contents'}>
                          <div className="min-w-0 space-y-1 flex-1">
                            <h3 className="text-[clamp(0.84rem,3.3vw,1.18rem)] font-black text-white leading-tight whitespace-nowrap truncate">
                              {gpaTitle}
                            </h3>
                            <p className="text-[10.5px] sm:text-[13px] text-[#FFFCF6]/85 leading-snug">
                              {gpaDesc}
                            </p>
                          </div>

                          <span className="self-center shrink-0 min-h-[34px] sm:min-h-[38px] px-3 sm:px-5 rounded-xl bg-[#FFFCF6] group-hover:bg-[#FFA800] text-[#480008] group-hover:text-[#1F0A0C] text-[11px] sm:text-[13px] font-black inline-flex items-center justify-center whitespace-nowrap transition-colors">
                            {gpaCta}
                          </span>
                        </div>
                      </button>
                    );

                    const renderLoansLink = (isDesktopCard: boolean) => (
                      <button
                        type="button"
                        onClick={() => handleOpenCalculator('loans')}
                        className={
                          isDesktopCard
                            ? 'calc-banner relative overflow-hidden w-full h-full min-h-[104px] bg-[linear-gradient(135deg,#480008_0%,#6A000C_62%,#440007_100%)] text-[#FFFCF6] border border-[#3F0007] px-6 py-5 flex flex-col justify-center group text-right cursor-pointer'
                            : 'w-full min-h-[92px] px-4 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors group text-right cursor-pointer'
                        }
                      >
                        {isDesktopCard && (
                          <>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 calc-golden-dots opacity-55"
                            />
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 180 180"
                              className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 opacity-70"
                            >
                              <circle
                                cx="90"
                                cy="90"
                                r="58"
                                fill="none"
                                stroke="rgba(255, 249, 239, 0.14)"
                                strokeWidth="1.1"
                                strokeDasharray="6 6"
                              />
                              <rect
                                x="60"
                                y="60"
                                width="60"
                                height="60"
                                rx="6"
                                transform="rotate(45 90 90)"
                                fill="none"
                                stroke="rgba(255, 168, 0, 0.18)"
                                strokeWidth="1.2"
                              />
                            </svg>
                          </>
                        )}
                        <div className={isDesktopCard ? 'relative z-10 flex items-center justify-between gap-4' : 'contents'}>
                          <div className="min-w-0 space-y-1 flex-1">
                            <h3 className="text-[clamp(0.84rem,3.3vw,1.18rem)] font-black text-white leading-tight whitespace-nowrap truncate">
                              {loansTitle}
                            </h3>
                            <p className="text-[10.5px] sm:text-[13px] text-[#FFFCF6]/85 leading-snug">
                              {loansDesc}
                            </p>
                          </div>

                          <span className="self-center shrink-0 min-h-[34px] sm:min-h-[38px] px-3 sm:px-5 rounded-xl bg-[#FFFCF6] group-hover:bg-[#FFA800] text-[#480008] group-hover:text-[#1F0A0C] text-[11px] sm:text-[13px] font-black inline-flex items-center justify-center whitespace-nowrap transition-colors">
                            {loansCta}
                          </span>
                        </div>
                      </button>
                    );

                    return (
                      <>
                        {/* عرض الهاتف: بطاقة خمرية واحدة موحّدة ممتدة لنهاية الشاشة يميناً ويساراً */}
                        <div className="md:hidden">
                          <Reveal variant="scale" delayMs={40} disabled={hasExitedHomeOnce}>
                            <div className="calc-banner relative overflow-hidden w-full bg-[linear-gradient(135deg,#480008_0%,#6A000C_62%,#440007_100%)] text-[#FFFCF6] border-y border-x-0 sm:border border-[#3F0007] !rounded-none sm:!rounded-[20px]">
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 calc-golden-dots opacity-55"
                              />
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 180 180"
                                className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 opacity-70"
                              >
                                <circle
                                  cx="90"
                                  cy="90"
                                  r="64"
                                  fill="none"
                                  stroke="rgba(255, 168, 0, 0.16)"
                                  strokeWidth="1.2"
                                />
                                <polygon
                                  points="90,46 134,90 90,134 46,90"
                                  fill="none"
                                  stroke="rgba(255, 249, 239, 0.14)"
                                  strokeWidth="1.1"
                                />
                              </svg>
                              <div
                                className={`relative z-10 ${
                                  hasBoth ? 'divide-y divide-[#FFFCF6]/30' : 'block'
                                }`}
                              >
                                {showGpa && renderGpaLink(false)}
                                {showLoans && renderLoansLink(false)}
                              </div>
                            </div>
                          </Reveal>
                        </div>

                        {/* عرض اللابتوب: بطاقتان منفصلتان جنباً إلى جنب */}
                        <div
                          className={`hidden md:grid gap-5 items-stretch ${
                            hasBoth ? 'md:grid-cols-2' : 'md:grid-cols-1 max-w-2xl'
                          }`}
                        >
                          {showGpa && (
                            <Reveal variant="slide-right" delayMs={40} disabled={hasExitedHomeOnce} className="h-full">
                              <TiltCard enabled={tiltEnabled} className="h-full">
                                {renderGpaLink(true)}
                              </TiltCard>
                            </Reveal>
                          )}
                          {showLoans && (
                            <Reveal variant="slide-left" delayMs={110} disabled={hasExitedHomeOnce} className="h-full">
                              <TiltCard enabled={tiltEnabled} className="h-full">
                                {renderLoansLink(true)}
                              </TiltCard>
                            </Reveal>
                          )}
                        </div>
                      </>
                    );
                  })()}
                  </div>
                </div>
              </section>
            )}

            {/* 5) خدماتنا: بطاقة واحدة موحّدة ممتدة للحواف على الهاتف، وبطاقات منفصلة على اللابتوب بأيقونات مفرغة خمرية */}
            {config.showSidebar !== false && (() => {
              const servicesTitle = config.sectionsTitle || PORTAL_CONFIG.sectionsTitle;
              const servicesSubtitle = (config.sectionsSubtitle ?? '').trim();

              return (
                <section id="sections" className="relative z-10 w-full bg-transparent py-9 sm:py-14 scroll-mt-24">
                  <div className="space-y-5 sm:space-y-6">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                      <div className="space-y-2">
                        <AnimatedSectionHeading
                          title={servicesTitle}
                          disabled={hasExitedHomeOnce}
                        />
                        {servicesSubtitle && (
                          <p className="text-[11px] sm:text-sm text-[#5C5253]">
                            {servicesSubtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    {activeCategories.length > 0 ? (
                      <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8">
                        {/* عرض الهاتف: كل الخدمات في بطاقة بيج واحدة ممتدة لنهاية الشاشة يميناً ويساراً */}
                        <div className="md:hidden">
                          <Reveal variant="scale" disabled={hasExitedHomeOnce}>
                            <div className="bg-[#F9F1E2] border-y border-x-0 border-[#6A000C] rounded-none sm:border sm:rounded-[18px] sm:shadow-[0_3px_12px_-3px_rgba(31,10,12,0.05),0_1px_3px_rgba(90,0,10,0.05)] overflow-hidden divide-y divide-[#6A000C]/45">
                              {activeCategories.map((cat) => (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => handleOpenCategory(cat)}
                                  className="w-full px-4 py-3.5 text-right flex items-center gap-3.5 hover:bg-[#F3E6D1] active:bg-[#EFE0C7] transition-colors cursor-pointer group"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="w-7 h-7 flex items-center justify-center shrink-0 text-[#6A000C] transition-transform duration-200 group-hover:scale-105"
                                  >
                                    {renderCategoryIcon(
                                      cat.id,
                                      cat.iconName,
                                      'w-6 h-6 text-[#6A000C]',
                                      config.customCategoryIcons
                                    )}
                                  </span>

                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <h3 className="text-[13px] sm:text-[14px] font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug whitespace-nowrap truncate">
                                      {cat.name}
                                    </h3>
                                    {cat.description && (
                                      <p className="text-[11px] text-[#5C5253] line-clamp-2 leading-relaxed">
                                        {cat.description}
                                      </p>
                                    )}
                                  </div>

                                  <ArrowLeft
                                    strokeWidth={1.85}
                                    className="w-4 h-4 text-[#6A000C] shrink-0 transition-transform duration-200 group-hover:-translate-x-1"
                                  />
                                </button>
                              ))}
                            </div>
                          </Reveal>
                        </div>

                        {/* عرض التابلت واللابتوب: بطاقات منفصلة بأيقونة مفرغة خمرية */}
                        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 items-stretch">
                          {activeCategories.map((cat, idx) => (
                            <Reveal key={cat.id} variant="scale" delayMs={(idx % 4) * 65} disabled={hasExitedHomeOnce} className="h-full">
                              <TiltCard enabled={tiltEnabled} maxTilt={3.2} glowColor="rgba(90, 0, 10, 0.12)" className="h-full rounded-[18px]">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCategory(cat)}
                                  className="portal-card w-full h-full min-h-[116px] p-5 text-right flex flex-col justify-between gap-3 cursor-pointer group"
                                >
                                  <div className="flex items-start justify-between gap-3 w-full">
                                    <span
                                      aria-hidden="true"
                                      className="w-8 h-8 flex items-center justify-center shrink-0 text-[#6A000C] transition-transform duration-200 group-hover:scale-110"
                                    >
                                      {renderCategoryIcon(
                                        cat.id,
                                        cat.iconName,
                                        'w-7 h-7 text-[#6A000C]',
                                        config.customCategoryIcons
                                      )}
                                    </span>

                                    <ArrowLeft
                                      strokeWidth={1.9}
                                      className="w-4 h-4 text-[#6A000C] shrink-0 mt-1.5 transition-transform duration-200 group-hover:-translate-x-1"
                                    />
                                  </div>

                                  <div className="min-w-0 space-y-1 w-full">
                                    <h3 className="text-base font-black text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors leading-snug whitespace-nowrap truncate">
                                      {cat.name}
                                    </h3>

                                    {cat.description && (
                                      <p className="text-[13px] text-[#5C5253] line-clamp-2 leading-relaxed">
                                        {cat.description}
                                      </p>
                                    )}
                                  </div>
                                </button>
                              </TiltCard>
                            </Reveal>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="portal-card p-6 text-center text-sm font-bold text-[#5C5253]">
                          لا توجد خدمات مفعّلة حالياً. يمكن تفعيلها أو إضافتها من لوحة التحكم.
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}

            {/* 6) الصفحات والجروبات الرسمية: ممتدة لحواف الشاشة على الهاتف، وبطاقات منفصلة على اللابتوب */}
            {showOfficialLinks && displayedSocialLinks.length > 0 && (
              <section id="official-links" className="relative z-10 w-full bg-transparent pt-6 pb-14 sm:pt-8 sm:pb-16 scroll-mt-24">
                <div className="space-y-5">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="space-y-2">
                      <AnimatedSectionHeading
                        title={config.socialSectionTitle || PORTAL_CONFIG.officialLinksTitle}
                        disabled={hasExitedHomeOnce}
                      />
                      {(config.socialSectionSubtitle ?? '').trim() && (
                        <p className="text-[11px] sm:text-sm text-[#5C5253]">
                          {(config.socialSectionSubtitle ?? '').trim()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8">
                    {/* عرض الهاتف: بطاقة واحدة ممتدة للحواف */}
                    <div className="md:hidden">
                      <Reveal variant="scale" disabled={hasExitedHomeOnce}>
                        <div className="bg-[#F9F1E2] border-y border-x-0 border-[#6A000C] overflow-hidden">
                          <div className="flex flex-col divide-y divide-[#6A000C]/65">
                            {displayedSocialLinks.map((soc) => (
                              <a
                                key={soc.id}
                                href={soc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => db.trackSocialClick(soc.id, soc.title)}
                                className="h-full py-3.5 px-4 min-h-[64px] flex items-center justify-between gap-3 group hover:bg-[#F3E6D1] transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="w-9 h-9 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                                    {renderPlatformBrandIcon(soc.icon, soc.title)}
                                  </span>
                                  <span className="text-[12.5px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors truncate">
                                    {soc.title}
                                  </span>
                                </div>

                                <ArrowLeft
                                  strokeWidth={1.75}
                                  className="w-4 h-4 text-[#6A000C] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
                                />
                              </a>
                            ))}
                          </div>
                        </div>
                      </Reveal>
                    </div>

                    {/* عرض اللابتوب: بطاقات منفصلة لكل رابط */}
                    <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 items-stretch">
                      {displayedSocialLinks.map((soc, idx) => (
                        <Reveal
                          key={soc.id}
                          variant="scale"
                          delayMs={(idx % 4) * 55}
                          disabled={hasExitedHomeOnce}
                          className="h-full"
                        >
                          <a
                            href={soc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => db.trackSocialClick(soc.id, soc.title)}
                            className="portal-card h-full py-4 px-5 min-h-[82px] flex items-center justify-between gap-3 group"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="w-11 h-11 rounded-xl bg-[#6A000C] text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                                {renderPlatformBrandIcon(soc.icon, soc.title)}
                              </span>
                              <span className="text-[15px] font-extrabold text-[#1F0A0C] group-hover:text-[#6A000C] transition-colors truncate">
                                {soc.title}
                              </span>
                            </div>

                            <ArrowLeft
                              strokeWidth={1.75}
                              className="w-5 h-5 text-[#6A000C] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
                            />
                          </a>
                        </Reveal>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}
            </ScrollSpineLine>
          </>
        )}
      </main>

      {/* الفوتر العنابي المرتب بالشعارين + شريط التنويه في أسفل الذيل */}
      <Footer
        config={config}
        categories={activeCategories}
        socialLinks={displayedSocialLinks}
        onLogoSecretClick={handleLogoSecretClick}
        onTasharukSecretClick={handleTasharukSecretClick}
        onNoticeClick={handleNoticeFiveClick}
        onNoticeLongPress={handleNoticeLongPress}
        onNavigateHome={handleBrandReset}
        onOpenSpecializations={() => handleOpenSpecializationsHub('enter')}
        onOpenFavourites={() => {
          runCurtainTransition(
            'enter',
            () => {
              setSelectedCategory(null);
              setShowSpecializationsHub(false);
              setSelectedDepartment(null);
              setSelectedSubSpec(null);
              setSearchQuery('');
              setShowFavouritesView(true);
            },
            config.menuFavouritesLabel || 'المفضلة'
          );
        }}
        onOpenGpaCalculator={() => handleOpenCalculator('gpa')}
        onOpenLoansCalculator={() => handleOpenCalculator('loans')}
        onSelectCategory={(cat) => handleOpenCategory(cat)}
        onJumpToSection={handleJumpToSection}
      />

      {/* الدليل الجانبي على اليسار */}
      {config.showMenuDrawer !== false && showMenuDrawer && (
        <Suspense fallback={null}>
          <SiteMenuDrawer
            isOpen={showMenuDrawer}
            onClose={() => setShowMenuDrawer(false)}
            config={config}
            departments={configuredDepartments}
            categories={activeCategories}
            resources={resources}
            socialLinks={socialLinks}
            favourites={favourites}
            onOpenGpaCalculator={() => handleOpenCalculator('gpa')}
            onOpenLoansCalculator={() => handleOpenCalculator('loans')}
            onOpenFavourites={() => {
              runCurtainTransition(
                'enter',
                () => {
                  setSelectedCategory(null);
                  setShowSpecializationsHub(false);
                  setSelectedDepartment(null);
                  setSelectedSubSpec(null);
                  setSearchQuery('');
                  setShowFavouritesView(true);
                },
                config.menuFavouritesLabel || 'المفضلة'
              );
            }}
            onSelectCategory={(cat) => handleOpenCategory(cat)}
            onSelectDepartment={(dept) => handleOpenDepartment(dept, false)}
            onSelectResource={(res) => handleOpenResource(res)}
            onJumpToSection={handleJumpToSection}
          />
        </Suspense>
      )}

      {/* نافذة تفاصيل المورد */}
      <ResourceModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        isFavourite={selectedResource ? favourites.includes(selectedResource.id) : false}
        onToggleFavourite={handleToggleFavourite}
        contentFormat={selectedCategory?.contentFormat || 'all'}
      />

      {/* بوابة دخول الأدمن العادي / السوبر أدمن */}
      {showAdminLoginModal && (
        <AdminLoginModal
          onClose={() => {
            setShowAdminLoginModal(false);
            if (window.location.hash === PORTAL_CONFIG.routes.adminHash) {
              window.location.hash = '';
            }
          }}
          onLoginSuccess={(role, username) => {
            setShowAdminLoginModal(false);
            setAdminAuth({ role, username });
          }}
        />
      )}

      {/* بوابة دخول الأدمن المخفي */}
      {showMasterLoginModal && (
        <MasterLoginModal
          onClose={() => {
            setShowMasterLoginModal(false);
            if (window.location.hash === PORTAL_CONFIG.routes.masterHash) {
              window.location.hash = '';
            }
          }}
          onLoginSuccess={(role, username) => {
            setShowMasterLoginModal(false);
            setAdminAuth({ role, username });
          }}
        />
      )}

      {/* الشاشة الخمرية المنسحبة عند الدخول أو الخروج من الأقسام وفروعها */}
      {curtain && (
        <div
          key={curtain.key}
          aria-hidden="true"
          className="fixed inset-0 z-[90] pointer-events-none overflow-hidden"
        >
          <div
            className={`w-full h-full bg-[linear-gradient(135deg,#480008_0%,#6A000C_50%,#480008_100%)] border-x-[4px] border-[#2E0005] flex items-center justify-center px-6 shadow-[0_0_60px_rgba(60,0,7,0.72)] ${
              curtain.direction === 'enter' ? 'burgundy-curtain-enter' : 'burgundy-curtain-exit'
            }`}
          >
            <img
              src={sanitizeImageUrl(config.transitionLogoUrl, PORTAL_CONFIG.transitionLogoUrl)}
              alt=""
              referrerPolicy="no-referrer"
              className="w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 object-contain select-none drop-shadow-[0_14px_34px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      )}

      {/* نافذة البحث الفوري Spotlight (Ctrl+K) */}
      {(spotlightEnabled || showSpotlight) && showSpotlight && (
        <Suspense fallback={null}>
          <SpotlightSearch
            isOpen={showSpotlight}
            onClose={() => setShowSpotlight(false)}
            departments={configuredDepartments}
            categories={activeCategories}
            resources={resources}
            gpaTitle={gpaTitle}
            loansTitle={loansTitle}
            showGpa={config.showGpaCalculator !== false}
            showLoans={config.showLoansCalculator !== false}
            placeholder={config.searchPlaceholder}
            onSelectDepartment={(dept) => handleOpenDepartment(dept, false)}
            onSelectCategory={(cat) => handleOpenCategory(cat)}
            onSelectResource={(res) => handleOpenResource(res)}
            onOpenGpaCalculator={() => handleOpenCalculator('gpa')}
            onOpenLoansCalculator={() => handleOpenCalculator('loans')}
          />
        </Suspense>
      )}

      {/* شريط الوصول السريع السفلي للهاتف */}
      {mobileDockEnabled && (
        <MobileDock
          activeView={mobileDockActiveView}
          favouritesCount={favourites.length}
          showDepartments={showDepartments}
          showCalculators={config.showGpaCalculator !== false || config.showLoansCalculator !== false}
          onHome={handleBrandReset}
          onSpecializations={() => handleOpenSpecializationsHub('enter')}
          onSearch={() => {
            setShowSpotlight(true);
          }}
          onCalculators={() => handleJumpToSection('calculators')}
          onFavourites={() => {
            runCurtainTransition(
              'enter',
              () => {
                setSelectedCategory(null);
                setShowSpecializationsHub(false);
                setSelectedDepartment(null);
                setSelectedSubSpec(null);
                setSearchQuery('');
                setShowFavouritesView(true);
              },
              config.menuFavouritesLabel || 'المفضلة'
            );
          }}
        />
      )}

      {/* إشعار تثبيت التطبيق (PWA) + شريط العمل بدون إنترنت */}
      <PWAInstallBanner
        onOpenOfflineGpa={() => {
          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            setShowOfflineGpa(true);
          } else {
            handleOpenCalculator('gpa');
          }
        }}
      />

      {/* حاسبة المعدل المدمجة احتياطياً للعمل بدون إنترنت */}
      {showOfflineGpa && (
        <Suspense fallback={null}>
          <OfflineGpaModal isOpen={showOfflineGpa} onClose={() => setShowOfflineGpa(false)} />
        </Suspense>
      )}

      {/* البطل المهندس المساعد التفاعلي */}
      <EngineerHeroAssistant
        config={config}
        currentView={assistantCurrentView}
        departments={configuredDepartments}
        categories={activeCategories}
        resources={resources}
        events={assistantEvents}
        socialLinks={displayedSocialLinks}
        hasMobileDock={mobileDockEnabled}
        onExecuteAction={handleAssistantAction}
      />
    </div>
  );
}
