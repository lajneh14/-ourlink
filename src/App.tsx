import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from './services/db';
import { Category, DepartmentConfig, Resource, SiteConfig, SocialLink, SubSpecializationConfig } from './types';
import { PORTAL_CONFIG } from './data/portalConfig';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Reveal } from './components/Reveal';
import { CountUp } from './components/CountUp';
import { HeroMarqueeBg } from './components/HeroMarqueeBg';
import { DepartmentsIndex } from './components/DepartmentsIndex';
import { SpecializationsHubView, DepartmentDetailView } from './components/DepartmentViews';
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
  Layers,
  Heart,
  Users,
  MessageCircle,
  X,
} from 'lucide-react';

/**
 * أيقونات المنصات الحقيقية لشبكة الروابط الرسمية (2×2)
 */
const renderPlatformBrandIcon = (iconName: string, title = '') => {
  const key = `${iconName} ${title}`.toLowerCase();
  if (key.includes('instagram') || key.includes('انست')) {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes('facebook') || key.includes('فيسب')) {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.5-1.5h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
      </svg>
    );
  }
  if (key.includes('users') || key.includes('مستجد')) {
    return <Users strokeWidth={1.8} className="w-6 h-6" />;
  }
  if (key.includes('message') || key.includes('عامة') || key.includes('مجموعة')) {
    return <MessageCircle strokeWidth={1.8} className="w-6 h-6" />;
  }
  return renderSocialIcon(iconName, 'w-6 h-6', 1.8);
};

/**
 * أيقونة موحدة وثابتة لجميع خانات الأقسام
 */
