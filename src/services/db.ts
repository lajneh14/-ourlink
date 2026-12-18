import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AnalyticsData,
  AuditLog,
  Category,
  Resource,
  SiteConfig,
  SocialLink,
  UserAccount,
} from '../types';
import {
  initialAnalytics,
  initialAuditLogs,
  initialCategories,
  initialConfig,
  initialResources,
  initialSocialLinks,
  initialUsers,
} from '../data/initialData';
import { firestoreDb, handleFirestoreError, OperationType, testConnection } from './firebase';

const STORAGE_KEYS = {
  CONFIG: 'eng_comm_config_v1',
  CATEGORIES: 'eng_comm_categories_v1',
  RESOURCES: 'eng_comm_resources_v1',
  SOCIAL: 'eng_comm_social_v1',
  USERS: 'eng_comm_users_v1',
  LOGS: 'eng_comm_logs_v1',
  ANALYTICS: 'eng_comm_analytics_v1',
  ANALYTICS_V2_CLEANED: 'eng_comm_analytics_v2_cleaned',
  FAVOURITES: 'eng_comm_favs_v1',
  SNAPSHOTS: 'eng_comm_snapshots_v1',
  USER_BACKUPS: 'eng_comm_user_backups_v1',
  DRAFT: 'eng_comm_draft_data_v1',
  DRAFT_PENDING: 'eng_comm_draft_pending_v1',
  MASTER_CONFIGURED: 'eng_comm_master_configured_v1',
};

export interface UserAccountsBackup {
  id: string;
  timestamp: string;
  createdAt: number;
  label: string;
  users: UserAccount[];
}

export interface DatabaseSnapshot {
  id: string;
  timestamp: string;
  createdAt: number;
  label: string;
  isPermanent?: boolean;
  data: {
    config: SiteConfig;
    categories: Category[];
    resources: Resource[];
    socialLinks: SocialLink[];
  };
}

export interface DraftData {
  config: SiteConfig;
  categories: Category[];
  resources: Resource[];
  socialLinks: SocialLink[];
}

const notifyLiveUpdate = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('eng_db_updated'));
  }
};

const safeStr = (val: string, max: number, fallback = 'system'): string => {
  const s = (val || fallback).trim();
  return (s || fallback).slice(0, max);
};

const safeId = (raw: string): string => {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
};

const buildAnalyticsPayload = (a: AnalyticsData) => ({
  totalVisits: Math.max(0, Number(a.totalVisits || 0)),
  deviceStats: {
    mobile: Math.max(0, Number(a.deviceStats?.mobile || 0)),
    desktop: Math.max(0, Number(a.deviceStats?.desktop || 0)),
    tablet: Math.max(0, Number(a.deviceStats?.tablet || 0)),
  },
  loginAttempts: {
    success: Math.max(0, Number(a.loginAttempts?.success || 0)),
    failed: Math.max(0, Number(a.loginAttempts?.failed || 0)),
  },
  downloadsCount: Math.max(0, Number(a.downloadsCount || 0)),
  printsCount: Math.max(0, Number(a.printsCount || 0)),
  calculatorUsage: {
    gpa: Math.max(0, Number(a.calculatorUsage?.gpa || 0)),
    loans: Math.max(0, Number(a.calculatorUsage?.loans || 0)),
  },
  socialClicks: (a.socialClicks || []).slice(0, 100),
  popularItems: (a.popularItems || []).slice(0, 300),
  categoryVisits: (a.categoryVisits || []).slice(0, 100),
  updatedAt: Date.now(),
  analyticsVersion: 4,
});

