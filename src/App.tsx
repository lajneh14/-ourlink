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
  Send, MessageCircle, Facebook, Youtube, Globe, Calculator, Award, Sparkles, BookOpen, Layers 
} from 'lucide-react';

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [resources, setResources] = useState<Resource[]>(db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());

  // Navigation states
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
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
  const [noticeClickCount, setNoticeClickCount] = useState<number>(0);

  useEffect(() => {
    db.incrementVisit();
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

  // Secret gesture handlers
  const handleLogoSecretClick = () => {
    setLogoClickCount(prev => {
      const next = prev + 1;
      if (next >= 2) {
        setShowAdminLoginModal(true);
        return 0;
      }
      setTimeout(() => setLogoClickCount(0), 3500);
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
      
      {/* Header */}
      <Header
        config={config}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        favouritesCount={favourites.length}
        onShowFavourites={() => setShowFavouritesView(true)}
        onLogoSecretClick={handleLogoSecretClick}
        onNoticeTripleClick={handleNoticeTripleClick}
      />

      {/* Main Layout: Right Sidebar (Categories & Plans) + Center Link-in-Bio Profile */}
      <div className="max-w-7xl mx-auto px-4 py-6 w-full flex-1 flex flex-col lg:flex-row gap-6">
        
        {/* Right Sidebar: Categories, Study Plans, Guides */}
        <aside className="w-full lg:w-80 shrink-0 space-y-6 order-2 lg:order-1">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#EEDDBF]">
            <h3 className="text-sm font-black text-[#5E000B] mb-4 pb-2 border-b border-[#EEDDBF] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#FFA800]" />
              <span>الأقسام والخطط الدراسية</span>
            </h3>
            <div className="space-y-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    db.trackCategoryVisit(cat.id);
                    setSelectedCategory(cat);
                  }}
                  className="w-full p-2.5 bg-[#FFF9EF] hover:bg-[#5E000B] hover:text-white rounded-xl text-xs font-bold flex items-center justify-between transform hover:-translate-x-1 active:scale-95 transition-all duration-200 border border-[#EEDDBF] group text-right"
                >
                  <span className="truncate transition">{cat.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#5E000B] group-hover:text-white transform rotate-180" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Main Area: Influencer Link-in-Bio Style Profile & Social Links */}
        <main className="flex-1 order-1 lg:order-2">
          
          {adminAuth?.role === 'master_owner' ? (
            <MasterVaultDashboard
              username={adminAuth.username}
              onLogout={() => { setAdminAuth(null); window.location.hash = ''; }}
            />
          ) : adminAuth ? (
            <AdminDashboard
              role={adminAuth.role}
              username={adminAuth.username}
              onLogout={() => { setAdminAuth(null); window.location.hash = ''; }}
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
            <div>
              {/* Influencer / Link-in-Bio Profile Header Style on Homepage */}
              <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-[#EEDDBF] text-center mb-6">
                <img 
                  src={config.logoUrl} 
                  alt="شعار لجنة كلية الهندسة" 
                  className="w-24 h-24 rounded-2xl object-contain bg-white p-1 mx-auto mb-4 shadow-md border-2 border-[#FFA800]"
                />
                <h2 className="text-xl font-black text-[#5E000B] mb-1">{config.siteTitle}</h2>
                <p className="text-xs text-gray-600 mb-6 max-w-md mx-auto">{config.siteSubtitle}</p>
                
                {/* Calculators Quick Access */}
                <div className="flex flex-wrap justify-center gap-3 mb-8">
                  <button
                    onClick={() => setShowGpaModal(true)}
                    className="px-4 py-2.5 bg-[#5E000B] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transform hover:-translate-y-1 active:scale-95 transition-all duration-200"
                  >
                    <Calculator className="w-4 h-4 text-[#FFA800]" />
                    <span>حاسبة المعدل التراكمي</span>
                  </button>
                  <button
                    onClick={() => setShowLoansModal(true)}
                    className="px-4 py-2.5 bg-[#5E000B] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transform hover:-translate-y-1 active:scale-95 transition-all duration-200"
                  >
                    <Award className="w-4 h-4 text-[#FFA800]" />
                    <span>حاسبة المنح والقروض</span>
                  </button>
                </div>

                {/* Social Pages & Facebook Groups Stack (Influencer Link-in-Bio style) */}
                <div className="space-y-3 max-w-md mx-auto">
                  <div className="text-xs font-black text-[#5E000B] text-right mb-2">📌 الصفحات والجروبات الرسمية:</div>
                  {socialLinks.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3.5 px-4 bg-[#5E000B] hover:bg-[#74000E] text-white rounded-2xl font-bold text-xs md:text-sm flex items-center justify-between shadow-md hover:shadow-xl transform hover:-translate-y-1 active:scale-95 transition-all duration-200 border border-[#FFA800]/30 group"
                    >
                      <span className="transition">{soc.title}</span>
                      <div className="w-8 h-8 bg-[#960112] rounded-xl flex items-center justify-center border border-[#FFA800]/30">
                        {getSocialIcon(soc.icon)}
                      </div>
                    </a>
                  ))}
                </div>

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
        socialLinks={socialLinks}
        onNoticeTripleClick={handleNoticeTripleClick}
        onOpenMasterLogin={() => setShowMasterLoginModal(true)}
      />

    </div>
  );
}