const renderCategoryIcon = (_iconName: string, className = 'w-5 h-5') => {
  return <Layers className={className} strokeWidth={1.8} aria-hidden="true" />;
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

  // ضغطتان على شعار اللجنة + ضغطتان على شعار نشارك لفتح بوابة الإدارة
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
      config.deptHubTitle || 'تخصصات كلية الهندسة'
    );
  };

  const handleOpenDepartment = (dept: DepartmentConfig, fromHub = false) => {
    runCurtainTransition(
      'enter',
      () => {
        setSelectedCategory(null);
        setShowSpecializationsHub(false);
        setShowFavouritesView(false);
        setSearchQuery('');
        setSelectedDepartment(dept);
        setSelectedSubSpec(null);
        setDeptFromHub(fromHub);
      },
      dept.name
    );
  };

  const handleOpenCategory = (cat: Category) => {
    db.trackCategoryVisit(cat.id);
    if (cat.id === 'specializations' || cat.name.includes('التخصصات')) {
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

  // البحث المباشر في الأقسام والملفات
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { cats: [] as Category[], items: [] as Resource[] };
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
    return { cats, items };
  }, [searchQuery, activeCategories, activeCategoryIds, resources]);

  // الروابط الرسمية (تخضع لتحكم الأدمن بالكامل بدون حد 4 روابط)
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

  const gpaUrl = sanitizeExternalUrl(
    (config.gpaCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.gpa.defaultUrl
  );
  const loansUrl = sanitizeExternalUrl(
    (config.loansCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.loans.defaultUrl
  );
  const gpaCta =
    config.gpaCalculatorCta && config.gpaCalculatorCta.trim() && config.gpaCalculatorCta.trim() !== 'افتح الحاسبة'
      ? config.gpaCalculatorCta.trim()
      : 'دخول';
  const loansCta =
    config.loansCalculatorCta && config.loansCalculatorCta.trim() && config.loansCalculatorCta.trim() !== 'افتح الحاسبة'
      ? config.loansCalculatorCta.trim()
      : 'دخول';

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
  const configuredDepartments = config.departments || PORTAL_CONFIG.departments;

  // واجهة لوحة تحكم الأدمن
  if (adminAuth) {
    return (
      <div className="min-h-screen bg-[#FFF8EE] text-[#6B0010] flex flex-col">
        <Header
          config={config}
          searchQuery=""
          onSearchChange={() => {}}
          onLogoSecretClick={handleLogoSecretClick}
          onNoticeTripleClick={handleNoticeFiveClick}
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
        />
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FFF8EE] text-[#6B0010]">
      {/* الهيدر العنابي #8F0012 + شريط التنويه الرفيع */}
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
        onNoticeTripleClick={handleNoticeFiveClick}
        onBrandReset={handleBrandReset}
        onOpenMenu={() => setShowMenuDrawer(true)}
      />

      {(showFavouritesView || selectedDepartment || showSpecializationsHub || selectedCategory) && (
        <div key={`arrival-${sectionEntryKey}`} className="section-arrival-bar" aria-hidden="true" />
      )}

      <main className="flex-1 w-full overflow-x-clip">
        {searchQuery.trim() ? (
          /* نتائج البحث المباشر */
          <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#6B0010]/15">
              <div>
                <p className="text-xs font-medium text-[#6B0010]/75 mb-1">نتائج البحث</p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#6B0010]">
                  «{searchQuery}»
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#6B0010]/20 bg-[#FFF8EE] hover:bg-[#6B0010]/8 text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <X strokeWidth={1.6} className="w-4 h-4" />
                <span>مسح</span>
              </button>
            </div>

            {searchResults.cats.length === 0 && searchResults.items.length === 0 ? (
              <div className="portal-card p-10 text-center">
                <p className="text-base font-bold text-[#6B0010]">لا توجد نتائج مطابقة لهذا البحث.</p>
                <p className="text-sm text-[#6B0010]/75 mt-1.5">جرِّب كلمة بحث أخرى أو تصفَّح الأقسام.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {searchResults.cats.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#6B0010]/75">الأقسام</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.cats.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            handleOpenCategory(cat);
                          }}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-[9px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
                              {renderCategoryIcon(cat.iconName, 'w-4 h-4')}
                            </span>
                            <h4 className="text-base font-bold text-[#6B0010] leading-snug">{cat.name}</h4>
                          </div>
                          <p className="text-xs text-[#6B0010]/75 line-clamp-2 leading-relaxed">
                            {cat.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.items.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#6B0010]/75">الملفات والمصادر</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {searchResults.items.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => {
                            db.trackDownload(res.id, res.title);
                            setSelectedResource(res);
                          }}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <p className="text-xs text-[#6B0010]/75 mb-1.5">
                              {getResourceTypeLabel(res.type)}
                            </p>
                            <h4 className="text-sm sm:text-base font-bold text-[#6B0010] leading-snug">
                              {res.title}
                            </h4>
                            <p className="text-xs text-[#6B0010]/75 line-clamp-2 mt-1.5 leading-relaxed">
                              {res.description}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#8F0012] inline-flex items-center gap-1 pt-2">
                            <span>عرض التفاصيل</span>
                            <ArrowLeft strokeWidth={1.6} className="w-3.5 h-3.5" />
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
            className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 space-y-6 section-enter-view"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#6B0010]/15">
              <div className="inline-block">
                <h2 className="text-2xl font-extrabold text-[#6B0010]">
                  {config.menuFavouritesLabel || 'المفضلة'}
                </h2>
                <div className="w-full h-[3px] bg-[#E8A800] mt-1.5 section-underline-grow" aria-hidden="true" />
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
                className="min-h-[44px] px-4 rounded-[10px] border border-[#6B0010]/20 bg-[#FFF8EE] hover:bg-[#6B0010]/8 text-sm font-bold text-[#6B0010] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ArrowRight strokeWidth={1.6} className="w-4 h-4" />
                <span>العودة</span>
              </button>
            </div>
            {favourites.length === 0 ? (
              <div className="portal-card p-10 text-center text-sm text-[#6B0010]/75">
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
                          <span className="text-xs text-[#6B0010]/75">
                            {getResourceTypeLabel(res.type)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleFavourite(res.id)}
                            aria-label="إزالة من المفضلة"
                            className="min-w-[44px] min-h-[44px] -m-2 flex items-center justify-center text-[#8F0012] cursor-pointer"
                          >
                            <Heart strokeWidth={1.6} className="w-4 h-4 fill-[#8F0012]" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-[#6B0010]">{res.title}</h3>
                        <p className="text-xs text-[#6B0010]/75 mt-1.5 line-clamp-2 leading-relaxed">
                          {res.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedResource(res)}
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
          /* واجهة القسم الهندسي المختار (التخصصات التابعة له أو التعريف بالتخصص) */
          <section
            key={`dept-${selectedDepartment.id}-${selectedSubSpec?.id || 'root'}-${sectionEntryKey}`}
            className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-10 section-enter-view"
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
                    selectedDepartment.name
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
          /* واجهة تخصصات كلية الهندسة (الأقسام الثمانية) */
          <section
            key={`hub-${sectionEntryKey}`}
            className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-10 section-enter-view"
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
              onSelectResource={(res) => setSelectedResource(res)}
            />
          </section>
        ) : selectedCategory ? (
          /* واجهة القسم المختار */
          <section
            key={`cat-${selectedCategory.id}-${sectionEntryKey}`}
            className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-10 section-enter-view"
          >
            <CategoryDetailView
              category={selectedCategory}
              resources={resources}
              onBack={() =>
                runCurtainTransition(
                  'exit',
                  () => setSelectedCategory(null),
                  config.siteTitle || PORTAL_CONFIG.siteTitle
                )
              }
              onSelectResource={(res) => setSelectedResource(res)}
              favourites={favourites}
              onToggleFavourite={handleToggleFavourite}
            />
          </section>
        ) : (
          /* ======================== الصفحة الرئيسية ======================== */
          <>
            {/* 1) Hero كتلة عنابية #8F0012 + شبكة مربعات خمرية داكنة متحركة (بدون مستطيل خلف "مكان واحد") */}
            <section className="relative w-full overflow-hidden bg-[#8F0012] text-[#FFF8EE]">
              <HeroMarqueeBg />

              <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12 pt-7 pb-6 sm:pt-9 sm:pb-8">
                <div className="max-w-3xl space-y-2.5 sm:space-y-3 animate-fadeIn">
                  <h1 className="text-[clamp(1.45rem,2.85vw,2.15rem)] font-black text-[#FFF8EE] leading-[1.35] text-balance">
                    {config.heroTitleBefore ?? PORTAL_CONFIG.hero.titleBefore}{' '}
                    <span className="text-[#E8A800]">
                      {config.heroTitleHighlight ?? PORTAL_CONFIG.hero.titleHighlight}
                    </span>
                  </h1>

                  <p className="text-[15px] sm:text-[18px] text-[#FFF8EE]/90 max-w-2xl leading-relaxed">
                    {config.heroSubtitle || config.introText || PORTAL_CONFIG.hero.subtitle}
                  </p>
                </div>

                {/* صف الإحصائيات قابل للإظهار/الإخفاء والتعديل من لوحة التحكم */}
                {showHeroStats && (
                  <div className="mt-8 pt-5 border-t border-[#FFF8EE]/20 grid grid-cols-3 gap-4 sm:gap-10 max-w-xl">
                    {heroStats.map((stat, idx) => (
                      <div
                        key={stat.id}
                        className={idx > 0 ? 'border-r border-[#FFF8EE]/20 pr-4 sm:pr-8' : ''}
                      >
                        <div className="text-2xl sm:text-4xl font-black text-[#E8A800] leading-none">
                          <CountUp target={stat.value} suffix={stat.suffix} />
                        </div>
                        <div className="mt-2 text-xs sm:text-sm font-bold text-[#FFF8EE]/85">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 2) شريط التخصصات المصغّر (LTR): الضغط على أي قسم يفتح صفحته مباشرة */}
            {showDepartments && (
              <DepartmentsIndex
                departments={configuredDepartments}
                onSelectDepartment={(dept) => handleOpenDepartment(dept, false)}
              />
            )}

            {/* 4) الحاسبتان — بدون أيقونات، كلمة "دخول" فقط، وأبعاد متطابقة تماماً */}
            {(config.showGpaCalculator !== false || config.showLoansCalculator !== false) && (
              <section id="calculators" className="w-full bg-[#FFF8EE] pt-7 pb-6 sm:pt-9 sm:pb-7 scroll-mt-24">
                <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-4 sm:space-y-5">
                  <div className="space-y-1.5">
                    <div className="inline-block">
                      <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                        {config.calculatorsSectionTitle || PORTAL_CONFIG.calculators.sectionTitle}
                      </h2>
                      <div className="w-full h-[3px] bg-[#E8A800] mt-1.5" aria-hidden="true" />
                    </div>
                    {(config.calculatorsSectionSubtitle ?? PORTAL_CONFIG.calculators.sectionSubtitle) && (
                      <p className="text-xs sm:text-sm text-[#6B0010]/80 pt-0.5">
                        {config.calculatorsSectionSubtitle ?? PORTAL_CONFIG.calculators.sectionSubtitle}
                      </p>
                    )}
                  </div>

                  <div
                    className={`grid gap-4 sm:gap-5 items-stretch ${
                      config.showGpaCalculator !== false && config.showLoansCalculator !== false
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1 max-w-xl'
                    }`}
                  >
                    {/* البطاقة الأولى: حاسبة المعدل الجامعي (#8F0012) */}
                    {config.showGpaCalculator !== false && (
                      <Reveal delayMs={40} className="h-full">
                        <a
                          href={gpaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackCalculatorUsage('gpa')}
                          className="calc-banner w-full h-full min-h-[88px] sm:min-h-[96px] bg-[#8F0012] text-[#FFF8EE] px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 group"
                        >
                          <div className="flex-1 flex flex-col justify-center gap-1 min-w-0">
                            <h3 className="text-[14.5px] sm:text-[18px] font-black text-[#FFF8EE] leading-snug whitespace-nowrap truncate">
                              {config.gpaCalculatorTitle || PORTAL_CONFIG.calculators.gpa.title}
                            </h3>
                            <p className="text-[11.5px] sm:text-[13px] text-[#FFF8EE]/88 leading-normal line-clamp-1">
                              {config.gpaCalculatorDesc || PORTAL_CONFIG.calculators.gpa.description}
                            </p>
                          </div>

                          <span className="shrink-0 min-h-[40px] sm:min-h-[42px] min-w-[74px] sm:min-w-[88px] px-4 sm:px-5 rounded-[10px] bg-[#FFF8EE] text-[#8F0012] text-xs sm:text-sm font-black inline-flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.03]">
                            {gpaCta}
                          </span>
                        </a>
                      </Reveal>
                    )}

                    {/* البطاقة الثانية: حاسبة نقاط القروض والمنح (#6B0010) */}
                    {config.showLoansCalculator !== false && (
                      <Reveal delayMs={90} className="h-full">
                        <a
                          href={loansUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackCalculatorUsage('loans')}
                          className="calc-banner w-full h-full min-h-[88px] sm:min-h-[96px] bg-[#6B0010] text-[#FFF8EE] px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 group"
                        >
                          <div className="flex-1 flex flex-col justify-center gap-1 min-w-0">
                            <h3 className="text-[14.5px] sm:text-[18px] font-black text-[#FFF8EE] leading-snug whitespace-nowrap truncate">
                              {config.loansCalculatorTitle || PORTAL_CONFIG.calculators.loans.title}
                            </h3>
                            <p className="text-[11.5px] sm:text-[13px] text-[#FFF8EE]/88 leading-normal line-clamp-1">
                              {config.loansCalculatorDesc || PORTAL_CONFIG.calculators.loans.description}
                            </p>
                          </div>

                          <span className="shrink-0 min-h-[40px] sm:min-h-[42px] min-w-[74px] sm:min-w-[88px] px-4 sm:px-5 rounded-[10px] bg-[#FFF8EE] text-[#6B0010] text-xs sm:text-sm font-black inline-flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.03]">
                            {loansCta}
                          </span>
                        </a>
                      </Reveal>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 5) خانة الأقسام والمصادر — ظاهرة دائماً ما لم يُخفِها الأدمن من لوحة التحكم */}
            {config.showSidebar !== false && (
              <section id="sections" className="w-full bg-[#FFF8EE] py-6 sm:py-8 scroll-mt-24">
                <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-4 sm:space-y-5">
                  <div>
                    <div className="inline-block">
                      <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                        {config.sectionsTitle || PORTAL_CONFIG.sectionsTitle}
                      </h2>
                      <div className="w-full h-[3px] bg-[#E8A800] mt-1.5" aria-hidden="true" />
                    </div>
                  </div>

                  {activeCategories.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
                      {activeCategories.map((cat, idx) => {
                        const isSpecsCat = cat.id === 'specializations' || cat.name.includes('التخصصات');
                        const count = isSpecsCat
                          ? configuredDepartments.filter((d) => d.isActive !== false).length
                          : resources.filter(
                              (r) => r.categoryId === cat.id && r.isAvailable !== false
                            ).length;

                        return (
                          <Reveal key={cat.id} delayMs={(idx % 4) * 35} className="h-full">
                            <button
                              type="button"
                              onClick={() => handleOpenCategory(cat)}
                              className="portal-card w-full h-full min-h-[144px] sm:min-h-[154px] p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-[10px] bg-[#8F0012] text-[#E8A800] flex items-center justify-center shrink-0">
                                    {renderCategoryIcon(cat.iconName, 'w-5 h-5')}
                                  </div>
                                  <h3 className="text-base font-extrabold text-[#6B0010] group-hover:text-[#8F0012] transition-colors leading-snug">
                                    {cat.name}
                                  </h3>
                                </div>
                                <p className="text-xs sm:text-[13px] text-[#6B0010]/75 line-clamp-2 leading-relaxed">
                                  {cat.description}
                                </p>
                              </div>

                              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#8F0012] text-[#6B0010]/75">
                                <span>
                                  {isSpecsCat
                                    ? `${count} أقسام هندسية`
                                    : `${count} ${count === 1 ? 'ملف' : 'ملفات'}`}
                                </span>
                                <ArrowLeft
                                  strokeWidth={1.7}
                                  className="w-4 h-4 text-[#8F0012] transition-transform duration-150 group-hover:-translate-x-1"
                                />
                              </div>
                            </button>
                          </Reveal>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="portal-card p-6 text-center text-sm font-bold text-[#6B0010]/75">
                      لا توجد أقسام مفعّلة حالياً. يمكن تفعيلها أو إضافتها من لوحة التحكم.
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 6) الروابط الرسمية — خط أصغر قليلاً على الجوال */}
            {showOfficialLinks && displayedSocialLinks.length > 0 && (
              <section id="official-links" className="w-full bg-[#FFF8EE] pt-6 pb-10 sm:pt-8 sm:pb-12 scroll-mt-24">
                <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-4 sm:space-y-5">
                  <div>
                    <div className="inline-block">
                      <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                        {config.socialSectionTitle || PORTAL_CONFIG.officialLinksTitle}
                      </h2>
                      <div className="w-full h-[3px] bg-[#E8A800] mt-1.5" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
                    {displayedSocialLinks.map((soc, idx) => (
                      <Reveal key={soc.id} delayMs={idx * 45} className="h-full">
                        <a
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackSocialClick(soc.id, soc.title)}
                          className="portal-card h-full min-h-[72px] sm:min-h-[80px] p-4 sm:px-5 flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-[11px] bg-[#8F0012] text-[#FFF8EE] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {renderPlatformBrandIcon(soc.icon, soc.title)}
                            </span>
                            <span className="text-[13.5px] sm:text-base font-extrabold text-[#6B0010] group-hover:text-[#8F0012] transition-colors truncate">
                              {soc.title}
                            </span>
                          </div>

                          <ArrowLeft
                            strokeWidth={1.8}
                            className="w-4 h-4 sm:w-5 sm:h-5 text-[#8F0012] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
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

      {/* الفوتر العنابي المرتب بالشعارين (ملاصق لآخر قسم بلا فراغ كبير) */}
      <Footer
        config={config}
        onLogoSecretClick={handleLogoSecretClick}
        onTasharukSecretClick={handleTasharukSecretClick}
      />

      {/* الدليل الجانبي على اليسار (يُفتح عبر زر الثلاث شحطات) */}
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
          onSelectResource={(res) => {
            db.trackDownload(res.id, res.title);
            setSelectedResource(res);
          }}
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
      {/* الشاشة الخمرية المنسحبة عند الدخول أو الخروج من الأقسام وفروعها (شعار أبيض مفرغ بدون أي كتابة) */}
      {curtain && (
        <div
          key={curtain.key}
          aria-hidden="true"
          className="fixed inset-0 z-[90] pointer-events-none overflow-hidden"
        >
          <div
            className={`w-full h-full bg-[linear-gradient(135deg,#6B0010_0%,#8F0012_50%,#6B0010_100%)] border-x-[4px] border-[#E8A800] flex items-center justify-center px-6 shadow-[0_0_60px_rgba(107,0,16,0.7)] ${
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
    </div>
  );
}