const stripUndefined = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const pushLiveToCloud = async (username: string) => {
  const path = 'portal_state/live';
  try {
    await setDoc(doc(firestoreDb, 'portal_state', 'live'), {
      config: stripUndefined(db.getConfig()),
      categories: db.getCategories().slice(0, 100),
      resources: db.getResources().slice(0, 500),
      socialLinks: db.getSocialLinks().slice(0, 100),
      updatedAt: Date.now(),
      updatedBy: safeStr(username, 100, 'master'),
      brandingVersion: 3,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

const pushDraftToCloud = async (isPending: boolean, draft: DraftData, username: string) => {
  const path = 'portal_state/draft';
  try {
    await setDoc(doc(firestoreDb, 'portal_state', 'draft'), {
      isPending,
      config: stripUndefined(draft.config),
      categories: (draft.categories || []).slice(0, 100),
      resources: (draft.resources || []).slice(0, 500),
      socialLinks: (draft.socialLinks || []).slice(0, 100),
      updatedAt: Date.now(),
      updatedBy: safeStr(username, 100, 'superadmin'),
      brandingVersion: 3,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

const sanitizeUsersForCloud = (users: UserAccount[]): UserAccount[] =>
  users.slice(0, 50).map((u, idx) => {
    const clean: UserAccount = {
      id: (u.id && u.id.trim()) || `usr-${idx + 1}-${Date.now()}`,
      username: (u.username || '').trim(),
      passwordHash: u.passwordHash || '',
      plainPassword: u.plainPassword ?? u.passwordHash ?? '',
      role: u.role,
      fullName: (u.fullName || u.username || '').trim(),
    };
    if (typeof u.lastLogin === 'string' && u.lastLogin.trim() !== '') {
      clean.lastLogin = u.lastLogin.trim();
    }
    return clean;
  });

const pushAccountsToCloud = async (users: UserAccount[], masterConfigured: boolean) => {
  const path = 'portal_admin/accounts';
  try {
    const sanitized = sanitizeUsersForCloud(users);
    if (sanitized.length === 0) return;
    await setDoc(doc(firestoreDb, 'portal_admin', 'accounts'), {
      users: sanitized,
      masterConfigured,
      updatedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

const pushAnalyticsToCloud = async (analytics: AnalyticsData) => {
  const path = 'portal_state/analytics';
  try {
    await setDoc(doc(firestoreDb, 'portal_state', 'analytics'), buildAnalyticsPayload(analytics));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

let cloudBootstrapped = false;

export const db = {
  initCloudSync(): () => void {
    const unsubs: (() => void)[] = [];
    void testConnection();

    const bootstrapAndListen = async () => {
      if (!cloudBootstrapped) {
        cloudBootstrapped = true;

        const bootstrapLive = async () => {
          try {
            const liveRef = doc(firestoreDb, 'portal_state', 'live');
            const liveSnap = await getDoc(liveRef);
            if (!liveSnap.exists()) {
              const cfg = db.getConfig();
              await setDoc(liveRef, {
                config: cfg,
                categories: db.getCategories().slice(0, 100),
                resources: db.getResources().slice(0, 500),
                socialLinks: db.getSocialLinks().slice(0, 100),
                updatedAt: Date.now(),
                updatedBy: 'system',
                brandingVersion: 3,
              });
            } else {
              const liveData = liveSnap.data();
              if (Number(liveData.brandingVersion || 0) < 3) {
                const upgradedCfg: SiteConfig = {
                  ...initialConfig,
                  ...(liveData.config || {}),
                  siteTitle: (liveData.config?.siteTitle && liveData.config.siteTitle !== 'بوابة لجنة كلية الهندسة') ? liveData.config.siteTitle : initialConfig.siteTitle,
                  footerText: (liveData.config?.footerText && !String(liveData.config.footerText).includes('جميع الحقوق')) ? liveData.config.footerText : initialConfig.footerText,
                  gpaCalculatorUrl: initialConfig.gpaCalculatorUrl,
                  loansCalculatorUrl: initialConfig.loansCalculatorUrl,
                };
                localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(upgradedCfg));
                await setDoc(liveRef, {
                  config: upgradedCfg,
                  categories: Array.isArray(liveData.categories) ? liveData.categories.slice(0, 100) : db.getCategories().slice(0, 100),
                  resources: Array.isArray(liveData.resources) ? liveData.resources.slice(0, 500) : db.getResources().slice(0, 500),
                  socialLinks: Array.isArray(liveData.socialLinks) ? liveData.socialLinks.slice(0, 100) : db.getSocialLinks().slice(0, 100),
                  updatedAt: Date.now(),
                  updatedBy: 'system',
                  brandingVersion: 3,
                });
                notifyLiveUpdate();
              }
            }
          } catch (error) {
            console.error('Cloud live bootstrap error:', error);
          }
        };

        const bootstrapDraft = async () => {
          try {
            const draftRef = doc(firestoreDb, 'portal_state', 'draft');
            const draftSnap = await getDoc(draftRef);
            if (!draftSnap.exists()) {
              const d = db.getDraft();
              await setDoc(draftRef, {
                isPending: db.isDraftPending(),
                config: d.config,
                categories: d.categories.slice(0, 100),
                resources: d.resources.slice(0, 500),
                socialLinks: d.socialLinks.slice(0, 100),
                updatedAt: Date.now(),
                updatedBy: 'system',
                brandingVersion: 3,
              });
            } else {
              const draftData = draftSnap.data();
              if (Number(draftData.brandingVersion || 0) < 3) {
                const upgradedDraftCfg: SiteConfig = {
                  ...initialConfig,
                  ...(draftData.config || {}),
                  siteTitle: (draftData.config?.siteTitle && draftData.config.siteTitle !== 'بوابة لجنة كلية الهندسة') ? draftData.config.siteTitle : initialConfig.siteTitle,
                  footerText: (draftData.config?.footerText && !String(draftData.config.footerText).includes('جميع الحقوق')) ? draftData.config.footerText : initialConfig.footerText,
                  gpaCalculatorUrl: initialConfig.gpaCalculatorUrl,
                  loansCalculatorUrl: initialConfig.loansCalculatorUrl,
                };
                await setDoc(draftRef, {
                  isPending: Boolean(draftData.isPending),
                  config: upgradedDraftCfg,
                  categories: Array.isArray(draftData.categories) ? draftData.categories.slice(0, 100) : db.getCategories().slice(0, 100),
                  resources: Array.isArray(draftData.resources) ? draftData.resources.slice(0, 500) : db.getResources().slice(0, 500),
                  socialLinks: Array.isArray(draftData.socialLinks) ? draftData.socialLinks.slice(0, 100) : db.getSocialLinks().slice(0, 100),
                  updatedAt: Date.now(),
                  updatedBy: 'system',
                  brandingVersion: 3,
                });
              }
            }
          } catch (error) {
            console.error('Cloud draft bootstrap error:', error);
          }
        };

        const bootstrapAnalytics = async () => {
          try {
            const analyticsRef = doc(firestoreDb, 'portal_state', 'analytics');
            const analyticsSnap = await getDoc(analyticsRef);
            const cloudVer = analyticsSnap.exists() ? Number(analyticsSnap.data()?.analyticsVersion || 0) : 0;
            if (!analyticsSnap.exists() || cloudVer < 4) {
              await setDoc(analyticsRef, buildAnalyticsPayload(initialAnalytics));
              localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(initialAnalytics));
              localStorage.setItem('eng_comm_analytics_v4_cleaned', 'true');
              notifyLiveUpdate();
            }
          } catch (error) {
            console.error('Cloud analytics bootstrap error:', error);
          }
        };

        const bootstrapAccounts = async () => {
          try {
            const accRef = doc(firestoreDb, 'portal_admin', 'accounts');
            const accSnap = await getDoc(accRef);
            const accData = accSnap.exists() ? accSnap.data() : null;
            const cloudUsers: UserAccount[] = Array.isArray(accData?.users) ? accData.users : db.getUsers();
            const masterEntry = cloudUsers.find((u) => u.role === 'master_owner');
            const isAlreadyMigrated =
              masterEntry &&
              (masterEntry.id === 'usr-master-pending-v3' ||
                masterEntry.id === 'usr-master-confirmed-v3' ||
                (accData?.masterConfigured === true && masterEntry.username.trim() !== '' && masterEntry.passwordHash !== ''));

            if (!accSnap.exists() || !isAlreadyMigrated) {
              const nonMaster = cloudUsers.filter((u) => u.role !== 'master_owner');
              const resetMaster: UserAccount = {
                id: 'usr-master-pending-v3',
                username: '',
                passwordHash: '',
                plainPassword: '',
                role: 'master_owner',
                fullName: 'الأدمن الرئيسي',
              };
              const nextUsers = [...nonMaster, resetMaster].slice(0, 50);
              localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(nextUsers));
              localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'false');
              await setDoc(accRef, {
                users: nextUsers,
                masterConfigured: false,
                updatedAt: Date.now(),
              });
              notifyLiveUpdate();
            }
          } catch (error) {
            console.error('Cloud accounts bootstrap error:', error);
          }
        };

        await Promise.all([
          bootstrapLive(),
          bootstrapDraft(),
          bootstrapAnalytics(),
          bootstrapAccounts(),
        ]);
      }

      // Live state listener
      unsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_state', 'live'),
          (snap) => {
            if (!snap.exists()) return;
            const d = snap.data();
            if (d.config) {
              const normCfg = { ...initialConfig, ...d.config };
              if (normCfg.siteTitle === 'بوابة لجنة كلية الهندسة') normCfg.siteTitle = initialConfig.siteTitle;
              if (
                !normCfg.footerText ||
                normCfg.footerText.includes('جميع الحقوق') ||
                normCfg.footerText === 'البوابة الرقمية الموحدة لطلبة كلية الهندسة. نجمع لكم الروابط، الخطط، والخدمات لتسهيل مسيرتكم الأكاديمية.'
              ) {
                normCfg.footerText = initialConfig.footerText;
              }
              localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(normCfg));
            }
            if (Array.isArray(d.categories)) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(d.categories));
            if (Array.isArray(d.resources)) localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(d.resources));
            if (Array.isArray(d.socialLinks)) localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(d.socialLinks));
            notifyLiveUpdate();
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, 'portal_state/live');
          }
        )
      );

      // Draft state listener
      unsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_state', 'draft'),
          (snap) => {
            if (!snap.exists()) return;
            const d = snap.data();
            localStorage.setItem(STORAGE_KEYS.DRAFT_PENDING, d.isPending ? 'true' : 'false');
              localStorage.setItem(
                STORAGE_KEYS.DRAFT,
                JSON.stringify({
                  config: { ...initialConfig, ...(d.config || {}) },
                  categories: d.categories || db.getCategories(),
                  resources: d.resources || db.getResources(),
                  socialLinks: d.socialLinks || db.getSocialLinks(),
                })
              );
            notifyLiveUpdate();
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, 'portal_state/draft');
          }
        )
      );

      // Analytics listener
      unsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_state', 'analytics'),
          (snap) => {
            if (!snap.exists()) return;
            const d = snap.data();
            const merged: AnalyticsData = {
              ...initialAnalytics,
              totalVisits: Number(d.totalVisits || 0),
              deviceStats: d.deviceStats || initialAnalytics.deviceStats,
              loginAttempts: d.loginAttempts || initialAnalytics.loginAttempts,
              downloadsCount: Number(d.downloadsCount || 0),
              printsCount: Number(d.printsCount || 0),
              calculatorUsage: d.calculatorUsage || initialAnalytics.calculatorUsage,
              socialClicks: Array.isArray(d.socialClicks) ? d.socialClicks : [],
              popularItems: Array.isArray(d.popularItems) ? d.popularItems : [],
              categoryVisits: Array.isArray(d.categoryVisits) ? d.categoryVisits : [],
              recentLogs: db.getAuditLogs(),
            };
            localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(merged));
            localStorage.setItem(STORAGE_KEYS.ANALYTICS_V2_CLEANED, 'true');
            notifyLiveUpdate();
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, 'portal_state/analytics');
          }
        )
      );

      // Accounts listener (syncs edited admin & master credentials across devices)
      unsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_admin', 'accounts'),
          (snap) => {
            if (!snap.exists()) return;
            const d = snap.data();
            if (Array.isArray(d.users) && d.users.length > 0) {
              localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(d.users));
            }
            if (typeof d.masterConfigured === 'boolean') {
              localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, d.masterConfigured ? 'true' : 'false');
            }
            notifyLiveUpdate();
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, 'portal_admin/accounts');
          }
        )
      );

      // Count session visit ONLY after cloud bootstrap & listeners are active
      if (!sessionStorage.getItem('eng_visit_counted_v4')) {
        sessionStorage.setItem('eng_visit_counted_v4', 'true');
        db.incrementVisit();
      }
    };

    void bootstrapAndListen();

    return () => {
      unsubs.forEach((u) => u());
    };
  },

  async refreshAdminCollections(): Promise<void> {
    try {
      const snapQuery = query(
        collection(firestoreDb, 'portal_snapshots'),
        where('createdAt', '>=', 0),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snapRes = await getDocs(snapQuery);
      const now = Date.now();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const cloudSnaps: DatabaseSnapshot[] = [];
      for (const docSnap of snapRes.docs) {
        const s = docSnap.data() as DatabaseSnapshot;
        if (!s.isPermanent && now - (s.createdAt || 0) > twentyFourHours) {
          void deleteDoc(doc(firestoreDb, 'portal_snapshots', s.id));
          continue;
        }
        cloudSnaps.push(s);
      }
      if (cloudSnaps.length > 0) {
        localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(cloudSnaps));
      }
    } catch (error) {
      console.error('Refresh snapshots error:', error);
    }

    try {
      const logQuery = query(
        collection(firestoreDb, 'portal_logs'),
        where('createdAt', '>=', 0),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const logRes = await getDocs(logQuery);
      const cloudLogs = logRes.docs.map((d) => d.data() as AuditLog);
      if (cloudLogs.length > 0) {
        localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(cloudLogs));
      }
    } catch (error) {
      console.error('Refresh logs error:', error);
    }

    notifyLiveUpdate();
  },

  async fetchLatestUsersFromCloud(): Promise<UserAccount[]> {
    try {
      const accSnap = await getDoc(doc(firestoreDb, 'portal_admin', 'accounts'));
      if (accSnap.exists()) {
        const d = accSnap.data();
        if (Array.isArray(d?.users) && d.users.length > 0) {
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(d.users));
          if (typeof d.masterConfigured === 'boolean') {
            localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, d.masterConfigured ? 'true' : 'false');
          }
          notifyLiveUpdate();
          return d.users as UserAccount[];
        }
      }
    } catch (error) {
      console.error('Fetch cloud accounts error:', error);
    }
    return db.getUsers();
  },

  async authenticateAdmin(
    usernameInput: string,
    passwordInput: string,
    allowMaster: boolean
  ): Promise<UserAccount | null> {
    const users = await db.fetchLatestUsersFromCloud();
    const cleanUser = usernameInput.trim().toLowerCase();
    const rawPass = passwordInput;
    const trimmedPass = passwordInput.trim();
    if (!cleanUser || !rawPass) return null;

    const matched = users.find((u) => {
      if (!allowMaster && u.role === 'master_owner') return false;
      const uName = (u.username || '').trim().toLowerCase();
      if (!uName || uName !== cleanUser) return false;
      const p1 = u.passwordHash || '';
      const p2 = u.plainPassword || '';
      if (!p1 && !p2) return false;
      return (
        p1 === rawPass ||
        (Boolean(p2) && p2 === rawPass) ||
        (trimmedPass !== '' && (p1 === trimmedPass || (Boolean(p2) && p2 === trimmedPass)))
      );
    });

    return matched || null;
  },

  getConfig(): SiteConfig {
    const data = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(initialConfig));
      return initialConfig;
    }
    try {
      const parsed: SiteConfig = JSON.parse(data);
      let changed = false;
      if (parsed.announcementText && parsed.announcementText.includes('أهلًا بكم زوارنا')) {
        parsed.announcementText = 'تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة';
        changed = true;
      }
      if (parsed.siteTitle === 'بوابة لجنة كلية الهندسة') {
        parsed.siteTitle = initialConfig.siteTitle;
        changed = true;
      }
      if (
        !parsed.footerText ||
        parsed.footerText.includes('جميع الحقوق') ||
        parsed.footerText === 'البوابة الرقمية الموحدة لطلبة كلية الهندسة. نجمع لكم الروابط، الخطط، والخدمات لتسهيل مسيرتكم الأكاديمية.'
      ) {
        parsed.footerText = initialConfig.footerText;
        changed = true;
      }
      if (changed) {
        localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(parsed));
      }
      return {
        ...initialConfig,
        ...parsed,
        departments: Array.isArray(parsed.departments) && parsed.departments.length > 0
          ? parsed.departments
          : initialConfig.departments,
        heroStats: Array.isArray(parsed.heroStats) && parsed.heroStats.length > 0
          ? parsed.heroStats
          : initialConfig.heroStats,
      };
    } catch {
      return initialConfig;
    }
  },

  saveConfig(config: SiteConfig, username = 'master', isDraftOnly = false): void {
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.config = config;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة إعدادات بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الإعدادات', 'تم حفظ تعديل النصوص أو الهيكلة في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return;
    }
    db.createSnapshot(`تحديث الإعدادات بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.config = config;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث إعدادات الموقع', 'تم تعديل إعدادات أو نصوص أو ألوان الموقع وتطبيقها مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username);
  },

  getCategories(): Category[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
      return initialCategories;
    }
    try { return JSON.parse(data); } catch { return initialCategories; }
  },

  saveCategories(categories: Category[], username = 'master', isDraftOnly = false): void {
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.categories = categories;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة الأقسام بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الأقسام', 'تم تعديل الأقسام في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return;
    }
    db.createSnapshot(`تحديث التصنيفات بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.categories = categories;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث الأقسام والخطط', 'تم تحديث الأقسام والخطط الدراسية على الموقع مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username);
  },

  getResources(): Resource[] {
    const data = localStorage.getItem(STORAGE_KEYS.RESOURCES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(initialResources));
      return initialResources;
    }
    try { return JSON.parse(data); } catch { return initialResources; }
  },

  saveResources(resources: Resource[], username = 'master', isDraftOnly = false): void {
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.resources = resources;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة المحتويات بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة المحتويات', 'تم تعديل محتويات الأقسام في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return;
    }
    db.createSnapshot(`تحديث الموارد بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(resources));
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.resources = resources;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث محتويات الأقسام', 'تم تحديث الروابط والملفات داخل الأقسام مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username);
  },

  getSocialLinks(): SocialLink[] {
    const data = localStorage.getItem(STORAGE_KEYS.SOCIAL);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(initialSocialLinks));
      return initialSocialLinks;
    }
    try { return JSON.parse(data); } catch { return initialSocialLinks; }
  },

  saveSocialLinks(links: SocialLink[], username = 'master', isDraftOnly = false): void {
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.socialLinks = links;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة الروابط بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الروابط', 'تم تعديل روابط الصفحات والجروبات في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return;
    }
    db.createSnapshot(`تحديث روابط التواصل بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(links));
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.socialLinks = links;
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث الصفحات والجروبات', 'تم تحديث روابط الصفحات والجروبات الرسمية مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username);
  },

  getDraft(): DraftData {
    const pending = db.isDraftPending();
    if (pending) {
      const raw = localStorage.getItem(STORAGE_KEYS.DRAFT);
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch {
          // fallback to live
        }
      }
    }
    return {
      config: db.getConfig(),
      categories: db.getCategories(),
      resources: db.getResources(),
      socialLinks: db.getSocialLinks(),
    };
  },

  isDraftPending(): boolean {
    return localStorage.getItem(STORAGE_KEYS.DRAFT_PENDING) === 'true';
  },

  setDraftPending(val: boolean): void {
    localStorage.setItem(STORAGE_KEYS.DRAFT_PENDING, val ? 'true' : 'false');
  },

  publishDraft(username = 'superadmin'): void {
    const draft = db.getDraft();
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(draft.config));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(draft.categories));
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(draft.resources));
    localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(draft.socialLinks));
    db.createSnapshot(`نسخة معتمدة بعد التعميم بواسطة ${username}`, true);
    db.setDraftPending(false);
    db.logAction(username, 'تعميم التعديلات على الموقع', 'تم رفع وتعميم كافة تعديلات المسودة على الموقع الرسمي للطلاب');
    notifyLiveUpdate();
    void pushLiveToCloud(username);
    void pushDraftToCloud(false, draft, username);
  },

  discardDraft(username = 'superadmin'): void {
    localStorage.removeItem(STORAGE_KEYS.DRAFT);
    db.setDraftPending(false);
    db.logAction(username, 'إلغاء المسودة', 'تم التراجع عن تعديلات المسودة غير المعممة');
    const liveData: DraftData = {
      config: db.getConfig(),
      categories: db.getCategories(),
      resources: db.getResources(),
      socialLinks: db.getSocialLinks(),
    };
    void pushDraftToCloud(false, liveData, username);
  },

  getUsers(): UserAccount[] {
    const data = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!data) {
      const seeded = initialUsers.map((u, idx) => ({ ...u, id: u.id || `usr-${idx + 1}` }));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(seeded));
      return seeded;
    }
    try {
      const parsed: UserAccount[] = JSON.parse(data);
      let changed = false;
      const normalized = parsed.map((u, idx) => {
        if (!u.id) {
          changed = true;
          return { ...u, id: `usr-${idx + 1}-${Date.now()}` };
        }
        return u;
      });
      if (!normalized.some((u) => u.role === 'master_owner')) {
        const defaultMaster = initialUsers.find((u) => u.role === 'master_owner');
        if (defaultMaster) {
          normalized.push({ ...defaultMaster, id: 'usr-master-default' });
          changed = true;
        }
      }
      if (changed) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(normalized));
      }
      return normalized;
    } catch {
      const seeded = initialUsers.map((u, idx) => ({ ...u, id: u.id || `usr-${idx + 1}` }));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(seeded));
      return seeded;
    }
  },

  saveUsers(users: UserAccount[], autoBackupLabel?: string): void {
    if (autoBackupLabel) {
      const previous = db.getUsers();
      if (previous.length > 0) {
        db.createUserBackup(autoBackupLabel, previous);
      }
    }
    const sanitized = sanitizeUsersForCloud(users);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(sanitized));
    const hasConfiguredMaster = sanitized.some(
      (u) => u.role === 'master_owner' && u.id !== 'usr-master-pending-v3' && u.username.trim() !== '' && u.passwordHash !== ''
    );
    if (hasConfiguredMaster) {
      localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
    }
    notifyLiveUpdate();
    void pushAccountsToCloud(sanitized, hasConfiguredMaster || db.isMasterConfigured());
  },

  getUserBackups(): UserAccountsBackup[] {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_BACKUPS);
    if (!raw) return [];
    try {
      const parsed: UserAccountsBackup[] = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  createUserBackup(label: string, snapshotUsers?: UserAccount[]): UserAccountsBackup {
    const backups = db.getUserBackups();
    const sourceUsers = snapshotUsers ?? db.getUsers();
    const clonedUsers: UserAccount[] = JSON.parse(JSON.stringify(sourceUsers));
    const newBackup: UserAccountsBackup = {
      id: safeId(`ubkp-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt: Date.now(),
      label: safeStr(label, 180, 'نسخة احتياطية لحسابات الأدمنز'),
      users: clonedUsers,
    };
    const next = [newBackup, ...backups].slice(0, 25);
    localStorage.setItem(STORAGE_KEYS.USER_BACKUPS, JSON.stringify(next));
    return newBackup;
  },

  restoreUserBackup(id: string, actorUsername = 'master'): boolean {
    const backups = db.getUserBackups();
    const target = backups.find((b) => b.id === id);
    if (!target || !Array.isArray(target.users) || target.users.length === 0) {
      return false;
    }
    const restoredUsers: UserAccount[] = JSON.parse(JSON.stringify(target.users));
    db.saveUsers(restoredUsers, `نسخة تلقائية قبل استعادة (${target.label})`);
    db.logAction(actorUsername, 'استعادة نسخة حسابات الأدمنز', `تمت استعادة نسخة الحسابات: ${target.label}`);
    return true;
  },

  importUserAccounts(rawList: unknown, actorUsername = 'master'): { ok: boolean; message: string } {
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return { ok: false, message: 'ملف النسخة الاحتياطية لا يحتوي على حسابات صالحة' };
    }
    const validRoles = new Set(['admin', 'super_admin', 'master_owner']);
    const sanitized: UserAccount[] = [];
    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i] as Partial<UserAccount> | null;
      if (!item || typeof item !== 'object') continue;
      const uname = typeof item.username === 'string' ? item.username.trim() : '';
      const pass = typeof item.passwordHash === 'string' ? item.passwordHash : (typeof item.plainPassword === 'string' ? item.plainPassword : '');
      const role = typeof item.role === 'string' && validRoles.has(item.role) ? (item.role as UserAccount['role']) : null;
      if (!uname || !pass || !role) continue;
      const importedItem: UserAccount = {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `usr-${Date.now()}-${i}`,
        username: uname,
        passwordHash: pass,
        plainPassword: pass,
        role,
        fullName: typeof item.fullName === 'string' && item.fullName.trim() ? item.fullName.trim() : uname,
      };
      if (typeof item.lastLogin === 'string' && item.lastLogin.trim() !== '') {
        importedItem.lastLogin = item.lastLogin.trim();
      }
      sanitized.push(importedItem);
    }
    if (sanitized.length === 0) {
      return { ok: false, message: 'لم يتم العثور على حسابات مكتملة داخل الملف' };
    }
    if (!sanitized.some((u) => u.role === 'master_owner')) {
      return { ok: false, message: 'يجب أن تحتوي النسخة المستوردة على حساب أدمن رئيسي واحد على الأقل' };
    }
    db.saveUsers(sanitized, `نسخة تلقائية قبل استيراد ملف حسابات (${sanitized.length} حساب)`);
    db.logAction(actorUsername, 'استيراد نسخة حسابات الأدمنز', `تم استيراد واعتماد ${sanitized.length} حساب أدمن`);
    return { ok: true, message: `تم استيراد ${sanitized.length} حساب ومزامنتها بنجاح` };
  },

  deleteUserBackup(id: string): void {
    const backups = db.getUserBackups().filter((b) => b.id !== id);
    localStorage.setItem(STORAGE_KEYS.USER_BACKUPS, JSON.stringify(backups));
  },

  exportUserAccountsJSON(): string {
    return JSON.stringify(
      {
        type: 'eng_committee_admin_accounts_backup',
        exportedAt: new Date().toISOString(),
        users: db.getUsers(),
      },
      null,
      2
    );
  },

  isMasterConfigured(): boolean {
    if (localStorage.getItem(STORAGE_KEYS.MASTER_CONFIGURED) !== 'true') {
      return false;
    }
    const users = db.getUsers();
    const m = users.find((u) => u.role === 'master_owner');
    return Boolean(m && m.id !== 'usr-master-pending-v3' && m.username.trim() !== '' && m.passwordHash !== '');
  },

  setupMasterAccount(username: string, password: string): void {
    const users = db.getUsers();
    const existingIndex = users.findIndex((u) => u.role === 'master_owner');
    const masterObj: UserAccount = {
      id: 'usr-master-confirmed-v3',
      username: username.trim(),
      passwordHash: password,
      plainPassword: password,
      role: 'master_owner',
      fullName: 'المسؤول الرئيسي',
      lastLogin: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };
    if (existingIndex >= 0) {
      users[existingIndex] = masterObj;
    } else {
      users.push(masterObj);
    }
    localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    db.createUserBackup('إنشاء واعتماد الأدمن الرئيسي', users);
    db.logAction(username, 'اعتماد بيانات الدخول', 'تم إنشاء واعتماد بيانات الدخول بنجاح');
    notifyLiveUpdate();
    void pushAccountsToCloud(users, true);
  },

  getSnapshots(): DatabaseSnapshot[] {
    const data = localStorage.getItem(STORAGE_KEYS.SNAPSHOTS);
    if (!data) return [];
    try {
      const list: DatabaseSnapshot[] = JSON.parse(data);
      const now = Date.now();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const filtered = list.filter((snap) => {
        if (snap.isPermanent) return true;
        const age = now - (snap.createdAt || 0);
        return age <= twentyFourHours;
      });
      if (filtered.length !== list.length) {
        localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(filtered));
      }
      return filtered;
    } catch {
      return [];
    }
  },

  createSnapshot(label: string, isPermanent = false): void {
    db.createSnapshotFromData(
      label,
      {
        config: db.getConfig(),
        categories: db.getCategories(),
        resources: db.getResources(),
        socialLinks: db.getSocialLinks(),
      },
      isPermanent
    );
  },

  createSnapshotFromData(label: string, payload: DraftData, isPermanent = false): void {
    const snapshots = db.getSnapshots();
    const id = safeId(`snap-${Date.now()}-${Math.floor(Math.random() * 100)}`);
    const newSnap: DatabaseSnapshot = {
      id,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt: Date.now(),
      label: safeStr(label, 200, 'نسخة احتياطية'),
      isPermanent: Boolean(isPermanent),
      data: payload,
    };
    snapshots.unshift(newSnap);
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(snapshots.slice(0, 30)));
    void setDoc(doc(firestoreDb, 'portal_snapshots', id), newSnap).catch((error) => {
      handleFirestoreError(error, OperationType.CREATE, `portal_snapshots/${id}`);
    });
  },

  togglePermanentSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const target = snapshots.find((s) => s.id === id);
    if (!target) return;
    const nextVal = !target.isPermanent;
    const updated = snapshots.map((s) => (s.id === id ? { ...s, isPermanent: nextVal } : s));
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(updated));
    void updateDoc(doc(firestoreDb, 'portal_snapshots', id), { isPermanent: nextVal }).catch((error) => {
      handleFirestoreError(error, OperationType.UPDATE, `portal_snapshots/${id}`);
    });
  },

  deleteSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const updated = snapshots.filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(updated));
    void deleteDoc(doc(firestoreDb, 'portal_snapshots', id)).catch((error) => {
      handleFirestoreError(error, OperationType.DELETE, `portal_snapshots/${id}`);
    });
  },

  restoreSnapshot(id: string, username = 'superadmin'): boolean {
    const snapshots = db.getSnapshots();
    const snap = snapshots.find((s) => s.id === id);
    if (!snap) return false;
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(snap.data.config));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(snap.data.categories));
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(snap.data.resources));
    localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(snap.data.socialLinks));
    localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(snap.data));
    db.setDraftPending(false);
    db.logAction(username, 'استعادة نسخة سابقة', `تمت استعادة النسخة: ${snap.label}`);
    notifyLiveUpdate();
    void pushLiveToCloud(username);
    void pushDraftToCloud(false, snap.data, username);
    return true;
  },

  getAuditLogs(): AuditLog[] {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(initialAuditLogs));
      return initialAuditLogs;
    }
    try { return JSON.parse(data); } catch { return initialAuditLogs; }
  },

  logAction(username: string, action: string, details: string): void {
    const logs = db.getAuditLogs();
    const id = safeId(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const createdAt = Date.now();
    const newLog: AuditLog & { createdAt?: number } = {
      id,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt,
      username: safeStr(username, 100, 'visitor'),
      action: safeStr(action, 200, 'action'),
      details: safeStr(details, 500, ''),
    };
    logs.unshift(newLog);
    if (logs.length > 200) logs.pop();
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    void setDoc(doc(firestoreDb, 'portal_logs', id), newLog).catch((error) => {
      console.error('Log write error:', error);
    });
  },

  getAnalytics(): AnalyticsData {
    if (!localStorage.getItem('eng_comm_analytics_v4_cleaned')) {
      localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(initialAnalytics));
      localStorage.setItem('eng_comm_analytics_v4_cleaned', 'true');
    }

    const data = localStorage.getItem(STORAGE_KEYS.ANALYTICS);
    const logs = db.getAuditLogs();
    if (!data) {
      const init: AnalyticsData = { ...initialAnalytics, recentLogs: logs };
      localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(init));
      return init;
    }
    try {
      const parsed: AnalyticsData = JSON.parse(data);
      return {
        ...initialAnalytics,
        ...parsed,
        calculatorUsage: parsed.calculatorUsage || { gpa: 0, loans: 0 },
        socialClicks: parsed.socialClicks || [],
        recentLogs: logs,
      };
    } catch {
      return { ...initialAnalytics, recentLogs: logs };
    }
  },

  resetAnalytics(): void {
    const clean: AnalyticsData = { ...initialAnalytics, recentLogs: db.getAuditLogs() };
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(clean));
    void pushAnalyticsToCloud(clean);
  },

  incrementVisit(): void {
    const analytics = db.getAnalytics();
    analytics.totalVisits += 1;
    const ua = navigator.userAgent;
    let devKey: 'mobile' | 'tablet' | 'desktop' = 'desktop';
    if (/mobile/i.test(ua)) {
      devKey = 'mobile';
      analytics.deviceStats.mobile += 1;
    } else if (/tablet|ipad/i.test(ua)) {
      devKey = 'tablet';
      analytics.deviceStats.tablet += 1;
    } else {
      analytics.deviceStats.desktop += 1;
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      totalVisits: increment(1),
      [`deviceStats.${devKey}`]: increment(1),
      updatedAt: Date.now(),
    }).catch((err) => {
      console.error('Visit increment error:', err);
    });
  },

  trackLoginAttempt(success: boolean): void {
    const analytics = db.getAnalytics();
    if (success) {
      analytics.loginAttempts.success += 1;
    } else {
      analytics.loginAttempts.failed += 1;
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      [`loginAttempts.${success ? 'success' : 'failed'}`]: increment(1),
      updatedAt: Date.now(),
    }).catch((err) => {
      console.error('Login attempt track error:', err);
    });
  },

  trackCalculatorUsage(type: 'gpa' | 'loans'): void {
    const analytics = db.getAnalytics();
    if (!analytics.calculatorUsage) analytics.calculatorUsage = { gpa: 0, loans: 0 };
    analytics.calculatorUsage[type] += 1;
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      [`calculatorUsage.${type}`]: increment(1),
      updatedAt: Date.now(),
    }).catch((err) => {
      console.error('Calculator track error:', err);
    });
  },

  trackSocialClick(id: string, title: string): void {
    const analytics = db.getAnalytics();
    if (!analytics.socialClicks) analytics.socialClicks = [];
    const existing = analytics.socialClicks.find((s) => s.id === id);
    if (existing) {
      existing.count += 1;
      existing.title = title;
    } else {
      analytics.socialClicks.push({ id, title, count: 1 });
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      socialClicks: analytics.socialClicks.slice(0, 100),
      updatedAt: Date.now(),
    }).catch(() => {
      void pushAnalyticsToCloud(analytics);
    });
  },

  trackDownload(itemId: string, title: string): void {
    const analytics = db.getAnalytics();
    analytics.downloadsCount += 1;
    const item = analytics.popularItems.find((p) => p.itemId === itemId);
    if (item) {
      item.count += 1;
    } else {
      analytics.popularItems.push({ itemId, title, count: 1 });
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      downloadsCount: increment(1),
      popularItems: analytics.popularItems.slice(0, 300),
      updatedAt: Date.now(),
    }).catch(() => {
      void pushAnalyticsToCloud(analytics);
    });
  },

  trackCategoryVisit(categoryId: string): void {
    const analytics = db.getAnalytics();
    const cat = analytics.categoryVisits.find((c) => c.categoryId === categoryId);
    if (cat) {
      cat.count += 1;
    } else {
      analytics.categoryVisits.push({ categoryId, count: 1 });
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    void updateDoc(doc(firestoreDb, 'portal_state', 'analytics'), {
      categoryVisits: analytics.categoryVisits.slice(0, 100),
      updatedAt: Date.now(),
    }).catch(() => {
      void pushAnalyticsToCloud(analytics);
    });
  },

  getFavourites(): string[] {
    const data = localStorage.getItem(STORAGE_KEYS.FAVOURITES);
    if (!data) return [];
    try { return JSON.parse(data); } catch { return []; }
  },

  toggleFavourite(itemId: string): string[] {
    const favs = db.getFavourites();
    let updated: string[];
    if (favs.includes(itemId)) {
      updated = favs.filter((id) => id !== itemId);
    } else {
      updated = [...favs, itemId];
    }
    localStorage.setItem(STORAGE_KEYS.FAVOURITES, JSON.stringify(updated));
    return updated;
  },

  exportDatabaseJSON(): string {
    const backup = {
      config: db.getConfig(),
      categories: db.getCategories(),
      resources: db.getResources(),
      socialLinks: db.getSocialLinks(),
      users: db.getUsers(),
      analytics: db.getAnalytics(),
      snapshots: db.getSnapshots(),
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(backup, null, 2);
  },
};
