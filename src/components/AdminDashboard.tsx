import React, { useState } from 'react';
import { 
  Shield, BarChart3, Link, FileText, Settings, Users, 
  History, LogOut, Plus, Trash2, Edit, Save, Download, 
  Eye, EyeOff, Check, X, RefreshCw, Layers, Share2, RotateCcw, AlertTriangle 
} from 'lucide-react';
import { db, DatabaseSnapshot } from '../services/db';
import { Category, Resource, SiteConfig, SocialLink, UserAccount } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface AdminDashboardProps {
  role: 'admin' | 'super_admin' | 'master_owner';
  username: string;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ role, username, onLogout }) => {
  const isMaster = role === 'master_owner';
  const isSuper = role === 'super_admin' || isMaster;
  const isRegular = role === 'admin';

  const [activeTab, setActiveTab] = useState<string>(isRegular ? 'analytics' : 'analytics');

  // Database states
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [resources, setResources] = useState<Resource[]>(db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());
  const [users, setUsers] = useState<UserAccount[]>(db.getUsers());
  const [snapshots, setSnapshots] = useState<DatabaseSnapshot[]>(db.getSnapshots());
  const [analytics, setAnalytics] = useState(db.getAnalytics());

  // Password visibility
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});

  // Confirmation modal state
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fadeIn font-sans" style={{ fontFamily: 'Cairo, sans-serif' }}>
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#5E000B] text-[#FFA800] px-6 py-3 rounded-2xl shadow-2xl border-2 border-[#FFA800] font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-5 h-5" />
          <span>{toast}</span>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <ConfirmModal
          title={confirmAction.title}
          message={confirmAction.message}
          onConfirm={() => {
            confirmAction.onConfirm();
            setConfirmAction(null);
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {/* Top Banner */}
      <div className="bg-[#5E000B] text-white rounded-3xl p-6 md:p-8 mb-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border-2 border-[#FFA800]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[#FFA800] text-[#5E000B] rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black">لوحة تحكم المسؤولين</h1>
              <span className="bg-[#960112] text-[#FFA800] text-xs px-3 py-1 rounded-full border border-[#FFA800]/40 font-bold">
                {isMaster ? 'الادمن المخفي (المالك الرئيسي)' : isSuper ? 'سوبر أدمن (إدارة واستعادة)' : 'أدمن التحليلات'}
              </span>
            </div>
            <p className="text-xs text-[#FBF2E3]/80 mt-1">المستخدم الحالي: <span className="font-bold text-[#FFA800]">{username}</span></p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setAnalytics(db.getAnalytics())}
            className="px-4 py-2.5 bg-[#960112] hover:bg-[#B31224] text-white rounded-xl text-xs font-bold flex items-center gap-2 transition border border-[#FFA800]/30 shadow"
          >
            <RefreshCw className="w-4 h-4 text-[#FFA800]" />
            <span>تحديث البيانات</span>
          </button>
          <button
            onClick={onLogout}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8 bg-white p-2 rounded-2xl shadow-md border border-gray-200">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
            activeTab === 'analytics' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-[#FFA800]" />
          <span>التحليلات العامة</span>
        </button>

        {isSuper && (
          <>
            <button
              onClick={() => setActiveTab('social')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'social' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Share2 className="w-4 h-4 text-[#FFA800]" />
              <span>الصفحات والجروبات</span>
            </button>

            <button
              onClick={() => setActiveTab('texts')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'texts' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Settings className="w-4 h-4 text-[#FFA800]" />
              <span>النصوص والإعدادات</span>
            </button>

            <button
              onClick={() => setActiveTab('categories')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'categories' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Layers className="w-4 h-4 text-[#FFA800]" />
              <span>إدارة الأقسام والخطط</span>
            </button>

            <button
              onClick={() => setActiveTab('backups')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'backups' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <RotateCcw className="w-4 h-4 text-[#FFA800]" />
              <span>النسخ السابقة والاستعادة (التراجع)</span>
            </button>
          </>
        )}

        {isMaster && (
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'users' ? 'bg-[#5E000B] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Users className="w-4 h-4 text-[#FFA800]" />
            <span>إدارة كلمات المرور (الادمن المخفي)</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
            activeTab === 'logs' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <History className="w-4 h-4 text-[#FFA800]" />
          <span>سجل العمليات</span>
        </button>
      </div>

      {/* TAB 1: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 animate-fadeIn">
          <h2 className="text-xl font-black text-[#5E000B]">إحصائيات وزيارات الموقع</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <div className="text-gray-500 text-xs font-bold mb-1">إجمالي زيارات الموقع</div>
              <div className="text-3xl font-black text-[#960112]">{analytics.totalVisits}</div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <div className="text-gray-500 text-xs font-bold mb-1">إجمالي التحميلات والتنزيلات</div>
              <div className="text-3xl font-black text-[#FFA800]">{analytics.downloadsCount}</div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <div className="text-gray-500 text-xs font-bold mb-1">محاولات تسجيل دخول ناجحة</div>
              <div className="text-3xl font-black text-green-700">{analytics.loginAttempts.success}</div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <div className="text-gray-500 text-xs font-bold mb-1">توزيع الأجهزة</div>
              <div className="text-xs space-y-1 mt-2 text-gray-700 font-bold">
                <div>هاتف: <span className="text-[#960112]">{analytics.deviceStats.mobile}</span></div>
                <div>كمبيوتر: <span className="text-[#960112]">{analytics.deviceStats.desktop}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SOCIAL PAGES & GROUPS */}
      {activeTab === 'social' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-[#5E000B]">إدارة صفحات الفيسبوك، الإنستغرام والجروبات</h2>
            <button
              onClick={() => {
                setConfirmAction({
                  title: 'إضافة رابط جديد',
                  message: 'هل تريد إضافة رابط صفحة أو جروب جديد؟',
                  onConfirm: () => {
                    const newLink: SocialLink = {
                      id: 'soc-' + Date.now(),
                      platform: 'facebook',
                      title: 'صفحة أو جروب جديد',
                      url: 'https://',
                      icon: 'Facebook',
                      order: socialLinks.length + 1
                    };
                    const updated = [...socialLinks, newLink];
                    setSocialLinks(updated);
                    db.saveSocialLinks(updated, username);
                    showToast('تمت الإضافة بنجاح');
                  }
                });
              }}
              className="px-4 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4 text-[#FFA800]" />
              <span>إضافة رابط جديد</span>
            </button>
          </div>

          <div className="space-y-4">
            {socialLinks.map((soc) => (
              <div key={soc.id} className="p-4 bg-[#FFF9EF] rounded-2xl border border-gray-200 flex flex-col md:flex-row items-center gap-4">
                <input
                  type="text"
                  value={soc.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSocialLinks(socialLinks.map(s => s.id === soc.id ? { ...s, title: val } : s));
                  }}
                  className="w-full md:w-1/3 px-3 py-2 bg-white rounded-xl text-sm font-bold border border-gray-300"
                />
                <input
                  type="text"
                  value={soc.url}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSocialLinks(socialLinks.map(s => s.id === soc.id ? { ...s, url: val } : s));
                  }}
                  className="w-full md:flex-1 px-3 py-2 bg-white rounded-xl text-sm font-mono border border-gray-300"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حفظ التعديل',
                        message: `هل تريد حفظ التعديلات على الرابط: "${soc.title}"؟`,
                        onConfirm: () => {
                          db.saveSocialLinks(socialLinks, username);
                          showToast('تم حفظ التعديل بنجاح');
                        }
                      });
                    }}
                    className="px-3 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold"
                  >
                    حفظ
                  </button>
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حذف الرابط',
                        message: `هل أنت متأكد من حذف "${soc.title}"؟`,
                        onConfirm: () => {
                          const updated = socialLinks.filter(s => s.id !== soc.id);
                          setSocialLinks(updated);
                          db.saveSocialLinks(updated, username);
                          showToast('تم الحذف بنجاح');
                        }
                      });
                    }}
                    className="p-2 bg-red-100 text-red-700 rounded-xl"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TEXTS & SETTINGS */}
      {activeTab === 'texts' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <h2 className="text-xl font-black text-[#5E000B]">تعديل النصوص والعناوين</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#5E000B] mb-1">اسم الموقع الرئيسي</label>
              <input
                type="text"
                value={config.siteTitle}
                onChange={(e) => setConfig({ ...config, siteTitle: e.target.value })}
                className="w-full px-4 py-3 bg-[#FFF9EF] rounded-xl text-sm font-bold border border-gray-300"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5E000B] mb-1">الوصف المختصر</label>
              <input
                type="text"
                value={config.siteSubtitle}
                onChange={(e) => setConfig({ ...config, siteSubtitle: e.target.value })}
                className="w-full px-4 py-3 bg-[#FFF9EF] rounded-xl text-sm font-bold border border-gray-300"
              />
            </div>

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'تأكيد الحفظ',
                  message: 'هل تريد حفظ التعديلات على نصوص الموقع؟',
                  onConfirm: () => {
                    db.saveConfig(config, username);
                    showToast('تم حفظ التعديلات بنجاح!');
                  }
                });
              }}
              className="px-6 py-3 bg-[#960112] hover:bg-[#B31224] text-white font-bold rounded-xl shadow transition"
            >
              حفظ التعديلات
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: CATEGORIES & PLANS (Full CRUD for Master / Super Admin) */}
      {activeTab === 'categories' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-[#5E000B]">إدارة الأقسام والخطط الدراسية</h2>
            {isMaster && (
              <button
                onClick={() => {
                  setConfirmAction({
                    title: 'إضافة قسم جديد',
                    message: 'هل تريد إضافة قسم رئيسي جديد؟',
                    onConfirm: () => {
                      const newCat: Category = {
                        id: 'cat-' + Date.now(),
                        name: 'قسم جديد',
                        description: 'وصف القسم الجديد',
                        iconName: 'BookOpen',
                        color: '#5E000B',
                        order: categories.length + 1,
                        isActive: true
                      };
                      const updated = [...categories, newCat];
                      setCategories(updated);
                      db.saveCategories(updated, username);
                      showToast('تمت إضافة القسم بنجاح');
                    }
                  });
                }}
                className="px-4 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4 text-[#FFA800]" />
                <span>إضافة قسم جديد</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 bg-[#FFF9EF] rounded-2xl border border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4">
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategories(categories.map(c => c.id === cat.id ? { ...c, name: val } : c));
                  }}
                  className="font-bold text-sm bg-white px-3 py-2 rounded-xl border border-gray-300 w-full md:w-1/3"
                />
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategories(categories.map(c => c.id === cat.id ? { ...c, description: val } : c));
                  }}
                  className="flex-1 px-3 py-2 bg-white rounded-xl text-xs border border-gray-300 w-full"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حفظ التعديل',
                        message: `هل تريد حفظ التعديل على القسم "${cat.name}"؟`,
                        onConfirm: () => {
                          db.saveCategories(categories, username);
                          showToast('تم الحفظ بنجاح');
                        }
                      });
                    }}
                    className="px-3 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold"
                  >
                    حفظ
                  </button>
                  {isMaster && (
                    <button
                      onClick={() => {
                        setConfirmAction({
                          title: 'حذف القسم',
                          message: `هل أنت متأكد من حذف القسم "${cat.name}"؟`,
                          onConfirm: () => {
                            const updated = categories.filter(c => c.id !== cat.id);
                            setCategories(updated);
                            db.saveCategories(updated, username);
                            showToast('تم حذف القسم بنجاح');
                          }
                        });
                      }}
                      className="p-2 bg-red-100 text-red-700 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SNAPSHOTS & RESTORE (نسخة محدثة واستعادة في حال التعديل بالغلط) */}
      {activeTab === 'backups' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-[#5E000B]">سجل النسخ السابقة واستعادة التعديلات</h2>
            <button
              onClick={() => {
                db.createSnapshot('نسخة يدوية بواسطة السوبر أدمن');
                setSnapshots(db.getSnapshots());
                showToast('تم أخذ نسخة احتياطية جديدة بنجاح!');
              }}
              className="px-4 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-[#FFA800]" />
              <span>أخذ نسخة احتياطية الآن</span>
            </button>
          </div>

          <p className="text-xs text-gray-600">
            إذا تم تعديل أي عنصر بالخطأ، يمكنك اختيار النسخة السابقة أدناه والضغط على "استعادة" للرجوع إليها فوراً.
          </p>

          <div className="space-y-3">
            {snapshots.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">لا توجد نسخ سابقة محفوظة حتى الآن.</p>
            ) : (
              snapshots.map((snap) => (
                <div key={snap.id} className="p-4 bg-[#FFF9EF] rounded-2xl border border-gray-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-[#5E000B]">{snap.label}</div>
                    <div className="text-xs text-gray-500 font-mono">{snap.timestamp}</div>
                  </div>
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'استعادة النسخة',
                        message: `هل أنت متأكد من استعادة النسخة المؤرخة في (${snap.timestamp})؟ سيتم استبدال البيانات الحالية بها.`,
                        onConfirm: () => {
                          const success = db.restoreSnapshot(snap.id);
                          if (success) {
                            showToast('تمت استعادة النسخة السابقة بنجاح!');
                            setTimeout(() => window.location.reload(), 1000);
                          } else {
                            showToast('حدث خطأ أثناء الاستعادة');
                          }
                        }
                      });
                    }}
                    className="px-4 py-2 bg-[#FFA800] text-[#5E000B] rounded-xl text-xs font-black shadow flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>استعادة هذه النسخة</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: USERS (Hidden Admin Master Control) */}
      {activeTab === 'users' && isMaster && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <h2 className="text-xl font-black text-[#5E000B]">إدارة حسابات المسؤولين (الادمن المخفي)</h2>
          <div className="space-y-4">
            {users.map((usr) => {
              const isVis = showPasswordMap[usr.username] || false;
              return (
                <div key={usr.username} className="p-4 bg-[#FFF9EF] rounded-2xl border border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 w-full md:w-1/3">
                    <div className="font-bold text-sm text-[#5E000B]">{usr.fullName}</div>
                    <div className="text-xs text-gray-500 font-mono">اسم المستخدم: {usr.username}</div>
                    <span className="inline-block bg-[#960112] text-[#FFA800] text-[10px] font-black px-2 py-0.5 rounded">
                      {usr.role}
                    </span>
                  </div>

                  <div className="flex-1 w-full">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">كلمة المرور:</label>
                    <div className="relative">
                      <input
                        type={isVis ? 'text' : 'password'}
                        value={usr.passwordHash}
                        onChange={(e) => {
                          const val = e.target.value;
                          setUsers(users.map(u => u.username === usr.username ? { ...u, passwordHash: val, plainPassword: val } : u));
                        }}
                        className="w-full px-3 py-2 bg-white rounded-xl text-sm font-mono border border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordMap({ ...showPasswordMap, [usr.username]: !isVis })}
                        className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500"
                      >
                        {isVis ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حفظ كلمة المرور',
                        message: `هل تريد حفظ التعديل على كلمة مرور الحساب "${usr.username}"؟`,
                        onConfirm: () => {
                          db.saveUsers(users);
                          showToast('تم الحفظ بنجاح');
                        }
                      });
                    }}
                    className="px-4 py-2 bg-[#960112] text-white rounded-xl text-xs font-bold"
                  >
                    حفظ
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 7: LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <h2 className="text-xl font-black text-[#5E000B]">سجل العمليات والنشاطات</h2>
          <div className="space-y-3">
            {db.getAuditLogs().map((log) => (
              <div key={log.id} className="p-3 bg-[#FFF9EF] rounded-xl border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-[#960112]">{log.username}</span>
                    <span className="text-xs text-gray-400 font-mono">{log.timestamp}</span>
                  </div>
                  <div className="text-sm font-bold text-[#2D1517] mt-0.5">{log.action}</div>
                  <div className="text-xs text-gray-600">{log.details}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
