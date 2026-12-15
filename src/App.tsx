import React, { useState, useEffect } from 'react';
import { db } from './services/db';
import { Category, Resource, SiteConfig, SocialLink } from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CategoryCard } from './components/CategoryCard';
import { CategoryDetailView } from './components/CategoryDetailView';
import { ResourceModal } from './components/ResourceModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { MasterLoginModal } from './components/MasterLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { MasterVaultDashboard } from './components/MasterVaultDashboard';
import { GpaCalculatorModal } from './components/GpaCalculatorModal';
import { LoansCalculatorModal } from './components/LoansCalculatorModal';
import { 
  Heart, Search, ExternalLink, ArrowRight, Instagram, 
  Send, MessageCircle, Facebook, Youtube, Globe, Calculator, Award, Sparkles, BookOpen, Layers, ChevronDown, FileText 
} from 'lucide-react';

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [resources, setResources] = useState<Resource[]>(db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());

  // Navigation states
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFavouritesView, setShowFavouritesView] = useState<boolean>(false);
  const [favourites, setFavourites] = useState<string[]>(db.getFavourites());

  // Calculators modals
  const [showGpaModal, setShowGpaModal] = useState<boolean>(false);
  const [showLoansModal, setShowLoansModal] = useState<boolean>(false);

  // Admin & Master auth states
  const [adminAuth, setAdminAuth] = useState<{ role: 'admin' | 'super_admin' | 'master_owner'; username: string } | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);
  const [showMasterLoginModal, setShowMasterLoginModal] = useState<boolean>(false);

  // Secret gesture tracking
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
    db.incrementVisit();
    window.addEventListener('eng_db_updated', refreshFromDb);
    return () => {
      unsubscribeCloud();
      window.removeEventListener('eng_db_updated', refreshFromDb);
    };
  }, []);

  // Handle URL hash changes for direct admin / master links
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#/sys-ctrl-9x4k7m2q-j0rd4n') {
        setShowAdminLoginModal(true);
      } else if (hash === '#/root-vault-8z3p6w9n-master') {
        setShowMasterLoginModal(true);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Secret gesture handlers: 2 clicks on Committee Logo AND 2 clicks on Tasharuk Logo
  const handleLogoSecretClick = () => {
    setLogoClickCount(prev => {
      const next = prev + 1;
      if (next >= 2 && tasharukClickCount >= 2) {
        setShowAdminLoginModal(true);
        setTasharukClickCount(0);
        return 0;
      }
      setTimeout(() => setLogoClickCount(0), 4000);
      return next;
    });
  };

  const handleTasharukSecretClick = () => {
    setTasharukClickCount(prev => {
      const next = prev + 1;
      if (logoClickCount >= 2 && next >= 2) {
        setShowAdminLoginModal(true);
        setLogoClickCount(0);
        return 0;
      }
      setTimeout(() => setTasharukClickCount(0), 4000);
      return next;
    });
  };

  const handleNoticeTripleClick = () => {
    setNoticeClickCount(prev => {
      const next = prev + 1;
      if (next >= 3) {
        setShowMasterLoginModal(true);
        return 0;
      }
      setTimeout(() => setNoticeClickCount(0), 3500);
      return next;
    });
  };

  const handleToggleFavourite = (id: string) => {
    const updated = db.toggleFavourite(id);
    setFavourites([...updated]);
  };

  const getSocialIcon = (iconName: string) => {
    switch (iconName.toLowerCase()) {
      case 'instagram': return <Instagram className="w-4 h-4 text-white" />;
      case 'send':
      case 'telegram': return <Send className="w-4 h-4 text-white" />;
      case 'messagecircle':
      case 'whatsapp': return <MessageCircle className="w-4 h-4 text-white" />;
      case 'facebook': return <Facebook className="w-4 h-4 text-white" />;
      case 'youtube': return <Youtube className="w-4 h-4 text-white" />;
      default: return <Globe className="w-4 h-4 text-white" />;
    }
  };

  const globalFilteredResources = searchQuery.trim() ? resources.filter(res => 
    res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    res.description.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  return (
    <div className="min-h-screen bg-[#FFF9EF] text-[#2D1517] flex flex-col font-sans">
      
      {/* Header: Only Committee Logo & Title, and separate notice below */}
      <Header
        config={config}
        onLogoSecretClick={handleLogoSecretClick}
        onNoticeTripleClick={handleNoticeTripleClick}
      />

      {/* Main Layout: Right Sidebar (Categories & Plans) + Center Link-in-Bio Profile */}
      <div className="max-w-7xl mx-auto px-4 py-6 w-full flex-1 flex flex-col lg:flex-row gap-6">
        
        {/* Right Sidebar: Categories, Study Plans, Guides with Inline Branch Dropdowns */}
        {config.showSidebar !== false && !adminAuth && (
          <aside className="w-full lg:w-80 shrink-0 space-y-6 order-2 lg:order-1">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#EEDDBF]">
              <h3 
                className="text-sm font-black mb-4 pb-2 border-b border-[#EEDDBF] flex items-center gap-2"
                style={{ color: config.primaryColor || '#5E000B' }}
              >
                <Layers className="w-4 h-4 shrink-0" style={{ color: config.accentColor || '#FFA800' }} />
                <span>الأقسام والخطط الدراسية</span>
              </h3>
              <div className="space-y-2">
                {categories.filter(c => c.isActive !== false).map((cat) => {
                  const isExpanded = expandedCategoryId === cat.id;
                  const catResources = resources.filter(r => r.categoryId === cat.id && r.isAvailable !== false);
                  const primaryCol = config.primaryColor || '#5E000B';
                  const accentCol = config.accentColor || '#FFA800';
                  return (
                    <div key={cat.id} className="space-y-1">
                      <button
                        onClick={() => {
                          if (!isExpanded) {
                            db.trackCategoryVisit(cat.id);
                          }
                          setExpandedCategoryId(isExpanded ? null : cat.id);
                        }}
                        className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all duration-200 border text-right ${
                          isExpanded
                            ? 'text-white shadow-md'
                            : 'bg-[#FFF9EF] hover:bg-[#5E000B] hover:text-white border-[#EEDDBF] group'
                        }`}
                        style={isExpanded ? { backgroundColor: primaryCol, borderColor: accentCol } : { color: primaryCol }}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Layers className="w-3.5 h-3.5 shrink-0" style={{ color: accentCol }} />
                          <span className="truncate">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                            isExpanded ? 'bg-white/20 text-white' : 'bg-[#DFCEB4]/70 text-[#5E000B] group-hover:bg-white/20 group-hover:text-white'
                          }`}>
                            {catResources.length}
                          </span>
                          <ChevronDown 
                            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-[#FFA800]' : 'text-[#5E000B] group-hover:text-white'}`}
                          />
                        </div>
                      </button>

                      {/* Inline Dropdown Branches directly below category with distinct color */}
                      {isExpanded && (
                        <div 
                          className="mr-3 pr-3 py-2 pl-2 rounded-xl bg-[#F3E5CE] border-r-4 space-y-1.5 animate-fadeIn shadow-inner"
                          style={{ borderRightColor: accentCol }}
                        >
                          {catResources.length === 0 ? (
                            <div className="text-[11px] text-[#5E000B]/70 font-medium py-1.5 px-2">
                              لا توجد عناصر مضافة في هذا القسم حالياً
                            </div>
                          ) : (
                            catResources.map((res) => (
                              <button
                                key={res.id}
                                onClick={() => {
                                  db.trackDownload(res.id, res.title);
                                  setSelectedResource(res);
                                }}
                                className="w-full py-2 px-2.5 bg-[#FFFDF8] hover:bg-[#960112] text-[#2D1517] hover:text-white rounded-lg text-[11px] font-bold flex items-center gap-2 border border-[#DFC7A0] shadow-xs transition text-right group/branch"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#960112] group-hover/branch:text-[#FFA800] shrink-0" />
                                <span className="flex-1 truncate">{res.title}</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#DFCEB4] text-[#5E000B] group-hover/branch:bg-[#FFA800] group-hover/branch:text-[#5E000B] font-extrabold shrink-0">
                                  {res.type.toUpperCase()}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        )}

        {/* Center Main Area: Influencer Link-in-Bio Style Profile & Social Links */}
        <main className="flex-1 order-1 lg:order-2">
          
          {adminAuth ? (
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
          ) : showFavouritesView ? (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#EEDDBF]">
              <button
                onClick={() => setShowFavouritesView(false)}
                className="mb-4 px-3 py-1.5 bg-[#FFF9EF] text-[#5E000B] rounded-xl text-xs font-bold flex items-center gap-1.5 border border-[#EEDDBF]"
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#FFA800]" />
                <span>العودة</span>
              </button>
              <h2 className="text-xl font-bold text-[#5E000B] mb-4">المفضلة المحفوظة</h2>
              {favourites.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center">لا توجد عناصر مفضلة.</p>
              ) : (
                <div className="space-y-3">
                  {resources.filter(r => favourites.includes(r.id)).map(res => (
                    <div key={res.id} className="p-4 bg-[#FFF9EF] rounded-xl border border-[#EEDDBF] flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[#5E000B]">{res.title}</h4>
                        <p className="text-xs text-gray-600">{res.description}</p>
                      </div>
                      <button
                        onClick={() => setSelectedResource(res)}
                        className="px-3 py-1.5 bg-[#5E000B] text-white rounded-lg text-xs font-bold"
                      >
                        عرض
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : selectedCategory ? (
            <CategoryDetailView
              category={selectedCategory}
              resources={resources}
              onBack={() => setSelectedCategory(null)}
              onSelectResource={(res) => setSelectedResource(res)}
              favourites={favourites}
              onToggleFavourite={handleToggleFavourite}
            />
          ) : searchQuery.trim() ? (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#EEDDBF]">
              <button
                onClick={() => setSearchQuery('')}
                className="mb-4 px-3 py-1.5 bg-[#FFF9EF] text-[#5E000B] rounded-xl text-xs font-bold flex items-center gap-1.5 border border-[#EEDDBF]"
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#FFA800]" />
                <span>إلغاء البحث</span>
              </button>
              <h2 className="text-xl font-bold text-[#5E000B] mb-4">نتائج البحث: "{searchQuery}"</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {globalFilteredResources.map(res => (
                  <div key={res.id} className="p-4 bg-[#FFF9EF] rounded-xl border border-[#EEDDBF] flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-[#5E000B] mb-1">{res.title}</h4>
                      <p className="text-xs text-gray-600 line-clamp-2 mb-3">{res.description}</p>
                    </div>
                    <button
                      onClick={() => setSelectedResource(res)}
                      className="w-full py-2 bg-[#5E000B] text-white rounded-lg text-xs font-bold"
                    >
                      عرض التفاصيل
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Introductory Text Box before Calculators (Triple click opens Master Login) */}
              {config.introText && config.introText.trim() !== '' && (
                <div 
                  onClick={handleNoticeTripleClick}
                  className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#EEDDBF] text-right cursor-pointer select-none hover:border-[#FFA800] transition"
                  title="البوابة الرقمية للجنة كلية الهندسة"
                >
                  <p className="text-xs sm:text-sm font-bold text-[#5E000B] leading-relaxed">
                    {config.introText}
                  </p>
                </div>
              )}

              {/* The Two Calculators: Always side-by-side on mobile and desktop */}
              {(config.showGpaCalculator !== false || config.showLoansCalculator !== false) && (
                <div className="grid grid-cols-2 gap-2 sm:gap-4 text-right">
                  {/* Calculator 1: حاسبة المعدل الجامعي */}
                  {config.showGpaCalculator !== false && (
                    <div className="bg-[#FFF9EF] rounded-2xl p-3 sm:p-5 shadow-sm border border-[#EEDDBF] flex flex-col justify-between h-full hover:shadow-md transition">
                      <div>
                        <div className="flex items-center gap-2 sm:gap-3 mb-2">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#5E000B] text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                            <Calculator className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFA800]" />
                          </div>
                          <h3 className="text-xs sm:text-base font-black text-[#5E000B] leading-tight">
                            {config.gpaCalculatorTitle || 'حاسبة المعدل الجامعي'}
                          </h3>
                        </div>
                        <p className="text-[10px] sm:text-xs text-gray-600 mb-4 font-medium leading-relaxed">
                          {config.gpaCalculatorDesc || 'لجميع الكليات والجامعات الحكومية الأردنية'}
                        </p>
                      </div>
                      
                      {/* Distinct burgundy box button with icon on the RIGHT */}
                      <button
                        onClick={() => {
                          db.trackCalculatorUsage('gpa');
                          setShowGpaModal(true);
                        }}
                        className="w-full py-2.5 px-2 sm:px-3 text-white rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 sm:gap-2 shadow-md transition active:scale-95 border hover:opacity-95"
                        style={{ backgroundColor: config.primaryColor || '#5E000B', borderColor: `${config.accentColor || '#FFA800'}33` }}
                      >
                        <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: config.accentColor || '#FFA800' }} />
                        <span>فتح الحاسبة</span>
                      </button>
                    </div>
                  )}

                  {/* Calculator 2: حاسبة نقاط القروض والمنح */}
                  {config.showLoansCalculator !== false && (
                    <div className="bg-[#FFF9EF] rounded-2xl p-3 sm:p-5 shadow-sm border border-[#EEDDBF] flex flex-col justify-between h-full hover:shadow-md transition">
                      <div>
                        <div className="flex items-center gap-2 sm:gap-3 mb-2">
                          <div 
                            className="w-8 h-8 sm:w-10 sm:h-10 text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                            style={{ backgroundColor: config.primaryColor || '#5E000B' }}
                          >
                            <Award className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: config.accentColor || '#FFA800' }} />
                          </div>
                          <h3 className="text-xs sm:text-base font-black leading-tight" style={{ color: config.primaryColor || '#5E000B' }}>
                            {config.loansCalculatorTitle || 'حاسبة نقاط القروض والمنح'}
                          </h3>
                        </div>
                        <p className="text-[10px] sm:text-xs text-gray-600 mb-4 font-medium leading-relaxed">
                          {config.loansCalculatorDesc || 'لجميع الكليات والجامعات الحكومية الأردنية'}
                        </p>
                      </div>
                      
                      {/* Distinct burgundy box button with icon on the RIGHT */}
                      <button
                        onClick={() => {
                          db.trackCalculatorUsage('loans');
                          setShowLoansModal(true);
                        }}
                        className="w-full py-2.5 px-2 sm:px-3 text-white rounded-xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 sm:gap-2 shadow-md transition active:scale-95 border hover:opacity-95"
                        style={{ backgroundColor: config.primaryColor || '#5E000B', borderColor: `${config.accentColor || '#FFA800'}33` }}
                      >
                        <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: config.accentColor || '#FFA800' }} />
                        <span>فتح الحاسبة</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Social Pages & Facebook Groups Stack: Icons on the RIGHT */}
              <div className="space-y-3 max-w-lg mx-auto">
                <div className="text-xs sm:text-sm font-black text-right mb-2" style={{ color: config.primaryColor || '#5E000B' }}>
                  {config.socialSectionTitle || '📌 الصفحات والجروبات الرسمية:'}
                </div>
                {socialLinks.filter(s => s.isActive !== false).map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => db.trackSocialClick(soc.id, soc.title)}
                    className="w-full py-3 px-4 text-white rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-3 shadow-md hover:shadow-xl transform hover:-translate-y-0.5 active:scale-95 transition-all duration-200 border group hover:opacity-95"
                    style={{ backgroundColor: config.primaryColor || '#5E000B', borderColor: `${config.accentColor || '#FFA800'}4D` }}
                  >
                    {/* Icon on the RIGHT */}
                    <div 
                      className="w-8 h-8 sm:w-9 sm:h-9 bg-[#960112] rounded-xl flex items-center justify-center shrink-0 border text-white"
                      style={{ borderColor: `${config.accentColor || '#FFA800'}4D` }}
                    >
                      {getSocialIcon(soc.icon)}
                    </div>
                    {/* Text */}
                    <span className="flex-1 text-right font-bold transition">{soc.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

        </main>

      </div>

      {/* Resource Modal */}
      <ResourceModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        isFavourite={selectedResource ? favourites.includes(selectedResource.id) : false}
        onToggleFavourite={handleToggleFavourite}
      />

      {/* GPA Calculator Modal */}
      {showGpaModal && (
        <GpaCalculatorModal onClose={() => setShowGpaModal(false)} />
      )}

      {/* Loans Calculator Modal */}
      {showLoansModal && (
        <LoansCalculatorModal onClose={() => setShowLoansModal(false)} />
      )}

      {/* Admin Login Modal */}
      {showAdminLoginModal && (
        <AdminLoginModal
          onClose={() => setShowAdminLoginModal(false)}
          onLoginSuccess={(role, username) => {
            setShowAdminLoginModal(false);
            setAdminAuth({ role, username });
          }}
        />
      )}

      {/* Master Login Modal */}
      {showMasterLoginModal && (
        <MasterLoginModal
          onClose={() => setShowMasterLoginModal(false)}
          onLoginSuccess={(role, username) => {
            setShowMasterLoginModal(false);
            setAdminAuth({ role, username });
          }}
        />
      )}

      <Footer
        config={config}
        onLogoSecretClick={handleLogoSecretClick}
        onTasharukSecretClick={handleTasharukSecretClick}
      />

    </div>
  );
}
