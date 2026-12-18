import React, { useState, useEffect, useMemo } from 'react';
import { db } from './services/db';
import { Category, Resource, SiteConfig, SocialLink } from './types';
import { PORTAL_CONFIG } from './data/portalConfig';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Reveal } from './components/Reveal';
import { CountUp } from './components/CountUp';
import { HeroMarqueeBg } from './components/HeroMarqueeBg';
import { DepartmentsIndex } from './components/DepartmentsIndex';
import { GpaBannerVisual, LoansBannerVisual } from './components/CalculatorVisuals';
import { CategoryDetailView } from './components/CategoryDetailView';
import { ResourceModal, getResourceTypeLabel } from './components/ResourceModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { renderSocialIcon } from './utils/socialIcons';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Folder,
  Calendar,
  Briefcase,
  GraduationCap,
  Cpu,
  TrendingUp,
  FileText,
  Bell,
  Share2,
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
 * أيقونات خطية بسيطة موحدة السماكة للأقسام
 */
const renderCategoryIcon = (iconName: string, className = 'w-5 h-5') => {
  const props = { className, strokeWidth: 1.6 };
  const key = (iconName || '').toLowerCase();
  if (key.includes('book') || key.includes('plan')) return <BookOpen {...props} />;
  if (key.includes('compass') || key.includes('map') || key.includes('guide')) return <Compass {...props} />;
  if (key.includes('folder') || key.includes('drive')) return <Folder {...props} />;
  if (key.includes('calendar')) return <Calendar {...props} />;
  if (key.includes('briefcase') || key.includes('work')) return <Briefcase {...props} />;
  if (key.includes('graduation') || key.includes('smile') || key.includes('fresh')) return <GraduationCap {...props} />;
  if (key.includes('cpu')) return <Cpu {...props} />;
  if (key.includes('trend')) return <TrendingUp {...props} />;
  if (key.includes('file')) return <FileText {...props} />;
  if (key.includes('bell')) return <Bell {...props} />;
  if (key.includes('share')) return <Share2 {...props} />;
  return <Layers {...props} />;
};

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [resources, setResources] = useState<Resource[]>(db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());

  // حالات التنقل والبحث والمفضلة
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFavouritesView, setShowFavouritesView] = useState<boolean>(false);
  const [favourites, setFavourites] = useState<string[]>(db.getFavourites());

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

  const handleBrandReset = () => {
    setSelectedCategory(null);
    setShowFavouritesView(false);
    setSearchQuery('');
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
        url: l.url,
        icon: l.icon,
      }));
    }
    return active.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      icon: s.icon,
    }));
  }, [socialLinks]);

  const gpaUrl = (config.gpaCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.gpa.defaultUrl;
  const loansUrl = (config.loansCalculatorUrl || '').trim() || PORTAL_CONFIG.calculators.loans.defaultUrl;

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
            setShowFavouritesView(false);
          }
        }}
        onLogoSecretClick={handleLogoSecretClick}
        onNoticeTripleClick={handleNoticeFiveClick}
        onBrandReset={handleBrandReset}
      />

      <main className="flex-1 w-full">
        {searchQuery.trim() ? (
          /* نتائج البحث المباشر */
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fadeIn">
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
                            db.trackCategoryVisit(cat.id);
                            setSelectedCategory(cat);
                            setSearchQuery('');
                          }}
                          className="portal-card p-5 text-right flex flex-col justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="text-base font-bold text-[#6B0010]">{cat.name}</h4>
                            <span className="text-[#8F0012] shrink-0 mt-0.5">
                              {renderCategoryIcon(cat.iconName, 'w-5 h-5')}
                            </span>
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
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#6B0010]/15">
              <h2 className="text-2xl font-extrabold text-[#6B0010]">المفضلة</h2>
              <button
                type="button"
                onClick={() => setShowFavouritesView(false)}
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
        ) : selectedCategory ? (
          /* واجهة القسم المختار */
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <CategoryDetailView
              category={selectedCategory}
              resources={resources}
              onBack={() => setSelectedCategory(null)}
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

              <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-7 pb-6 sm:pt-9 sm:pb-8">
                <div className="max-w-2xl space-y-2.5 sm:space-y-3 animate-fadeIn">
                  <h1 className="text-[clamp(1.45rem,2.85vw,2.15rem)] font-black text-[#FFF8EE] leading-[1.35] text-balance">
                    {config.heroTitleBefore ?? PORTAL_CONFIG.hero.titleBefore}{' '}
                    <span className="text-[#E8A800]">
                      {config.heroTitleHighlight ?? PORTAL_CONFIG.hero.titleHighlight}
                    </span>
                  </h1>

                  <p className="text-[13.5px] sm:text-[15.5px] text-[#FFF8EE]/90 max-w-2xl leading-relaxed">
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

            {/* 2) شريط التخصصات الأفقي الرفيع على الخلفية الخمرية (LTR) + 3) لوحة شرح مغلقة افتراضياً */}
            {showDepartments && (
              <DepartmentsIndex
                departments={config.departments || PORTAL_CONFIG.departments}
                studiesHeading={config.deptStudiesHeading || 'ماذا ستدرس'}
                careersHeading={config.deptCareersHeading || 'مجالات العمل'}
                studyPlanLabel={config.deptStudyPlanLabel || 'الخطة الدراسية'}
                resourcesLabel={config.deptResourcesLabel || 'المصادر والمذكرات'}
                groupLabel={config.deptGroupLabel || 'جروب التخصص'}
              />
            )}

            {/* 4) الحاسبتان — بطاقتان صغيرتان جنب بعض بنفس الارتفاع */}
            {(config.showGpaCalculator !== false || config.showLoansCalculator !== false) && (
              <section id="calculators" className="w-full bg-[#FFF8EE] pt-7 pb-6 sm:pt-9 sm:pb-7">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                      {config.calculatorsSectionTitle || PORTAL_CONFIG.calculators.sectionTitle}
                    </h2>
                    <div className="w-10 h-[3px] bg-[#E8A800]" aria-hidden="true" />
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
                        : 'grid-cols-1 max-w-lg'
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
                          className="calc-banner w-full h-full min-h-[162px] sm:min-h-[172px] bg-[#8F0012] text-[#FFF8EE] p-5 sm:p-6 flex items-stretch justify-between gap-4 group"
                        >
                          <div className="flex-1 flex flex-col justify-between gap-3.5 min-w-0">
                            <div className="flex flex-col gap-1.5">
                              <h3 className="text-[16.5px] sm:text-[18.5px] font-black text-[#FFF8EE] leading-snug min-h-[1.65rem]">
                                {config.gpaCalculatorTitle || PORTAL_CONFIG.calculators.gpa.title}
                              </h3>
                              <p className="text-xs sm:text-[13.5px] text-[#FFF8EE]/88 leading-relaxed line-clamp-2 min-h-[2.6rem]">
                                {config.gpaCalculatorDesc || PORTAL_CONFIG.calculators.gpa.description}
                              </p>
                            </div>

                            <div className="mt-auto self-start inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[140px] px-4 rounded-[9px] bg-[#FFF8EE] text-[#8F0012] text-xs sm:text-[13px] font-black">
                              <span>{config.gpaCalculatorCta || PORTAL_CONFIG.calculators.gpa.cta}</span>
                              <ArrowLeft
                                strokeWidth={2}
                                className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-center shrink-0 self-center">
                            <GpaBannerVisual />
                          </div>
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
                          className="calc-banner w-full h-full min-h-[162px] sm:min-h-[172px] bg-[#6B0010] text-[#FFF8EE] p-5 sm:p-6 flex items-stretch justify-between gap-4 group"
                        >
                          <div className="flex-1 flex flex-col justify-between gap-3.5 min-w-0">
                            <div className="flex flex-col gap-1.5">
                              <h3 className="text-[16.5px] sm:text-[18.5px] font-black text-[#FFF8EE] leading-snug min-h-[1.65rem]">
                                {config.loansCalculatorTitle || PORTAL_CONFIG.calculators.loans.title}
                              </h3>
                              <p className="text-xs sm:text-[13.5px] text-[#FFF8EE]/88 leading-relaxed line-clamp-2 min-h-[2.6rem]">
                                {config.loansCalculatorDesc || PORTAL_CONFIG.calculators.loans.description}
                              </p>
                            </div>

                            <div className="mt-auto self-start inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[140px] px-4 rounded-[9px] bg-[#FFF8EE] text-[#6B0010] text-xs sm:text-[13px] font-black">
                              <span>{config.loansCalculatorCta || PORTAL_CONFIG.calculators.loans.cta}</span>
                              <ArrowLeft
                                strokeWidth={2}
                                className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-center shrink-0 self-center">
                            <LoansBannerVisual />
                          </div>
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
                <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                      {config.sectionsTitle || PORTAL_CONFIG.sectionsTitle}
                    </h2>
                    <div className="w-10 h-[3px] bg-[#E8A800]" aria-hidden="true" />
                  </div>

                  {activeCategories.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                      {activeCategories.map((cat, idx) => {
                        const count = resources.filter(
                          (r) => r.categoryId === cat.id && r.isAvailable !== false
                        ).length;

                        return (
                          <Reveal key={cat.id} delayMs={(idx % 3) * 40} className="h-full">
                            <button
                              type="button"
                              onClick={() => {
                                db.trackCategoryVisit(cat.id);
                                setSelectedCategory(cat);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="portal-card w-full h-full min-h-[144px] sm:min-h-[154px] p-5 text-right flex flex-col justify-between gap-4 cursor-pointer group"
                            >
                              <div className="space-y-2">
                                <div className="w-10 h-10 rounded-full bg-[#8F0012] text-[#E8A800] flex items-center justify-center">
                                  {renderCategoryIcon(cat.iconName, 'w-5 h-5')}
                                </div>
                                <h3 className="text-base font-extrabold text-[#6B0010] group-hover:text-[#8F0012] transition-colors">
                                  {cat.name}
                                </h3>
                                <p className="text-xs sm:text-[13px] text-[#6B0010]/75 line-clamp-2 leading-relaxed">
                                  {cat.description}
                                </p>
                              </div>

                              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#6B0010]/12 text-[#6B0010]/75">
                                <span>{count} {count === 1 ? 'ملف' : 'ملفات'}</span>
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

            {/* 6) الروابط الرسمية — الاسم فقط بدون نصوص صغيرة تحت الأسماء */}
            {showOfficialLinks && displayedSocialLinks.length > 0 && (
              <section id="official-links" className="w-full bg-[#FFF8EE] pt-6 pb-10 sm:pt-8 sm:pb-12 scroll-mt-24">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-black text-[#6B0010]">
                      {config.socialSectionTitle || PORTAL_CONFIG.officialLinksTitle}
                    </h2>
                    <div className="w-10 h-[3px] bg-[#E8A800]" aria-hidden="true" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-stretch">
                    {displayedSocialLinks.map((soc, idx) => (
                      <Reveal key={soc.id} delayMs={idx * 45} className="h-full">
                        <a
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => db.trackSocialClick(soc.id, soc.title)}
                          className="portal-card h-full min-h-[76px] p-4 sm:px-5 flex items-center justify-between gap-4 group"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <span className="w-11 h-11 rounded-[12px] bg-[#8F0012] text-[#FFF8EE] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                              {renderPlatformBrandIcon(soc.icon, soc.title)}
                            </span>
                            <span className="text-base font-extrabold text-[#6B0010] group-hover:text-[#8F0012] transition-colors truncate">
                              {soc.title}
                            </span>
                          </div>

                          <ArrowLeft
                            strokeWidth={1.8}
                            className="w-5 h-5 text-[#8F0012] shrink-0 transition-transform duration-200 group-hover:-translate-x-1.5"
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

      {/* نافذة تفاصيل المورد */}
      <ResourceModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        isFavourite={selectedResource ? favourites.includes(selectedResource.id) : false}
        onToggleFavourite={handleToggleFavourite}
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
    </div>
  );
}
