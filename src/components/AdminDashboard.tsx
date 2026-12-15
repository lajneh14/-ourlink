import React, { useState } from 'react';
import { 
  Shield, BarChart3, Settings, Users, History, LogOut, Plus, 
  Trash2, Save, Download, Eye, EyeOff, Check, RefreshCw, 
  Layers, Share2, RotateCcw, Palette, ArrowUp, ArrowDown, Database, RotateCcw as ResetIcon 
} from 'lucide-react';
import { db, DatabaseSnapshot } from '../services/db';
import { Category, SiteConfig, SocialLink, UserAccount } from '../types';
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

  const [activeTab, setActiveTab] = useState<string>(isRegular ? 'analytics' : 'categories');

  // Database states
  const [config, setConfig] = useState<SiteConfig>(db.getConfig());
  const [categories, setCategories] = useState<Category[]>(db.getCategories());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(db.getSocialLinks());
  const [users, setUsers] = useState<UserAccount[]>(db.getUsers());
  const [snapshots, setSnapshots] = useState<DatabaseSnapshot[]>(db.getSnapshots());
  const [analytics, setAnalytics] = useState(db.getAnalytics());

  // Password visibility
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});

  // Confirmation modal state: Every change prompts "هل تريد...؟" with [تأكيد] / [إلغاء]
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Move Category Up / Down
  const moveCategory = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === categories.length - 1)) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const item = categories[index];
    const targetItem = categories[targetIndex];
    setConfirmAction({
      title: 'تغيير ترتيب القسم',
      message: `هل تريد تغيير ترتيب القسم "${item.name}"؟`,
      onConfirm: () => {
        const newCats = [...categories];
        newCats[index] = targetItem;
        newCats[targetIndex] = item;
        setCategories(newCats);
        db.saveCategories(newCats, username);
        showToast('تم تغيير الترتيب بنجاح');
      }
    });
  };

  // Move Social Link Up / Down
  const moveSocialLink = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === socialLinks.length - 1)) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const item = socialLinks[index];
    const targetItem = socialLinks[targetIndex];
    setConfirmAction({
      title: 'تغيير ترتيب الرابط',
      message: `هل تريد تغيير ترتيب الرابط "${item.title}"؟`,
      onConfirm: () => {
        const newLinks = [...socialLinks];
        newLinks[index] = targetItem;
        newLinks[targetIndex] = item;
        setSocialLinks(newLinks);
        db.saveSocialLinks(newLinks, username);
        showToast('تم تغيير الترتيب بنجاح');
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fadeIn">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#5E000B] text-[#FFA800] px-6 py-3 rounded-2xl shadow-2xl border-2 border-[#FFA800] font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-5 h-5" />
          <span>{toast}</span>
        </div>
      )}

      {/* Confirmation Modal - Prompts for every action */}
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
                {isMaster ? 'الادمن المخفي (المالك الرئيسي - صلاحيات مطلقة)' : isSuper ? 'سوبر أدمن (إدارة واستعادة)' : 'أدمن التحليلات'}
              </span>
            </div>
            <p className="text-xs text-[#FBF2E3]/80 mt-1">المستخدم الحالي: <span className="font-bold text-[#FFA800]">{username}</span></p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setAnalytics(db.getAnalytics());
              showToast('تم تحديث البيانات');
            }}
            className="px-4 py-2.5 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-2 transition border border-[#FFA800]/30 shadow"
          >
            <RefreshCw className="w-4 h-4 text-[#FFA800]" />
            <span>تحديث</span>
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
              onClick={() => setActiveTab('categories')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'categories' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Layers className="w-4 h-4 text-[#FFA800]" />
              <span>إدارة الخانات والأقسام</span>
            </button>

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
              onClick={() => setActiveTab('layout')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'layout' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Palette className="w-4 h-4 text-[#FFA800]" />
              <span>الهيكلة والتنسيق والألوان</span>
            </button>

            <button
              onClick={() => setActiveTab('texts')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'texts' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Settings className="w-4 h-4 text-[#FFA800]" />
              <span>النصوص والعناوين</span>
            </button>

            <button
              onClick={() => setActiveTab('backups')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'backups' ? 'bg-[#960112] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <RotateCcw className="w-4 h-4 text-[#FFA800]" />
              <span>النسخ السابقة والاستعادة</span>
            </button>
          </>
        )}

        {isMaster && (
          <>
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'users' ? 'bg-[#5E000B] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Users className="w-4 h-4 text-[#FFA800]" />
              <span>كلمات المرور والمشرفين</span>
            </button>

            <button
              onClick={() => setActiveTab('master_tools')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'master_tools' ? 'bg-[#5E000B] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Database className="w-4 h-4 text-[#FFA800]" />
              <span>أدوات المالك السيادية</span>
            </button>
          </>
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

      {/* TAB 2: CATEGORIES & SLOTS (إضافة خانات، حذف، إخفاء/إظهار، ألوان، ترتيب) */}
      {activeTab === 'categories' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#5E000B]">إدارة الخانات والأقسام الدراسية</h2>
              <p className="text-xs text-gray-600">يمكنك إضافة خانات جديدة، حذفها، إخفاء عناصر مؤقتاً، وتغيير ألوانها وترتيبها.</p>
            </div>
            
            <button
              onClick={() => {
                setConfirmAction({
                  title: 'إضافة خانة جديدة',
                  message: 'هل تريد إضافة خانة أو قسم دراسي جديد إلى الموقع؟',
                  onConfirm: () => {
                    const newCat: Category = {
                      id: 'cat-' + Date.now(),
                      name: 'خانة جديدة',
                      description: 'وصف الخانة أو القسم الجديد',
                      iconName: 'Layers',
                      color: '#5E000B',
                      order: categories.length + 1,
                      isActive: true
                    };
                    const updated = [...categories, newCat];
                    setCategories(updated);
                    db.saveCategories(updated, username);
                    showToast('تمت إضافة الخانة الجديدة بنجاح');
                  }
                });
              }}
              className="px-4 py-2 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4 text-[#FFA800]" />
              <span>إضافة خانة جديدة</span>
            </button>
          </div>

          <div className="space-y-4">
            {categories.map((cat, idx) => (
              <div 
                key={cat.id} 
                className={`p-4 rounded-2xl border transition ${
                  cat.isActive ? 'bg-[#FFF9EF] border-gray-200' : 'bg-gray-100 border-gray-300 opacity-70'
                } flex flex-col md:flex-row items-center justify-between gap-4`}
              >
                {/* Order buttons */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveCategory(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                    title="تحريك لأعلى"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveCategory(idx, 'down')}
                    disabled={idx === categories.length - 1}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                    title="تحريك لأسفل"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Name */}
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategories(categories.map(c => c.id === cat.id ? { ...c, name: val } : c));
                  }}
                  className="font-bold text-sm bg-white px-3 py-2 rounded-xl border border-gray-300 w-full md:w-1/4"
                  placeholder="اسم الخانة"
                />

                {/* Description */}
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategories(categories.map(c => c.id === cat.id ? { ...c, description: val } : c));
                  }}
                  className="flex-1 px-3 py-2 bg-white rounded-xl text-xs border border-gray-300 w-full"
                  placeholder="الوصف"
                />

                {/* Color Selector */}
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-gray-500 font-bold">اللون:</span>
                  <input
                    type="color"
                    value={cat.color || '#5E000B'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategories(categories.map(c => c.id === cat.id ? { ...c, color: val } : c));
                    }}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-gray-300"
                    title="اختيار لون القسم"
                  />
                </div>

                {/* Actions: Save, Toggle Active (إظهار/إخفاء), Delete */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حفظ تعديلات الخانة',
                        message: `هل تريد حفظ التعديلات على "${cat.name}"؟`,
                        onConfirm: () => {
                          db.saveCategories(categories, username);
                          showToast('تم حفظ التعديلات بنجاح');
                        }
                      });
                    }}
                    className="px-3 py-1.5 bg-[#960112] text-white rounded-xl text-xs font-bold hover:bg-[#74000E]"
                  >
                    حفظ
                  </button>

                  <button
                    onClick={() => {
                      const newStatus = !cat.isActive;
                      setConfirmAction({
                        title: newStatus ? 'إظهار الخانة' : 'إخفاء الخانة',
                        message: `هل تريد ${newStatus ? 'إظهار' : 'إخفاء'} الخانة "${cat.name}" من صفحة الطلاب؟`,
                        onConfirm: () => {
                          const updated = categories.map(c => c.id === cat.id ? { ...c, isActive: newStatus } : c);
                          setCategories(updated);
                          db.saveCategories(updated, username);
                          showToast(newStatus ? 'تم إظهار الخانة للطلاب' : 'تم إخفاء الخانة بنجاح');
                        }
                      });
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      cat.isActive ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                    }`}
                  >
                    {cat.isActive ? 'ظاهر للطلاب' : 'مخفي مؤقتاً'}
                  </button>

                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حذف الخانة نهائياً',
                        message: `هل أنت متأكد من حذف الخانة "${cat.name}" بالكامل؟`,
                        onConfirm: () => {
                          const updated = categories.filter(c => c.id !== cat.id);
                          setCategories(updated);
                          db.saveCategories(updated, username);
                          showToast('تم حذف الخانة بنجاح');
                        }
                      });
                    }}
                    className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SOCIAL PAGES & GROUPS (إدارة الصفحات، الجروبات، الروابط، إظهار وإخفاء) */}
      {activeTab === 'social' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#5E000B]">إدارة الصفحات والجروبات الرسمية</h2>
              <p className="text-xs text-gray-600">يمكنك إضافة روابط صفحات أو مجموعات جديدة، إخفائها أو إعادة ترتيبها.</p>
            </div>

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'إضافة رابط جديد',
                  message: 'هل تريد إضافة رابط صفحة أو جروب جديد؟',
                  onConfirm: () => {
                    const newLink: SocialLink = {
                      id: 'soc-' + Date.now(),
                      platform: 'facebook',
                      title: 'رابط جديد',
                      url: 'https://',
                      icon: 'Facebook',
                      order: socialLinks.length + 1,
                      isActive: true
                    };
                    const updated = [...socialLinks, newLink];
                    setSocialLinks(updated);
                    db.saveSocialLinks(updated, username);
                    showToast('تمت إضافة الرابط بنجاح');
                  }
                });
              }}
              className="px-4 py-2 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4 text-[#FFA800]" />
              <span>إضافة رابط جديد</span>
            </button>
          </div>

          <div className="space-y-4">
            {socialLinks.map((soc, idx) => (
              <div 
                key={soc.id} 
                className={`p-4 rounded-2xl border transition ${
                  soc.isActive !== false ? 'bg-[#FFF9EF] border-gray-200' : 'bg-gray-100 border-gray-300 opacity-70'
                } flex flex-col md:flex-row items-center gap-4`}
              >
                {/* Order */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveSocialLink(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveSocialLink(idx, 'down')}
                    disabled={idx === socialLinks.length - 1}
                    className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  value={soc.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSocialLinks(socialLinks.map(s => s.id === soc.id ? { ...s, title: val } : s));
                  }}
                  className="w-full md:w-1/3 px-3 py-2 bg-white rounded-xl text-sm font-bold border border-gray-300"
                  placeholder="عنوان الصفحة أو الجروب"
                />

                <input
                  type="text"
                  value={soc.url}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSocialLinks(socialLinks.map(s => s.id === soc.id ? { ...s, url: val } : s));
                  }}
                  className="w-full md:flex-1 px-3 py-2 bg-white rounded-xl text-sm border border-gray-300"
                  placeholder="الرابط https://..."
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حفظ التعديل',
                        message: `هل تريد حفظ التعديلات على "${soc.title}"؟`,
                        onConfirm: () => {
                          db.saveSocialLinks(socialLinks, username);
                          showToast('تم حفظ التعديل بنجاح');
                        }
                      });
                    }}
                    className="px-3 py-1.5 bg-[#960112] text-white rounded-xl text-xs font-bold hover:bg-[#74000E]"
                  >
                    حفظ
                  </button>

                  <button
                    onClick={() => {
                      const newStatus = soc.isActive === false ? true : false;
                      setConfirmAction({
                        title: newStatus ? 'إظهار الرابط' : 'إخفاء الرابط',
                        message: `هل تريد ${newStatus ? 'إظهار' : 'إخفاء'} الرابط "${soc.title}"؟`,
                        onConfirm: () => {
                          const updated = socialLinks.map(s => s.id === soc.id ? { ...s, isActive: newStatus } : s);
                          setSocialLinks(updated);
                          db.saveSocialLinks(updated, username);
                          showToast(newStatus ? 'تم إظهار الرابط للطلاب' : 'تم إخفاء الرابط بنجاح');
                        }
                      });
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      soc.isActive !== false ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                    }`}
                  >
                    {soc.isActive !== false ? 'ظاهر' : 'مخفي'}
                  </button>

                  <button
                    onClick={() => {
                      setConfirmAction({
                        title: 'حذف الرابط',
                        message: `هل أنت متأكد من حذف الرابط "${soc.title}"؟`,
                        onConfirm: () => {
                          const updated = socialLinks.filter(s => s.id !== soc.id);
                          setSocialLinks(updated);
                          db.saveSocialLinks(updated, username);
                          showToast('تم الحذف بنجاح');
                        }
                      });
                    }}
                    className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LAYOUT, STRUCTURE & COLORS (الهيكلة والتنسيق والألوان وإخفاء العناصر) */}
      {activeTab === 'layout' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#5E000B]">التحكم في الهيكلة، التنسيق والألوان</h2>
            <p className="text-xs text-gray-600">يمكنك إخفاء أو إظهار أجزاء من الموقع والتحكم في الألوان العامة.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#FFF9EF] p-6 rounded-2xl border border-gray-200">
            <div>
              <h3 className="text-sm font-black text-[#5E000B] mb-3">🎨 ألوان الموقع الأساسية</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">اللون الأساسي (الهيدر والأزرار):</label>
                  <input
                    type="color"
                    value={config.primaryColor || '#5E000B'}
                    onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                    className="w-10 h-10 rounded-xl border border-gray-300 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">اللون التمييزي:</label>
                  <input
                    type="color"
                    value={config.accentColor || '#FFA800'}
                    onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                    className="w-10 h-10 rounded-xl border border-gray-300 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#5E000B] mb-3">👁️ إظهار وإخفاء العناصر في الواجهة</h3>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showGpaCalculator !== false}
                    onChange={(e) => setConfig({ ...config, showGpaCalculator: e.target.checked })}
                    className="w-4 h-4 text-[#5E000B] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار حاسبة المعدل التراكمي في الصفحة</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showLoansCalculator !== false}
                    onChange={(e) => setConfig({ ...config, showLoansCalculator: e.target.checked })}
                    className="w-4 h-4 text-[#5E000B] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار حاسبة المنح والقروض في الصفحة</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showSidebar !== false}
                    onChange={(e) => setConfig({ ...config, showSidebar: e.target.checked })}
                    className="w-4 h-4 text-[#5E000B] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار القائمة الجانبية (الأقسام والخطط)</span>
                </label>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              setConfirmAction({
                title: 'تأكيد حفظ الهيكلة والألوان',
                message: 'هل تريد حفظ التعديلات على هيكلة الموقع وألوانه وتطبيقها فوراً؟',
                onConfirm: () => {
                  db.saveConfig(config, username);
                  showToast('تم حفظ الهيكلة والألوان بنجاح');
                  setTimeout(() => window.location.reload(), 800);
                }
              });
            }}
            className="px-6 py-3 bg-[#960112] hover:bg-[#74000E] text-white font-bold rounded-xl shadow transition"
          >
            حفظ الهيكلة والألوان
          </button>
        </div>
      )}

      {/* TAB 5: TEXTS & ANNOUNCEMENTS */}
      {activeTab === 'texts' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4">
            <div>
              <h2 className="text-xl font-black text-[#5E000B]">تعديل النصوص والعناوين</h2>
              <p className="text-xs text-gray-500 mt-1">
                {isMaster 
                  ? 'بصفتك الأدمن المخفي (المالك)، تمتلك الصلاحية المطلقة لتعديل جميع نصوص وبطاقات وعناوين الموقع بالكامل.' 
                  : 'بصفتك سوبر أدمن، يمكنك تعديل النصوص العامة المسموح بها كاسم الموقع ووصفه.'}
              </p>
            </div>
            <span className={`text-xs px-3 py-1 rounded-full font-bold self-start sm:self-auto ${
              isMaster ? 'bg-[#5E000B] text-[#FFA800] border border-[#FFA800]/40' : 'bg-gray-100 text-gray-700'
            }`}>
              {isMaster ? '👑 صلاحيات شاملة (أدمن مخفي)' : 'صلاحيات قياسية (سوبر أدمن)'}
            </span>
          </div>
          
          <div className="space-y-6">
            {/* 1. General Texts (Available for Super Admin and Master) */}
            <div className="bg-[#FFF9EF] p-5 rounded-2xl border border-[#EEDDBF] space-y-4">
              <h3 className="text-sm font-black text-[#5E000B] flex items-center gap-2">
                <span>📝 النصوص العامة للبوابة</span>
              </h3>
              <div>
                <label className="block text-xs font-bold text-[#5E000B] mb-1">اسم الموقع الرئيسي (في الهيدر)</label>
                <input
                  type="text"
                  value={config.siteTitle}
                  onChange={(e) => setConfig({ ...config, siteTitle: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white rounded-xl text-sm font-bold border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5E000B] mb-1">الوصف الفرعي للموقع</label>
                <input
                  type="text"
                  value={config.siteSubtitle}
                  onChange={(e) => setConfig({ ...config, siteSubtitle: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white rounded-xl text-sm font-bold border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                />
              </div>
            </div>

            {/* 2. Master Only Texts */}
            {isMaster ? (
              <>
                {/* Notice & Footer Texts */}
                <div className="bg-[#FFF9EF] p-5 rounded-2xl border border-[#EEDDBF] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-[#5E000B] flex items-center gap-2">
                      <span>📢 نصوص شريط التنويه وتذييل الصفحة الموحد</span>
                    </h3>
                    <span className="text-[10px] bg-[#5E000B] text-[#FFA800] px-2 py-0.5 rounded-md font-bold">
                      خاص بالادمن المخفي
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5E000B] mb-1">نص شريط التنويه (الشريط البيج أسفل الهيدر)</label>
                    <input
                      type="text"
                      value={config.announcementText || ''}
                      onChange={(e) => setConfig({ ...config, announcementText: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-medium border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5E000B] mb-1">نص تذييل الصفحة (المستطيل أسفل الشعارين)</label>
                    <textarea
                      rows={2}
                      value={config.footerText || ''}
                      onChange={(e) => setConfig({ ...config, footerText: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-medium border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                    />
                  </div>
                </div>

                {/* Calculators Cards Titles & Descriptions */}
                <div className="bg-[#FFF9EF] p-5 rounded-2xl border border-[#EEDDBF] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-[#5E000B] flex items-center gap-2">
                      <span>🧮 نصوص وعناوين بطاقات الحاسبات في الواجهة</span>
                    </h3>
                    <span className="text-[10px] bg-[#5E000B] text-[#FFA800] px-2 py-0.5 rounded-md font-bold">
                      خاص بالادمن المخفي
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#5E000B] mb-1">عنوان حاسبة المعدل الجامعي</label>
                      <input
                        type="text"
                        value={config.gpaCalculatorTitle || ''}
                        onChange={(e) => setConfig({ ...config, gpaCalculatorTitle: e.target.value })}
                        className="w-full px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5E000B] mb-1">وصف حاسبة المعدل الجامعي</label>
                      <input
                        type="text"
                        value={config.gpaCalculatorDesc || ''}
                        onChange={(e) => setConfig({ ...config, gpaCalculatorDesc: e.target.value })}
                        className="w-full px-4 py-2 bg-white rounded-xl text-xs border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5E000B] mb-1">عنوان حاسبة نقاط القروض والمنح</label>
                      <input
                        type="text"
                        value={config.loansCalculatorTitle || ''}
                        onChange={(e) => setConfig({ ...config, loansCalculatorTitle: e.target.value })}
                        className="w-full px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5E000B] mb-1">وصف حاسبة نقاط القروض والمنح</label>
                      <input
                        type="text"
                        value={config.loansCalculatorDesc || ''}
                        onChange={(e) => setConfig({ ...config, loansCalculatorDesc: e.target.value })}
                        className="w-full px-4 py-2 bg-white rounded-xl text-xs border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                      />
                    </div>
                  </div>
                </div>

                {/* Section Titles */}
                <div className="bg-[#FFF9EF] p-5 rounded-2xl border border-[#EEDDBF] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-[#5E000B] flex items-center gap-2">
                      <span>📌 عنوان قسم الصفحات والجروبات الرسمية</span>
                    </h3>
                    <span className="text-[10px] bg-[#5E000B] text-[#FFA800] px-2 py-0.5 rounded-md font-bold">
                      خاص بالادمن المخفي
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#5E000B] mb-1">نص عنوان القسم في الصفحة الرئيسية</label>
                    <input
                      type="text"
                      value={config.socialSectionTitle || ''}
                      onChange={(e) => setConfig({ ...config, socialSectionTitle: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-xs border border-gray-300 focus:outline-none focus:border-[#5E000B]"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                <span>🔒</span>
                <span>تعديل نصوص شريط التنويه، التذييل، بطاقات الحاسبات، وعناوين الأقسام محصور بصلاحيات الأدمن المخفي (المالك الرئيسي).</span>
              </div>
            )}

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'تأكيد الحفظ',
                  message: 'هل تريد حفظ التعديلات على النصوص والعناوين؟',
                  onConfirm: () => {
                    db.saveConfig(config, username);
                    showToast('تم حفظ التعديلات بنجاح!');
                  }
                });
              }}
              className="px-6 py-3 bg-[#960112] hover:bg-[#74000E] text-white font-bold rounded-xl shadow transition"
            >
              حفظ التعديلات
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: SNAPSHOTS & RESTORE (نسخ سابقة واستعادة إذا عدلوا بالغلط) */}
      {activeTab === 'backups' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#5E000B]">سجل النسخ السابقة واستعادة التعديلات</h2>
              <p className="text-xs text-gray-600">
                إذا تم تعديل أي عنصر بالخطأ، يمكنك اختيار أي نسخة سابقة أدناه واستعادتها فوراً للرجوع للحالة السابقة.
              </p>
            </div>

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'أخذ نسخة احتياطية',
                  message: 'هل تريد أخذ نسخة احتياطية جديدة الآن؟',
                  onConfirm: () => {
                    db.createSnapshot(`نسخة يدوية بواسطة ${username}`);
                    setSnapshots(db.getSnapshots());
                    showToast('تم أخذ نسخة احتياطية جديدة بنجاح!');
                  }
                });
              }}
              className="px-4 py-2 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-[#FFA800]" />
              <span>أخذ نسخة احتياطية الآن</span>
            </button>
          </div>

          <div className="space-y-3">
            {snapshots.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">لا توجد نسخ سابقة حتى الآن. يتم إنشاء نسخة تلقائياً مع كل تعديل.</p>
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
                        title: 'تأكيد الاستعادة والتراجع',
                        message: `هل أنت متأكد من استعادة النسخة المؤرخة في (${snap.timestamp})؟ سيتم استبدال البيانات الحالية والرجوع للنسخة السابقة.`,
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
                    className="px-4 py-2 bg-[#FFA800] hover:bg-[#e69800] text-[#5E000B] rounded-xl text-xs font-black shadow flex items-center gap-1.5"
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

      {/* TAB 7: USERS & PASSWORDS (الادمن المخفي) */}
      {activeTab === 'users' && isMaster && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#5E000B]">إدارة حسابات المسؤولين وكلمات المرور (الادمن المخفي)</h2>
            <p className="text-xs text-gray-600">يمكنك تعديل كلمات مرور وحسابات المسؤولين بالكامل.</p>
          </div>

          <div className="space-y-4">
            {users.map((usr) => {
              const isVis = showPasswordMap[usr.username] || false;
              return (
                <div key={usr.username} className="p-4 bg-[#FFF9EF] rounded-2xl border border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 w-full md:w-1/3">
                    <div className="font-bold text-sm text-[#5E000B]">{usr.fullName}</div>
                    <div className="text-xs text-gray-500">اسم المستخدم: {usr.username}</div>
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
                        className="w-full px-3 py-2 bg-white rounded-xl text-sm border border-gray-300"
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
                        title: 'تأكيد تعديل كلمة المرور',
                        message: `هل تريد حفظ التعديل على كلمة مرور الحساب "${usr.username}"؟`,
                        onConfirm: () => {
                          db.saveUsers(users);
                          showToast('تم حفظ كلمة المرور بنجاح');
                        }
                      });
                    }}
                    className="px-4 py-2 bg-[#960112] hover:bg-[#74000E] text-white rounded-xl text-xs font-bold"
                  >
                    حفظ
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 8: MASTER SOVEREIGN TOOLS (أدوات المالك السيادية) */}
      {activeTab === 'master_tools' && isMaster && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#5E000B]">أدوات المالك السيادية</h2>
            <p className="text-xs text-gray-600">تصدير كامل لقاعدة البيانات أو استعادة ضبط المصنع الشامل.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#FFF9EF] p-6 rounded-2xl border border-gray-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#5E000B] mb-2">تصدير قاعدة البيانات الشاملة (JSON)</h3>
                <p className="text-xs text-gray-600 mb-4">
                  تنزيل ملف نسخة احتياطية شامل لكافة الإعدادات والروابط والتصنيفات وحسابات المشرفين.
                </p>
              </div>
              <button
                onClick={() => {
                  const json = db.exportDatabaseJSON();
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `eng_committee_full_backup_${Date.now()}.json`;
                  a.click();
                  showToast('تم تنزيل النسخة الاحتياطية');
                }}
                className="w-full py-3 bg-[#FFA800] hover:bg-[#e69800] text-[#5E000B] font-black rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل النسخة الشاملة</span>
              </button>
            </div>

            <div className="bg-red-50 p-6 rounded-2xl border border-red-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-red-800 mb-2">إعادة ضبط المصنع الشاملة</h3>
                <p className="text-xs text-red-600 mb-4">
                  إعادة تعيين كافة البيانات إلى الإعدادات الأولية وإلغاء أي تعديلات تمت في الذاكرة.
                </p>
              </div>
              <button
                onClick={() => {
                  setConfirmAction({
                    title: 'تأكيد إعادة ضبط المصنع',
                    message: 'هل أنت متأكد تماماً من رغبتك في إعادة ضبط المصنع؟ سيتم مسح كافة التعديلات واستعادة الحالة الافتراضية.',
                    onConfirm: () => {
                      localStorage.clear();
                      window.location.reload();
                    }
                  });
                }}
                className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <ResetIcon className="w-4 h-4" />
                <span>إعادة ضبط المصنع</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: LOGS */}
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
