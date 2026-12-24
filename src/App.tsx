import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from './services/db';
import { Category, DepartmentConfig, Resource, SiteConfig, SocialLink, SubSpecializationConfig } from './types';
import { PORTAL_CONFIG } from './data/portalConfig';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Reveal } from './components/Reveal';
import { CountUp } from './components/CountUp';
import { HeroMarqueeBg } from './components/HeroMarqueeBg';
import { ACADEMIC_EVENTS, isCalendarCategory } from './data/academicEvents';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { OfflineGpaModal } from './components/OfflineGpaModal';
import { DepartmentsIndex } from './components/DepartmentsIndex';
import { SpecializationsHubView, DepartmentDetailView, formatDeptTitle } from './components/DepartmentViews';
import { SiteMenuDrawer } from './components/SiteMenuDrawer';
import { CategoryDetailView } from './components/CategoryDetailView';
import { ResourceModal, getResourceTypeLabel } from './components/ResourceModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { renderSocialIcon } from './utils/socialIcons';
import { sanitizeExternalUrl, sanitizeImageUrl } from './utils/sanitizeUrl';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calculator,
  Compass,
  ExternalLink,
  Heart,
  Layers,
  MessageCircle,
  Users,
  X,
} from 'lucide-react';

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
 * أيقونة موحدة وثابتة لجميع الأقسام والمصادر في شبكة Bento Grid
 */
