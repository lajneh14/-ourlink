import React, { useState, useEffect, useRef } from 'react';
import {
  Shield, BarChart3, Settings, Users, History, LogOut, Plus,
  Trash2, Save, Download, Eye, EyeOff, Check, RefreshCw,
  Layers, Share2, RotateCcw, Palette, ArrowUp, ArrowDown, Database,
  RotateCcw as ResetIcon, UploadCloud, XCircle, Star, FileText, ChevronDown, Paperclip, Upload,
  ArrowUpCircle, ArrowDownCircle, KeyRound, Calendar, Clock, GitBranch, Wrench
} from 'lucide-react';
import { db, DatabaseSnapshot, UserAccountsBackup } from '../services/db';
import {
  AcademicEvent,
  Category,
  CustomCategoryIcon,
  ContentDisplayMode,
  ContentFormatMode,
  DepartmentConfig,
  HeroStatConfig,
  MenuDirectoryItem,
  Resource,
  ResourceAttachment,
  ResourcePresentationStyle,
  ResourceType,
  SiteConfig,
  SocialLink,
  SubSpecDisplayMode,
  SubSpecField,
  SubSpecFieldKind,
  SubSpecFieldStyle,
  SubSpecSectionVisibility,
  SubSpecializationConfig,
  UserAccount,
} from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { initialConfig } from '../data/initialData';
import {
  ACADEMIC_EVENTS,
  getCountdownParts,
  isCalendarCategory,
  resolveTopCalendarEvents,
} from '../data/academicEvents';
import { ConfirmModal } from './ConfirmModal';
import { SOCIAL_ICON_OPTIONS, renderSocialIcon, getSocialIconLabel } from '../utils/socialIcons';
import { renderCategoryIcon, getCategoryIconLabel } from '../utils/categoryIcons';
import { CategoryIconPickerModal, CustomIconsLibraryPanel } from './CategoryIconManager';
import { generateCryptoPassword, hashPassword, safeJsonParse } from '../utils/cryptoSecurity';
import { validateAdminPassword } from '../services/securityGuard';
import { FooterSettingsPanel } from './FooterSettingsPanel';
import {
  AdminWorkspacePicker,
  AdminWorkspaceTarget,
  GpaCalculatorAdminWorkspace,
  LoansCalculatorAdminWorkspace,
} from './CalculatorAdminWorkspaces';

interface AdminDashboardProps {
  role: 'admin' | 'super_admin' | 'master_owner';
  username: string;
  onLogout: () => void;
  onDataUpdated?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ role, username, onLogout, onDataUpdated }) => {
  const isMaster = role === 'master_owner';
  const isSuper = role === 'super_admin' || isMaster;
  const canEditContent = role === 'admin' || isSuper;

  const [activeTab, setActiveTab] = useState<string>('categories');
  const [adminWorkspace, setAdminWorkspace] = useState<AdminWorkspaceTarget>(
    isSuper ? 'picker' : 'portal'
  );

  // Working states: Master edits live DB; Admin & Super Admin edit Draft
  const initialDraft = !isMaster ? db.getDraft() : null;
  const [config, setConfig] = useState<SiteConfig>(initialDraft ? initialDraft.config : db.getConfig());
  const [categories, setCategories] = useState<Category[]>(initialDraft ? initialDraft.categories : db.getCategories());
  const [resources, setResources] = useState<Resource[]>(initialDraft ? initialDraft.resources : db.getResources());
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialDraft ? initialDraft.socialLinks : db.getSocialLinks());
  const [isDraftPending, setIsDraftPending] = useState<boolean>(db.isDraftPending());

  const [users, setUsers] = useState<UserAccount[]>(db.getUsers());
  const [userBackups, setUserBackups] = useState<UserAccountsBackup[]>(db.getUserBackups());
  const [userBackupLabel, setUserBackupLabel] = useState('');
  const [snapshots, setSnapshots] = useState<DatabaseSnapshot[]>(db.getSnapshots());
  const [analytics, setAnalytics] = useState(db.getAnalytics());

  // Expanded category & resource attachment panels & social icon picker in AdminDashboard
  const [expandedCatAdmin, setExpandedCatAdmin] = useState<string | null>(null);
  const [expandedDeptAdmin, setExpandedDeptAdmin] = useState<string | null>(null);
  const [expandedResAttach, setExpandedResAttach] = useState<Record<string, boolean>>({});
  const [openIconPickerId, setOpenIconPickerId] = useState<string | null>(null);
  const [iconPickerCatId, setIconPickerCatId] = useState<string | null>(null);

  // Add new admin user form state (Master only)
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'super_admin'>('admin');

  // New-password drafting state (stored hashes are never decrypted or rendered as plaintext)
  const [newPasswordMap, setNewPasswordMap] = useState<Record<string, string>>({});
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [hasUnsavedUserEdits, setHasUnsavedUserEdits] = useState<boolean>(false);
  const hasUnsavedUserEditsRef = useRef<boolean>(false);
  useEffect(() => {
    hasUnsavedUserEditsRef.current = hasUnsavedUserEdits;
  }, [hasUnsavedUserEdits]);

  // Confirmation modal & toast
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => void | Promise<void> } | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      await db.ensureReady();
      await db.refreshAdminCollections();
      if (!hasUnsavedUserEditsRef.current) {
        setUsers(db.getUsers());
      }
      setUserBackups(db.getUserBackups());
    })();
    const syncDashboardLists = () => {
      setAnalytics(db.getAnalytics());
      setSnapshots(db.getSnapshots());
      if (!hasUnsavedUserEditsRef.current) {
        setUsers(db.getUsers());
      }
      setUserBackups(db.getUserBackups());
      setIsDraftPending(db.isDraftPending());
    };
    window.addEventListener('eng_db_updated', syncDashboardLists);
    return () => window.removeEventListener('eng_db_updated', syncDashboardLists);
  }, []);

  useEffect(() => {
    if (activeTab === 'analytics') {
      void db.fetchLatestAnalyticsFromCloud().then((fresh) => {
        setAnalytics(fresh);
      });
    }
  }, [activeTab]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const syncAfterSave = (isDraftOnly: boolean) => {
    setSnapshots(db.getSnapshots());
    setIsDraftPending(db.isDraftPending());
    if (!isDraftOnly) {
      onDataUpdated?.();
    }
  };

  const reloadWorkingFromLive = () => {
    setConfig(db.getConfig());
    setCategories(db.getCategories());
    setResources(db.getResources());
    setSocialLinks(db.getSocialLinks());
    setIsDraftPending(db.isDraftPending());
    setSnapshots(db.getSnapshots());
    setAnalytics(db.getAnalytics());
    setUsers(db.getUsers());
    setHasUnsavedUserEdits(false);
    setUserBackups(db.getUserBackups());
  };

  // Move Category Up / Down
  const moveCategory = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === categories.length - 1)) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const item = categories[index];
    const targetItem = categories[targetIndex];
    setConfirmAction({
      title: 'تغيير ترتيب القسم',
      message: `هل أنت متأكد من تغيير ترتيب القسم "${item.name}"؟`,
      onConfirm: () => {
        const newCats = [...categories];
        newCats[index] = targetItem;
        newCats[targetIndex] = item;
        const ordered = newCats.map((c, idx) => ({ ...c, order: idx + 1 }));
        setCategories(ordered);
        const draftOnly = false;
        db.saveCategories(ordered, username, draftOnly);
        syncAfterSave(draftOnly);
        showToast(draftOnly ? 'تم حفظ الترتيب في المسودة' : 'تم تغيير الترتيب وتطبيقه على الموقع');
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
      message: `هل أنت متأكد من تغيير ترتيب الرابط "${item.title}"؟`,
      onConfirm: () => {
        const newLinks = [...socialLinks];
        newLinks[index] = targetItem;
        newLinks[targetIndex] = item;
        const ordered = newLinks.map((s, idx) => ({ ...s, order: idx + 1 }));
        setSocialLinks(ordered);
        const draftOnly = false;
        db.saveSocialLinks(ordered, username, draftOnly);
        syncAfterSave(draftOnly);
        showToast(draftOnly ? 'تم حفظ الترتيب في المسودة' : 'تم تغيير الترتيب وتطبيقه على الموقع');
      }
    });
  };

  const roleLabel = (r: UserAccount['role']) => {
    if (r === 'master_owner') return 'الأدمن المخفي (المالك الرئيسي)';
    if (r === 'super_admin') return 'سوبر أدمن';
    return 'أدمن';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fadeIn">

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#3F0007] text-[#FFA800] px-6 py-3 rounded-2xl shadow-2xl border-2 border-[#FFA800] font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-5 h-5" />
          <span>{toast}</span>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <ConfirmModal
          title={confirmAction.title}
          message={confirmAction.message}
          isBusy={isConfirmBusy}
          onConfirm={async () => {
            if (isConfirmBusy) return;
            setIsConfirmBusy(true);
            try {
              await confirmAction.onConfirm();
            } catch {
              showToast('تعذر إتمام العملية؛ يرجى إعادة المحاولة');
            } finally {
              setIsConfirmBusy(false);
              setConfirmAction(null);
            }
          }}
          onCancel={() => {
            if (!isConfirmBusy) setConfirmAction(null);
          }}
        />
      )}

      {/* Top Banner */}
      <div className="bg-[#3F0007] text-white rounded-3xl p-6 md:p-8 mb-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border-2 border-[#FFA800]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[#FFA800] text-[#3F0007] rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black">لوحة تحكم المسؤولين</h1>
              <span className="bg-[#6A000C] text-[#FFA800] text-xs px-3 py-1 rounded-full border border-[#FFA800]/40 font-bold">
                {isMaster
                  ? 'الأدمن المخفي (المالك الرئيسي - صلاحيات مطلقة)'
                  : isSuper
                  ? 'سوبر أدمن (تحكم كامل بالمحتوى وطرق العرض)'
                  : 'أدمن (تحكم كامل بالمحتوى وطرق العرض)'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <p className="text-xs text-[#FDF7ED]/80">
                المستخدم الحالي: <span className="font-bold text-[#FFA800]">{username}</span>
              </p>
              {isSuper && (
                <span className="text-[11px] font-black px-2.5 py-0.5 rounded-lg bg-white/10 text-[#FFA800] border border-[#FFA800]/30">
                  {adminWorkspace === 'picker'
                    ? 'اختيار القسم (3 واجهات)'
                    : adminWorkspace === 'loans'
                    ? 'القسم النشط: حاسبة القروض والمنح'
                    : adminWorkspace === 'gpa'
                    ? 'القسم النشط: حاسبة المعدل الجامعي'
                    : 'القسم النشط: الواجهة الرئيسية للبوابة'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuper && adminWorkspace !== 'picker' && (
            <button
              type="button"
              onClick={() => setAdminWorkspace('picker')}
              className="px-4 py-2.5 bg-[#FFA800] hover:bg-[#e59800] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-1.5 transition shadow cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-4 h-4" />
              <span>تبديل القسم (3 واجهات)</span>
            </button>
          )}
          <button
            onClick={async () => {
              const synced = await db.syncLiveToCloud(username);
              await db.refreshAdminCollections();
              setConfig(db.getConfig());
              setCategories(db.getCategories());
              setResources(db.getResources());
              setSocialLinks(db.getSocialLinks());
              setAnalytics(db.getAnalytics());
              setSnapshots(db.getSnapshots());
              if (!hasUnsavedUserEditsRef.current) {
                setUsers(db.getUsers());
              }
              setUserBackups(db.getUserBackups());
              showToast(synced ? 'تم تحديث ومزامنة البيانات مع السحابة بنجاح' : 'تم تحديث البيانات المحلية (تأكد من الاتصال للمزامنة السحابية)');
            }}
            className="px-4 py-2.5 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center gap-2 transition border border-[#FFA800]/30 shadow whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 text-[#FFA800]" />
            <span>تحديث</span>
          </button>
          <button
            onClick={onLogout}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {isSuper && adminWorkspace === 'picker' && (
        <AdminWorkspacePicker
          config={config}
          onSelect={(target) => setAdminWorkspace(target)}
        />
      )}

      {isSuper && adminWorkspace === 'loans' && (
        <LoansCalculatorAdminWorkspace
          config={config}
          setConfig={setConfig}
          onBackToPicker={() => setAdminWorkspace('picker')}
          onRequestConfirm={(title, message, onConfirm) =>
            setConfirmAction({ title, message, onConfirm })
          }
          onSaveConfig={(nextConfig, msg) => {
            setConfig(nextConfig);
            const ok = db.saveConfig(nextConfig, username, false);
            if (!ok) {
              showToast('تعذر الحفظ: مساحة التخزين المحلية للمتصفح ممتلئة');
              return;
            }
            syncAfterSave(false);
            showToast(msg || 'تم حفظ تعديلات حاسبة القروض والمنح بنجاح!');
          }}
        />
      )}

      {isSuper && adminWorkspace === 'gpa' && (
        <GpaCalculatorAdminWorkspace
          config={config}
          setConfig={setConfig}
          onBackToPicker={() => setAdminWorkspace('picker')}
          onRequestConfirm={(title, message, onConfirm) =>
            setConfirmAction({ title, message, onConfirm })
          }
          onSaveConfig={(nextConfig, msg) => {
            setConfig(nextConfig);
            const ok = db.saveConfig(nextConfig, username, false);
            if (!ok) {
              showToast('تعذر الحفظ: مساحة التخزين المحلية للمتصفح ممتلئة');
              return;
            }
            syncAfterSave(false);
            showToast(msg || 'تم حفظ تعديلات حاسبة المعدل الجامعي بنجاح!');
          }}
        />
      )}

      {adminWorkspace === 'portal' && (
        <>

      {/* Draft Publish Banner for Admin & Super Admin */}
      {!isMaster && canEditContent && isDraftPending && (
        <div className="mb-6 bg-amber-50 border-2 border-[#FFA800] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md animate-fadeIn">
          <div>
            <div className="font-black text-sm text-[#3F0007]">يوجد تعديلات محفوظة كمسودة (غير منشورة بعد)</div>
            <p className="text-xs text-gray-700 mt-0.5">
              تعديلاتك تُحفظ مؤقتاً في المسودة ولن تظهر للطلاب حتى تضغط على "رفع على الموقع وتعميمه".
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => {
                setConfirmAction({
                  title: 'رفع التعديلات وتعميمها',
                  message: 'هل أنت متأكد من رفع المسودة وتعميم جميع التعديلات على الموقع الرسمي للطلاب الآن؟',
                  onConfirm: () => {
                    db.publishDraft(username);
                    reloadWorkingFromLive();
                    onDataUpdated?.();
                    showToast('تم رفع التعديلات وتعميمها على الموقع بنجاح!');
                  }
                });
              }}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow"
            >
              <UploadCloud className="w-4 h-4" />
              <span>رفع على الموقع وتعميمه</span>
            </button>
            <button
              onClick={() => {
                setConfirmAction({
                  title: 'إلغاء المسودة',
                  message: 'هل أنت متأكد من إلغاء كافة تعديلات المسودة والرجوع للنسخة الحالية على الموقع؟',
                  onConfirm: () => {
                    db.discardDraft(username);
                    reloadWorkingFromLive();
                    showToast('تم إلغاء المسودة والرجوع للنسخة المنشورة');
                  }
                });
              }}
              className="px-3 py-2.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center gap-1"
            >
              <XCircle className="w-4 h-4" />
              <span>إلغاء</span>
            </button>
          </div>
        </div>
      )}

      {/* وضع تعطيل الموقع والصيانة (حصرياً للسوبر أدمن والأدمن المخفي) */}
      {isSuper && (
        <div
          className={`mb-6 rounded-2xl p-4 sm:p-5 border-2 transition-colors shadow-sm ${
            config.maintenanceMode
              ? 'bg-red-50 border-[#6A000C]'
              : 'bg-[#FFFCF6] border-[#ECDBC0]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Wrench className="w-4 h-4 text-[#6A000C] shrink-0" />
                <span className="text-sm font-black text-[#3F0007]">
                  حالة الموقع ووضع الصيانة (للسوبر أدمن والمخفي)
                </span>
                <span
                  className={`text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                    config.maintenanceMode
                      ? 'bg-[#6A000C] text-white'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {config.maintenanceMode ? 'معطّل — وضع الصيانة مفعّل' : 'يعمل بشكل طبيعي'}
                </span>
              </div>
              <p className="text-xs text-gray-600">
                عند التفعيل يتعطّل الموقع مؤقتاً للزوار وتظهر عبارة «الموقع تحت الصيانة» مع عرض روابط اللجنة فقط.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
              <input
                type="text"
                value={config.maintenanceMessage ?? 'الموقع تحت الصيانة حالياً، نعود قريباً لخدمتكم — يمكنكم متابعة روابط اللجنة أدناه.'}
                onChange={(e) => setConfig({ ...config, maintenanceMessage: e.target.value })}
                placeholder="جملة وضع الصيانة (مثال: الموقع تحت الصيانة حالياً...)"
                className="flex-1 px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-xs font-medium text-[#1F0A0C]"
              />

              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !config.maintenanceMode;
                  setConfirmAction({
                    title: nextEnabled ? 'تأكيد تعطيل الموقع (وضع الصيانة)' : 'إلغاء وضع الصيانة وتفعيل الموقع',
                    message: nextEnabled
                      ? 'سيظهر للزوار عبارة «الموقع تحت الصيانة» مع روابط اللجنة فقط حتى تقوم بإلغائه. هل تريد المتابعة؟'
                      : 'سيعود الموقع للعمل بكامل أقسامه وخدماته للجميع. هل تريد المتابعة؟',
                    onConfirm: () => {
                      const nextConfig: SiteConfig = {
                        ...config,
                        maintenanceMode: nextEnabled,
                        maintenanceMessage:
                          (config.maintenanceMessage || '').trim() ||
                          'الموقع تحت الصيانة حالياً، نعود قريباً لخدمتكم — يمكنكم متابعة روابط اللجنة أدناه.',
                      };
                      setConfig(nextConfig);
                      const ok = db.saveConfig(nextConfig, username, false);
                      if (!ok) {
                        showToast('تعذر حفظ حالة الموقع في مساحة التخزين المحلية');
                        return;
                      }
                      syncAfterSave(false);
                      showToast(
                        nextEnabled
                          ? 'تم تعطيل الموقع وتفعيل وضع الصيانة (تظهر روابط اللجنة فقط)'
                          : 'تم إعادة تفعيل الموقع للزوار بنجاح'
                      );
                    },
                  });
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition shadow cursor-pointer shrink-0 ${
                  config.maintenanceMode
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#6A000C] hover:bg-[#480008] text-white'
                }`}
              >
                {config.maintenanceMode ? 'إلغاء الصيانة وتشغيل الموقع' : 'تعطيل الموقع (تحت الصيانة)'}
              </button>

              {config.maintenanceMode && (
                <button
                  type="button"
                  onClick={() => {
                    const nextConfig: SiteConfig = {
                      ...config,
                      maintenanceMessage:
                        (config.maintenanceMessage || '').trim() ||
                        'الموقع تحت الصيانة حالياً، نعود قريباً لخدمتكم — يمكنكم متابعة روابط اللجنة أدناه.',
                    };
                    setConfig(nextConfig);
                    db.saveConfig(nextConfig, username, false);
                    syncAfterSave(false);
                    showToast('تم حفظ نص رسالة الصيانة');
                  }}
                  className="px-3.5 py-2.5 bg-[#FFA800] hover:bg-[#e69800] text-[#3F0007] rounded-xl text-xs font-black cursor-pointer shrink-0"
                >
                  حفظ النص
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8 bg-white p-2 rounded-2xl shadow-md border border-gray-200">
        {canEditContent && (
          <>
            <button
              onClick={() => setActiveTab('categories')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'categories' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Layers className="w-4 h-4 text-[#FFA800]" />
              <span>خدماتنا والمحتويات وطرق العرض</span>
            </button>

            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'calendar' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Calendar className="w-4 h-4 text-[#FFA800]" />
              <span>التقويم الجامعي</span>
            </button>

            <button
              onClick={() => setActiveTab('departments')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'departments' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Settings className="w-4 h-4 text-[#FFA800]" />
              <span>الأقسام الهندسية والتخصصات</span>
            </button>

            <button
              onClick={() => setActiveTab('social')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'social' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Share2 className="w-4 h-4 text-[#FFA800]" />
              <span>الصفحات والجروبات</span>
            </button>

            <button
              onClick={() => setActiveTab('layout')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'layout' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Palette className="w-4 h-4 text-[#FFA800]" />
              <span>الهيكلة والألوان</span>
            </button>

            <button
              onClick={() => setActiveTab('texts')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'texts' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Settings className="w-4 h-4 text-[#FFA800]" />
              <span>النصوص والدليل الجانبي</span>
            </button>
          </>
        )}

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
            activeTab === 'analytics' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-[#FFA800]" />
          <span>التحليلات العامة</span>
        </button>

        {isSuper && (
          <>
            <button
              onClick={() => setActiveTab('footer')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'footer' ? 'bg-[#3F0007] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Palette className="w-4 h-4 text-[#FFA800]" />
              <span>الفوتر والتجربة البصرية</span>
            </button>

            <button
              onClick={() => setActiveTab('backups')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'backups' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <RotateCcw className="w-4 h-4 text-[#FFA800]" />
              <span>النسخ والاستعادة</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'users' ? 'bg-[#3F0007] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Users className="w-4 h-4 text-[#FFA800]" />
              <span>{isMaster ? 'إدارة الأدمنز وكلمات السر' : 'قائمة المشرفين'}</span>
            </button>

            {isMaster && (
              <button
                onClick={() => setActiveTab('master_tools')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'master_tools' ? 'bg-[#3F0007] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Database className="w-4 h-4 text-[#FFA800]" />
                <span>أدوات المالك</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'logs' ? 'bg-[#6A000C] text-white shadow' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <History className="w-4 h-4 text-[#FFA800]" />
              <span>سجل العمليات</span>
            </button>
          </>
        )}
      </div>

      {/* TAB 1: ANALYTICS */}
      {activeTab === 'analytics' && (() => {
        const deptVisits = [...(analytics.departmentVisits || [])].sort((a, b) => b.count - a.count);
        const subVisits = [...(analytics.specializationVisits || [])].sort((a, b) => b.count - a.count);
        const catVisits = [...(analytics.categoryVisits || [])].sort((a, b) => b.count - a.count);
        const totalSpecEntries =
          deptVisits.reduce((sum, d) => sum + (d.count || 0), 0) +
          subVisits.reduce((sum, s) => sum + (s.count || 0), 0);

        return (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-[#3F0007]">تحليلات البوابة</h2>
                <p className="text-xs text-gray-600">
                  عدد الزوار الحقيقيين، وين دخلوا في البوابة، وعلى أي قسم أو تخصص في حال دخلوا التخصصات.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    void db.fetchLatestAnalyticsFromCloud().then((fresh) => {
                      setAnalytics(fresh);
                      showToast('تم تحديث التحليلات من السحابة');
                    });
                  }}
                  className="px-4 py-2 bg-[#F9F1E2] hover:bg-[#F3E6CE] border border-[#6A000C]/45 text-[#3F0007] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#6A000C]" />
                  <span>تحديث</span>
                </button>
                {isMaster && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAction({
                        title: 'تصفير الإحصائيات',
                        message: 'هل أنت متأكد من تصفير جميع عدادات الزيارات والبدء من الصفر؟',
                        onConfirm: () => {
                          db.resetAnalytics();
                          setAnalytics(db.getAnalytics());
                          showToast('تم تصفير الإحصائيات بنجاح');
                        },
                      });
                    }}
                    className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ResetIcon className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>
                )}
              </div>
            </div>

            {/* عدد الزوار فقط + ملخص سريع للدخول إلى التخصصات */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#6A000C]/30 flex items-center justify-between gap-4">
                <div>
                  <div className="text-gray-500 text-xs font-bold mb-1">عدد الزوار</div>
                  <div className="text-3xl font-black text-[#6A000C]">{analytics.totalVisits}</div>
                </div>
                <div className="text-xs space-y-1 text-gray-700 font-bold text-left">
                  <div>هاتف: <span className="text-[#6A000C]">{analytics.deviceStats.mobile}</span></div>
                  <div>كمبيوتر: <span className="text-[#6A000C]">{analytics.deviceStats.desktop}</span></div>
                  <div>تابلت: <span className="text-[#6A000C]">{analytics.deviceStats.tablet}</span></div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#6A000C]/30 flex items-center justify-between gap-4">
                <div>
                  <div className="text-gray-500 text-xs font-bold mb-1">الدخول على الأقسام والتخصصات</div>
                  <div className="text-3xl font-black text-[#6A000C]">{totalSpecEntries}</div>
                </div>
                <div className="text-xs space-y-1 text-gray-700 font-bold text-left">
                  <div>الأقسام: <span className="text-[#6A000C]">{deptVisits.reduce((s, d) => s + d.count, 0)}</span></div>
                  <div>التخصصات: <span className="text-[#6A000C]">{subVisits.reduce((s, x) => s + x.count, 0)}</span></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* وين دخل الزوار */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-4">
                <h3 className="text-sm font-black text-[#3F0007]">وين دخل الزوار (خدماتنا وأقسام البوابة)</h3>
                {catVisits.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">لا توجد زيارات مسجلة بعد</p>
                ) : (
                  <div className="space-y-2">
                    {catVisits.map((cv) => {
                      const catName =
                        categories.find((c) => c.id === cv.categoryId)?.name ||
                        (cv.categoryId === 'specializations' ? 'الأقسام الهندسية' : cv.categoryId);
                      return (
                        <div
                          key={cv.categoryId}
                          className="flex items-center justify-between text-xs bg-[#FFFCF6] px-3 py-2.5 rounded-xl border border-[#F6EBDA]"
                        >
                          <span className="font-bold text-[#3F0007] truncate">{catName}</span>
                          <span className="font-black text-[#6A000C] shrink-0">{cv.count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* أي قسم أو تخصص دخلوا */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-4">
                <h3 className="text-sm font-black text-[#3F0007]">التخصصات التي دخلها الزوار</h3>
                {deptVisits.length === 0 && subVisits.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">لم يدخل أي زائر على التخصصات بعد</p>
                ) : (
                  <div className="space-y-4">
                    {deptVisits.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-black text-gray-500">الأقسام الهندسية</div>
                        {deptVisits.map((dv) => (
                          <div
                            key={dv.deptId}
                            className="flex items-center justify-between text-xs bg-[#FFFCF6] px-3 py-2.5 rounded-xl border border-[#F6EBDA]"
                          >
                            <span className="font-bold text-[#3F0007] truncate">{dv.name || dv.deptId}</span>
                            <span className="font-black text-[#6A000C] shrink-0">{dv.count}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {subVisits.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-gray-100">
                        <div className="text-[11px] font-black text-gray-500">التخصصات الفرعية</div>
                        {subVisits.map((sv) => (
                          <div
                            key={sv.subId}
                            className="flex items-center justify-between text-xs bg-[#F9F1E2] px-3 py-2.5 rounded-xl border border-[#ECDBC0]"
                          >
                            <span className="font-bold text-[#3F0007] truncate">{sv.name || sv.subId}</span>
                            <span className="font-black text-[#6A000C] shrink-0">{sv.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: CATEGORIES & RESOURCES */}
      {activeTab === 'categories' && canEditContent && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#3F0007]">إدارة قسم «خدماتنا» والمحتويات والأيقونات</h2>
              <p className="text-xs text-gray-600">تحكم باسم ووصف قسم خدماتنا، وأيقونة كل خدمة (مفرغة الخلفية بالخمري)، أو أضف أيقونات جديدة بحرية كاملة.</p>
            </div>

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'إضافة قسم جديد',
                  message: 'هل تريد إضافة قسم جديد إلى القائمة الجانبية؟',
                  onConfirm: () => {
                    const newCat: Category = {
                      id: 'cat-' + Date.now(),
                      name: 'قسم جديد',
                      description: 'وصف القسم الجديد',
                      iconName: 'Layers',
                      color: '#3F0007',
                      order: categories.length + 1,
                      isActive: true
                    };
                    const updated = [...categories, newCat];
                    setCategories(updated);
                    const draftOnly = false;
                    db.saveCategories(updated, username, draftOnly);
                    syncAfterSave(draftOnly);
                    showToast(draftOnly ? 'تمت إضافة القسم إلى المسودة' : 'تمت إضافة القسم الجديد بنجاح');
                  }
                });
              }}
              className="px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow shrink-0"
            >
              <Plus className="w-4 h-4 text-[#FFA800]" />
              <span>إضافة قسم جديد</span>
            </button>
          </div>

          {/* Global Visibility Control Bar for Departments & Study Plans */}
          <div className="p-4 rounded-2xl bg-[#FFFCF6] border-2 border-[#ECDBC0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                config.showSidebar !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
              }`}>
                {config.showSidebar !== false ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-xs sm:text-sm font-black text-[#3F0007]">
                  ظهور قائمة "الأقسام والخطط الدراسية" في الصفحة الرئيسية:
                  <span className={`mr-2 inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                    config.showSidebar !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                  }`}>
                    {config.showSidebar !== false ? 'ظاهرة للطلاب' : 'مخفية عن الطلاب'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 mt-0.5">
                  تحكم بإظهار أو إخفاء صندوق الأقسام والخطط الدراسية بالكامل من واجهة الطلاب.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextShow = config.showSidebar === false;
                  setConfirmAction({
                    title: nextShow ? 'إظهار قائمة الأقسام والخطط الدراسية' : 'إخفاء قائمة الأقسام والخطط الدراسية',
                    message: nextShow
                      ? 'هل تريد إظهار قائمة "الأقسام والخطط الدراسية" في الصفحة الرئيسية للطلاب؟'
                      : 'هل تريد إخفاء قائمة "الأقسام والخطط الدراسية" بالكامل من الصفحة الرئيسية للطلاب؟',
                    onConfirm: () => {
                      const updatedConfig = { ...config, showSidebar: nextShow };
                      setConfig(updatedConfig);
                      const draftOnly = false;
                      db.saveConfig(updatedConfig, username, draftOnly);
                      syncAfterSave(draftOnly);
                      showToast(
                        draftOnly
                          ? (nextShow ? 'تم تفعيل إظهار القائمة في المسودة' : 'تم حفظ إخفاء القائمة في المسودة')
                          : (nextShow ? 'تم إظهار قائمة الأقسام والخطط الدراسية' : 'تم إخفاء قائمة الأقسام والخطط الدراسية')
                      );
                    }
                  });
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition ${
                  config.showSidebar !== false
                    ? 'bg-red-100 hover:bg-red-200 text-red-800 border border-red-200'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {config.showSidebar !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{config.showSidebar !== false ? 'إخفاء القائمة بالكامل' : 'إظهار القائمة بالكامل'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmAction({
                    title: 'إظهار جميع الأقسام',
                    message: 'هل تريد تفعيل ظهور جميع الأقسام والخطط في القائمة؟',
                    onConfirm: () => {
                      const updated = categories.map(c => ({ ...c, isActive: true }));
                      setCategories(updated);
                      const draftOnly = false;
                      db.saveCategories(updated, username, draftOnly);
                      syncAfterSave(draftOnly);
                      showToast(draftOnly ? 'تم إظهار جميع الأقسام في المسودة' : 'تم إظهار جميع الأقسام');
                    }
                  });
                }}
                className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>إظهار كل الأقسام</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmAction({
                    title: 'إخفاء جميع الأقسام',
                    message: 'هل تريد إخفاء جميع الأقسام من القائمة؟',
                    onConfirm: () => {
                      const updated = categories.map(c => ({ ...c, isActive: false }));
                      setCategories(updated);
                      const draftOnly = false;
                      db.saveCategories(updated, username, draftOnly);
                      syncAfterSave(draftOnly);
                      showToast(draftOnly ? 'تم إخفاء جميع الأقسام في المسودة' : 'تم إخفاء جميع الأقسام');
                    }
                  });
                }}
                className="px-3 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء كل الأقسام</span>
              </button>
            </div>
          </div>

          {/* تحرير عنوان ووصف قسم "خدماتنا" (متاح للأدمن والسوبر أدمن) */}
          <div className="p-4 rounded-2xl bg-[#FFFCF6] border border-[#ECDBC0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-black text-[#3F0007]">
                  عنوان ووصف قسم «خدماتنا» في الصفحة الرئيسية
                </h3>
                <p className="text-[11px] text-gray-600">
                  يمكن للأدمن والسوبر أدمن تعديل العنوان والوصف مباشرة وتطبيقهما على الموقع.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updatedConfig = {
                    ...config,
                    sectionsTitle: (config.sectionsTitle ?? PORTAL_CONFIG.sectionsTitle).trim() || PORTAL_CONFIG.sectionsTitle,
                    sectionsSubtitle: (config.sectionsSubtitle ?? '').trim(),
                  };
                  setConfig(updatedConfig);
                  db.saveConfig(updatedConfig, username, false);
                  syncAfterSave(false);
                  showToast('تم حفظ عنوان ووصف قسم خدماتنا بنجاح');
                }}
                className="px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5 text-[#FFA800]" />
                <span>حفظ العنوان والوصف</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#3F0007]">اسم القسم</label>
                <input
                  type="text"
                  value={config.sectionsTitle ?? PORTAL_CONFIG.sectionsTitle}
                  onChange={(e) => setConfig({ ...config, sectionsTitle: e.target.value })}
                  placeholder="خدماتنا"
                  className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[11px] font-bold text-[#3F0007]">الوصف أسفل العنوان</label>
                <input
                  type="text"
                  value={config.sectionsSubtitle ?? initialConfig.sectionsSubtitle ?? ''}
                  onChange={(e) => setConfig({ ...config, sectionsSubtitle: e.target.value })}
                  placeholder="اختر الخدمة التي تحتاجها للوصول إلى الخطط والأدلة والملفات الأكاديمية المعتمدة."
                  className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                />
              </div>
            </div>
          </div>

          {/* مكتبة الأيقونات المخصصة (إضافة / رفع / تعديل التلوين / حذف) */}
          <CustomIconsLibraryPanel
            customIcons={config.customCategoryIcons || []}
            onSaveCustomIcons={(nextIcons: CustomCategoryIcon[]) => {
              const updatedConfig = { ...config, customCategoryIcons: nextIcons };
              setConfig(updatedConfig);
              db.saveConfig(updatedConfig, username, false);
              syncAfterSave(false);
              showToast('تم تحديث مكتبة الأيقونات المخصصة');
            }}
            onError={(msg) => showToast(msg)}
          />

          <div className="space-y-4">
            {categories.map((cat, idx) => {
              const catResources = resources.filter(r => r.categoryId === cat.id);
              const visibleCatResourcesCount = catResources.filter(r => r.isAvailable !== false).length;
              const isCatExpanded = expandedCatAdmin === cat.id;

              return (
                <div
                  key={cat.id}
                  className={`rounded-2xl border transition ${
                    cat.isActive ? 'bg-[#FFFCF6] border-gray-200' : 'bg-gray-100 border-gray-300 opacity-80'
                  }`}
                >
                  <div className="p-4 flex flex-col md:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 shrink-0">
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
                      <button
                        type="button"
                        onClick={() => setIconPickerCatId(cat.id)}
                        className="h-9 px-2.5 bg-white border border-[#6A000C]/40 hover:border-[#6A000C] hover:bg-[#F9F1E2] rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                        title={`تغيير الأيقونة (${getCategoryIconLabel(cat.iconName, config.customCategoryIcons, cat.id)})`}
                      >
                        {renderCategoryIcon(cat.iconName, 'w-5 h-5 text-[#6A000C] shrink-0', {
                          catId: cat.id,
                          customIcons: config.customCategoryIcons,
                        })}
                        <span className="text-[10.5px] font-bold text-[#6A000C] hidden sm:inline">أيقونة</span>
                      </button>
                    </div>

                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategories(categories.map(c => c.id === cat.id ? { ...c, name: val } : c));
                      }}
                      className="font-bold text-sm bg-white px-3 py-2 rounded-xl border border-gray-300 w-full md:w-1/4"
                      placeholder="اسم الخدمة / القسم"
                    />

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

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setExpandedCatAdmin(isCatExpanded ? null : cat.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border transition ${
                          isCatExpanded ? 'bg-[#3F0007] text-[#FFA800] border-[#FFA800]' : 'bg-white text-[#3F0007] border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>المحتويات ({visibleCatResourcesCount}/{catResources.length})</span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isCatExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      <button
                        onClick={() => {
                          setConfirmAction({
                            title: 'حفظ تعديلات القسم',
                            message: `هل أنت متأكد من حفظ التعديلات على قسم "${cat.name}"؟`,
                            onConfirm: () => {
                              const draftOnly = false;
                              db.saveCategories(categories, username, draftOnly);
                              syncAfterSave(draftOnly);
                              showToast(draftOnly ? 'تم الحفظ في المسودة' : 'تم حفظ التعديلات وتطبيقها على الموقع');
                            }
                          });
                        }}
                        className="px-3 py-1.5 bg-[#6A000C] text-white rounded-xl text-xs font-bold hover:bg-[#480008]"
                      >
                        حفظ
                      </button>

                      <button
                        onClick={() => {
                          const newStatus = !cat.isActive;
                          setConfirmAction({
                            title: newStatus ? 'إظهار القسم' : 'إخفاء القسم',
                            message: `هل تريد ${newStatus ? 'إظهار' : 'إخفاء'} القسم "${cat.name}" من صفحة الطلاب؟`,
                            onConfirm: () => {
                              const updated = categories.map(c => c.id === cat.id ? { ...c, isActive: newStatus } : c);
                              setCategories(updated);
                              const draftOnly = false;
                              db.saveCategories(updated, username, draftOnly);
                              syncAfterSave(draftOnly);
                              showToast(newStatus ? 'تم إظهار القسم' : 'تم إخفاء القسم');
                            }
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                          cat.isActive ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                        }`}
                        title={cat.isActive ? 'إخفاء القسم' : 'إظهار القسم'}
                      >
                        {cat.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{cat.isActive ? 'ظاهر' : 'مخفي'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setConfirmAction({
                            title: 'حذف القسم نهائياً',
                            message: `هل أنت متأكد من حذف القسم "${cat.name}" بالكامل؟`,
                            onConfirm: () => {
                              const updated = categories.filter(c => c.id !== cat.id);
                              setCategories(updated);
                              const draftOnly = false;
                              db.saveCategories(updated, username, draftOnly);
                              syncAfterSave(draftOnly);
                              showToast('تم حذف القسم');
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

                  {/* Nested Display Modes, Category-Level Content & Resources Manager */}
                  {isCatExpanded && (
                    <div className="mx-4 mb-4 p-4 rounded-2xl bg-[#F9F1E2] border-r-4 border-[#FFA800] space-y-4">
                      {/* التحكم بطريقة عرض المعلومات في هذا القسم */}
                      <div className="p-4 rounded-xl bg-white border border-[#ECDBC0] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-[#3F0007]">
                            طريقة عرض المعلومات في قسم "{cat.name}"
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const draftOnly = false;
                              db.saveCategories(categories, username, draftOnly);
                              syncAfterSave(draftOnly);
                              showToast(draftOnly ? 'تم حفظ إعدادات العرض في المسودة' : 'تم حفظ إعدادات العرض على الموقع');
                            }}
                            className="px-3 py-1 bg-[#6A000C] text-white rounded-lg text-[11px] font-bold hover:bg-[#480008]"
                          >
                            حفظ إعدادات العرض
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">
                              أسلوب العرض في واجهة الطلاب:
                            </label>
                            <select
                              value={cat.displayMode || 'cards'}
                              onChange={(e) => {
                                const val = e.target.value as ContentDisplayMode;
                                setCategories(categories.map((c) => (c.id === cat.id ? { ...c, displayMode: val } : c)));
                              }}
                              className="w-full px-3 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                            >
                              <option value="cards">بطاقات منظمة (الافتراضي)</option>
                              <option value="inline_full">عرض مباشر شامل (النصوص والملفات والروابط ظاهرة مباشرة)</option>
                              <option value="list">قائمة تفصيلية مدمجة</option>
                              <option value="accordion">قوائم منسدلة (أكورديون قابل للفتح والطي)</option>
                              <option value="all">جميع الطرق المتاحة (مع أزرار تبديل للزائر)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">
                              طريقة تقديم المحتوى (نصوص / ملفات / روابط):
                            </label>
                            <select
                              value={cat.contentFormat || 'all'}
                              onChange={(e) => {
                                const val = e.target.value as ContentFormatMode;
                                setCategories(categories.map((c) => (c.id === cat.id ? { ...c, contentFormat: val } : c)));
                              }}
                              className="w-full px-3 py-2 bg-[#FFFCF6] rounded-xl text-xs font-bold border border-gray-300"
                            >
                              <option value="all">جميع الطرق المتاحة (نصوص + ملفات + روابط)</option>
                              <option value="text">نصوص ومحتوى مكتوب فقط</option>
                              <option value="file">ملفات ومرفقات للتنزيل فقط</option>
                              <option value="link">روابط خارجية فقط</option>
                              <option value="text_and_file">نصوص + ملفات فقط</option>
                              <option value="text_and_link">نصوص + روابط فقط</option>
                              <option value="file_and_link">ملفات + روابط فقط</option>
                            </select>
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cat.allowViewerModeSwitch)}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setCategories(categories.map((c) => (c.id === cat.id ? { ...c, allowViewerModeSwitch: checked } : c)));
                            }}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                          <span>السماح للطالب بتبديل طريقة العرض ونوع المحتوى داخل هذا القسم</span>
                        </label>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
                          <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isCalendarCategory(cat)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setCategories(categories.map((c) => (c.id === cat.id ? { ...c, showAcademicCalendar: checked } : c)));
                              }}
                              className="w-3.5 h-3.5 text-[#3F0007] rounded"
                            />
                            <span>تضمين لوحة التقويم الجامعي والعدّادات التنازلية داخل هذا القسم</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setActiveTab('calendar')}
                            className="text-[11px] font-bold text-[#6A000C] hover:underline"
                          >
                            تعديل مواعيد التقويم الجامعي ←
                          </button>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">
                            نص تعريفي أو ملاحظات حرة تظهر أعلى القسم (اختياري):
                          </label>
                          <textarea
                            rows={2}
                            value={cat.introText || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCategories(categories.map((c) => (c.id === cat.id ? { ...c, introText: val } : c)));
                            }}
                            placeholder="اكتب هنا أي إرشادات أو نصوص عامة تظهر للطلاب فور دخولهم هذا القسم..."
                            className="w-full px-3 py-2 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300"
                          />
                        </div>

                        {/* مرفقات وملفات وروابط عامة على مستوى القسم نفسه */}
                        <div className="space-y-2 pt-1 border-t border-gray-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-black text-[#3F0007]">
                              ملفات وروابط ونصوص عامة للقسم ({(cat.attachments || []).length}):
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const curAtts = cat.attachments || [];
                                const newAtt: ResourceAttachment = {
                                  id: 'cat-att-' + Date.now(),
                                  label: 'مرفق قسم جديد',
                                  kind: 'link',
                                  url: '',
                                };
                                setCategories(
                                  categories.map((c) =>
                                    c.id === cat.id ? { ...c, attachments: [...curAtts, newAtt] } : c
                                  )
                                );
                              }}
                              className="px-2.5 py-1 bg-[#3F0007] text-[#FFA800] rounded-lg text-[11px] font-bold flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" />
                              <span>إضافة مرفق عام للقسم (نص / ملف / رابط)</span>
                            </button>
                          </div>

                          {(cat.attachments || []).map((att, aIdx) => {
                            const catAtts = cat.attachments || [];
                            return (
                              <div key={att.id} className="p-2.5 bg-[#FFFCF6] rounded-lg border border-[#ECDBC0] space-y-2">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                                  <input
                                    type="text"
                                    value={att.label}
                                    onChange={(e) => {
                                      const updatedAtts = catAtts.map((a, i) =>
                                        i === aIdx ? { ...a, label: e.target.value } : a
                                      );
                                      setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                    }}
                                    placeholder="العنوان"
                                    className="md:col-span-3 px-2 py-1 bg-white rounded text-xs font-bold border border-gray-300"
                                  />
                                  <select
                                    value={att.kind}
                                    onChange={(e) => {
                                      const updatedAtts = catAtts.map((a, i) =>
                                        i === aIdx ? { ...a, kind: e.target.value as ResourceType } : a
                                      );
                                      setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                    }}
                                    className="md:col-span-2 px-2 py-1 bg-white rounded text-[11px] font-bold border border-gray-300"
                                  >
                                    <option value="text">نص</option>
                                    <option value="pdf">PDF</option>
                                    <option value="word">Word</option>
                                    <option value="excel">Excel</option>
                                    <option value="docs">Google Docs</option>
                                    <option value="drive">Drive</option>
                                    <option value="link">رابط</option>
                                    <option value="image">صورة</option>
                                    <option value="video">فيديو</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={att.url || ''}
                                    onChange={(e) => {
                                      const updatedAtts = catAtts.map((a, i) =>
                                        i === aIdx ? { ...a, url: e.target.value } : a
                                      );
                                      setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                    }}
                                    placeholder="رابط (اختياري)"
                                    className="md:col-span-4 px-2 py-1 bg-white rounded text-xs border border-gray-300 font-mono"
                                  />
                                  <div className="md:col-span-3 flex items-center justify-end gap-1">
                                    <label className="cursor-pointer px-2 py-1 bg-white border border-gray-300 text-[#3F0007] rounded text-[10px] font-bold">
                                      <span>{att.fileName ? 'تغيير ملف' : 'رفع ملف'}</span>
                                      <input
                                        type="file"
                                        className="hidden"
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          e.target.value = '';
                                          if (!file) return;
                                          if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                            showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                            return;
                                          }
                                          if (file.size > 200 * 1024) {
                                            showToast('حجم الملف يتجاوز 200KB؛ يفضل استخدام رابط Drive');
                                            return;
                                          }
                                          const reader = new FileReader();
                                          reader.onload = () => {
                                            const updatedAtts = catAtts.map((a, i) =>
                                              i === aIdx
                                                ? { ...a, fileDataUrl: String(reader.result || ''), fileName: file.name }
                                                : a
                                            );
                                            setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                            showToast('تم إرفاق الملف؛ اضغط حفظ لتثبيته');
                                          };
                                          reader.readAsDataURL(file);
                                        }}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updatedAtts = catAtts.filter((_, i) => i !== aIdx);
                                        setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                      }}
                                      className="p-1 bg-red-100 text-red-700 rounded"
                                      title="حذف المرفق"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <textarea
                                  rows={2}
                                  value={att.textContent || ''}
                                  onChange={(e) => {
                                    const updatedAtts = catAtts.map((a, i) =>
                                      i === aIdx ? { ...a, textContent: e.target.value } : a
                                    );
                                    setCategories(categories.map((c) => (c.id === cat.id ? { ...c, attachments: updatedAtts } : c)));
                                  }}
                                  placeholder="نص مرفق (اختياري)..."
                                  className="w-full px-2 py-1 bg-white rounded text-xs border border-gray-300"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#3F0007]">الأفرع والخطط والمحتويات التابعة لقسم "{cat.name}"</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {catResources.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmAction({
                                    title: 'إظهار جميع محتويات القسم',
                                    message: `هل تريد إظهار جميع العناصر والخطط داخل قسم "${cat.name}"؟`,
                                    onConfirm: () => {
                                      const updatedRes = resources.map(r => r.categoryId === cat.id ? { ...r, isAvailable: true } : r);
                                      setResources(updatedRes);
                                      const draftOnly = false;
                                      db.saveResources(updatedRes, username, draftOnly);
                                      syncAfterSave(draftOnly);
                                      showToast(draftOnly ? 'تم إظهار عناصر القسم في المسودة' : 'تم إظهار جميع عناصر القسم');
                                    }
                                  });
                                }}
                                className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-[11px] font-bold flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                <span>إظهار الكل</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmAction({
                                    title: 'إخفاء جميع محتويات القسم',
                                    message: `هل تريد إخفاء جميع العناصر والخطط داخل قسم "${cat.name}"؟`,
                                    onConfirm: () => {
                                      const updatedRes = resources.map(r => r.categoryId === cat.id ? { ...r, isAvailable: false } : r);
                                      setResources(updatedRes);
                                      const draftOnly = false;
                                      db.saveResources(updatedRes, username, draftOnly);
                                      syncAfterSave(draftOnly);
                                      showToast(draftOnly ? 'تم إخفاء عناصر القسم في المسودة' : 'تم إخفاء جميع عناصر القسم');
                                    }
                                  });
                                }}
                                className="px-2.5 py-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-[11px] font-bold flex items-center gap-1"
                              >
                                <EyeOff className="w-3 h-3" />
                                <span>إخفاء الكل</span>
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              setConfirmAction({
                                title: 'إضافة فرع جديد للقسم',
                                message: `هل تريد إضافة عنصر أو رابط جديد داخل "${cat.name}"؟`,
                                onConfirm: () => {
                                  const newRes: Resource = {
                                    id: 'res-' + Date.now(),
                                    categoryId: cat.id,
                                    title: 'عنصر جديد',
                                    description: 'وصف العنصر أو الرابط',
                                    type: 'link',
                                    url: 'https://',
                                    isAvailable: true,
                                    updatedAt: new Date().toISOString().split('T')[0]
                                  };
                                  const updatedRes = [...resources, newRes];
                                  setResources(updatedRes);
                                  const draftOnly = false;
                                  db.saveResources(updatedRes, username, draftOnly);
                                  syncAfterSave(draftOnly);
                                  showToast(draftOnly ? 'تمت الإضافة للمسودة' : 'تمت إضافة الفرع ونشره');
                                }
                              });
                            }}
                            className="px-3 py-1.5 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-xl text-[11px] font-bold flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>إضافة عنصر لهذا القسم</span>
                          </button>
                        </div>
                      </div>

                      {catResources.length === 0 ? (
                        <p className="text-xs text-[#3F0007]/70 text-center py-3">لا توجد عناصر داخل هذا القسم حتى الآن.</p>
                      ) : (
                        <div className="space-y-3">
                          {catResources.map((res) => {
                            const showAttach = expandedResAttach[res.id] || false;
                            const atts = res.attachments || [];
                            const isResVisible = res.isAvailable !== false;

                            return (
                              <div
                                key={res.id}
                                className={`p-3 rounded-xl border space-y-3 transition ${
                                  isResVisible ? 'bg-white border-[#ECDBC0]' : 'bg-gray-100 border-gray-300 opacity-75'
                                }`}
                              >
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                                  <input
                                    type="text"
                                    value={res.title}
                                    onChange={(e) => setResources(resources.map(r => r.id === res.id ? { ...r, title: e.target.value } : r))}
                                    className="md:col-span-3 px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs font-bold border border-gray-300"
                                    placeholder="العنوان"
                                  />
                                  <input
                                    type="text"
                                    value={res.description}
                                    onChange={(e) => setResources(resources.map(r => r.id === res.id ? { ...r, description: e.target.value } : r))}
                                    className="md:col-span-2 px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300"
                                    placeholder="وصف مختصر"
                                  />
                                  <input
                                    type="text"
                                    value={res.url}
                                    onChange={(e) => setResources(resources.map(r => r.id === res.id ? { ...r, url: e.target.value } : r))}
                                    className="md:col-span-2 px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300 font-mono"
                                    placeholder="الرابط (اختياري للنص)"
                                  />
                                  <select
                                    value={res.type}
                                    onChange={(e) => setResources(resources.map(r => r.id === res.id ? { ...r, type: e.target.value as ResourceType } : r))}
                                    className="md:col-span-2 px-2 py-1.5 bg-[#FFFCF6] rounded-lg text-[11px] font-bold border border-gray-300"
                                  >
                                    <option value="link">رابط</option>
                                    <option value="text">نص ومحتوى</option>
                                    <option value="pdf">ملف PDF</option>
                                    <option value="word">ملف Word</option>
                                    <option value="excel">ملف Excel</option>
                                    <option value="docs">Google Docs</option>
                                    <option value="drive">Google Drive</option>
                                    <option value="form">نموذج Form</option>
                                    <option value="image">صورة</option>
                                    <option value="video">فيديو</option>
                                    <option value="channel">قناة</option>
                                    <option value="internal">محتوى داخلي</option>
                                  </select>
                                  <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-1">
                                    <select
                                      value={res.displayStyle || 'auto'}
                                      onChange={(e) =>
                                        setResources(
                                          resources.map((r) =>
                                            r.id === res.id
                                              ? { ...r, displayStyle: e.target.value as ResourcePresentationStyle }
                                              : r
                                          )
                                        )
                                      }
                                      className="px-2 py-1.5 bg-[#FFFCF6] rounded-lg text-[10px] font-bold border border-gray-300"
                                      title="أسلوب عرض هذا العنصر"
                                    >
                                      <option value="auto">عرض: تلقائي</option>
                                      <option value="inline">عرض: مضمّن</option>
                                      <option value="modal">عرض: نافذة</option>
                                      <option value="direct">عرض: مباشر</option>
                                      <option value="all">عرض: شامل</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => setExpandedResAttach({ ...expandedResAttach, [res.id]: !showAttach })}
                                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                                        showAttach ? 'bg-[#3F0007] text-[#FFA800] border-[#FFA800]' : 'bg-[#FFFCF6] text-[#3F0007] border-gray-300'
                                      }`}
                                      title="تحرير النص والملف والمرفقات المتعددة"
                                    >
                                      <Paperclip className="w-3.5 h-3.5" />
                                      <span>نصوص/ملفات ({atts.length})</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextVisible = !isResVisible;
                                        setConfirmAction({
                                          title: nextVisible ? 'إظهار العنصر' : 'إخفاء العنصر',
                                          message: `هل تريد ${nextVisible ? 'إظهار' : 'إخفاء'} "${res.title}" في واجهة الطلاب؟`,
                                          onConfirm: () => {
                                            const updatedRes = resources.map(r => r.id === res.id ? { ...r, isAvailable: nextVisible } : r);
                                            setResources(updatedRes);
                                            const draftOnly = false;
                                            db.saveResources(updatedRes, username, draftOnly);
                                            syncAfterSave(draftOnly);
                                            showToast(
                                              draftOnly
                                                ? (nextVisible ? 'تم تفعيل إظهار العنصر في المسودة' : 'تم حفظ إخفاء العنصر في المسودة')
                                                : (nextVisible ? 'تم إظهار العنصر للطلاب' : 'تم إخفاء العنصر عن الطلاب')
                                            );
                                          }
                                        });
                                      }}
                                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                                        isResVisible ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                                      }`}
                                      title={isResVisible ? 'إخفاء العنصر' : 'إظهار العنصر'}
                                    >
                                      {isResVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                      <span>{isResVisible ? 'ظاهر' : 'مخفي'}</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setConfirmAction({
                                          title: 'حفظ تعديل العنصر',
                                          message: `هل تريد حفظ التعديلات على "${res.title}"؟`,
                                          onConfirm: () => {
                                            const draftOnly = false;
                                            db.saveResources(resources, username, draftOnly);
                                            syncAfterSave(draftOnly);
                                            showToast(draftOnly ? 'تم حفظ العنصر في المسودة' : 'تم حفظ العنصر على الموقع');
                                          }
                                        });
                                      }}
                                      className="px-2.5 py-1.5 bg-[#6A000C] text-white rounded-lg text-[11px] font-bold"
                                    >
                                      حفظ
                                    </button>
                                    <button
                                      onClick={() => {
                                        setConfirmAction({
                                          title: 'حذف العنصر',
                                          message: `هل أنت متأكد من حذف "${res.title}"؟`,
                                          onConfirm: () => {
                                            const updatedRes = resources.filter(r => r.id !== res.id);
                                            setResources(updatedRes);
                                            const draftOnly = false;
                                            db.saveResources(updatedRes, username, draftOnly);
                                            syncAfterSave(draftOnly);
                                            showToast('تم حذف العنصر');
                                          }
                                        });
                                      }}
                                      className="p-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg"
                                      title="حذف"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Multi-type Text, File Upload & Multiple Attachments Panel */}
                                {showAttach && (
                                  <div className="p-3 bg-[#FFFCF6] rounded-xl border border-[#F6EBDA] space-y-3">
                                    <div>
                                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص أو محتوى مكتوب مباشر (اختياري):</label>
                                      <textarea
                                        rows={2}
                                        value={res.textContent || ''}
                                        onChange={(e) => setResources(resources.map(r => r.id === res.id ? { ...r, textContent: e.target.value } : r))}
                                        placeholder="اكتب هنا أي شروحات أو نصوص تظهر مباشرة للطالب..."
                                        className="w-full px-3 py-2 bg-white rounded-lg text-xs border border-gray-300"
                                      />
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-gray-200">
                                      <div className="text-[11px] font-bold text-gray-700">
                                        {res.fileName ? `ملف مرفق: ${res.fileName} (${res.fileSize || ''})` : 'إرفاق ملف مباشر (PDF, Word, Excel, صور - حد أقصى 250KB، وللملفات الأكبر استخدم رابط Drive):'}
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <label className="cursor-pointer px-3 py-1 bg-[#3F0007] text-[#FFA800] rounded-lg text-[11px] font-bold flex items-center gap-1">
                                          <Upload className="w-3 h-3" />
                                          <span>اختيار ملف</span>
                                          <input
                                            type="file"
                                            className="hidden"
                                            accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              e.target.value = '';
                                              if (!file) return;
                                              if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                                showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                                return;
                                              }
                                              if (file.size > 250 * 1024) {
                                                showToast('حجم الملف يتجاوز 250KB؛ يرجى رفعه على Google Drive وإلصاق الرابط');
                                                return;
                                              }
                                              const reader = new FileReader();
                                              reader.onload = () => {
                                                const sizeKb = `${Math.max(1, Math.round(file.size / 1024))} KB`;
                                                setResources(resources.map(r => r.id === res.id ? {
                                                  ...r,
                                                  fileDataUrl: String(reader.result || ''),
                                                  fileName: file.name,
                                                  fileSize: sizeKb
                                                } : r));
                                                showToast('تم إرفاق الملف، اضغط حفظ لتثبيته');
                                              };
                                              reader.readAsDataURL(file);
                                            }}
                                          />
                                        </label>
                                        {res.fileDataUrl && (
                                          <button
                                            type="button"
                                            onClick={() => setResources(resources.map(r => r.id === res.id ? { ...r, fileDataUrl: undefined, fileName: undefined } : r))}
                                            className="px-2 py-1 bg-red-100 text-red-700 rounded-lg text-[11px] font-bold"
                                          >
                                            إزالة الملف
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Sub-attachments list */}
                                    <div className="space-y-2 pt-1">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-black text-[#3F0007]">مرفقات متعددة داخل هذا العنصر ({atts.length}):</span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const newAtt: ResourceAttachment = {
                                              id: 'att-' + Date.now(),
                                              label: 'مرفق إضافي',
                                              kind: 'link',
                                              url: ''
                                            };
                                            setResources(resources.map(r => r.id === res.id ? { ...r, attachments: [...atts, newAtt] } : r));
                                          }}
                                          className="px-2.5 py-1 bg-[#6A000C] text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                                        >
                                          <Plus className="w-3 h-3 text-[#FFA800]" />
                                          <span>إضافة مرفق (نص / ملف / رابط)</span>
                                        </button>
                                      </div>

                                      {atts.map((att, aIdx) => (
                                        <div key={att.id} className="p-2.5 bg-white rounded-lg border border-[#ECDBC0] space-y-2">
                                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                                            <input
                                              type="text"
                                              value={att.label}
                                              onChange={(e) => {
                                                const updatedAtts = atts.map((a, i) => i === aIdx ? { ...a, label: e.target.value } : a);
                                                setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                              }}
                                              placeholder="عنوان المرفق"
                                              className="md:col-span-3 px-2 py-1 bg-[#FFFCF6] rounded text-xs font-bold border border-gray-300"
                                            />
                                            <select
                                              value={att.kind}
                                              onChange={(e) => {
                                                const updatedAtts = atts.map((a, i) => i === aIdx ? { ...a, kind: e.target.value as ResourceType } : a);
                                                setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                              }}
                                              className="md:col-span-2 px-2 py-1 bg-[#FFFCF6] rounded text-[11px] font-bold border border-gray-300"
                                            >
                                              <option value="text">نص</option>
                                              <option value="pdf">PDF</option>
                                              <option value="word">Word</option>
                                              <option value="excel">Excel</option>
                                              <option value="docs">Google Docs</option>
                                              <option value="drive">Drive</option>
                                              <option value="link">رابط</option>
                                              <option value="form">نموذج</option>
                                              <option value="image">صورة</option>
                                              <option value="video">فيديو</option>
                                            </select>
                                            <input
                                              type="text"
                                              value={att.url || ''}
                                              onChange={(e) => {
                                                const updatedAtts = atts.map((a, i) => i === aIdx ? { ...a, url: e.target.value } : a);
                                                setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                              }}
                                              placeholder="رابط المرفق أو Drive/Docs (اختياري)"
                                              className="md:col-span-4 px-2 py-1 bg-[#FFFCF6] rounded text-xs border border-gray-300 font-mono"
                                            />
                                            <div className="md:col-span-3 flex items-center justify-end gap-1">
                                              <label className="cursor-pointer px-2 py-1 bg-[#F9F1E2] text-[#3F0007] rounded text-[10px] font-bold">
                                                <span>{att.fileName ? 'تغيير ملف' : 'رفع ملف'}</span>
                                                <input
                                                  type="file"
                                                  className="hidden"
                                                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    e.target.value = '';
                                                    if (!file) return;
                                                    if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                                      showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                                      return;
                                                    }
                                                    if (file.size > 200 * 1024) {
                                                      showToast('حجم المرفق يتجاوز 200KB؛ يفضل استخدام رابط Drive');
                                                      return;
                                                    }
                                                    const reader = new FileReader();
                                                    reader.onload = () => {
                                                      const updatedAtts = atts.map((a, i) =>
                                                        i === aIdx ? { ...a, fileDataUrl: String(reader.result || ''), fileName: file.name } : a
                                                      );
                                                      setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const updatedAtts = atts.filter((_, i) => i !== aIdx);
                                                  setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                                }}
                                                className="p-1 bg-red-100 text-red-700 rounded"
                                                title="حذف المرفق"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          </div>
                                          <textarea
                                            rows={2}
                                            value={att.textContent || ''}
                                            onChange={(e) => {
                                              const updatedAtts = atts.map((a, i) => i === aIdx ? { ...a, textContent: e.target.value } : a);
                                              setResources(resources.map(r => r.id === res.id ? { ...r, attachments: updatedAtts } : r));
                                            }}
                                            placeholder="محتوى نصي لهذا المرفق (اختياري)..."
                                            className="w-full px-2 py-1 bg-[#FFFCF6] rounded text-xs border border-gray-300"
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {(() => {
            const targetCat = iconPickerCatId ? categories.find((c) => c.id === iconPickerCatId) : null;
            if (!targetCat) return null;
            return (
              <CategoryIconPickerModal
                categoryName={targetCat.name}
                categoryId={targetCat.id}
                currentIconName={targetCat.iconName}
                customIcons={config.customCategoryIcons || []}
                onSelectIcon={(iconName) => {
                  const updated = categories.map((c) =>
                    c.id === targetCat.id ? { ...c, iconName } : c
                  );
                  setCategories(updated);
                  db.saveCategories(updated, username, false);
                  syncAfterSave(false);
                  showToast(`تم تغيير أيقونة «${targetCat.name}» بنجاح`);
                }}
                onAddCustomIcon={(icon, selectImmediately) => {
                  const nextCustom = [...(config.customCategoryIcons || []), icon];
                  const updatedConfig = { ...config, customCategoryIcons: nextCustom };
                  setConfig(updatedConfig);
                  db.saveConfig(updatedConfig, username, false);
                  if (selectImmediately) {
                    const updatedCats = categories.map((c) =>
                      c.id === targetCat.id ? { ...c, iconName: `custom:${icon.id}` } : c
                    );
                    setCategories(updatedCats);
                    db.saveCategories(updatedCats, username, false);
                    setIconPickerCatId(null);
                    showToast(`تمت إضافة الأيقونة وتعيينها لـ «${targetCat.name}»`);
                  } else {
                    showToast('تمت إضافة الأيقونة المخصصة');
                  }
                  syncAfterSave(false);
                }}
                onDeleteCustomIcon={(iconId) => {
                  const nextCustom = (config.customCategoryIcons || []).filter((i) => i.id !== iconId);
                  const updatedConfig = { ...config, customCategoryIcons: nextCustom };
                  setConfig(updatedConfig);
                  db.saveConfig(updatedConfig, username, false);
                  syncAfterSave(false);
                  showToast('تم حذف الأيقونة المخصصة');
                }}
                onToggleCustomTint={(iconId) => {
                  const nextCustom = (config.customCategoryIcons || []).map((i) =>
                    i.id === iconId ? { ...i, tintable: i.tintable === false } : i
                  );
                  const updatedConfig = { ...config, customCategoryIcons: nextCustom };
                  setConfig(updatedConfig);
                  db.saveConfig(updatedConfig, username, false);
                  syncAfterSave(false);
                }}
                onError={(msg) => showToast(msg)}
                onClose={() => setIconPickerCatId(null)}
              />
            );
          })()}
        </div>
      )}

      {/* TAB 3: SOCIAL PAGES & GROUPS */}
      {activeTab === 'social' && canEditContent && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#3F0007]">إدارة الصفحات والجروبات الرسمية</h2>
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
                    const draftOnly = false;
                    db.saveSocialLinks(updated, username, draftOnly);
                    syncAfterSave(draftOnly);
                    setOpenIconPickerId(newLink.id);
                    showToast(draftOnly ? 'تمت الإضافة للمسودة' : 'تمت إضافة الرابط بنجاح');
                  }
                });
              }}
              className="px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4 text-[#FFA800]" />
              <span>إضافة رابط جديد</span>
            </button>
          </div>

          <div className="space-y-4">
            {socialLinks.map((soc, idx) => {
              const isIconPickerOpen = openIconPickerId === soc.id;
              return (
                <div
                  key={soc.id}
                  className={`p-4 rounded-2xl border transition space-y-3 ${
                    soc.isActive !== false ? 'bg-[#FFFCF6] border-gray-200' : 'bg-gray-100 border-gray-300 opacity-70'
                  }`}
                >
                  <div className="flex flex-col md:flex-row items-center gap-3">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => moveSocialLink(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                        title="تحريك للأعلى"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => moveSocialLink(idx, 'down')}
                        disabled={idx === socialLinks.length - 1}
                        className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30 hover:bg-gray-50"
                        title="تحريك للأسفل"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {/* Visual Icon Picker Toggle */}
                      <button
                        type="button"
                        onClick={() => setOpenIconPickerId(isIconPickerOpen ? null : soc.id)}
                        className="px-2.5 py-1.5 bg-[#3F0007] hover:bg-[#480008] text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 border border-[#FFA800]/60 shadow-xs shrink-0"
                        title="اختيار أيقونة المنصة"
                      >
                        <span className="w-5 h-5 rounded-md bg-[#6A000C] flex items-center justify-center">
                          {renderSocialIcon(soc.icon, 'w-3.5 h-3.5 text-[#FFA800]')}
                        </span>
                        <span className="hidden sm:inline">{getSocialIconLabel(soc.icon)}</span>
                        <ChevronDown className={`w-3.5 h-3.5 text-[#FFA800] transition-transform ${isIconPickerOpen ? 'rotate-180' : ''}`} />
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
                      className="w-full md:flex-1 px-3 py-2 bg-white rounded-xl text-sm border border-gray-300 font-mono"
                      placeholder="الرابط https://..."
                    />

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setConfirmAction({
                            title: 'حفظ التعديل',
                            message: `هل تريد حفظ التعديلات على "${soc.title}"؟`,
                            onConfirm: () => {
                              const draftOnly = false;
                              db.saveSocialLinks(socialLinks, username, draftOnly);
                              syncAfterSave(draftOnly);
                              setOpenIconPickerId(null);
                              showToast(draftOnly ? 'تم حفظ التعديل في المسودة' : 'تم حفظ التعديل بنجاح');
                            }
                          });
                        }}
                        className="px-3 py-1.5 bg-[#6A000C] text-white rounded-xl text-xs font-bold hover:bg-[#480008]"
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
                              const draftOnly = false;
                              db.saveSocialLinks(updated, username, draftOnly);
                              syncAfterSave(draftOnly);
                              showToast(newStatus ? 'تم إظهار الرابط' : 'تم إخفاء الرابط');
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
                              const draftOnly = false;
                              db.saveSocialLinks(updated, username, draftOnly);
                              syncAfterSave(draftOnly);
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

                  {/* Expanded Visual Icon Picker Grid */}
                  {isIconPickerOpen && (
                    <div className="p-3 bg-white rounded-xl border border-[#ECDBC0] space-y-2 animate-fadeIn">
                      <div className="text-[11px] font-black text-[#3F0007]">اختر أيقونة المنصة (اضغط "حفظ" بعد الاختيار لتثبيتها):</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
                        {SOCIAL_ICON_OPTIONS.map((opt) => {
                          const isSelected =
                            (soc.icon || '').toLowerCase() === opt.key.toLowerCase() ||
                            (soc.icon || '').toLowerCase() === opt.platform.toLowerCase();
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setSocialLinks(
                                  socialLinks.map((s) =>
                                    s.id === soc.id ? { ...s, icon: opt.key, platform: opt.platform } : s
                                  )
                                );
                              }}
                              className={`p-2 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1.5 transition ${
                                isSelected
                                  ? 'bg-[#3F0007] text-[#FFA800] border-[#FFA800] shadow-sm'
                                  : 'bg-[#FFFCF6] text-[#2D1517] border-[#F6EBDA] hover:bg-[#EDE1CE]/60'
                              }`}
                            >
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                                  isSelected ? 'bg-[#6A000C]' : 'bg-[#3F0007]'
                                }`}
                              >
                                {renderSocialIcon(opt.key, 'w-4 h-4 text-white')}
                              </span>
                              <span className="truncate w-full text-center">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: DEPARTMENTS (Full edit for Admin, Super Admin & Hidden Admin) */}
      {activeTab === 'departments' && canEditContent && (() => {
        const deptList: DepartmentConfig[] =
          Array.isArray(config.departments) && config.departments.length > 0
            ? config.departments
            : PORTAL_CONFIG.departments.map((d) => ({
                ...d,
                studies: [...d.studies],
                careers: [...d.careers],
                links: { ...d.links },
                subSpecializations: [],
                isActive: true,
              }));

        const updateDepartment = (deptId: string, patch: Partial<DepartmentConfig>) => {
          const next = deptList.map((d) => (d.id === deptId ? { ...d, ...patch } : d));
          setConfig({ ...config, departments: next });
        };

        const addSubSpec = (dept: DepartmentConfig) => {
          const existing = Array.isArray(dept.subSpecializations) ? dept.subSpecializations : [];
          const newSub: SubSpecializationConfig = {
            id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            name: 'تخصص فرعي جديد',
            description: '',
            studies: [],
            careers: [],
            links: { studyPlan: '#', resources: '#', group: '#' },
            isActive: true,
          };
          updateDepartment(dept.id, { subSpecializations: [...existing, newSub] });
        };

        const updateSubSpec = (dept: DepartmentConfig, subId: string, patch: Partial<SubSpecializationConfig>) => {
          const existing = Array.isArray(dept.subSpecializations) ? dept.subSpecializations : [];
          updateDepartment(dept.id, {
            subSpecializations: existing.map((s) => (s.id === subId ? { ...s, ...patch } : s)),
          });
        };

        const removeSubSpec = (dept: DepartmentConfig, subId: string) => {
          const existing = Array.isArray(dept.subSpecializations) ? dept.subSpecializations : [];
          updateDepartment(dept.id, {
            subSpecializations: existing.filter((s) => s.id !== subId),
          });
        };

        return (
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-xl font-black text-[#3F0007]">إدارة البوصلة والأقسام الهندسية وتخصصاتها</h2>
                <p className="text-xs text-gray-600 mt-1">
                  يمكن للأدمن المخفي والسوبر أدمن تعديل أسماء الأقسام وكل نصوصها وإضافة تخصصات فرعية تابعة لكل قسم، والتحكم في إظهار أو إخفاء الوصف.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="flex items-center gap-2 px-3.5 py-2 bg-[#FFFCF6] rounded-xl border border-[#ECDBC0] text-xs font-bold text-[#3F0007] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showDeptDescription === true}
                    onChange={(e) => setConfig({ ...config, showDeptDescription: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span>إظهار وصف الأقسام للطلاب</span>
                </label>
                <label className="flex items-center gap-2 px-3.5 py-2 bg-[#FFFCF6] rounded-xl border border-[#ECDBC0] text-xs font-bold text-[#3F0007] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showDepartments !== false}
                    onChange={(e) => setConfig({ ...config, showDepartments: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span>إظهار بوصلة الأقسام</span>
                </label>
              </div>
            </div>

            {/* Editable Compass, Hub & Detail Headings & Button Labels */}
            <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
              <h3 className="text-sm font-black text-[#3F0007]">نصوص وعناوين بوصلة الأقسام وصفحات الأقسام</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان بوصلة الأقسام</label>
                  <input
                    type="text"
                    value={config.deptCompassTitle ?? 'بوصلة الأقسام الهندسية'}
                    onChange={(e) => setConfig({ ...config, deptCompassTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">الوصف أسفل عنوان البوصلة</label>
                  <input
                    type="text"
                    value={config.deptCompassSubtitle ?? initialConfig.deptCompassSubtitle ?? ''}
                    onChange={(e) => setConfig({ ...config, deptCompassSubtitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص زر عرض جميع الأقسام</label>
                  <input
                    type="text"
                    value={config.deptCompassAllLabel ?? 'عرض جميع الأقسام'}
                    onChange={(e) => setConfig({ ...config, deptCompassAllLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان منتصف الدائرة الهندسية</label>
                  <input
                    type="text"
                    value={config.deptCompassDialTitle ?? 'اختر القسم'}
                    onChange={(e) => setConfig({ ...config, deptCompassDialTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">تلميح منتصف الدائرة الهندسية</label>
                  <input
                    type="text"
                    value={config.deptCompassDialHint ?? 'انقر للدخول'}
                    onChange={(e) => setConfig({ ...config, deptCompassDialHint: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص عدم وجود تخصصات تابعة</label>
                  <input
                    type="text"
                    value={config.deptNoSubsText ?? 'لا يوجد تخصصات'}
                    onChange={(e) => setConfig({ ...config, deptNoSubsText: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان صفحة الأقسام الرئيسية</label>
                  <input
                    type="text"
                    value={config.deptHubTitle ?? 'أقسام كلية الهندسة'}
                    onChange={(e) => setConfig({ ...config, deptHubTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">الوصف أسفل عنوان صفحة الأقسام</label>
                  <input
                    type="text"
                    value={config.deptHubSubtitle ?? initialConfig.deptHubSubtitle ?? ''}
                    onChange={(e) => setConfig({ ...config, deptHubSubtitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان التخصصات التابعة للقسم</label>
                  <input
                    type="text"
                    value={config.deptSubsHeading ?? 'التخصصات التابعة للقسم'}
                    onChange={(e) => setConfig({ ...config, deptSubsHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">زر الدخول للتخصص الفرعي</label>
                  <input
                    type="text"
                    value={config.deptSubCtaLabel ?? 'التعريف بالتخصص'}
                    onChange={(e) => setConfig({ ...config, deptSubCtaLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان العمود الأول</label>
                  <input
                    type="text"
                    value={config.deptStudiesHeading ?? 'ماذا ستدرس'}
                    onChange={(e) => setConfig({ ...config, deptStudiesHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان العمود الثاني</label>
                  <input
                    type="text"
                    value={config.deptCareersHeading ?? 'مجالات العمل'}
                    onChange={(e) => setConfig({ ...config, deptCareersHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">زر الخطة الدراسية</label>
                  <input
                    type="text"
                    value={config.deptStudyPlanLabel ?? 'الخطة الدراسية'}
                    onChange={(e) => setConfig({ ...config, deptStudyPlanLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">زر المصادر</label>
                  <input
                    type="text"
                    value={config.deptResourcesLabel ?? 'المصادر والمذكرات'}
                    onChange={(e) => setConfig({ ...config, deptResourcesLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">زر جروب القسم</label>
                  <input
                    type="text"
                    value={config.deptGroupLabel ?? 'جروب القسم'}
                    onChange={(e) => setConfig({ ...config, deptGroupLabel: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان خانة نبذة عن التخصص</label>
                  <input
                    type="text"
                    value={config.deptDescriptionHeading ?? 'نبذة عن التخصص'}
                    onChange={(e) => setConfig({ ...config, deptDescriptionHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان خانة الخطة الشجرية</label>
                  <input
                    type="text"
                    value={config.deptTreePlanHeading ?? 'الخطة الشجرية'}
                    onChange={(e) => setConfig({ ...config, deptTreePlanHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان صندوق الملاحظات والإرشادات</label>
                  <input
                    type="text"
                    value={config.deptNotesHeading ?? 'ملاحظات وإرشادات مهمة'}
                    onChange={(e) => setConfig({ ...config, deptNotesHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان قسم مرفقات وملفات القسم</label>
                  <input
                    type="text"
                    value={config.deptAttachmentsHeading ?? 'ملفات ومرفقات وروابط القسم'}
                    onChange={(e) => setConfig({ ...config, deptAttachmentsHeading: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>
            </div>

            {/* Departments Accordion */}
            <div className="space-y-3">
              {deptList.map((dept, idx) => {
                const isExpanded = expandedDeptAdmin === dept.id;
                return (
                  <div key={dept.id} className="border border-gray-200 rounded-2xl overflow-hidden bg-[#FFFDF8]">
                    <div className="flex items-center justify-between gap-3 p-4 bg-[#FFFCF6]">
                      <button
                        type="button"
                        onClick={() => setExpandedDeptAdmin(isExpanded ? null : dept.id)}
                        className="flex items-center gap-3 text-right flex-1 min-w-0"
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#64000B] text-[#E8A800] text-xs font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-black text-[#3F0007] truncate">{dept.name}</span>
                        <ChevronDown className={`w-4 h-4 text-[#3F0007] shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={dept.isActive !== false}
                          onChange={(e) => updateDepartment(dept.id, { isActive: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>{dept.isActive !== false ? 'ظاهر' : 'مخفي'}</span>
                      </label>
                    </div>

                    {isExpanded && (
                      <div className="p-4 sm:p-5 space-y-4 border-t border-gray-200 bg-white">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">اسم القسم</label>
                            <input
                              type="text"
                              value={dept.name}
                              onChange={(e) => updateDepartment(dept.id, { name: e.target.value })}
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نبذة عن القسم</label>
                            <input
                              type="text"
                              value={dept.description}
                              onChange={(e) => updateDepartment(dept.id, { description: e.target.value })}
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">ماذا ستدرس (سطر لكل بند)</label>
                            <textarea
                              rows={4}
                              value={(dept.studies || []).join('\n')}
                              onChange={(e) =>
                                updateDepartment(dept.id, {
                                  studies: e.target.value.split('\n').map((s) => s.trimStart()),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">مجالات العمل (سطر لكل بند)</label>
                            <textarea
                              rows={4}
                              value={(dept.careers || []).join('\n')}
                              onChange={(e) =>
                                updateDepartment(dept.id, {
                                  careers: e.target.value.split('\n').map((s) => s.trimStart()),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">رابط الخطة الدراسية</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={dept.links?.studyPlan || ''}
                              onChange={(e) =>
                                updateDepartment(dept.id, {
                                  links: { ...dept.links, studyPlan: e.target.value },
                                })
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-mono text-left border border-gray-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">رابط المصادر والمذكرات</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={dept.links?.resources || ''}
                              onChange={(e) =>
                                updateDepartment(dept.id, {
                                  links: { ...dept.links, resources: e.target.value },
                                })
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-mono text-left border border-gray-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">رابط جروب القسم</label>
                            <input
                              type="text"
                              dir="ltr"
                              value={dept.links?.group || ''}
                              onChange={(e) =>
                                updateDepartment(dept.id, {
                                  links: { ...dept.links, group: e.target.value },
                                })
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-mono text-left border border-gray-300"
                            />
                          </div>
                        </div>

                        {/* طريقة العرض ونوع المحتوى والمرفقات الخاصة بالقسم */}
                        <div className="p-3.5 rounded-xl bg-[#FFFCF6] border border-[#F6EBDA] space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-[#3F0007] mb-1">طريقة عرض القسم الهندسي للطلاب:</label>
                              <select
                                value={dept.displayMode || 'cards'}
                                onChange={(e) =>
                                  updateDepartment(dept.id, {
                                    displayMode: e.target.value as 'cards' | 'inline_full' | 'accordion' | 'all',
                                  })
                                }
                                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                              >
                                <option value="cards">بطاقات منظمة (الافتراضي)</option>
                                <option value="inline_full">عرض مباشر شامل</option>
                                <option value="accordion">قوائم أكورديون</option>
                                <option value="all">جميع الطرق مع أزرار تبديل</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نوع المعلومات المعروضة في القسم:</label>
                              <select
                                value={dept.contentFormat || 'all'}
                                onChange={(e) =>
                                  updateDepartment(dept.id, {
                                    contentFormat: e.target.value as ContentFormatMode,
                                  })
                                }
                                className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                              >
                                <option value="all">جميع الطرق المتاحة (نصوص + ملفات + روابط)</option>
                                <option value="text">نصوص فقط</option>
                                <option value="file">ملفات فقط</option>
                                <option value="link">روابط فقط</option>
                                <option value="text_and_file">نصوص + ملفات</option>
                                <option value="text_and_link">نصوص + روابط</option>
                                <option value="file_and_link">ملفات + روابط</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص حر أو ملاحظات إضافية للقسم (اختياري):</label>
                            <textarea
                              rows={2}
                              value={dept.extraNotes || ''}
                              onChange={(e) => updateDepartment(dept.id, { extraNotes: e.target.value })}
                              placeholder="أضف نصوصاً أو إرشادات إضافية لطلبة هذا القسم..."
                              className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-black text-[#3F0007]">
                                ملفات وروابط ونصوص إضافية للقسم ({(dept.attachments || []).length}):
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const existingAtts = dept.attachments || [];
                                  const newAtt: ResourceAttachment = {
                                    id: 'dept-att-' + Date.now(),
                                    label: 'مرفق جديد',
                                    kind: 'link',
                                    url: '',
                                  };
                                  updateDepartment(dept.id, { attachments: [...existingAtts, newAtt] });
                                }}
                                className="px-2.5 py-1 bg-[#3F0007] text-[#FFA800] rounded-lg text-[11px] font-bold flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" />
                                <span>إضافة ملف / رابط / نص</span>
                              </button>
                            </div>

                            {(dept.attachments || []).map((att, aIdx) => {
                              const deptAtts = dept.attachments || [];
                              return (
                                <div key={att.id} className="p-2.5 bg-white rounded-lg border border-[#ECDBC0] space-y-2">
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                                    <input
                                      type="text"
                                      value={att.label}
                                      onChange={(e) => {
                                        const nextAtts = deptAtts.map((a, i) => (i === aIdx ? { ...a, label: e.target.value } : a));
                                        updateDepartment(dept.id, { attachments: nextAtts });
                                      }}
                                      placeholder="العنوان"
                                      className="md:col-span-3 px-2 py-1 bg-[#FFFCF6] rounded text-xs font-bold border border-gray-300"
                                    />
                                    <select
                                      value={att.kind}
                                      onChange={(e) => {
                                        const nextAtts = deptAtts.map((a, i) =>
                                          i === aIdx ? { ...a, kind: e.target.value as ResourceType } : a
                                        );
                                        updateDepartment(dept.id, { attachments: nextAtts });
                                      }}
                                      className="md:col-span-2 px-2 py-1 bg-[#FFFCF6] rounded text-[11px] font-bold border border-gray-300"
                                    >
                                      <option value="text">نص</option>
                                      <option value="pdf">PDF</option>
                                      <option value="word">Word</option>
                                      <option value="excel">Excel</option>
                                      <option value="drive">Drive</option>
                                      <option value="link">رابط</option>
                                      <option value="image">صورة</option>
                                    </select>
                                    <input
                                      type="text"
                                      value={att.url || ''}
                                      onChange={(e) => {
                                        const nextAtts = deptAtts.map((a, i) => (i === aIdx ? { ...a, url: e.target.value } : a));
                                        updateDepartment(dept.id, { attachments: nextAtts });
                                      }}
                                      placeholder="رابط (اختياري)"
                                      className="md:col-span-4 px-2 py-1 bg-[#FFFCF6] rounded text-xs border border-gray-300 font-mono"
                                    />
                                    <div className="md:col-span-3 flex items-center justify-end gap-1">
                                      <label className="cursor-pointer px-2 py-1 bg-[#F9F1E2] text-[#3F0007] rounded text-[10px] font-bold">
                                        <span>{att.fileName ? 'تغيير ملف' : 'رفع ملف'}</span>
                                        <input
                                          type="file"
                                          className="hidden"
                                          accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            e.target.value = '';
                                            if (!file) return;
                                            if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                              showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                              return;
                                            }
                                            if (file.size > 200 * 1024) {
                                              showToast('حجم الملف يتجاوز 200KB؛ يفضل استخدام رابط Drive');
                                              return;
                                            }
                                            const reader = new FileReader();
                                            reader.onload = () => {
                                              const nextAtts = deptAtts.map((a, i) =>
                                                i === aIdx
                                                  ? { ...a, fileDataUrl: String(reader.result || ''), fileName: file.name }
                                                  : a
                                              );
                                              updateDepartment(dept.id, { attachments: nextAtts });
                                            };
                                            reader.readAsDataURL(file);
                                          }}
                                        />
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateDepartment(dept.id, {
                                            attachments: deptAtts.filter((_, i) => i !== aIdx),
                                          });
                                        }}
                                        className="p-1 bg-red-100 text-red-700 rounded"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={att.textContent || ''}
                                    onChange={(e) => {
                                      const nextAtts = deptAtts.map((a, i) =>
                                        i === aIdx ? { ...a, textContent: e.target.value } : a
                                      );
                                      updateDepartment(dept.id, { attachments: nextAtts });
                                    }}
                                    placeholder="نص مرفق (اختياري)..."
                                    className="w-full px-2 py-1 bg-[#FFFCF6] rounded text-xs border border-gray-300"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Sub-specializations belonging to this department */}
                        <div className="mt-4 pt-4 border-t border-dashed border-[#ECDBC0] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-black text-[#3F0007]">
                                التخصصات الفرعية التابعة للقسم ({(dept.subSpecializations || []).length})
                              </h4>
                              <p className="text-[11px] text-gray-600 mt-0.5">
                                عند دخول الطالب لهذا القسم، تظهر له التخصصات التابعة المضافة أدناه فقط ليختار منها، ثم يدخل إلى صفحة معلومات التخصص. وإذا حُذفت جميع التخصصات يظهر له «{config.deptNoSubsText || 'لا يوجد تخصصات'}».
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => addSubSpec(dept)}
                              className="px-3 py-1.5 bg-[#64000B] hover:bg-[#440007] text-[#FFFBF5] text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>إضافة تخصص</span>
                            </button>
                          </div>

                          {(dept.subSpecializations || []).length === 0 ? (
                            <div className="text-[11px] text-gray-500 bg-[#FFFCF6] border border-dashed border-[#ECDBC0] rounded-xl p-3 text-center">
                              {config.deptNoSubsText || 'لا يوجد تخصصات'} — سيظهر للطلاب نص «{config.deptNoSubsText || 'لا يوجد تخصصات'}» عند فتح هذا القسم.
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {(dept.subSpecializations || []).map((sub, subIdx) => (
                                <div key={sub.id} className="bg-[#FFFCF6] border border-[#F6EBDA] rounded-xl p-3.5 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 h-5 rounded bg-[#440007] text-[#E8A800] text-[10px] font-black flex items-center justify-center">
                                        {subIdx + 1}
                                      </span>
                                      <span className="text-xs font-black text-[#3F0007]">{sub.name || 'تخصص فرعي'}</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <label className="flex items-center gap-1 text-[11px] font-bold text-gray-700 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={sub.isActive !== false}
                                          onChange={(e) => updateSubSpec(dept, sub.id, { isActive: e.target.checked })}
                                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                                        />
                                        <span>{sub.isActive !== false ? 'ظاهر' : 'مخفي'}</span>
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => removeSubSpec(dept, sub.id)}
                                        aria-label="حذف التخصص الفرعي"
                                        className="p-1 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">اسم التخصص الفرعي</label>
                                      <input
                                        type="text"
                                        value={sub.name}
                                        onChange={(e) => updateSubSpec(dept, sub.id, { name: e.target.value })}
                                        className="w-full px-3 py-1.5 bg-white rounded-lg text-xs font-bold border border-gray-300"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">
                                        {config.deptDescriptionHeading || 'نبذة عن التخصص'}
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={sub.description}
                                        onChange={(e) => updateSubSpec(dept, sub.id, { description: e.target.value })}
                                        placeholder="اكتب نبذة تعريفية واضحة عن التخصص..."
                                        className="w-full px-3 py-1.5 bg-white rounded-lg text-xs border border-gray-300"
                                      />
                                    </div>
                                  </div>

                                  {/* خانة الخطة الشجرية */}
                                  <div className="p-3 bg-white rounded-xl border border-[#ECDBC0] space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5 text-[11px] font-black text-[#3F0007]">
                                        <GitBranch className="w-3.5 h-3.5 text-[#6A000C]" />
                                        <span>{config.deptTreePlanHeading || 'الخطة الشجرية'}</span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <label className="cursor-pointer px-2.5 py-1 bg-[#64000B] hover:bg-[#440007] text-[#FFFBF5] rounded-lg text-[10px] font-bold inline-flex items-center gap-1">
                                          <Upload className="w-3 h-3" />
                                          <span>{sub.treePlan?.fileName ? 'تغيير الملف / الصورة' : 'رفع صورة أو PDF'}</span>
                                          <input
                                            type="file"
                                            className="hidden"
                                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              e.target.value = '';
                                              if (!file) return;
                                              if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                                showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                                return;
                                              }
                                              if (file.size > 200 * 1024) {
                                                showToast('حجم الملف يتجاوز 200KB؛ يفضل استخدام رابط مباشر (Drive)');
                                                return;
                                              }
                                              const reader = new FileReader();
                                              reader.onload = () => {
                                                updateSubSpec(dept, sub.id, {
                                                  treePlan: {
                                                    ...(sub.treePlan || {}),
                                                    fileDataUrl: String(reader.result || ''),
                                                    fileName: file.name,
                                                  },
                                                });
                                              };
                                              reader.readAsDataURL(file);
                                            }}
                                          />
                                        </label>
                                        {sub.treePlan?.fileDataUrl && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateSubSpec(dept, sub.id, {
                                                treePlan: {
                                                  ...(sub.treePlan || {}),
                                                  fileDataUrl: '',
                                                  fileName: '',
                                                },
                                              })
                                            }
                                            className="px-2 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg text-[10px] font-bold cursor-pointer"
                                          >
                                            حذف الملف
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                      <div>
                                        <label className="block text-[10px] font-bold text-[#3F0007] mb-1">عنوان الخانة (اختياري)</label>
                                        <input
                                          type="text"
                                          value={sub.treePlan?.title || ''}
                                          onChange={(e) =>
                                            updateSubSpec(dept, sub.id, {
                                              treePlan: { ...(sub.treePlan || {}), title: e.target.value },
                                            })
                                          }
                                          placeholder={config.deptTreePlanHeading || 'الخطة الشجرية'}
                                          className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300"
                                        />
                                      </div>
                                      <div className="md:col-span-2">
                                        <label className="block text-[10px] font-bold text-[#3F0007] mb-1">رابط الخطة الشجرية (Drive / PDF / صورة)</label>
                                        <input
                                          type="text"
                                          dir="ltr"
                                          value={sub.treePlan?.url || ''}
                                          onChange={(e) =>
                                            updateSubSpec(dept, sub.id, {
                                              treePlan: { ...(sub.treePlan || {}), url: e.target.value },
                                            })
                                          }
                                          placeholder="https://..."
                                          className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-[11px] font-mono text-left border border-gray-300"
                                        />
                                      </div>
                                    </div>
                                    {sub.treePlan?.fileName && (
                                      <p className="text-[10px] font-bold text-[#440007]">
                                        الملف المرفوع: {sub.treePlan.fileName}
                                      </p>
                                    )}
                                    <input
                                      type="text"
                                      value={sub.treePlan?.note || ''}
                                      onChange={(e) =>
                                        updateSubSpec(dept, sub.id, {
                                          treePlan: { ...(sub.treePlan || {}), note: e.target.value },
                                        })
                                      }
                                      placeholder="ملاحظة مختصرة أسفل الخطة الشجرية (اختياري)..."
                                      className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300"
                                    />
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">ماذا ستدرس (سطر لكل بند)</label>
                                      <textarea
                                        rows={3}
                                        value={(sub.studies || []).join('\n')}
                                        onChange={(e) =>
                                          updateSubSpec(dept, sub.id, {
                                            studies: e.target.value.split('\n').map((s) => s.trimStart()),
                                          })
                                        }
                                        className="w-full px-3 py-1.5 bg-white rounded-lg text-xs border border-gray-300"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">مجالات العمل (سطر لكل بند)</label>
                                      <textarea
                                        rows={3}
                                        value={(sub.careers || []).join('\n')}
                                        onChange={(e) =>
                                          updateSubSpec(dept, sub.id, {
                                            careers: e.target.value.split('\n').map((s) => s.trimStart()),
                                          })
                                        }
                                        className="w-full px-3 py-1.5 bg-white rounded-lg text-xs border border-gray-300"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">رابط الخطة الدراسية</label>
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={sub.links?.studyPlan || ''}
                                        onChange={(e) =>
                                          updateSubSpec(dept, sub.id, {
                                            links: { ...sub.links, studyPlan: e.target.value },
                                          })
                                        }
                                        placeholder="https://..."
                                        className="w-full px-2.5 py-1.5 bg-white rounded-lg text-[11px] font-mono text-left border border-gray-300"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">رابط المصادر والمذكرات</label>
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={sub.links?.resources || ''}
                                        onChange={(e) =>
                                          updateSubSpec(dept, sub.id, {
                                            links: { ...sub.links, resources: e.target.value },
                                          })
                                        }
                                        placeholder="https://..."
                                        className="w-full px-2.5 py-1.5 bg-white rounded-lg text-[11px] font-mono text-left border border-gray-300"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">رابط جروب التخصص</label>
                                      <input
                                        type="text"
                                        dir="ltr"
                                        value={sub.links?.group || ''}
                                        onChange={(e) =>
                                          updateSubSpec(dept, sub.id, {
                                            links: { ...sub.links, group: e.target.value },
                                          })
                                        }
                                        placeholder="https://..."
                                        className="w-full px-2.5 py-1.5 bg-white rounded-lg text-[11px] font-mono text-left border border-gray-300"
                                      />
                                    </div>
                                  </div>

                                  {/* إعدادات شكل الطرح + إظهار/إخفاء الخانات + الخانات المخصصة (للأدمن المخفي والسوبر أدمن) */}
                                  <div className="p-3 bg-white rounded-xl border border-[#F6EBDA] space-y-3">
                                    {isSuper ? (
                                      <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                          <div>
                                            <label className="block text-[10px] font-bold text-[#3F0007] mb-1">شكل طرح تفاصيل التخصص:</label>
                                            <select
                                              value={sub.displayMode || 'cards'}
                                              onChange={(e) =>
                                                updateSubSpec(dept, sub.id, {
                                                  displayMode: e.target.value as SubSpecDisplayMode,
                                                })
                                              }
                                              className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-[11px] font-bold border border-gray-300"
                                            >
                                              <option value="cards">بطاقات منظمة</option>
                                              <option value="two_column">عمودين متقابلين</option>
                                              <option value="inline_full">عرض مباشر شامل</option>
                                              <option value="accordion">قوائم أكورديون</option>
                                              <option value="tabs">تبويبات تفاعلية</option>
                                              <option value="timeline">مسار عمودي متسلسل</option>
                                              <option value="all">جميع الطرق مع أزرار تبديل للطلاب</option>
                                            </select>
                                          </div>
                                          <div>
                                            <label className="block text-[10px] font-bold text-[#3F0007] mb-1">نوع المعلومات المعروضة:</label>
                                            <select
                                              value={sub.contentFormat || 'all'}
                                              onChange={(e) =>
                                                updateSubSpec(dept, sub.id, {
                                                  contentFormat: e.target.value as ContentFormatMode,
                                                })
                                              }
                                              className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-[11px] font-bold border border-gray-300"
                                            >
                                              <option value="all">جميع الطرق المتاحة (نصوص + ملفات + روابط)</option>
                                              <option value="text">نصوص فقط</option>
                                              <option value="file">ملفات فقط</option>
                                              <option value="link">روابط فقط</option>
                                              <option value="text_and_file">نصوص + ملفات</option>
                                              <option value="text_and_link">نصوص + روابط</option>
                                              <option value="file_and_link">ملفات + روابط</option>
                                            </select>
                                          </div>
                                        </div>

                                        {/* إظهار أو إخفاء الخانات الأساسية */}
                                        <div className="p-2.5 bg-[#FFFCF6] rounded-lg border border-[#F6EBDA] space-y-2">
                                          <span className="block text-[10px] font-black text-[#3F0007]">
                                            التحكم في الخانات الأساسية (إظهار / إخفاء من صفحة التخصص):
                                          </span>
                                          <div className="flex flex-wrap gap-2">
                                            {(
                                              [
                                                { key: 'description', label: config.deptDescriptionHeading || 'نبذة عن التخصص', fallback: config.showDeptDescription === true },
                                                { key: 'treePlan', label: config.deptTreePlanHeading || 'الخطة الشجرية', fallback: true },
                                                { key: 'studies', label: config.deptStudiesHeading || 'ماذا ستدرس', fallback: config.showDeptDescription === true },
                                                { key: 'careers', label: config.deptCareersHeading || 'مجالات العمل', fallback: config.showDeptDescription === true },
                                                { key: 'extraNotes', label: 'ملاحظات إضافية', fallback: true },
                                                { key: 'attachments', label: 'المرفقات', fallback: true },
                                                { key: 'studyPlanLink', label: `زر ${config.deptStudyPlanLabel || 'الخطة الدراسية'}`, fallback: true },
                                                { key: 'resourcesLink', label: `زر ${config.deptResourcesLabel || 'المصادر'}`, fallback: true },
                                                { key: 'groupLink', label: `زر ${config.deptGroupLabel || 'جروب القسم'}`, fallback: true },
                                              ] as const
                                            ).map((item) => {
                                              const visMap: SubSpecSectionVisibility = sub.sectionVisibility || {};
                                              const checked =
                                                typeof visMap[item.key] === 'boolean'
                                                  ? Boolean(visMap[item.key])
                                                  : item.fallback;
                                              return (
                                                <label
                                                  key={item.key}
                                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                                                    checked
                                                      ? 'bg-[#6A000C] text-[#FFFBF5] border-[#6A000C]'
                                                      : 'bg-white text-gray-600 border-gray-300'
                                                  }`}
                                                >
                                                  <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) =>
                                                      updateSubSpec(dept, sub.id, {
                                                        sectionVisibility: {
                                                          ...visMap,
                                                          [item.key]: e.target.checked,
                                                        },
                                                      })
                                                    }
                                                    className="sr-only"
                                                  />
                                                  {checked ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                                  <span>{item.label}</span>
                                                </label>
                                              );
                                            })}
                                          </div>
                                        </div>

                                        {/* الخانات المخصصة (إضافة / حذف / ترتيب / تعديل الشكل) */}
                                        <div className="p-2.5 bg-[#FFFCF6] rounded-lg border border-dashed border-[#6A000C]/45 space-y-2.5">
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[11px] font-black text-[#3F0007]">
                                              خانات إضافية مخصصة ({(sub.customFields || []).length}):
                                            </span>
                                            <div className="flex flex-wrap items-center gap-1">
                                              {(
                                                [
                                                  { label: 'نبذة إضافية', title: 'نبذة عن التخصص', kind: 'text' as SubSpecFieldKind, style: 'highlight' as SubSpecFieldStyle, layout: 'full' as const },
                                                  { label: 'خطة شجرية', title: 'الخطة الشجرية', kind: 'text_and_file' as SubSpecFieldKind, style: 'card' as SubSpecFieldStyle, layout: 'full' as const },
                                                  { label: 'نص', title: 'خانة نصية', kind: 'text' as SubSpecFieldKind, style: 'card' as SubSpecFieldStyle, layout: 'full' as const },
                                                  { label: 'قائمة نقاط', title: 'قائمة معلومات', kind: 'list' as SubSpecFieldKind, style: 'card' as SubSpecFieldStyle, layout: 'half' as const },
                                                  { label: 'رابط', title: 'رابط مفيد', kind: 'link' as SubSpecFieldKind, style: 'card' as SubSpecFieldStyle, layout: 'half' as const },
                                                  { label: 'ملف / صورة', title: 'ملف أو صورة', kind: 'file' as SubSpecFieldKind, style: 'card' as SubSpecFieldStyle, layout: 'full' as const },
                                                ]
                                              ).map((tpl) => (
                                                <button
                                                  key={tpl.label}
                                                  type="button"
                                                  onClick={() => {
                                                    const currentFields = sub.customFields || [];
                                                    const nextField: SubSpecField = {
                                                      id: `cf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                                                      title: tpl.title,
                                                      kind: tpl.kind,
                                                      content: '',
                                                      url: '',
                                                      linkLabel: '',
                                                      layout: tpl.layout,
                                                      style: tpl.style,
                                                      isActive: true,
                                                    };
                                                    updateSubSpec(dept, sub.id, {
                                                      customFields: [...currentFields, nextField],
                                                    });
                                                  }}
                                                  className="px-2 py-1 bg-[#64000B] hover:bg-[#440007] text-[#FFFBF5] rounded-md text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                                >
                                                  <Plus className="w-2.5 h-2.5" />
                                                  <span>{tpl.label}</span>
                                                </button>
                                              ))}
                                            </div>
                                          </div>

                                          {(sub.customFields || []).length === 0 ? (
                                            <p className="text-[10px] text-gray-500 text-center py-1">
                                              يمكنك إضافة أي خانة جديدة (مثل: نبذة، خطة شجرية، متطلبات التخصص، أسئلة شائعة، روابط، صور أو ملفات) وإزالتها أو تغيير شكلها في أي وقت.
                                            </p>
                                          ) : (
                                            <div className="space-y-2">
                                              {(sub.customFields || []).map((field, fIdx) => {
                                                const fields = sub.customFields || [];
                                                const updateField = (patch: Partial<SubSpecField>) => {
                                                  updateSubSpec(dept, sub.id, {
                                                    customFields: fields.map((cf, i) => (i === fIdx ? { ...cf, ...patch } : cf)),
                                                  });
                                                };
                                                const moveField = (dir: -1 | 1) => {
                                                  const targetIdx = fIdx + dir;
                                                  if (targetIdx < 0 || targetIdx >= fields.length) return;
                                                  const copy = [...fields];
                                                  const [item] = copy.splice(fIdx, 1);
                                                  copy.splice(targetIdx, 0, item);
                                                  updateSubSpec(dept, sub.id, { customFields: copy });
                                                };
                                                const showTextInput =
                                                  field.kind === 'text' ||
                                                  field.kind === 'list' ||
                                                  field.kind === 'text_and_link' ||
                                                  field.kind === 'text_and_file';
                                                const showLinkInput = field.kind === 'link' || field.kind === 'text_and_link';
                                                const showFileInput = field.kind === 'file' || field.kind === 'text_and_file';

                                                return (
                                                  <div
                                                    key={field.id}
                                                    className="p-2.5 bg-white rounded-lg border border-[#ECDBC0] space-y-2"
                                                  >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                      <span className="text-[10px] font-black text-[#440007]">
                                                        خانة #{fIdx + 1}: {field.title || 'خانة معلومات'}
                                                      </span>
                                                      <div className="flex items-center gap-1">
                                                        <button
                                                          type="button"
                                                          disabled={fIdx === 0}
                                                          onClick={() => moveField(-1)}
                                                          aria-label="نقل الخانة للأعلى"
                                                          className="p-1 bg-[#FFFCF6] border border-gray-300 rounded disabled:opacity-40 cursor-pointer"
                                                        >
                                                          <ArrowUp className="w-3 h-3 text-[#3F0007]" />
                                                        </button>
                                                        <button
                                                          type="button"
                                                          disabled={fIdx === fields.length - 1}
                                                          onClick={() => moveField(1)}
                                                          aria-label="نقل الخانة للأسفل"
                                                          className="p-1 bg-[#FFFCF6] border border-gray-300 rounded disabled:opacity-40 cursor-pointer"
                                                        >
                                                          <ArrowDown className="w-3 h-3 text-[#3F0007]" />
                                                        </button>
                                                        <button
                                                          type="button"
                                                          onClick={() => updateField({ isActive: field.isActive === false ? true : false })}
                                                          className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                                            field.isActive !== false
                                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                              : 'bg-gray-100 text-gray-500 border-gray-300'
                                                          }`}
                                                        >
                                                          {field.isActive !== false ? 'ظاهرة' : 'مخفية'}
                                                        </button>
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            updateSubSpec(dept, sub.id, {
                                                              customFields: fields.filter((_, i) => i !== fIdx),
                                                            })
                                                          }
                                                          aria-label="حذف الخانة"
                                                          className="p-1 bg-red-50 text-red-700 rounded cursor-pointer"
                                                        >
                                                          <Trash2 className="w-3 h-3" />
                                                        </button>
                                                      </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-1.5">
                                                      <input
                                                        type="text"
                                                        value={field.title}
                                                        onChange={(e) => updateField({ title: e.target.value })}
                                                        placeholder="عنوان الخانة"
                                                        className="px-2 py-1 bg-[#FFFCF6] rounded text-[11px] font-bold border border-gray-300"
                                                      />
                                                      <select
                                                        value={field.kind}
                                                        onChange={(e) => updateField({ kind: e.target.value as SubSpecFieldKind })}
                                                        className="px-2 py-1 bg-[#FFFCF6] rounded text-[10px] font-bold border border-gray-300"
                                                      >
                                                        <option value="text">نص / فقرة</option>
                                                        <option value="list">قائمة نقاط</option>
                                                        <option value="link">رابط</option>
                                                        <option value="file">ملف / صورة</option>
                                                        <option value="text_and_link">نص + رابط</option>
                                                        <option value="text_and_file">نص + ملف / صورة</option>
                                                      </select>
                                                      <select
                                                        value={field.layout || 'full'}
                                                        onChange={(e) => updateField({ layout: e.target.value as 'full' | 'half' })}
                                                        className="px-2 py-1 bg-[#FFFCF6] rounded text-[10px] font-bold border border-gray-300"
                                                      >
                                                        <option value="full">عرض كامل</option>
                                                        <option value="half">نصف عرض (عمودين)</option>
                                                      </select>
                                                      <select
                                                        value={field.style || 'card'}
                                                        onChange={(e) => updateField({ style: e.target.value as SubSpecFieldStyle })}
                                                        className="px-2 py-1 bg-[#FFFCF6] rounded text-[10px] font-bold border border-gray-300"
                                                      >
                                                        <option value="card">بطاقة عادية</option>
                                                        <option value="highlight">بطاقة مميزة بإطار ذهبي</option>
                                                        <option value="plain">نص مباشر بدون إطار</option>
                                                        <option value="collapsed">خانة مطوية قابلة للفتح</option>
                                                      </select>
                                                    </div>

                                                    {showTextInput && (
                                                      <textarea
                                                        rows={field.kind === 'list' ? 3 : 2}
                                                        value={field.content || ''}
                                                        onChange={(e) => updateField({ content: e.target.value })}
                                                        placeholder={
                                                          field.kind === 'list'
                                                            ? 'اكتب كل نقطة في سطر مستقل...'
                                                            : 'اكتب محتوى الخانة هنا...'
                                                        }
                                                        className="w-full px-2 py-1.5 bg-[#FFFCF6] rounded text-xs border border-gray-300"
                                                      />
                                                    )}

                                                    {showLinkInput && (
                                                      <div className="grid grid-cols-1 md:grid-cols-3 gap-1.5">
                                                        <input
                                                          type="text"
                                                          dir="ltr"
                                                          value={field.url || ''}
                                                          onChange={(e) => updateField({ url: e.target.value })}
                                                          placeholder="https://..."
                                                          className="md:col-span-2 px-2 py-1 bg-[#FFFCF6] rounded text-[11px] font-mono text-left border border-gray-300"
                                                        />
                                                        <input
                                                          type="text"
                                                          value={field.linkLabel || ''}
                                                          onChange={(e) => updateField({ linkLabel: e.target.value })}
                                                          placeholder="نص الزر (اختياري)"
                                                          className="px-2 py-1 bg-[#FFFCF6] rounded text-[11px] border border-gray-300"
                                                        />
                                                      </div>
                                                    )}

                                                    {showFileInput && (
                                                      <div className="flex flex-wrap items-center gap-2">
                                                        <label className="cursor-pointer px-2.5 py-1 bg-[#64000B] text-[#FFFBF5] rounded text-[10px] font-bold inline-flex items-center gap-1">
                                                          <Upload className="w-3 h-3" />
                                                          <span>{field.fileName ? 'تغيير الملف / الصورة' : 'رفع ملف أو صورة'}</span>
                                                          <input
                                                            type="file"
                                                            className="hidden"
                                                            accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                                                            onChange={(e) => {
                                                              const file = e.target.files?.[0];
                                                              e.target.value = '';
                                                              if (!file) return;
                                                              if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                                                showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                                                return;
                                                              }
                                                              if (file.size > 200 * 1024) {
                                                                showToast('حجم الملف يتجاوز 200KB؛ يفضل استخدام رابط مباشر (Drive)');
                                                                return;
                                                              }
                                                              const reader = new FileReader();
                                                              reader.onload = () => {
                                                                updateField({
                                                                  fileDataUrl: String(reader.result || ''),
                                                                  fileName: file.name,
                                                                });
                                                              };
                                                              reader.readAsDataURL(file);
                                                            }}
                                                          />
                                                        </label>
                                                        {field.fileName && (
                                                          <>
                                                            <span className="text-[10px] font-bold text-[#440007]">
                                                              {field.fileName}
                                                            </span>
                                                            <button
                                                              type="button"
                                                              onClick={() => updateField({ fileDataUrl: '', fileName: '' })}
                                                              className="text-[10px] font-bold text-red-700 underline cursor-pointer"
                                                            >
                                                              إزالة
                                                            </button>
                                                          </>
                                                        )}
                                                      </div>
                                                    )}
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      </>
                                    ) : (
                                      <p className="text-[11px] text-gray-600 bg-[#FFFCF6] border border-[#F6EBDA] rounded-lg p-2.5">
                                        إضافة وحذف الخانات المخصصة وإظهار/إخفاء الخانات وتغيير شكل الطرح متاح للأدمن المخفي والسوبر أدمن فقط.
                                      </p>
                                    )}

                                    <div>
                                      <label className="block text-[10px] font-bold text-[#3F0007] mb-1">نصوص وملاحظات إضافية (اختياري):</label>
                                      <textarea
                                        rows={2}
                                        value={sub.extraNotes || ''}
                                        onChange={(e) => updateSubSpec(dept, sub.id, { extraNotes: e.target.value })}
                                        placeholder="أضف نصاً أو إرشادات إضافية لهذا التخصص الفرعي..."
                                        className="w-full px-2.5 py-1.5 bg-[#FFFCF6] rounded-lg text-xs border border-gray-300"
                                      />
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-bold text-[#3F0007]">
                                        مرفقات التخصص الفرعي ({(sub.attachments || []).length}):
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const subAtts = sub.attachments || [];
                                          updateSubSpec(dept, sub.id, {
                                            attachments: [
                                              ...subAtts,
                                              { id: 'sub-att-' + Date.now(), label: 'مرفق جديد', kind: 'link', url: '' },
                                            ],
                                          });
                                        }}
                                        className="px-2 py-1 bg-[#64000B] text-[#FFFBF5] rounded text-[10px] font-bold inline-flex items-center gap-1"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>إضافة ملف / رابط / نص</span>
                                      </button>
                                    </div>
                                    {(sub.attachments || []).map((att, aIdx) => {
                                      const subAtts = sub.attachments || [];
                                      return (
                                        <div key={att.id} className="p-2 bg-[#FFFCF6] rounded border border-[#ECDBC0] space-y-1.5">
                                          <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center">
                                            <input
                                              type="text"
                                              value={att.label}
                                              onChange={(e) => {
                                                const nextAtts = subAtts.map((a, i) => (i === aIdx ? { ...a, label: e.target.value } : a));
                                                updateSubSpec(dept, sub.id, { attachments: nextAtts });
                                              }}
                                              placeholder="العنوان"
                                              className="md:col-span-3 px-2 py-1 bg-white rounded text-[11px] font-bold border border-gray-300"
                                            />
                                            <select
                                              value={att.kind}
                                              onChange={(e) => {
                                                const nextAtts = subAtts.map((a, i) =>
                                                  i === aIdx ? { ...a, kind: e.target.value as ResourceType } : a
                                                );
                                                updateSubSpec(dept, sub.id, { attachments: nextAtts });
                                              }}
                                              className="md:col-span-2 px-2 py-1 bg-white rounded text-[10px] font-bold border border-gray-300"
                                            >
                                              <option value="text">نص</option>
                                              <option value="pdf">PDF</option>
                                              <option value="word">Word</option>
                                              <option value="drive">Drive</option>
                                              <option value="link">رابط</option>
                                              <option value="image">صورة</option>
                                            </select>
                                            <input
                                              type="text"
                                              value={att.url || ''}
                                              onChange={(e) => {
                                                const nextAtts = subAtts.map((a, i) => (i === aIdx ? { ...a, url: e.target.value } : a));
                                                updateSubSpec(dept, sub.id, { attachments: nextAtts });
                                              }}
                                              placeholder="رابط (اختياري)"
                                              className="md:col-span-4 px-2 py-1 bg-white rounded text-[11px] border border-gray-300 font-mono"
                                            />
                                            <div className="md:col-span-3 flex items-center justify-end gap-1">
                                              <label className="cursor-pointer px-2 py-1 bg-white border border-gray-300 text-[#3F0007] rounded text-[10px] font-bold">
                                                <span>{att.fileName ? 'تغيير ملف' : 'رفع ملف'}</span>
                                                <input
                                                  type="file"
                                                  className="hidden"
                                                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                                                  onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    e.target.value = '';
                                                    if (!file) return;
                                                    if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
                                                      showToast('ملفات SVG غير مسموح برفعها لأسباب أمنية');
                                                      return;
                                                    }
                                                    if (file.size > 200 * 1024) {
                                                      showToast('حجم الملف يتجاوز 200KB؛ يفضل استخدام رابط Drive');
                                                      return;
                                                    }
                                                    const reader = new FileReader();
                                                    reader.onload = () => {
                                                      const nextAtts = subAtts.map((a, i) =>
                                                        i === aIdx
                                                          ? { ...a, fileDataUrl: String(reader.result || ''), fileName: file.name }
                                                          : a
                                                      );
                                                      updateSubSpec(dept, sub.id, { attachments: nextAtts });
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  updateSubSpec(dept, sub.id, {
                                                    attachments: subAtts.filter((_, i) => i !== aIdx),
                                                  });
                                                }}
                                                className="p-1 bg-red-100 text-red-700 rounded"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          </div>
                                          <textarea
                                            rows={1}
                                            value={att.textContent || ''}
                                            onChange={(e) => {
                                              const nextAtts = subAtts.map((a, i) =>
                                                i === aIdx ? { ...a, textContent: e.target.value } : a
                                              );
                                              updateSubSpec(dept, sub.id, { attachments: nextAtts });
                                            }}
                                            placeholder="نص مرفق (اختياري)..."
                                            className="w-full px-2 py-1 bg-white rounded text-[11px] border border-gray-300"
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => {
                const cleanedDepts = deptList.map((d) => ({
                  ...d,
                  studies: (d.studies || []).map((s) => s.trim()).filter(Boolean),
                  careers: (d.careers || []).map((s) => s.trim()).filter(Boolean),
                  links: {
                    studyPlan: (d.links?.studyPlan || '#').trim() || '#',
                    resources: (d.links?.resources || '#').trim() || '#',
                    group: (d.links?.group || '#').trim() || '#',
                  },
                  subSpecializations: (d.subSpecializations || []).map((sub) => ({
                    ...sub,
                    name: sub.name.trim() || 'تخصص فرعي',
                    studies: (sub.studies || []).map((s) => s.trim()).filter(Boolean),
                    careers: (sub.careers || []).map((s) => s.trim()).filter(Boolean),
                    links: {
                      studyPlan: (sub.links?.studyPlan || '#').trim() || '#',
                      resources: (sub.links?.resources || '#').trim() || '#',
                      group: (sub.links?.group || '#').trim() || '#',
                    },
                    customFields: (sub.customFields || []).map((cf) => ({
                      ...cf,
                      title: (cf.title || '').trim() || 'خانة معلومات',
                    })),
                  })),
                }));
                const nextConfig = { ...config, departments: cleanedDepts };
                setConfirmAction({
                  title: 'تأكيد حفظ الأقسام والتخصصات',
                  message: 'هل تريد حفظ تعديلات الأقسام والتخصصات الفرعية وتطبيقها مباشرة على الموقع؟',
                  onConfirm: () => {
                    setConfig(nextConfig);
                    const ok = db.saveConfig(nextConfig, username, false);
                    if (!ok) {
                      showToast('تعذر الحفظ: حجم الملفات المرفقة كبير على مساحة المتصفح؛ جرّب رابطاً خارجياً أو صورة أصغر');
                      return;
                    }
                    syncAfterSave(false);
                    showToast('تم حفظ الأقسام والتخصصات وتطبيقها على الموقع مباشرة!');
                  },
                });
              }}
              className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-bold rounded-xl shadow transition"
            >
              حفظ الأقسام والتخصصات
            </button>
          </div>
        );
      })()}

      {/* TAB 4: LAYOUT & COLORS */}
      {activeTab === 'layout' && canEditContent && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#3F0007]">التحكم في الهيكلة، التنسيق والألوان</h2>
            <p className="text-xs text-gray-600">يمكنك إخفاء أو إظهار جميع أقسام الصفحة الرئيسية والتحكم في الألوان العامة.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#FFFCF6] p-6 rounded-2xl border border-gray-200">
            <div>
              <h3 className="text-sm font-black text-[#3F0007] mb-3">🎨 ألوان الموقع الأساسية</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">اللون الأساسي (الهيدر والأزرار):</label>
                  <input
                    type="color"
                    value={config.primaryColor || '#64000B'}
                    onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                    className="w-10 h-10 rounded-xl border border-gray-300 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">اللون التمييزي:</label>
                  <input
                    type="color"
                    value={config.accentColor || '#E8A800'}
                    onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                    className="w-10 h-10 rounded-xl border border-gray-300 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#3F0007] mb-3">👁️ إظهار وإخفاء عناصر الصفحة الرئيسية</h3>
              <div className="space-y-2.5">
                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showAnnouncement !== false}
                    onChange={(e) => setConfig({ ...config, showAnnouncement: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار شريط التنويه أسفل الهيدر</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showMenuDrawer !== false}
                    onChange={(e) => setConfig({ ...config, showMenuDrawer: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار دليل الموقع الجانبي (زر الثلاث شحطات)</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.heroShowStats)}
                    onChange={(e) => setConfig({ ...config, heroShowStats: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار عدّادات الإحصائيات داخل الواجهة (Hero)</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showDepartments !== false}
                    onChange={(e) => setConfig({ ...config, showDepartments: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار بوصلة الأقسام الهندسية</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showGpaCalculator !== false}
                    onChange={(e) => setConfig({ ...config, showGpaCalculator: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار حاسبة المعدل الجامعي</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showLoansCalculator !== false}
                    onChange={(e) => setConfig({ ...config, showLoansCalculator: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار حاسبة المنح والقروض</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showSidebar !== false}
                    onChange={(e) => setConfig({ ...config, showSidebar: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار خانة الأقسام والمصادر في الصفحة الرئيسية</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showOfficialLinks !== false}
                    onChange={(e) => setConfig({ ...config, showOfficialLinks: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">إظهار قسم الروابط الرسمية</span>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showAcademicCalendar !== false}
                    onChange={(e) => setConfig({ ...config, showAcademicCalendar: e.target.checked })}
                    className="w-4 h-4 text-[#3F0007] rounded"
                  />
                  <span className="text-xs font-bold text-gray-800">تفعيل لوحة التقويم الجامعي والعدّادات داخل قسم التقويم</span>
                </label>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              setConfirmAction({
                title: 'تأكيد حفظ الهيكلة والألوان',
                message: 'هل تريد حفظ التعديلات على هيكلة الموقع وألوانه وتطبيقها مباشرة؟',
                onConfirm: () => {
                  const ok = db.saveConfig(config, username, false);
                  if (!ok) {
                    showToast('تعذر حفظ الإعدادات في مساحة التخزين المحلية للمتصفح');
                    return;
                  }
                  syncAfterSave(false);
                  showToast('تم حفظ الهيكلة والألوان وتطبيقها فوراً على الموقع');
                }
              });
            }}
            className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-bold rounded-xl shadow transition"
          >
            حفظ الهيكلة والألوان
          </button>
        </div>
      )}

      {/* TAB 5: TEXTS & ALL CONTENT (Full freedom for Admin, Super Admin & Master) */}
      {activeTab === 'texts' && canEditContent && (() => {
        const heroStatsList: HeroStatConfig[] =
          Array.isArray(config.heroStats) && config.heroStats.length > 0
            ? config.heroStats
            : PORTAL_CONFIG.hero.stats.map((s) => ({ ...s }));

        const updateHeroStat = (id: string, patch: Partial<HeroStatConfig>) => {
          setConfig({
            ...config,
            heroStats: heroStatsList.map((s) => (s.id === id ? { ...s, ...patch } : s)),
          });
        };

        return (
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4">
              <div>
                <h2 className="text-xl font-black text-[#3F0007]">تعديل جميع النصوص والعناوين والشعارات</h2>
                <p className="text-xs text-gray-500 mt-1">
                  {isMaster
                    ? 'الأدمن المخفي: حرية كاملة لتعديل كل نص وعنصر ورابط في الموقع وتطبيقه فوراً.'
                    : 'السوبر أدمن: حرية كاملة لتعديل كل نص وعنصر ورابط في الموقع وحفظه في المسودة.'}
                </p>
              </div>
              <span className={`text-xs px-3 py-1 rounded-full font-bold self-start sm:self-auto ${
                isMaster ? 'bg-[#3F0007] text-[#FFA800] border border-[#FFA800]/40' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}>
                {isMaster ? '👑 صلاحيات مطلقة (أدمن مخفي)' : 'صلاحيات كاملة (سوبر أدمن)'}
              </span>
            </div>

            <div className="space-y-6">
              {/* 1. Identity & Logos */}
              <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
                <h3 className="text-sm font-black text-[#3F0007]">🏛️ الهوية، التنويه، والشعارات</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">اسم الموقع الرئيسي (الهيدر والفوتر)</label>
                    <input
                      type="text"
                      value={config.siteTitle}
                      onChange={(e) => setConfig({ ...config, siteTitle: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-sm font-bold border border-gray-300 focus:outline-none focus:border-[#3F0007]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">الوصف الفرعي للموقع</label>
                    <input
                      type="text"
                      value={config.siteSubtitle}
                      onChange={(e) => setConfig({ ...config, siteSubtitle: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-sm border border-gray-300 focus:outline-none focus:border-[#3F0007]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3F0007] mb-1">نص شريط التنويه أسفل الهيدر</label>
                  <input
                    type="text"
                    value={config.announcementText || ''}
                    onChange={(e) => setConfig({ ...config, announcementText: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-medium border border-gray-300 focus:outline-none focus:border-[#3F0007]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">اسم رابط الأقسام في الهيدر</label>
                    <input
                      type="text"
                      value={config.navDepartmentsLabel ?? 'الأقسام'}
                      onChange={(e) => setConfig({ ...config, navDepartmentsLabel: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">اسم رابط الحاسبات في الهيدر</label>
                    <input
                      type="text"
                      value={config.navCalculatorsLabel ?? 'الحاسبات'}
                      onChange={(e) => setConfig({ ...config, navCalculatorsLabel: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">نص تلميح البحث العائم</label>
                    <input
                      type="text"
                      value={config.searchPlaceholder ?? 'اكتب للبحث في الأقسام، التخصصات، أو الملفات...'}
                      onChange={(e) => setConfig({ ...config, searchPlaceholder: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">رابط شعار اللجنة</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.logoUrl || ''}
                      onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                      placeholder="/assets/committee_logo.jpeg"
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-mono text-left border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">شعار الانتقال الأبيض (المفرغ)</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.transitionLogoUrl || PORTAL_CONFIG.transitionLogoUrl}
                      onChange={(e) => setConfig({ ...config, transitionLogoUrl: e.target.value })}
                      placeholder="/assets/committee-white-logo.png"
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-mono text-left border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">رابط شعار تشارك / نشارك</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.tasharukLogoUrl || PORTAL_CONFIG.tasharukLogoUrl}
                      onChange={(e) => setConfig({ ...config, tasharukLogoUrl: e.target.value })}
                      placeholder="/assets/tasharuk_logo.png"
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-mono text-left border border-gray-300"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Hero Section & Stats */}
              <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#3F0007]">✨ نصوص الواجهة الرئيسية (Hero) والإحصائيات</h3>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#3F0007] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config.heroShowStats)}
                      onChange={(e) => setConfig({ ...config, heroShowStats: e.target.checked })}
                      className="w-3.5 h-3.5 text-[#3F0007] rounded"
                    />
                    <span>إظهار الإحصائيات</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">الجزء الأول من العنوان الرئيسي (كريمي)</label>
                    <input
                      type="text"
                      value={config.heroTitleBefore ?? PORTAL_CONFIG.hero.titleBefore}
                      onChange={(e) => setConfig({ ...config, heroTitleBefore: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-sm font-bold border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3F0007] mb-1">الكلمة المميزة في العنوان (ذهبي)</label>
                    <input
                      type="text"
                      value={config.heroTitleHighlight ?? PORTAL_CONFIG.hero.titleHighlight}
                      onChange={(e) => setConfig({ ...config, heroTitleHighlight: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white rounded-xl text-sm font-bold border border-gray-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3F0007] mb-1">النص التعريفي أسفل العنوان</label>
                  <textarea
                    rows={2}
                    value={config.heroSubtitle ?? config.introText ?? PORTAL_CONFIG.hero.subtitle}
                    onChange={(e) => setConfig({ ...config, heroSubtitle: e.target.value, introText: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-medium border border-gray-300"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {heroStatsList.map((stat, idx) => (
                    <div key={stat.id} className="bg-white p-3 rounded-xl border border-[#F6EBDA] space-y-2">
                      <span className="text-[11px] font-black text-[#3F0007]">عدّاد {idx + 1}</span>
                      <input
                        type="text"
                        value={stat.label}
                        onChange={(e) => updateHeroStat(stat.id, { label: e.target.value })}
                        placeholder="التسمية"
                        className="w-full px-2.5 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={stat.value}
                          onChange={(e) => updateHeroStat(stat.id, { value: Number(e.target.value) || 0 })}
                          placeholder="الرقم"
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-mono border border-gray-300"
                        />
                        <input
                          type="text"
                          value={stat.suffix}
                          onChange={(e) => updateHeroStat(stat.id, { suffix: e.target.value })}
                          placeholder="+"
                          className="w-14 px-2 py-1.5 bg-[#FFFDF8] rounded-lg text-xs text-center border border-gray-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Calculators Section & Cards */}
              <div className="bg-[#FFFCF6] p-5 rounded-2xl border-2 border-[#ECDBC0] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#3F0007]">🧮 قسم الحاسبات</h3>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-md font-bold">
                    تحكم كامل
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان قسم الحاسبات:</label>
                    <input
                      type="text"
                      value={config.calculatorsSectionTitle ?? PORTAL_CONFIG.calculators.sectionTitle}
                      onChange={(e) => setConfig({ ...config, calculatorsSectionTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#3F0007] mb-1">السطر التعريفي تحت عنوان الحاسبات:</label>
                    <input
                      type="text"
                      value={config.calculatorsSectionSubtitle ?? PORTAL_CONFIG.calculators.sectionSubtitle}
                      onChange={(e) => setConfig({ ...config, calculatorsSectionSubtitle: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* GPA Calculator Config Card */}
                  <div className="bg-white p-4 rounded-2xl border border-[#F6EBDA] space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <span className="text-xs font-black text-[#3F0007]">1️⃣ حاسبة المعدل الجامعي</span>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showGpaCalculator !== false}
                          onChange={(e) => setConfig({ ...config, showGpaCalculator: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>ظاهرة</span>
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#FFF8EB] border border-[#ECDBC0] rounded-xl px-3 py-2">
                      <span className="text-[11px] font-bold text-[#3F0007]">
                        مدمجة بالكامل داخل البوابة (#gpa)
                      </span>
                      {isSuper && (
                        <button
                          type="button"
                          onClick={() => setAdminWorkspace('gpa')}
                          className="text-[11px] font-black text-[#6A000C] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          إدارة الحاسبة ←
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان البطاقة:</label>
                      <input
                        type="text"
                        value={config.gpaCalculatorTitle || ''}
                        onChange={(e) => setConfig({ ...config, gpaCalculatorTitle: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">وصف البطاقة:</label>
                      <input
                        type="text"
                        value={config.gpaCalculatorDesc || ''}
                        onChange={(e) => setConfig({ ...config, gpaCalculatorDesc: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص الزر:</label>
                      <input
                        type="text"
                        value={config.gpaCalculatorCta && config.gpaCalculatorCta !== 'افتح الحاسبة' ? config.gpaCalculatorCta : 'دخول'}
                        onChange={(e) => setConfig({ ...config, gpaCalculatorCta: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                      />
                    </div>
                  </div>

                  {/* Loans & Grants Calculator Config Card */}
                  <div className="bg-white p-4 rounded-2xl border border-[#F6EBDA] space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <span className="text-xs font-black text-[#3F0007]">2️⃣ حاسبة نقاط القروض والمنح</span>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showLoansCalculator !== false}
                          onChange={(e) => setConfig({ ...config, showLoansCalculator: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>ظاهرة</span>
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#FFF8EB] border border-[#ECDBC0] rounded-xl px-3 py-2">
                      <span className="text-[11px] font-bold text-[#3F0007]">
                        مدمجة بالكامل داخل البوابة (#loans)
                      </span>
                      {isSuper && (
                        <button
                          type="button"
                          onClick={() => setAdminWorkspace('loans')}
                          className="text-[11px] font-black text-[#6A000C] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          إدارة الحاسبة ←
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان البطاقة:</label>
                      <input
                        type="text"
                        value={config.loansCalculatorTitle || ''}
                        onChange={(e) => setConfig({ ...config, loansCalculatorTitle: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">وصف البطاقة:</label>
                      <input
                        type="text"
                        value={config.loansCalculatorDesc || ''}
                        onChange={(e) => setConfig({ ...config, loansCalculatorDesc: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص الزر:</label>
                      <input
                        type="text"
                        value={config.loansCalculatorCta && config.loansCalculatorCta !== 'افتح الحاسبة' ? config.loansCalculatorCta : 'دخول'}
                        onChange={(e) => setConfig({ ...config, loansCalculatorCta: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Sections Box & Official Links Headings */}
              <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#3F0007]">📌 عناوين ونصوص خانة الأقسام والروابط الرسمية</h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('departments')}
                      className="text-[11px] font-bold text-[#6A000C] hover:underline"
                    >
                      تحرير البوصلة والأقسام والتخصصات ←
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('calendar')}
                      className="text-[11px] font-bold text-[#6A000C] hover:underline"
                    >
                      تحرير التقويم الجامعي ←
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2.5 bg-white p-4 rounded-xl border border-[#F6EBDA]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#3F0007]">عنوان خانة خدماتنا</label>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showSidebar !== false}
                          onChange={(e) => setConfig({ ...config, showSidebar: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>ظاهرة</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={config.sectionsTitle ?? PORTAL_CONFIG.sectionsTitle}
                      onChange={(e) => setConfig({ ...config, sectionsTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                    />
                    <input
                      type="text"
                      value={config.sectionsSubtitle ?? initialConfig.sectionsSubtitle ?? ''}
                      onChange={(e) => setConfig({ ...config, sectionsSubtitle: e.target.value })}
                      placeholder="الوصف أسفل عنوان خدماتنا"
                      className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={config.sectionBrowseLabel ?? 'تصفح القسم'}
                        onChange={(e) => setConfig({ ...config, sectionBrowseLabel: e.target.value })}
                        placeholder="تصفح القسم"
                        className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                      />
                      <input
                        type="text"
                        value={config.sectionSoonLabel ?? 'قريباً'}
                        onChange={(e) => setConfig({ ...config, sectionSoonLabel: e.target.value })}
                        placeholder="قريباً"
                        className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="text-[11px] font-bold text-[#6A000C] hover:underline"
                    >
                      إدارة محتوى الأقسام والمصادر ←
                    </button>
                  </div>

                  <div className="space-y-2.5 bg-white p-4 rounded-xl border border-[#F6EBDA]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#3F0007]">عنوان قسم الروابط الرسمية</label>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showOfficialLinks !== false}
                          onChange={(e) => setConfig({ ...config, showOfficialLinks: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>ظاهر</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={config.socialSectionTitle || ''}
                      onChange={(e) => setConfig({ ...config, socialSectionTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs font-bold border border-gray-300"
                    />
                    <input
                      type="text"
                      value={config.socialSectionSubtitle ?? initialConfig.socialSectionSubtitle ?? ''}
                      onChange={(e) => setConfig({ ...config, socialSectionSubtitle: e.target.value })}
                      placeholder="الوصف أسفل عنوان الروابط الرسمية"
                      className="w-full px-3 py-2 bg-[#FFFDF8] rounded-xl text-xs border border-gray-300"
                    />
                    <button
                      type="button"
                      onClick={() => setActiveTab('social')}
                      className="text-[11px] font-bold text-[#6A000C] hover:underline"
                    >
                      إدارة الروابط الرسمية ←
                    </button>
                  </div>
                </div>
              </div>

              {/* 4.5 Directory Drawer (Three Bars on the Left) - Full Admin Control */}
              {(() => {
                const customMenuItems: MenuDirectoryItem[] = Array.isArray(config.menuCustomItems)
                  ? config.menuCustomItems
                  : [];

                const updateMenuItem = (id: string, patch: Partial<MenuDirectoryItem>) => {
                  setConfig({
                    ...config,
                    menuCustomItems: customMenuItems.map((item) =>
                      item.id === id ? { ...item, ...patch } : item
                    ),
                  });
                };

                const addMenuItem = () => {
                  const newItem: MenuDirectoryItem = {
                    id: `menu-${Date.now()}`,
                    label: 'رابط جديد',
                    url: '#',
                    isActive: true,
                  };
                  setConfig({ ...config, menuCustomItems: [...customMenuItems, newItem] });
                };

                const removeMenuItem = (id: string) => {
                  setConfig({
                    ...config,
                    menuCustomItems: customMenuItems.filter((item) => item.id !== id),
                  });
                };

                const moveMenuItem = (idx: number, dir: 'up' | 'down') => {
                  const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
                  if (targetIdx < 0 || targetIdx >= customMenuItems.length) return;
                  const next = [...customMenuItems];
                  const tmp = next[idx];
                  next[idx] = next[targetIdx];
                  next[targetIdx] = tmp;
                  setConfig({ ...config, menuCustomItems: next });
                };

                return (
                  <div className="bg-[#FFFCF6] p-5 rounded-2xl border-2 border-[#ECDBC0] space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F6EBDA] pb-3">
                      <div>
                        <h3 className="text-sm font-black text-[#3F0007]">☰ التحكم الكامل في الدليل الجانبي على اليسار</h3>
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          الترتيب داخل الدليل: الحاسبات أولاً، ثم الأقسام والمصادر وكل ما يتبعها، ثم الروابط الخاصة باللجنة، وأخيراً المفضلة.
                        </p>
                      </div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#3F0007] bg-white px-3 py-1.5 rounded-xl border border-[#ECDBC0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showMenuDrawer !== false}
                          onChange={(e) => setConfig({ ...config, showMenuDrawer: e.target.checked })}
                          className="w-3.5 h-3.5 text-[#3F0007] rounded"
                        />
                        <span>تفعيل زر الدليل (☰)</span>
                      </label>
                    </div>

                    {/* Drawer Header Titles */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#3F0007] mb-1">العنوان الرئيسي للدليل</label>
                        <input
                          type="text"
                          value={config.menuTitle ?? 'دليل الموقع'}
                          onChange={(e) => setConfig({ ...config, menuTitle: e.target.value })}
                          className="w-full px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#3F0007] mb-1">العنوان الفرعي للدليل (تحت العنوان)</label>
                        <input
                          type="text"
                          value={config.menuSubtitle ?? config.siteTitle}
                          onChange={(e) => setConfig({ ...config, menuSubtitle: e.target.value })}
                          className="w-full px-4 py-2 bg-white rounded-xl text-xs border border-gray-300"
                        />
                      </div>
                    </div>

                    {/* Toggles & Titles for Directory Sections in exact order */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* 1. Calculators in Drawer */}
                      <div className="bg-white p-3.5 rounded-xl border border-[#F6EBDA] space-y-2">
                        <label className="flex items-center justify-between text-xs font-black text-[#3F0007] cursor-pointer">
                          <span>1. قسم الحاسبات (أولاً في الدليل)</span>
                          <input
                            type="checkbox"
                            checked={config.menuShowCalculators !== false}
                            onChange={(e) => setConfig({ ...config, menuShowCalculators: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                        </label>
                        <input
                          type="text"
                          value={config.menuCalculatorsTitle ?? config.calculatorsSectionTitle ?? 'الحاسبات'}
                          onChange={(e) => setConfig({ ...config, menuCalculatorsTitle: e.target.value })}
                          placeholder="عنوان قسم الحاسبات في الدليل"
                          className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                        />
                      </div>

                      {/* 2. Categories & Resources in Drawer */}
                      <div className="bg-white p-3.5 rounded-xl border border-[#F6EBDA] space-y-2">
                        <label className="flex items-center justify-between text-xs font-black text-[#3F0007] cursor-pointer">
                          <span>2. الأقسام والمصادر التابعة لها</span>
                          <input
                            type="checkbox"
                            checked={config.menuShowCategories !== false}
                            onChange={(e) => setConfig({ ...config, menuShowCategories: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                        </label>
                        <input
                          type="text"
                          value={config.menuCategoriesTitle ?? config.sectionsTitle ?? 'خدماتنا'}
                          onChange={(e) => setConfig({ ...config, menuCategoriesTitle: e.target.value })}
                          placeholder="عنوان خدماتنا في الدليل"
                          className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                        />
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={config.menuShowCategoryResources !== false}
                            onChange={(e) => setConfig({ ...config, menuShowCategoryResources: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                          <span>إظهار المصادر المرفقة والتخصصات داخل كل قسم</span>
                        </label>
                      </div>

                      {/* 3. Committee Links in Drawer */}
                      <div className="bg-white p-3.5 rounded-xl border border-[#F6EBDA] space-y-2">
                        <label className="flex items-center justify-between text-xs font-black text-[#3F0007] cursor-pointer">
                          <span>3. الروابط الخاصة باللجنة</span>
                          <input
                            type="checkbox"
                            checked={config.menuShowSocialLinks !== false}
                            onChange={(e) => setConfig({ ...config, menuShowSocialLinks: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                        </label>
                        <input
                          type="text"
                          value={config.menuSocialTitle ?? 'الروابط الخاصة باللجنة'}
                          onChange={(e) => setConfig({ ...config, menuSocialTitle: e.target.value })}
                          placeholder="عنوان الروابط الخاصة باللجنة"
                          className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                        />
                      </div>

                      {/* 4. Favourites (at the end) */}
                      <div className="bg-white p-3.5 rounded-xl border border-[#F6EBDA] space-y-2">
                        <label className="flex items-center justify-between text-xs font-black text-[#3F0007] cursor-pointer">
                          <span>4. قسم المفضلة (في الأخير)</span>
                          <input
                            type="checkbox"
                            checked={config.menuShowFavourites !== false}
                            onChange={(e) => setConfig({ ...config, menuShowFavourites: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                        </label>
                        <input
                          type="text"
                          value={config.menuFavouritesLabel ?? 'المفضلة'}
                          onChange={(e) => setConfig({ ...config, menuFavouritesLabel: e.target.value })}
                          placeholder="اسم قسم المفضلة"
                          className="w-full px-3 py-1.5 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                        />
                      </div>
                    </div>

                    {/* 3. Custom Menu Items */}
                    <div className="bg-white p-4 rounded-xl border border-[#F6EBDA] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs font-black text-[#3F0007] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.menuShowCustomItems !== false}
                            onChange={(e) => setConfig({ ...config, menuShowCustomItems: e.target.checked })}
                            className="w-3.5 h-3.5 text-[#3F0007] rounded"
                          />
                          <span>قسم الروابط المخصصة الإضافية</span>
                        </label>
                        <button
                          type="button"
                          onClick={addMenuItem}
                          className="px-3 py-1.5 bg-[#64000B] hover:bg-[#440007] text-[#FFFBF5] text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة رابط</span>
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان قسم الروابط المخصصة</label>
                        <input
                          type="text"
                          value={config.menuCustomTitle ?? 'روابط سريعة إضافية'}
                          onChange={(e) => setConfig({ ...config, menuCustomTitle: e.target.value })}
                          className="w-full px-3 py-2 bg-[#FFFDF8] rounded-lg text-xs font-bold border border-gray-300"
                        />
                      </div>

                      {customMenuItems.length === 0 ? (
                        <p className="text-[11px] text-gray-500 bg-[#FFFDF8] border border-dashed border-gray-300 rounded-xl p-3 text-center">
                          لا توجد روابط مخصصة إضافية بعد.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {customMenuItems.map((item, idx) => (
                            <div
                              key={item.id}
                              className="bg-[#FFFDF8] p-3 rounded-xl border border-[#F6EBDA] flex flex-col sm:flex-row sm:items-center gap-2"
                            >
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) => updateMenuItem(item.id, { label: e.target.value })}
                                placeholder="اسم الموضوع أو الرابط"
                                className="flex-1 min-w-0 px-3 py-2 bg-white rounded-lg text-xs font-bold border border-gray-300"
                              />
                              <input
                                type="text"
                                dir="ltr"
                                value={item.url}
                                onChange={(e) => updateMenuItem(item.id, { url: e.target.value })}
                                placeholder="#sections أو https://..."
                                className="flex-1 min-w-0 px-3 py-2 bg-white rounded-lg text-xs font-mono text-left border border-gray-300"
                              />
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveMenuItem(idx, 'up')}
                                  className="p-1 text-[#3F0007] hover:bg-[#FFF6E7] rounded disabled:opacity-30 cursor-pointer"
                                  title="تحريك للأعلى"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === customMenuItems.length - 1}
                                  onClick={() => moveMenuItem(idx, 'down')}
                                  className="p-1 text-[#3F0007] hover:bg-[#FFF6E7] rounded disabled:opacity-30 cursor-pointer"
                                  title="تحريك للأسفل"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <label className="flex items-center gap-1 text-[11px] font-bold text-gray-700 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={item.isActive !== false}
                                    onChange={(e) => updateMenuItem(item.id, { isActive: e.target.checked })}
                                    className="w-3.5 h-3.5 text-[#3F0007] rounded"
                                  />
                                  <span>ظاهر</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => removeMenuItem(item.id)}
                                  aria-label="حذف الرابط"
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* 5. Footer Texts */}
              <div className="bg-[#FFFCF6] p-5 rounded-2xl border border-[#F6EBDA] space-y-4">
                <h3 className="text-sm font-black text-[#3F0007]">🧾 نصوص التذييل (الفوتر)</h3>
                <div>
                  <label className="block text-xs font-bold text-[#3F0007] mb-1">النص التعريفي في التذييل</label>
                  <textarea
                    rows={3}
                    value={config.footerText || ''}
                    onChange={(e) => setConfig({ ...config, footerText: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-medium border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3F0007] mb-1">نص الهوية أسفل التذييل (مع الشعارين)</label>
                  <input
                    type="text"
                    value={config.footerNote || ''}
                    onChange={(e) => setConfig({ ...config, footerNote: e.target.value })}
                    placeholder="لجنة كلية الهندسة - التجمع الشبابي الأردني تشارك"
                    className="w-full px-4 py-2.5 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('footer')}
                    className="px-4 py-2 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Palette className="w-4 h-4" />
                    <span>فتح التحكم الكامل بالفوتر (الشعارات، الألوان، الروابط، الحقوق، النطاق)</span>
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setConfirmAction({
                    title: 'تأكيد الحفظ',
                    message: 'هل تريد حفظ جميع التعديلات وتطبيقها على الموقع مباشرة؟',
                    onConfirm: () => {
                      const ok = db.saveConfig(config, username, false);
                      if (!ok) {
                        showToast('تعذر الحفظ: مساحة التخزين المحلية للمتصفح ممتلئة');
                        return;
                      }
                      syncAfterSave(false);
                      showToast('تم حفظ جميع التعديلات وتطبيقها على الموقع مباشرة!');
                    }
                  });
                }}
                className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-bold rounded-xl shadow transition"
              >
                حفظ جميع التعديلات
              </button>
            </div>
          </div>
        );
      })()}

      {/* TAB 5B: FULL FOOTER CONTROL (Super Admin & Master Owner) */}
      {activeTab === 'footer' && isSuper && (
        <FooterSettingsPanel
          config={config}
          setConfig={setConfig}
          categories={categories}
          socialLinks={socialLinks}
          showToast={showToast}
          onOpenSocialTab={() => setActiveTab('social')}
          onSaveConfig={(nextConfig) => {
            setConfirmAction({
              title: 'حفظ وتعميم إعدادات الفوتر',
              message: 'هل تريد حفظ جميع تعديلات الفوتر (الشعارات، الألوان، الروابط، الحقوق، النطاق) وتطبيقها على الموقع على الهاتف واللابتوب الآن؟',
              onConfirm: () => {
                const ok = db.saveConfig(nextConfig, username, false);
                if (!ok) {
                  showToast('تعذر الحفظ: مساحة التخزين المحلية للمتصفح ممتلئة');
                  return;
                }
                setConfig(nextConfig);
                syncAfterSave(false);
                db.logAction(username, 'تعديل الفوتر', 'تم تحديث إعدادات وتصميم وروابط الفوتر');
                showToast('تم حفظ جميع إعدادات الفوتر وتعميمها بنجاح!');
              },
            });
          }}
        />
      )}

      {/* TAB 6: SNAPSHOTS & RESTORE */}
      {activeTab === 'backups' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-[#3F0007]">سجل النسخ السابقة والنسخ المعتمدة</h2>
              <p className="text-xs text-gray-600">
                تُحفظ النسخ العادية لمدة 24 ساعة وتُحذف تلقائياً، بينما النسخ ذات "الاعتماد الدائم" تبقى محفوظة للأبد ولا تُحذف.
              </p>
            </div>

            <button
              onClick={() => {
                setConfirmAction({
                  title: 'أخذ نسخة احتياطية',
                  message: 'هل تريد أخذ نسخة احتياطية جديدة للوضع الحالي؟',
                  onConfirm: () => {
                    db.createSnapshot(`نسخة يدوية بواسطة ${username}`, false);
                    setSnapshots(db.getSnapshots());
                    showToast('تم أخذ نسخة احتياطية جديدة بنجاح!');
                  }
                });
              }}
              className="px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center gap-2 shrink-0"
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
                <div
                  key={snap.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    snap.isPermanent ? 'bg-emerald-50 border-emerald-300' : 'bg-[#FFFCF6] border-gray-200'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#3F0007]">{snap.label}</span>
                      {snap.isPermanent ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-700 text-white font-bold">
                          معتمدة دائماً - لا تُحذف
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                          مؤقتة (تُحذف خلال 24 ساعة)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-1">{snap.timestamp}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setConfirmAction({
                          title: snap.isPermanent ? 'إلغاء الاعتماد الدائم' : 'اعتماد دائم للنسخة',
                          message: snap.isPermanent
                            ? `هل تريد إلغاء الاعتماد الدائم عن "${snap.label}"؟`
                            : `هل تريد اعتماد "${snap.label}" بشكل دائم بحيث لا تُحذف تلقائياً؟`,
                          onConfirm: () => {
                            db.togglePermanentSnapshot(snap.id);
                            setSnapshots(db.getSnapshots());
                            showToast(snap.isPermanent ? 'تم إلغاء الاعتماد الدائم' : 'تم اعتماد النسخة بشكل دائم');
                          }
                        });
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 border transition ${
                        snap.isPermanent
                          ? 'bg-white border-emerald-400 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${snap.isPermanent ? 'fill-emerald-600 text-emerald-600' : 'text-[#FFA800]'}`} />
                      <span>{snap.isPermanent ? 'معتمدة' : 'اعتماد دائم'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setConfirmAction({
                          title: 'تأكيد الاستعادة والتراجع',
                          message: `هل أنت متأكد من استعادة النسخة المؤرخة في (${snap.timestamp})؟ سيتم استبدال البيانات الحالية فوراً.`,
                          onConfirm: () => {
                            const success = db.restoreSnapshot(snap.id, username);
                            if (success) {
                              reloadWorkingFromLive();
                              onDataUpdated?.();
                              showToast('تمت استعادة النسخة السابقة بنجاح!');
                            } else {
                              showToast('حدث خطأ أثناء الاستعادة');
                            }
                          }
                        });
                      }}
                      className="px-4 py-2 bg-[#FFA800] hover:bg-[#e69800] text-[#3F0007] rounded-xl text-xs font-black shadow flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>استعادة</span>
                    </button>

                    {isMaster && (
                      <button
                        onClick={() => {
                          setConfirmAction({
                            title: 'حذف النسخة الاحتياطية',
                            message: `هل أنت متأكد من حذف النسخة "${snap.label}" نهائياً؟`,
                            onConfirm: () => {
                              db.deleteSnapshot(snap.id);
                              setSnapshots(db.getSnapshots());
                              showToast('تم حذف النسخة');
                            }
                          });
                        }}
                        className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl"
                        title="حذف النسخة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: USERS & PASSWORDS */}
      {activeTab === 'users' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#3F0007]">
              {isMaster ? 'إدارة حسابات الأدمنز وأسماء المستخدمين وكلمات السر' : 'قائمة المشرفين والمسؤولين (عرض فقط)'}
            </h2>
            <p className="text-xs text-gray-600 mt-1">
              {isMaster
                ? 'يمكنك تعديل اسم المستخدم وكلمة المرور والصلاحية لأي حساب أدمن، أو إضافة أو حذف حسابات جديدة.'
                : 'تظهر هنا حسابات السوبر أدمن والأدمن العادي للعرض فقط دون صلاحية التعديل أو الاطلاع على كلمات المرور.'}
            </p>
          </div>

          {!isMaster ? (
            /* Super Admin read-only view: only admin & super_admin, NEVER master_owner */
            <div className="space-y-3">
              {users
                .filter(u => u.role !== 'master_owner')
                .map((usr) => (
                  <div key={usr.id || usr.username} className="p-4 bg-[#FFFCF6] rounded-2xl border border-gray-200 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-bold text-sm text-[#3F0007]">{usr.fullName}</div>
                      <div className="text-xs text-gray-600 mt-0.5">اسم المستخدم: <span className="font-mono font-bold">{usr.username}</span></div>
                    </div>
                    <span className="bg-[#6A000C] text-[#FFA800] text-[11px] font-black px-3 py-1 rounded-full">
                      {roleLabel(usr.role)}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            /* Master Admin full CRUD over ALL admins including username, password, promote/demote, and account backups */
            <>
              {hasUnsavedUserEdits && (
                <div className="p-4 bg-amber-50 border-2 border-[#FFA800] rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-xs font-black text-[#3F0007]">
                    يوجد تعديلات غير محفوظة على حسابات الأدمنز — اضغط حفظ لاعتمادها في الموقع والسحابة.
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUsers(db.getUsers());
                        setNewPasswordMap({});
                        setShowPasswordMap({});
                        setHasUnsavedUserEdits(false);
                        showToast('تم تجاهل التعديلات غير المحفوظة');
                      }}
                      className="px-3 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold"
                    >
                      تراجع
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const seen = new Set<string>();
                        for (let idx = 0; idx < users.length; idx++) {
                          const u = users[idx];
                          const key = u.id || `user-${idx}`;
                          const t = u.username.trim();
                          const pendingNewPass = newPasswordMap[key] || '';
                          if (!t || (!u.passwordHash && !pendingNewPass)) {
                            showToast('تأكد من أن جميع الحسابات تحتوي على اسم مستخدم وكلمة مرور');
                            return;
                          }
                          if (pendingNewPass) {
                            const pwdErr = validateAdminPassword(t, pendingNewPass);
                            if (pwdErr) {
                              showToast(`حساب "${t}": ${pwdErr}`);
                              return;
                            }
                          }
                          const low = t.toLowerCase();
                          if (seen.has(low)) {
                            showToast(`اسم المستخدم "${t}" مكرر في أكثر من حساب`);
                            return;
                          }
                          seen.add(low);
                        }
                        setConfirmAction({
                          title: 'حفظ جميع تعديلات الحسابات',
                          message: 'هل تريد حفظ جميع تعديلات الأسماء وكلمات المرور لجميع الأدمنز الآن؟',
                          onConfirm: async () => {
                            const cleaned = await Promise.all(
                              users.map(async (u, idx) => {
                                const key = u.id || `user-${idx}`;
                                const pendingPass = newPasswordMap[key] || '';
                                const passwordHash = pendingPass ? await hashPassword(pendingPass) : u.passwordHash;
                                return {
                                  ...u,
                                  username: u.username.trim(),
                                  passwordHash,
                                };
                              })
                            );
                            const ok = await db.saveUsersAsync(cleaned, 'نسخة تلقائية قبل حفظ جميع تعديلات الحسابات');
                            if (!ok) {
                              showToast('تعذر حفظ الحسابات المشفرة في هذا المتصفح؛ يرجى إعادة المحاولة');
                              return;
                            }
                            setUsers(cleaned);
                            setNewPasswordMap({});
                            setShowPasswordMap({});
                            setHasUnsavedUserEdits(false);
                            setUserBackups(db.getUserBackups());
                            db.logAction(username, 'تعديل حسابات المسؤولين', 'تم حفظ جميع تعديلات الحسابات وتشفير كلمات المرور');
                            showToast('تم حفظ جميع الحسابات وتشفيرها بنجاح');
                          }
                        });
                      }}
                      className="px-4 py-2 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-xl text-xs font-black flex items-center gap-1.5 shadow"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>حفظ جميع التعديلات</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {users.map((usr, index) => {
                  const key = usr.id || `user-${index}`;
                  const isVis = showPasswordMap[key] || false;
                  const newPassValue = newPasswordMap[key] || '';
                  const masterCount = users.filter(u => u.role === 'master_owner').length;
                  const isCurrentSelf = usr.username.trim().toLowerCase() === username.trim().toLowerCase();
                  const canDelete = !(usr.role === 'master_owner' && masterCount <= 1) && !isCurrentSelf;

                  const nextPromoteRole: UserAccount['role'] | null =
                    usr.role === 'admin' ? 'super_admin' : usr.role === 'super_admin' ? 'master_owner' : null;
                  const nextDemoteRole: UserAccount['role'] | null =
                    usr.role === 'super_admin'
                      ? 'admin'
                      : usr.role === 'master_owner' && masterCount > 1 && !isCurrentSelf
                      ? 'super_admin'
                      : null;

                  const generateStrongPass = () => {
                    const gen = generateCryptoPassword(12);
                    setNewPasswordMap({ ...newPasswordMap, [key]: gen });
                    setHasUnsavedUserEdits(true);
                    setShowPasswordMap({ ...showPasswordMap, [key]: true });
                  };

                  return (
                    <div key={key} className="p-4 bg-[#FFFCF6] rounded-2xl border border-[#F6EBDA] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-block bg-[#3F0007] text-[#FFA800] text-[11px] font-black px-3 py-1 rounded-full">
                            {roleLabel(usr.role)}
                          </span>
                          {isCurrentSelf && (
                            <span className="inline-block bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded-full">
                              حسابك الحالي
                            </span>
                          )}
                          <span className="inline-block bg-[#3F0007]/8 text-[#3F0007] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                            {usr.passwordHash ? 'كلمة مرور مشفرة ✓' : 'بانتظار تعيين كلمة مرور'}
                          </span>
                        </div>
                        {usr.lastLogin && (
                          <span className="text-[11px] text-gray-500 font-mono">آخر دخول: {usr.lastLogin}</span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">الاسم الظاهر:</label>
                          <input
                            type="text"
                            value={usr.fullName}
                            onChange={(e) => {
                              const val = e.target.value;
                              setUsers(users.map((u, i) => i === index ? { ...u, fullName: val } : u));
                              setHasUnsavedUserEdits(true);
                            }}
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">اسم المستخدم (اليوزر):</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={usr.username}
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            onChange={(e) => {
                              const val = e.target.value;
                              setUsers(users.map((u, i) => i === index ? { ...u, username: val } : u));
                              setHasUnsavedUserEdits(true);
                            }}
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300 font-mono text-left"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-gray-700">تعيين كلمة مرور جديدة:</label>
                            <button
                              type="button"
                              onClick={generateStrongPass}
                              className="text-[10px] font-bold text-[#6A000C] hover:underline flex items-center gap-0.5"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>توليد آمنة</span>
                            </button>
                          </div>
                          <div className="relative">
                            <input
                              type={isVis ? 'text' : 'password'}
                              dir="ltr"
                              value={newPassValue}
                              onChange={(e) => {
                                const val = e.target.value;
                                setNewPasswordMap({ ...newPasswordMap, [key]: val });
                                setHasUnsavedUserEdits(true);
                              }}
                              placeholder={usr.passwordHash ? 'اتركه فارغاً للإبقاء على الحالية' : '8 خانات فأكثر'}
                              autoComplete="new-password"
                              autoCapitalize="none"
                              autoCorrect="off"
                              spellCheck={false}
                              className="w-full pl-9 pr-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300 font-mono text-left placeholder:text-right"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswordMap({ ...showPasswordMap, [key]: !isVis })}
                              className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-gray-500 hover:text-[#3F0007]"
                            >
                              {isVis ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              const trimmed = usr.username.trim();
                              const pendingPass = newPassValue;
                              if (!trimmed || (!usr.passwordHash && !pendingPass)) {
                                showToast('اسم المستخدم وكلمة المرور مطلوبان');
                                return;
                              }
                              if (pendingPass) {
                                const pwdErr = validateAdminPassword(trimmed, pendingPass);
                                if (pwdErr) {
                                  showToast(pwdErr);
                                  return;
                                }
                              }
                              const duplicate = users.some((other, oi) => oi !== index && other.username.trim().toLowerCase() === trimmed.toLowerCase());
                              if (duplicate) {
                                showToast('اسم المستخدم مستخدم بالفعل لحساب آخر');
                                return;
                              }
                              setConfirmAction({
                                title: 'تأكيد تعديل بيانات الحساب',
                                message: `هل أنت متأكد من حفظ التعديلات على حساب "${trimmed}"؟ سيتم التشفير وأخذ نسخة احتياطية تلقائية قبل الحفظ.`,
                                onConfirm: async () => {
                                  const nextHash = pendingPass ? await hashPassword(pendingPass) : usr.passwordHash;
                                  const cleaned = users.map((u, i) =>
                                    i === index
                                      ? { ...u, username: trimmed, passwordHash: nextHash }
                                      : { ...u, username: u.username.trim() }
                                  );
                                  const ok = await db.saveUsersAsync(cleaned, `نسخة تلقائية قبل تعديل حساب ${trimmed}`);
                                  if (!ok) {
                                    showToast('تعذر حفظ تعديل الحساب المشفر في هذا المتصفح');
                                    return;
                                  }
                                  setUsers(cleaned);
                                  const nextMap = { ...newPasswordMap };
                                  delete nextMap[key];
                                  setNewPasswordMap(nextMap);
                                  setHasUnsavedUserEdits(false);
                                  setUserBackups(db.getUserBackups());
                                  db.logAction(username, 'تعديل حساب مسؤول', `تم تعديل وتشفير بيانات حساب ${trimmed}`);
                                  showToast('تم حفظ بيانات الحساب المشفرة مع أخذ نسخة احتياطية');
                                }
                              });
                            }}
                            className="flex-1 px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>حفظ التعديل</span>
                          </button>

                          {canDelete && (
                            <button
                              onClick={() => {
                                setConfirmAction({
                                  title: 'حذف حساب مسؤول',
                                  message: `هل أنت متأكد من حذف حساب "${usr.username}"؟ سيتم أخذ نسخة احتياطية قبل الحذف.`,
                                  onConfirm: async () => {
                                    const updated = users.filter((_, i) => i !== index);
                                    const ok = await db.saveUsersAsync(updated, `نسخة تلقائية قبل حذف حساب ${usr.username}`);
                                    if (!ok) {
                                      showToast('تعذر تحديث الحسابات المشفرة في هذا المتصفح');
                                      return;
                                    }
                                    setUsers(updated);
                                    setHasUnsavedUserEdits(false);
                                    setUserBackups(db.getUserBackups());
                                    db.logAction(username, 'حذف حساب مسؤول', `تم حذف حساب ${usr.username}`);
                                    showToast('تم حذف الحساب مع حفظ نسخة احتياطية');
                                  }
                                });
                              }}
                              className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl"
                              title="حذف الحساب"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Promote / Demote Controls Row */}
                      <div className="pt-2 border-t border-[#F6EBDA] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-gray-600">تعديل الرتبة والصلاحيات:</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {nextPromoteRole && (
                            <button
                              type="button"
                              onClick={() => {
                                const targetLabel = roleLabel(nextPromoteRole);
                                setConfirmAction({
                                  title: 'ترقية صلاحية الحساب',
                                  message: `هل أنت متأكد من ترقية "${usr.username}" من (${roleLabel(usr.role)}) إلى (${targetLabel})؟`,
                                  onConfirm: async () => {
                                    const updated = users.map((u, i) =>
                                      i === index ? { ...u, role: nextPromoteRole } : u
                                    );
                                    const ok = await db.saveUsersAsync(updated, `نسخة تلقائية قبل ترقية ${usr.username} إلى ${targetLabel}`);
                                    if (!ok) {
                                      showToast('تعذر حفظ ترقية الحساب المشفر في هذا المتصفح');
                                      return;
                                    }
                                    setUsers(updated);
                                    setHasUnsavedUserEdits(false);
                                    setUserBackups(db.getUserBackups());
                                    db.logAction(username, 'ترقية حساب مسؤول', `تمت ترقية ${usr.username} إلى ${targetLabel}`);
                                    showToast(`تمت ترقية ${usr.username} إلى ${targetLabel}`);
                                  }
                                });
                              }}
                              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-xs"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5 text-[#FFA800]" />
                              <span>ترقية إلى {nextPromoteRole === 'super_admin' ? 'سوبر أدمن' : 'أدمن رئيسي'}</span>
                            </button>
                          )}

                          {nextDemoteRole && (
                            <button
                              type="button"
                              onClick={() => {
                                const targetLabel = roleLabel(nextDemoteRole);
                                setConfirmAction({
                                  title: 'خفض صلاحية الحساب',
                                  message: `هل أنت متأكد من خفض رتبة "${usr.username}" من (${roleLabel(usr.role)}) إلى (${targetLabel})؟`,
                                  onConfirm: async () => {
                                    const updated = users.map((u, i) =>
                                      i === index ? { ...u, role: nextDemoteRole } : u
                                    );
                                    const ok = await db.saveUsersAsync(updated, `نسخة تلقائية قبل خفض ${usr.username} إلى ${targetLabel}`);
                                    if (!ok) {
                                      showToast('تعذر حفظ تعديل الرتبة المشفر في هذا المتصفح');
                                      return;
                                    }
                                    setUsers(updated);
                                    setHasUnsavedUserEdits(false);
                                    setUserBackups(db.getUserBackups());
                                    db.logAction(username, 'خفض حساب مسؤول', `تم خفض رتبة ${usr.username} إلى ${targetLabel}`);
                                    showToast(`تم خفض ${usr.username} إلى ${targetLabel}`);
                                  }
                                });
                              }}
                              className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-[#3F0007] border border-amber-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5"
                            >
                              <ArrowDownCircle className="w-3.5 h-3.5 text-[#6A000C]" />
                              <span>خفض إلى {nextDemoteRole === 'admin' ? 'أدمن تحليلات' : 'سوبر أدمن'}</span>
                            </button>
                          )}

                          {!nextPromoteRole && !nextDemoteRole && (
                            <span className="text-[11px] text-gray-500 font-bold">
                              أعلى صلاحية (لا يمكن خفض الحساب الرئيسي الوحيد)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add New Admin Form */}
              <div className="p-5 bg-[#FFFDF8] rounded-2xl border-2 border-dashed border-[#ECDBC0] space-y-4">
                <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#FFA800]" />
                  <span>إضافة حساب أدمن جديد</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">الاسم الكامل:</label>
                    <input
                      type="text"
                      value={newUserFullName}
                      onChange={(e) => setNewUserFullName(e.target.value)}
                      placeholder="مثال: مسؤول اللجنة"
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">اسم المستخدم:</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value)}
                      placeholder="username"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300 font-mono text-left"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">كلمة المرور (8 خانات فأكثر):</label>
                    <input
                      type="password"
                      dir="ltr"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="كلمة مرور قوية"
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300 font-mono text-left placeholder:text-right"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as 'admin' | 'super_admin')}
                      className="px-2.5 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                    >
                      <option value="admin">أدمن تحليلات</option>
                      <option value="super_admin">سوبر أدمن</option>
                    </select>
                    <button
                      onClick={() => {
                        const cleanU = newUserUsername.trim();
                        if (!cleanU || !newUserPassword) {
                          showToast('يرجى إدخال اسم المستخدم وكلمة المرور');
                          return;
                        }
                        const pwdErr = validateAdminPassword(cleanU, newUserPassword);
                        if (pwdErr) {
                          showToast(pwdErr);
                          return;
                        }
                        if (users.some(u => u.username.trim().toLowerCase() === cleanU.toLowerCase())) {
                          showToast('اسم المستخدم موجود مسبقاً');
                          return;
                        }
                        setConfirmAction({
                          title: 'إضافة أدمن جديد',
                          message: `هل تريد إضافة الحساب "${cleanU}" بصلاحية (${newUserRole === 'super_admin' ? 'سوبر أدمن' : 'أدمن تحليلات'})؟`,
                          onConfirm: async () => {
                            const hashed = await hashPassword(newUserPassword);
                            const created: UserAccount = {
                              id: 'usr-' + Date.now(),
                              username: cleanU,
                              passwordHash: hashed,
                              role: newUserRole,
                              fullName: newUserFullName.trim() || cleanU
                            };
                            const updated = [...users, created];
                            const ok = await db.saveUsersAsync(updated, `نسخة تلقائية قبل إضافة حساب ${cleanU}`);
                            if (!ok) {
                              showToast('تعذر حفظ الحساب الجديد المشفر في هذا المتصفح؛ يرجى إعادة المحاولة');
                              return;
                            }
                            setUsers(updated);
                            setHasUnsavedUserEdits(false);
                            setUserBackups(db.getUserBackups());
                            db.logAction(username, 'إضافة حساب مسؤول', `تم إنشاء حساب مشفر ${cleanU} (${newUserRole})`);
                            setNewUserFullName('');
                            setNewUserUsername('');
                            setNewUserPassword('');
                            showToast('تم إضافة وتشفير الحساب الجديد بنجاح');
                          }
                        });
                      }}
                      className="px-4 py-2 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-xl text-xs font-black shrink-0"
                    >
                      إضافة
                    </button>
                  </div>
                </div>
              </div>

              {/* Admin Accounts Backups Section */}
              <div className="p-5 bg-[#FFFCF6] rounded-2xl border-2 border-[#F6EBDA] space-y-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-[#3F0007] flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#FFA800]" />
                      <span>النسخ الاحتياطية لحسابات الأدمنز</span>
                    </h3>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      يتم حفظ نسخة تلقائية قبل أي تعديل أو ترقية أو خفض أو حذف، كما يمكنك أخذ نسخة يدوية أو تصديرها واستعادتها في أي وقت.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                  <input
                    type="text"
                    value={userBackupLabel}
                    onChange={(e) => setUserBackupLabel(e.target.value)}
                    placeholder="اسم النسخة الاحتياطية (اختياري)"
                    className="flex-1 px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      const lbl = userBackupLabel.trim() || `نسخة يدوية لحسابات الأدمنز (${users.length} حساب)`;
                      setConfirmAction({
                        title: 'أخذ نسخة احتياطية للحسابات',
                        message: `هل تريد حفظ نسخة احتياطية جديدة باسم "${lbl}"؟`,
                        onConfirm: () => {
                          db.createUserBackup(lbl, users);
                          setUserBackups(db.getUserBackups());
                          setUserBackupLabel('');
                          db.logAction(username, 'أخذ نسخة احتياطية للحسابات', lbl);
                          showToast('تم حفظ النسخة الاحتياطية لحسابات الأدمنز');
                        }
                      });
                    }}
                    className="px-4 py-2 bg-[#3F0007] hover:bg-[#480008] text-[#FFA800] rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>أخذ نسخة احتياطية الآن</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const json = db.exportUserAccountsJSON();
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `eng_admins_accounts_${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showToast('تم تنزيل ملف النسخة الاحتياطية للحسابات');
                    }}
                    className="px-3.5 py-2 bg-[#FFA800] hover:bg-[#e69800] text-[#3F0007] rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير (JSON)</span>
                  </button>

                  <label className="cursor-pointer px-3.5 py-2 bg-white hover:bg-gray-50 text-[#3F0007] border border-[#ECDBC0] rounded-xl text-xs font-black flex items-center justify-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#6A000C]" />
                    <span>استيراد (JSON)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          showToast('حجم الملف يتجاوز الحد الأقصى المسموح (5MB)');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          const parsed = safeJsonParse<UserAccount[] | { users?: UserAccount[] } | null>(
                            String(reader.result || '{}'),
                            null
                          );
                          const candidate = Array.isArray(parsed) ? parsed : parsed?.users;
                          if (!Array.isArray(candidate) || candidate.length === 0) {
                            showToast('ملف النسخة غير صالح أو فارغ');
                            return;
                          }
                          setConfirmAction({
                            title: 'تأكيد استيراد نسخة الحسابات',
                            message: `سيتم استبدال حسابات الأدمنز الحالية بـ (${candidate.length}) حساب من الملف "${file.name}" مع حفظ نسخة احتياطية تلقائية للحسابات الحالية. هل تريد المتابعة؟`,
                            onConfirm: async () => {
                              const res = await db.importUserAccounts(candidate, username);
                              if (res.ok) {
                                setUsers(db.getUsers());
                                setNewPasswordMap({});
                                setHasUnsavedUserEdits(false);
                                setUserBackups(db.getUserBackups());
                              }
                              showToast(res.message);
                            }
                          });
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                </div>

                {userBackups.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4 bg-white rounded-xl border border-[#F6EBDA]">
                    لا توجد نسخ احتياطية محفوظة لحسابات الأدمنز حتى الآن.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {userBackups.map((bkp) => {
                      const mCount = bkp.users.filter(u => u.role === 'master_owner').length;
                      const sCount = bkp.users.filter(u => u.role === 'super_admin').length;
                      const aCount = bkp.users.filter(u => u.role === 'admin').length;
                      return (
                        <div
                          key={bkp.id}
                          className="p-3 bg-white rounded-xl border border-[#F6EBDA] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-black text-[#3F0007]">{bkp.label}</div>
                            <div className="text-[11px] text-gray-500 font-mono">{bkp.timestamp}</div>
                            <div className="text-[11px] font-bold text-[#6A000C]">
                              إجمالي الحسابات: {bkp.users.length} ({mCount} رئيسي • {sCount} سوبر أدمن • {aCount} تحليلات)
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmAction({
                                  title: 'استعادة نسخة الحسابات',
                                  message: `هل أنت متأكد من استعادة "${bkp.label}" المؤرخة في (${bkp.timestamp})؟ سيتم أخذ نسخة احتياطية من الحالة الحالية أولاً ثم مزامنة الاستعادة.`,
                                  onConfirm: () => {
                                    const ok = db.restoreUserBackup(bkp.id, username);
                                    if (ok) {
                                      setUsers(db.getUsers());
                                      setHasUnsavedUserEdits(false);
                                      setUserBackups(db.getUserBackups());
                                      showToast('تمت استعادة حسابات الأدمنز ومزامنتها بنجاح');
                                    } else {
                                      showToast('تعذر استعادة هذه النسخة');
                                    }
                                  }
                                });
                              }}
                              className="px-3 py-1.5 bg-[#FFA800] hover:bg-[#e69800] text-[#3F0007] rounded-xl text-xs font-black flex items-center gap-1 shadow-xs"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>استعادة</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setConfirmAction({
                                  title: 'حذف النسخة الاحتياطية',
                                  message: `هل تريد حذف النسخة "${bkp.label}" نهائياً؟`,
                                  onConfirm: () => {
                                    db.deleteUserBackup(bkp.id);
                                    setUserBackups(db.getUserBackups());
                                    showToast('تم حذف النسخة الاحتياطية');
                                  }
                                });
                              }}
                              className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl"
                              title="حذف النسخة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 8: MASTER SOVEREIGN TOOLS */}
      {activeTab === 'master_tools' && isMaster && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-black text-[#3F0007]">أدوات المالك السيادية</h2>
            <p className="text-xs text-gray-600">تصدير كامل لقاعدة البيانات أو استعادة ضبط المصنع الشامل.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#FFFCF6] p-6 rounded-2xl border border-gray-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-[#3F0007] mb-2">تصدير قاعدة البيانات الشاملة (JSON)</h3>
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
                  URL.revokeObjectURL(url);
                  showToast('تم تنزيل النسخة الاحتياطية');
                }}
                className="w-full py-3 bg-[#FFA800] hover:bg-[#e69800] text-[#3F0007] font-black rounded-xl text-xs flex items-center justify-center gap-2"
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

      {/* TAB 10: ACADEMIC CALENDAR & COUNTDOWNS MANAGER */}
      {activeTab === 'calendar' && canEditContent && (() => {
        const eventsList: AcademicEvent[] = Array.isArray(config.academicEvents)
          ? config.academicEvents
          : ACADEMIC_EVENTS;

        const updateEvent = (id: string, patch: Partial<AcademicEvent>) => {
          setConfig({
            ...config,
            academicEvents: eventsList.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
          });
        };

        const addNewEvent = () => {
          const nextDate = new Date(Date.now() + 7 * 86400000);
          const pad = (n: number) => String(n).padStart(2, '0');
          const isoLocal = `${nextDate.getFullYear()}-${pad(nextDate.getMonth() + 1)}-${pad(nextDate.getDate())}T09:00:00`;
          const newEv: AcademicEvent = {
            id: `ev-${Date.now()}`,
            title: 'موعد أكاديمي جديد',
            targetDate: isoLocal,
            description: '',
            eventType: 'academic',
            isActive: true,
          };
          setConfig({
            ...config,
            academicEvents: [...eventsList, newEv],
          });
        };

        const moveEvent = (idx: number, dir: 'up' | 'down') => {
          const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= eventsList.length) return;
          const next = [...eventsList];
          const tmp = next[idx];
          next[idx] = next[targetIdx];
          next[targetIdx] = tmp;
          setConfig({ ...config, academicEvents: next });
        };

        const pinnedTopIds = new Set(resolveTopCalendarEvents(eventsList).map((ev) => ev.id));

        const togglePinToTop = (id: string) => {
          const isCurrentlyPinned = pinnedTopIds.has(id);
          if (!isCurrentlyPinned && pinnedTopIds.size >= 3) {
            showToast('يمكن اختيار 3 أحداث كحد أقصى للعرض قبل البوصلة — ألغِ حدثاً أولاً');
            return;
          }
          const nextEvents = eventsList.map((ev) => ({
            ...ev,
            pinToTop: ev.id === id ? !isCurrentlyPinned : pinnedTopIds.has(ev.id),
          }));
          setConfig({ ...config, academicEvents: nextEvents });
        };

        const toDatetimeLocalValue = (iso: string): string => {
          if (!iso) return '';
          return iso.slice(0, 16);
        };

        return (
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-xl font-black text-[#3F0007]">إدارة التقويم الجامعي والعدّادات التنازلية</h2>
                <p className="text-xs text-gray-600 mt-1">
                  تحكم كامل في المواعيد الأكاديمية الظاهرة داخل قسم «التقويم الجامعي»، مع تحديث تلقائي للعدّاد (أيام، ساعات، دقائق فقط).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction({
                      title: 'استعادة المواعيد الافتراضية',
                      message: 'هل تريد استعادة مصفوفة المواعيد الأربعة الافتراضية للفصل الأول 2026/2027؟',
                      onConfirm: () => {
                        const restored = {
                          ...config,
                          academicEvents: ACADEMIC_EVENTS.map((e) => ({ ...e })),
                        };
                        setConfig(restored);
                        const draftOnly = false;
                        db.saveConfig(restored, username, draftOnly);
                        syncAfterSave(draftOnly);
                        showToast(draftOnly ? 'تمت استعادة المواعيد الافتراضية في المسودة' : 'تمت استعادة المواعيد الافتراضية وتطبيقها');
                      },
                    });
                  }}
                  className="px-3.5 py-2 bg-[#FFFCF6] hover:bg-[#F9F1E2] text-[#3F0007] border border-[#ECDBC0] rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة الافتراضي 2026/2027</span>
                </button>

                <button
                  type="button"
                  onClick={addNewEvent}
                  className="px-4 py-2 bg-[#6A000C] hover:bg-[#480008] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4 text-[#FFA800]" />
                  <span>إضافة موعد أكاديمي</span>
                </button>
              </div>
            </div>

            {/* الإعدادات العامة للتقويم الجامعي */}
            <div className="bg-[#FFFCF6] p-5 rounded-2xl border-2 border-[#ECDBC0] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-black text-[#3F0007]">⚙️ إعدادات عرض التقويم الجامعي</h3>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showAcademicCalendar !== false}
                      onChange={(e) => setConfig({ ...config, showAcademicCalendar: e.target.checked })}
                      className="w-4 h-4 text-[#3F0007] rounded"
                    />
                    <span>تفعيل لوحة التقويم والعدّادات</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(config.calendarHideEnded)}
                      onChange={(e) => setConfig({ ...config, calendarHideEnded: e.target.checked })}
                      className="w-4 h-4 text-[#3F0007] rounded"
                    />
                    <span>إخفاء المواعيد المنتهية تلقائياً</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold text-[#3F0007] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTopCalendarReminders !== false}
                      onChange={(e) => setConfig({ ...config, showTopCalendarReminders: e.target.checked })}
                      className="w-4 h-4 text-[#3F0007] rounded"
                    />
                    <span>إظهار شريط تذكير أهم الأحداث قبل البوصلة</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">الشريط التعريفي الصغير أعلى العنوان</label>
                  <input
                    type="text"
                    value={config.calendarEyebrow ?? 'التقويم الأكاديمي التفاعلي'}
                    onChange={(e) => setConfig({ ...config, calendarEyebrow: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">عنوان لوحة التقويم</label>
                  <input
                    type="text"
                    value={config.calendarSectionTitle ?? 'المواعيد والتقويم الجامعي'}
                    onChange={(e) => setConfig({ ...config, calendarSectionTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص شارة الموعد المنتهي</label>
                  <input
                    type="text"
                    value={config.calendarEndedBadgeText ?? 'انتهى الموعد'}
                    onChange={(e) => setConfig({ ...config, calendarEndedBadgeText: e.target.value })}
                    placeholder="انتهى الموعد"
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">الوصف التعريفي للتقويم</label>
                  <input
                    type="text"
                    value={config.calendarSectionSubtitle ?? ''}
                    onChange={(e) => setConfig({ ...config, calendarSectionSubtitle: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص حالة عدم وجود مواعيد</label>
                  <input
                    type="text"
                    value={config.calendarEmptyText ?? 'لا توجد مواعيد مضافة حالياً'}
                    onChange={(e) => setConfig({ ...config, calendarEmptyText: e.target.value })}
                    className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                  />
                </div>
              </div>
            </div>

            {/* اختيار 1 إلى 3 أحداث للعرض أسفل الهيرو وقبل البوصلة */}
            <div className="bg-[#FFFCF6] p-4 sm:p-5 rounded-2xl border-2 border-[#ECDBC0] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-[#3F0007]">
                    أحداث التذكير أسفل الهيدر وقبل البوصلة (من 1 إلى 3 أحداث)
                  </h3>
                  <p className="text-[11px] text-gray-600 mt-0.5">
                    اختر حدثاً أو حدثين أو ثلاثة من أحداث التقويم ليظهر كل منها مع مربع سهم يوجّه الطالب مباشرة للتقويم الجامعي.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#6A000C] text-white text-[11px] font-black shrink-0">
                  مختار {pinnedTopIds.size} / 3
                </span>
              </div>

              {eventsList.filter((e) => e.isActive !== false).length === 0 ? (
                <p className="text-xs text-gray-500 font-bold">أضف أو فعّل مواعيد تقويم لاختيارها هنا.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {eventsList
                    .filter((ev) => ev.isActive !== false)
                    .map((ev) => {
                      const isPinned = pinnedTopIds.has(ev.id);
                      return (
                        <button
                          key={`pin-picker-${ev.id}`}
                          type="button"
                          onClick={() => togglePinToTop(ev.id)}
                          className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isPinned
                              ? 'bg-[#6A000C] border-[#480008] text-white shadow-sm'
                              : 'bg-white border-[#ECDBC0] text-[#1F0A0C] hover:border-[#6A000C]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black truncate">{ev.title}</div>
                            <div className={`text-[10.5px] font-bold mt-0.5 ${isPinned ? 'text-white/80' : 'text-gray-500'}`}>
                              {ev.targetDate.slice(0, 10)}
                            </div>
                          </div>
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              isPinned ? 'bg-[#FFA800] text-[#1F0A0C]' : 'bg-[#F9F1E2] text-[#6A000C]'
                            }`}
                          >
                            {isPinned ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Plus className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* قائمة المواعيد */}
            <div className="space-y-3">
              {eventsList.length === 0 ? (
                <div className="p-8 text-center bg-[#FFFCF6] rounded-2xl border border-dashed border-[#ECDBC0] text-xs font-bold text-gray-500">
                  لا توجد مواعيد حالياً. اضغط على «إضافة موعد أكاديمي» لإنشاء موعد جديد.
                </div>
              ) : (
                eventsList.map((ev, idx) => {
                  const parts = getCountdownParts(ev.targetDate);
                  const isPinnedTop = pinnedTopIds.has(ev.id);
                  return (
                    <div
                      key={ev.id}
                      className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                        ev.isActive !== false ? 'bg-[#FFFCF6] border-[#ECDBC0]' : 'bg-gray-100 border-gray-300 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F6EBDA] pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-[#3F0007]">موعد #{idx + 1}</span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                              parts.isEnded
                                ? 'bg-gray-200 text-gray-700 border-gray-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>
                              {parts.isEnded
                                ? config.calendarEndedBadgeText || 'انتهى الموعد'
                                : `متبقي ${parts.days} يوم · ${parts.hours} س · ${parts.minutes} د`}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveEvent(idx, 'up')}
                            className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30"
                            title="تحريك لأعلى"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === eventsList.length - 1}
                            onClick={() => moveEvent(idx, 'down')}
                            className="p-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 disabled:opacity-30"
                            title="تحريك لأسفل"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => togglePinToTop(ev.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              isPinnedTop
                                ? 'bg-[#FFA800] text-[#1F0A0C]'
                                : 'bg-white border border-gray-300 text-gray-700 hover:border-[#6A000C]'
                            }`}
                            title="تثبيت الحدث أسفل الهيرو وقبل البوصلة (حتى 3 أحداث)"
                          >
                            <Star className={`w-3.5 h-3.5 ${isPinnedTop ? 'fill-current' : ''}`} />
                            <span>{isPinnedTop ? 'مثبت قبل البوصلة' : 'تثبيت قبل البوصلة'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateEvent(ev.id, { isActive: ev.isActive === false })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                              ev.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-gray-300 text-gray-700'
                            }`}
                          >
                            {ev.isActive !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{ev.isActive !== false ? 'ظاهر' : 'مخفي'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setConfirmAction({
                                title: 'حذف الموعد',
                                message: `هل تريد حذف موعد "${ev.title}" من التقويم الجامعي؟`,
                                onConfirm: () => {
                                  const nextEvents = eventsList.filter((item) => item.id !== ev.id);
                                  const nextConfig = { ...config, academicEvents: nextEvents };
                                  setConfig(nextConfig);
                                  const draftOnly = false;
                                  db.saveConfig(nextConfig, username, draftOnly);
                                  syncAfterSave(draftOnly);
                                  showToast('تم حذف الموعد');
                                },
                              });
                            }}
                            className="p-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg"
                            title="حذف الموعد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">اسم الموعد</label>
                          <input
                            type="text"
                            value={ev.title}
                            onChange={(e) => updateEvent(ev.id, { title: e.target.value })}
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">تصنيف الحدث</label>
                          <select
                            value={ev.eventType || 'academic'}
                            onChange={(e) =>
                              updateEvent(ev.id, {
                                eventType: e.target.value as AcademicEvent['eventType'],
                              })
                            }
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-bold border border-gray-300"
                          >
                            <option value="academic">أكاديمية</option>
                            <option value="islamic">مناسبات إسلامية</option>
                            <option value="holiday">عطل رسمية</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">التاريخ والوقت (بصيغة محلية)</label>
                          <input
                            type="datetime-local"
                            dir="ltr"
                            value={toDatetimeLocalValue(ev.targetDate)}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const normalized = raw && raw.length === 16 ? `${raw}:00` : raw;
                              updateEvent(ev.id, { targetDate: normalized });
                            }}
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-mono text-left border border-gray-300"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#3F0007] mb-1">وصف مختصر للموعد (اختياري)</label>
                        <input
                          type="text"
                          value={ev.description || ''}
                          onChange={(e) => updateEvent(ev.id, { description: e.target.value })}
                          placeholder="مثال: استعد مبكراً عبر الملخصات وبنوك الأسئلة..."
                          className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">نص زر رابط إضافي (اختياري)</label>
                          <input
                            type="text"
                            value={ev.actionLabel || ''}
                            onChange={(e) => updateEvent(ev.id, { actionLabel: e.target.value })}
                            placeholder="مثال: جدول الامتحانات"
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs border border-gray-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#3F0007] mb-1">رابط خارجي مرفق بالموعد (اختياري)</label>
                          <input
                            type="url"
                            dir="ltr"
                            value={ev.actionUrl || ''}
                            onChange={(e) => updateEvent(ev.id, { actionUrl: e.target.value })}
                            placeholder="https://..."
                            className="w-full px-3 py-2 bg-white rounded-xl text-xs font-mono text-left border border-gray-300"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmAction({
                  title: 'تأكيد حفظ التقويم الجامعي',
                  message: 'هل تريد حفظ تعديلات التقويم الجامعي والمواعيد وتطبيقها مباشرة على الموقع؟',
                  onConfirm: () => {
                    const ok = db.saveConfig(config, username, false);
                    if (!ok) {
                      showToast('تعذر حفظ التقويم الجامعي في مساحة التخزين المحلية للمتصفح');
                      return;
                    }
                    syncAfterSave(false);
                    showToast('تم حفظ مواعيد التقويم الجامعي وتطبيقها على الموقع مباشرة!');
                  },
                });
              }}
              className="px-6 py-3 bg-[#6A000C] hover:bg-[#480008] text-white font-bold rounded-xl shadow transition flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-[#FFA800]" />
              <span>حفظ مواعيد وإعدادات التقويم الجامعي</span>
            </button>
          </div>
        );
      })()}

      {/* TAB 9: LOGS (Super Admin & Master only) */}
      {activeTab === 'logs' && isSuper && (
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-200 space-y-6 animate-fadeIn">
          <h2 className="text-xl font-black text-[#3F0007]">سجل العمليات والنشاطات</h2>
          <div className="space-y-3">
            {db.getAuditLogs().length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">لا توجد عمليات مسجلة بعد.</p>
            ) : (
              db.getAuditLogs().map((log) => (
                <div key={log.id} className="p-3 bg-[#FFFCF6] rounded-xl border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-[#6A000C]">{log.username}</span>
                      <span className="text-xs text-gray-400 font-mono">{log.timestamp}</span>
                    </div>
                    <div className="text-sm font-bold text-[#2D1517] mt-0.5">{log.action}</div>
                    <div className="text-xs text-gray-600">{log.details}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
        </>
      )}

    </div>
  );
};