const renderCategoryIcon = (_catId: string, _iconName: string, className = 'w-5 h-5') => {
  return <Layers className={className} strokeWidth={1.75} aria-hidden="true" />;
};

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
  const [showMenuDrawer, setShowMenuDrawer] = useState<boolean>(false);
  const [showOfflineGpa, setShowOfflineGpa] = useState<boolean>(false);
  const [favourites, setFavourites] = useState<string[]>(db.getFavourites());
  const [sectionEntryKey, setSectionEntryKey] = useState<number>(0);
  const [curtain, setCurtain] = useState<{
    key: number;
    direction: 'enter' | 'exit';
    label?: string;
  } | null>(null);
  const curtainSwapTimerRef = useRef<number | null>(null);
  const curtainEndTimerRef = useRef<number | null>(null);

  // حالات الدخول الإداري (محفوظة بالكامل)
  const [adminAuth, setAdminAuth] = useState<{
    role: 'admin' | 'super_admin' | 'master_owner';
    username: string;
  } | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);
  const [showMasterLoginModal, setShowMasterLoginModal] = useState<boolean>(false);

  // تتبع الضغطات السرية على الشعارين والتنويه
  const [logoClickCount, setLogoClickCount] = useState<number>(0);
  const [tasharukClickCount, setTasharukClickCount] = useState<number>(0);
  const [noticeClickCount, setNoticeClickCount] = useState<number>(0);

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

  // روابط الهاش الخاصة بالدخول الإداري
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === PORTAL_CONFIG.routes.adminHash) {
        setShowAdminLoginModal(true);
      } else if (hash === PORTAL_CONFIG.routes.masterHash) {
        setShowMasterLoginModal(true);
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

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

  // ضغطتان على شعار اللجنة + ضغطتان على شعار تشارك لفتح بوابة الإدارة
  const handleLogoSecretClick = () => {
    setLogoClickCount((prev) => {
      const next = prev + 1;
      if (next >= 2 && tasharukClickCount >= 2) {
        setShowAdminLoginModal(true);
        setTasharukClickCount(0);
        return 0;
      }
      window.setTimeout(() => setLogoClickCount(0), 4000);
      return next;
    });
  };

  const handleTasharukSecretClick = () => {
    setTasharukClickCount((prev) => {
      const next = prev + 1;
      if (logoClickCount >= 2 && next >= 2) {
        setShowAdminLoginModal(true);
        setLogoClickCount(0);
        return 0;
      }
      window.setTimeout(() => setTasharukClickCount(0), 4000);
      return next;
    });
  };

  // 5 ضغطات على شريط التنويه لفتح بوابة الإدارة المخفية
  const handleNoticeFiveClick = () => {
    setNoticeClickCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setShowMasterLoginModal(true);
        return 0;
      }
      window.setTimeout(() => setNoticeClickCount(0), 5000);
      return next;
    });
  };

  const handleToggleFavourite = (id: string) => {
    const updated = db.toggleFavourite(id);
    setFavourites([...updated]);
  };

  const isInSubView = Boolean(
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
    setSelectedCategory(null);
    setShowSpecializationsHub(false);
    setSelectedDepartment(null);
    setSelectedSubSpec(null);
    setShowFavouritesView(false);
    setSearchQuery('');
  };

  const handleBrandReset = () => {
    if (isInSubView) {
      runCurtainTransition('exit', clearSubViewsToHome, config.siteTitle || PORTAL_CONFIG.siteTitle);
      return;
    }
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSpecializationsHub = (direction: 'enter' | 'exit' = 'enter') => {
    runCurtainTransition(
      direction,
      () => {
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
    runCurtainTransition(
      'enter',
      () => {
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
      handleOpenSpecializationsHub('enter');
      return;
    }
    runCurtainTransition(
      'enter',
      () => {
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

  const gpaUrl = sanitizeExternalUrl(
    (config.gpaCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.gpa.defaultUrl
  );
  const loansUrl = sanitizeExternalUrl(
    (config.loansCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.loans.defaultUrl
  );

  const gpaTitle = config.gpaCalculatorTitle || PORTAL_CONFIG.calculators.gpa.title;
  const gpaDesc = config.gpaCalculatorDesc || PORTAL_CONFIG.calculators.gpa.description;
  const loansTitle = config.loansCalculatorTitle || PORTAL_CONFIG.calculators.loans.title;
  const loansDesc = config.loansCalculatorDesc || PORTAL_CONFIG.calculators.loans.description;

  const gpaCta =
    config.gpaCalculatorCta && config.gpaCalculatorCta.trim() && config.gpaCalculatorCta.trim() !== 'افتح الحاسبة'
      ? config.gpaCalculatorCta.trim()
      : 'احسب معدلك الآن';
  const loansCta =
    config.loansCalculatorCta && config.loansCalculatorCta.trim() && config.loansCalculatorCta.trim() !== 'افتح الحاسبة'
      ? config.loansCalculatorCta.trim()
      : 'احسب نقاطك الآن';

  // البحث المباشر الموحد (للشاشة الكاملة + البحث الفوري في Hero)
  const runSearchMatch = (queryText: string) => {
    const q = queryText.trim().toLowerCase();
    if (!q) {
      return {
        cats: [] as Category[],
        items: [] as Resource[],
        depts: [] as DepartmentConfig[],
        calcs: [] as { id: 'gpa' | 'loans'; title: string; desc: string; url: string }[],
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

    const calcs: { id: 'gpa' | 'loans'; title: string; desc: string; url: string }[] = [];
    if (
      config.showGpaCalculator !== false &&
      (gpaTitle.toLowerCase().includes(q) ||
        gpaDesc.toLowerCase().includes(q) ||
        q.includes('معدل') ||
        q.includes('حاسبة') ||
        q.includes('gpa'))
    ) {
      calcs.push({ id: 'gpa', title: gpaTitle, desc: gpaDesc, url: gpaUrl });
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
      calcs.push({ id: 'loans', title: loansTitle, desc: loansDesc, url: loansUrl });
    }

    return { cats, items, depts, calcs };
  };

  const searchResults = useMemo(
    () => runSearchMatch(searchQuery),
    [searchQuery, activeCategories, activeCategoryIds, resources, configuredDepartments, gpaTitle, gpaDesc, gpaUrl, loansTitle, loansDesc, loansUrl, config.showGpaCalculator, config.showLoansCalculator]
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
        </main>
        <Footer
          config={config}
          onLogoSecretClick={handleLogoSecretClick}
          onTasharukSecretClick={handleTasharukSecretClick}
          onNoticeClick={handleNoticeFiveClick}
        />
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FCFBF7] text-[#1F0A0C]">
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
        onJumpToSection={handleJumpToSection}
      />

      {(showFavouritesView || selectedDepartment || showSpecializationsHub || selectedCategory) && (
        <div key={`arrival-${sectionEntryKey}`} className="section-arrival-bar" aria-hidden="true" />
      )}

      <main className="flex-1 w-full overflow-x-clip">
        {searchQuery.trim() ? (
          /* صفحة نتائج البحث الكاملة */
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#960112]/12">
              <div>
                <p className="text-xs font-bold text-[#5C5253] mb-1">نتائج البحث</p>
                <h2 className="text-xl sm:text-2xl font-black text-[#1F0A0C]">
                  «{searchQuery}»
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-4 rounded-xl border border-[#960112] bg-white hover:bg-[#FFF9EF] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <X strokeWidth={1.75} className="w-4 h-4 text-[#960112]" />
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
                    <h3 className="text-sm font-bold text-[#5C5253]">الحاسبات الأكاديمية</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {searchResults.calcs.map((calc) => (
                        <a
                          key={calc.id}
                          href={calc.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            if (!calc.url) e.preventDefault();
                            db.trackCalculatorUsage(calc.id);
                          }}
                          className="portal-card p-5 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-xl bg-[#960112] text-[#FFA800] flex items-center justify-center shrink-0">
                              <Calculator strokeWidth={1.75} className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <h4 className="text-base font-bold text-[#1F0A0C] truncate">{calc.title}</h4>
                              <p className="text-xs text-[#5C5253] truncate">{calc.desc}</p>
                            </div>
                          </div>
                          <ExternalLink strokeWidth={1.75} className="w-4 h-4 text-[#960112] shrink-0" />
                        </a>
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
                              <span className="w-9 h-9 rounded-xl bg-[#960112] text-[#FFA800] flex items-center justify-center shrink-0">
                                <Compass strokeWidth={1.75} className="w-4 h-4" />
                              </span>
                              <h4 className="text-base font-bold text-[#1F0A0C] group-hover:text-[#960112] transition-colors leading-snug">
                                {formatDeptTitle(dept.name)}
                              </h4>
                            </button>
                            {matchedSubs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#960112]/40">
                                {matchedSubs.map((sub) => (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => handleOpenDepartment(dept, false, sub)}
                                    className="px-2.5 py-1 rounded-lg bg-[#FFF9EF] border border-[#960112]/65 hover:bg-[#960112] hover:text-[#FFF8EE] text-xs font-bold text-[#1F0A0C] transition-colors cursor-pointer"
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
                    <h3 className="text-sm font-bold text-[#5C5253]">الأقسام</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.cats.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleOpenCategory(cat)}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-xl bg-[#960112] text-[#FFA800] flex items-center justify-center shrink-0">
                              {renderCategoryIcon(cat.id, cat.iconName, 'w-4 h-4')}
                            </span>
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
                            <p className="text-xs font-bold text-[#960112] mb-1.5">
                              {getResourceTypeLabel(res.type)}
                            </p>
                            <h4 className="text-sm sm:text-base font-bold text-[#1F0A0C] leading-snug">
                              {res.title}
                            </h4>
                            <p className="text-xs text-[#5C5253] line-clamp-2 mt-1.5 leading-relaxed">
                              {res.description}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#960112] inline-flex items-center gap-1 pt-2">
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
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#960112]/60">
              <div className="inline-block">
                <h2 className="text-2xl font-black text-[#1F0A0C]">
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
                className="min-h-[44px] px-4 rounded-xl border border-[#960112] bg-white hover:bg-[#FFF9EF] text-sm font-bold text-[#1F0A0C] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowRight strokeWidth={1.75} className="w-4 h-4 text-[#960112]" />
                <span>العودة</span>
              </button>
            </div>
            {favourites.length === 0 ? (
              <div className="portal-card p-10 text-center text-sm text-[#5C5253]">
                لم تحفظ أي ملف في المفضلة بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {resources
                  .filter(
                    (r) =>
                      favourites.includes(r.id) &&
                      r.isAvailable !== false &&
                      activeCategoryIds.has(r.categoryId)
                  )
                  .map((res) => (
                    <div key={res.id} className="portal-card p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#960112]">
                            {getResourceTypeLabel(res.type)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(res.id)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#960112] cursor-pointer"
                          >
                            <Heart strokeWidth={1.75} className="w-4 h-4 fill-[#960112]" />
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
            )}
          </section>
        ) : selectedDepartment ? (
          /* واجهة القسم الهندسي المختار */
          <section
            key={`dept-${selectedDepartment.id}-${selectedSubSpec?.id || 'root'}-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
            <DepartmentDetailView
              config={config}
              department={selectedDepartment}
              selectedSub={selectedSubSpec}
              onSelectSub={(sub) => {
                if (sub) {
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
            />
          </section>
        ) : showSpecializationsHub ? (
          /* واجهة تخصصات كلية الهندسة */
          <section
            key={`hub-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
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
            />
          </section>
        ) : selectedCategory ? (
          /* واجهة القسم المختار */
          <section
            key={`cat-${selectedCategory.id}-${sectionEntryKey}`}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 section-enter-view"
          >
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
          </section>
        ) : (
          /* ======================== الصفحة الرئيسية 60-30-10 ======================== */
          <>
            {/* 1) قسم البداية (Hero) بالتدرج الخمري والشبكة الهندسية والأشكال الهادئة */}
            <section className="relative w-full overflow-hidden bg-[linear-gradient(135deg,#74000D_0%,#960112_55%,#68000B_100%)] text-[#FFF9EF] border-b border-[#5A0009]">
              <HeroMarqueeBg />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(900px,95vw)] h-[320px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,168,0,0.14)_0%,rgba(255,249,239,0.05)_44%,transparent_72%)]"
              />

              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-13">
                <div className="max-w-3xl mx-auto text-center space-y-3.5 animate-fadeIn">
                  <h1 className="text-[clamp(1.22rem,4.9vw,2.7rem)] font-black text-white leading-[1.3] whitespace-nowrap">
                    <span>{config.heroTitleBefore ?? PORTAL_CONFIG.hero.titleBefore}</span>{' '}
                    <span className="text-[#FFA800]">
                      {config.heroTitleHighlight ?? PORTAL_CONFIG.hero.titleHighlight}
                    </span>
                  </h1>

                  <p className="text-xs sm:text-[15px] font-medium text-[#FFF9EF]/90 leading-[1.85] max-w-3xl mx-auto">
                    {config.heroSubtitle ?? config.introText ?? PORTAL_CONFIG.hero.subtitle}
                  </p>
                </div>

                {/* صف الإحصائيات الاختياري في حال تفعيله من لوحة التحكم */}
                {showHeroStats && (
                  <div className="mt-9 pt-6 border-t border-[#5A0009]/80 grid grid-cols-3 gap-4 sm:gap-10 max-w-xl mx-auto text-center">
                    {heroStats.map((stat, idx) => (
                      <div
                        key={stat.id}
                        className={idx > 0 ? 'border-r border-[#5A0009]/80 pr-4 sm:pr-8' : ''}
                      >
                        <div className="text-2xl sm:text-3xl font-black text-[#FFA800] leading-none">
                          <CountUp target={stat.value} suffix={stat.suffix} />
                        </div>
                        <div className="mt-2 text-xs sm:text-sm font-bold text-[#FFF9EF]/85">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 2) الدائرة الهندسية / البوصلة التفاعلية للتخصصات الثمانية */}
            {showDepartments && (
              <DepartmentsIndex
                config={config}
                departments={configuredDepartments}
                onSelectDepartment={(dept) => handleOpenDepartment(dept, false)}
                onOpenHub={() => handleOpenSpecializationsHub('enter')}
              />
            )}

            {/* 3) الحاسبات الأكاديمية (Spotlight Cards) */}
            {(config.showGpaCalculator !== false || config.showLoansCalculator !== false) && (
              <section id="calculators" className="w-full bg-[#FCFBF7] py-6 sm:py-10 scroll-mt-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
                  <div className="space-y-2">
                    <h2 className="section-heading-underline text-xl sm:text-2xl font-black text-[#1F0A0C]">
                      {config.calculatorsSectionTitle || PORTAL_CONFIG.calculators.sectionTitle}
                    </h2>
                    {(config.calculatorsSectionSubtitle ?? PORTAL_CONFIG.calculators.sectionSubtitle) && (
                      <p className="text-xs sm:text-sm text-[#5C5253]">
                        {config.calculatorsSectionSubtitle ?? PORTAL_CONFIG.calculators.sectionSubtitle}
                      </p>
                    )}
                  </div>

                  <div
                    className={`grid gap-5 items-stretch ${
                      config.showGpaCalculator !== false && config.showLoansCalculator !== false
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1 max-w-2xl'
                    }`}
                  >
                    {/* Spotlight 1: حاسبة المعدل الجامعي */}
                    {config.showGpaCalculator !== false && (
                      <Reveal delayMs={40} className="h-full">
                        <a
                          href={gpaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            db.trackCalculatorUsage('gpa');
                            if (typeof navigator !== 'undefined' && !navigator.onLine) {
                              e.preventDefault();
                              setShowOfflineGpa(true);
                            }
                          }}
                          className="calc-banner relative overflow-hidden w-full h-full min-h-[146px] bg-[linear-gradient(135deg,#74000D_0%,#960112_62%,#68000B_100%)] text-[#FFF9EF] border border-[#5A0009] p-5 sm:p-6 flex flex-col justify-center group"
                        >
                          {/* نقاط ذهبية متباعدة وخفيفة في الخلفية */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 calc-golden-dots opacity-65"
                          />
                          {/* حركة أشكال هندسية بسيطة وهادئة */}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 180 180"
                            className="pointer-events-none absolute -bottom-10 -left-10 w-44 h-44 geo-drift-slow"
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

                          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="min-w-0 space-y-2.5 flex-1">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FFF9EF]/12 border border-[#5A0009] text-[#FFA800] flex items-center justify-center shrink-0">
                                  <Calculator strokeWidth={1.75} className="w-5 h-5 sm:w-6 sm:h-6" />
                                </span>
                                <h3 className="text-base sm:text-xl font-black text-white leading-snug">
                                  {gpaTitle}
                                </h3>
                              </div>

                              <p className="text-xs sm:text-sm text-[#FFF9EF]/85 leading-relaxed">
                                {gpaDesc}
                              </p>
                            </div>

                            <span className="self-end sm:self-center shrink-0 min-h-[42px] px-4 rounded-xl bg-[#FFF9EF] group-hover:bg-[#FFA800] text-[#74000D] group-hover:text-[#1F0A0C] text-xs sm:text-[13px] font-black inline-flex items-center gap-1.5 whitespace-nowrap transition-colors">
                              <span>{gpaCta}</span>
                              <ArrowLeft strokeWidth={1.75} className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
                            </span>
                          </div>
                        </a>
                      </Reveal>
                    )}

                    {/* Spotlight 2: حاسبة نقاط القروض والمنح */}
                    {config.showLoansCalculator !== false && (
                      <Reveal delayMs={90} className="h-full">
                        <a
                          href={loansUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            db.trackCalculatorUsage('loans');
                          }}
                          className="calc-banner relative overflow-hidden w-full h-full min-h-[146px] bg-[linear-gradient(135deg,#74000D_0%,#960112_62%,#68000B_100%)] text-[#FFF9EF] border border-[#5A0009] p-5 sm:p-6 flex flex-col justify-center group"
                        >
                          {/* نقاط ذهبية متباعدة وخفيفة في الخلفية */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 calc-golden-dots opacity-65"
                          />
                          {/* حركة أشكال هندسية بسيطة وهادئة */}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 180 180"
                            className="pointer-events-none absolute -bottom-10 -left-10 w-44 h-44 geo-drift-reverse"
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

                          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="min-w-0 space-y-2.5 flex-1">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FFF9EF]/12 border border-[#5A0009] text-[#FFA800] flex items-center justify-center shrink-0">
                                  <Award strokeWidth={1.75} className="w-5 h-5 sm:w-6 sm:h-6" />
                                </span>
                                <h3 className="text-base sm:text-xl font-black text-white leading-snug">
                                  {loansTitle}
                                </h3>
                              </div>

                              <p className="text-xs sm:text-sm text-[#FFF9EF]/85 leading-relaxed">
                                {loansDesc}
                              </p>
                            </div>

                            <span className="self-end sm:self-center shrink-0 min-h-[42px] px-4 rounded-xl bg-[#FFF9EF] group-hover:bg-[#FFA800] text-[#74000D] group-hover:text-[#1F0A0C] text-xs sm:text-[13px] font-black inline-flex items-center gap-1.5 whitespace-nowrap transition-colors">
                              <span>{loansCta}</span>
                              <ArrowLeft strokeWidth={1.75} className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
                            </span>
                          </div>
                        </a>
                      </Reveal>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 5) شبكة الأقسام والمصادر المتجاوبة */}
            {config.showSidebar !== false && (
              <section id="sections" className="w-full bg-[#FCFBF7] py-8 sm:py-12 scroll-mt-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
                  <div className="space-y-2">
                    <h2 className="section-heading-underline text-xl sm:text-2xl font-black text-[#1F0A0C]">
                      {config.sectionsTitle || PORTAL_CONFIG.sectionsTitle}
                    </h2>
                    {(config.sectionsSubtitle ?? 'اختر القسم الذي تحتاجه للوصول إلى الخطط والأدلة والملفات الأكاديمية المعتمدة.') && (
                      <p className="text-xs sm:text-sm text-[#5C5253]">
                        {config.sectionsSubtitle ?? 'اختر القسم الذي تحتاجه للوصول إلى الخطط والأدلة والملفات الأكاديمية المعتمدة.'}
                      </p>
                    )}
                  </div>

                  {activeCategories.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
                      {activeCategories.map((cat, idx) => {
                        const isSpecsCat =
                          cat.id === 'specializations' || cat.name.includes('التخصصات') || cat.name.includes('الأقسام الهندسية');
                        const isCalCat =
                          isCalendarCategory(cat) && config.showAcademicCalendar !== false;
                        const activeEventsCount = (
                          Array.isArray(config.academicEvents)
                            ? config.academicEvents
                            : ACADEMIC_EVENTS
                        ).filter((ev) => ev && ev.isActive !== false).length;

                        const soonLabel = (config.sectionSoonLabel || 'قريباً').trim() || 'قريباً';
                        const browseLabel = (config.sectionBrowseLabel || 'تصفح القسم').trim() || 'تصفح القسم';

                        const count = isSpecsCat
                          ? configuredDepartments.filter((d) => d.isActive !== false).length
                          : isCalCat
                          ? activeEventsCount
                          : resources.filter(
                              (r) => r.categoryId === cat.id && r.isAvailable !== false
                            ).length;

                        const countLabel = isSpecsCat
                          ? `${count} أقسام هندسية`
                          : isCalCat
                          ? count === 0
                            ? soonLabel
                            : `${count} ${count === 1 ? 'موعد' : 'مواعيد'}`
                          : count === 0
                          ? soonLabel
                          : `${count} ${count === 1 ? 'ملف' : 'ملفات'}`;

                        return (
                          <Reveal key={cat.id} delayMs={(idx % 4) * 35} className="h-full">
                            <button
                              type="button"
                              onClick={() => handleOpenCategory(cat)}
                              className="portal-card w-full h-full min-h-[158px] p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-xl bg-[#960112] text-[#FFA800] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                                    {renderCategoryIcon(cat.id, cat.iconName, 'w-5 h-5')}
                                  </div>
                                  <h3 className="text-[15px] sm:text-base font-black text-[#1F0A0C] group-hover:text-[#960112] transition-colors leading-snug line-clamp-2">
                                    {cat.name}
                                  </h3>
                                </div>

                                {cat.description && (
                                  <p className="text-xs sm:text-[13px] text-[#5C5253] line-clamp-2 leading-relaxed">
                                    {cat.description}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center justify-between text-xs pt-3 border-t border-[#960112]/45">
                                <span
                                  className={
                                    count === 0 && !isSpecsCat
                                      ? 'font-bold text-[#960112]/80'
                                      : 'font-bold text-[#5C5253]'
                                  }
                                >
                                  {countLabel}
                                </span>
                                <span className="inline-flex items-center gap-1 font-bold text-[#960112]">
                                  <span>{browseLabel}</span>
                                  <ArrowLeft
                                    strokeWidth={1.75}
                                    className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1"
                                  />
                                </span>
                              </div>
                            </button>
                          </Reveal>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="portal-card p-6 text-center text-sm font-bold text-[#5C5253]">
                      لا توجد أقسام مفعّلة حالياً. يمكن تفعيلها أو إضافتها من لوحة التحكم.
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 6) الروابط الرسمية */}
            {showOfficialLinks && displayedSocialLinks.length > 0 && (
              <section id="official-links" className="w-full bg-[#FCFBF7] pt-4 pb-12 sm:pt-6 sm:pb-14 scroll-mt-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
                  <div className="space-y-2">
                    <h2 className="section-heading-underline text-xl sm:text-2xl font-black text-[#1F0A0C]">
                      {config.socialSectionTitle || PORTAL_CONFIG.officialLinksTitle}
                    </h2>
                    {(config.socialSectionSubtitle ?? 'القنوات والمجموعات الرسمية للجنة كلية الهندسة لمتابعة كل جديد.') && (
                      <p className="text-xs sm:text-sm text-[#5C5253]">
                        {config.socialSectionSubtitle ?? 'القنوات والمجموعات الرسمية للجنة كلية الهندسة لمتابعة كل جديد.'}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
                    {displayedSocialLinks.map((soc, idx) => (
                      <Reveal key={soc.id} delayMs={idx * 45} className="h-full">
                        <a
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackSocialClick(soc.id, soc.title)}
                          className="portal-card h-full min-h-[76px] sm:min-h-[84px] p-4 sm:px-5 flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#960112] text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {renderPlatformBrandIcon(soc.icon, soc.title)}
                            </span>
                            <span className="text-[13.5px] sm:text-[15px] font-extrabold text-[#1F0A0C] group-hover:text-[#960112] transition-colors truncate">
                              {soc.title}
                            </span>
                          </div>

                          <ArrowLeft
                            strokeWidth={1.75}
                            className="w-4 h-4 sm:w-5 sm:h-5 text-[#960112] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
                          />
                        </a>
                      </Reveal>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* الفوتر العنابي المرتب بالشعارين + شريط التنويه في أسفل الذيل */}
      <Footer
        config={config}
        onLogoSecretClick={handleLogoSecretClick}
        onTasharukSecretClick={handleTasharukSecretClick}
        onNoticeClick={handleNoticeFiveClick}
      />

      {/* الدليل الجانبي على اليسار */}
      {config.showMenuDrawer !== false && (
        <SiteMenuDrawer
          isOpen={showMenuDrawer}
          onClose={() => setShowMenuDrawer(false)}
          config={config}
          departments={configuredDepartments}
          categories={activeCategories}
          resources={resources}
          socialLinks={socialLinks}
          favourites={favourites}
          gpaUrl={gpaUrl}
          loansUrl={loansUrl}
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
          onClose={() => setShowAdminLoginModal(false)}
          onLoginSuccess={(role, username) => {
            setShowAdminLoginModal(false);
            setAdminAuth({ role, username });
          }}
        />
      )}

      {/* بوابة دخول الأدمن المخفي */}
      {showMasterLoginModal && (
        <MasterLoginModal
          onClose={() => setShowMasterLoginModal(false)}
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
            className={`w-full h-full bg-[linear-gradient(135deg,#74000D_0%,#960112_50%,#74000D_100%)] border-x-[4px] border-[#520008] flex items-center justify-center px-6 shadow-[0_0_60px_rgba(116,0,13,0.72)] ${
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

      {/* إشعار تثبيت التطبيق (PWA) + شريط العمل بدون إنترنت */}
      <PWAInstallBanner onOpenOfflineGpa={() => setShowOfflineGpa(true)} />

      {/* حاسبة المعدل المدمجة للعمل بدون إنترنت */}
      <OfflineGpaModal isOpen={showOfflineGpa} onClose={() => setShowOfflineGpa(false)} />
    </div>
  );
}
