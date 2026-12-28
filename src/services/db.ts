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
  runTransaction,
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
  ensureDefaultSubSpecializations,
  initialAnalytics,
  initialAuditLogs,
  initialCategories,
  initialConfig,
  initialResources,
  initialSocialLinks,
} from '../data/initialData';
import {
  auth,
  firestoreDb,
  handleFirestoreError,
  onFirebaseAuthChange,
  OperationType,
  signOutFirebase,
  testConnection,
} from './firebase';
import {
  clearLegacyKeySeed,
  constantTimeStringEqual,
  decryptLocalPayload,
  encryptLocalPayload,
  hashPassword,
  isHashedPassword,
  needsHashUpgrade,
  runConstantTimingDummyCheck,
  safeJsonParse,
  stripDangerousKeys,
  verifyPassword,
} from '../utils/cryptoSecurity';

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
  CALENDAR_CAT_SEEDED: 'eng_comm_calendar_cat_seeded_v1',
  LOCAL_UPDATED_AT: 'eng_comm_local_updated_at_v1',
};

const getLocalUpdatedAt = (): number => {
  try {
    const raw = Number(localStorage.getItem(STORAGE_KEYS.LOCAL_UPDATED_AT) || '0');
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
};

const setLocalUpdatedAt = (ts: number): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.LOCAL_UPDATED_AT, String(Math.max(0, Math.floor(ts))));
  } catch {
    // ignore
  }
};

const trySetLocalStorage = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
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

const ADMIN_SESSION_KEY = 'eng_admin_session_active';
const ACCOUNTS_UPDATED_AT_KEY = 'eng_comm_accounts_updated_at_v1';

let lastCloudLiveUpdatedAt = 0;
let lastCloudAccountsUpdatedAt = 0;

const getLocalAccountsUpdatedAt = (): number => {
  try {
    const raw = Number(localStorage.getItem(ACCOUNTS_UPDATED_AT_KEY) || '0');
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
};

const setLocalAccountsUpdatedAt = (ts: number): void => {
  try {
    localStorage.setItem(ACCOUNTS_UPDATED_AT_KEY, String(Math.max(0, Math.floor(ts))));
  } catch {
    // ignore
  }
};

const nextMonotonicTimestamp = (knownRemoteTs: number, knownLocalTs = 0): number =>
  Math.max(Date.now(), knownRemoteTs + 1, knownLocalTs + 1);

const setAdminSessionActive = (): void => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    }
  } catch {
    // ignore
  }
};

const clearAdminSessionActive = (): void => {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // ignore
  }
};

const isAdminSessionActive = (): boolean => {
  try {
    if (auth.currentUser && auth.currentUser.emailVerified) return true;
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
};

const isVerifiedCloudSession = (): boolean => isAdminSessionActive();

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });

// ذاكرة متزامنة للبيانات الحساسة المشفّرة بـ AES-256-GCM (مع AAD ومفتاح IndexedDB غير قابل للاستخراج)
const encryptedMemCache: {
  users: UserAccount[] | null;
  userBackups: UserAccountsBackup[] | null;
  logs: AuditLog[] | null;
  draft: DraftData | null;
  snapshots: DatabaseSnapshot[] | null;
  analytics: AnalyticsData | null;
} = {
  users: null,
  userBackups: null,
  logs: null,
  draft: null,
  snapshots: null,
  analytics: null,
};

const pendingPersistWrites = new Map<string, Promise<boolean>>();

const persistEncryptedAsync = (storageKey: string, value: unknown): Promise<boolean> => {
  const prev = pendingPersistWrites.get(storageKey) ?? Promise.resolve(true);
  const next = prev
    .catch(() => true)
    .then(async () => {
      try {
        const json = JSON.stringify(stripDangerousKeys(value));
        const cipher = await encryptLocalPayload(json, storageKey);
        // Fail closed: do NOT write plaintext to localStorage if encryption failed
        if (!cipher) return false;
        localStorage.setItem(storageKey, cipher);
        return true;
      } catch {
        return false;
      }
    });
  pendingPersistWrites.set(storageKey, next);
  return next;
};

const persistEncrypted = (storageKey: string, value: unknown): void => {
  void persistEncryptedAsync(storageKey, value);
};

const readSyncFallback = <T,>(storageKey: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw || raw.startsWith('enc_v1$') || raw.startsWith('enc_v2$')) return fallback;
    return safeJsonParse<T>(raw, fallback);
  } catch {
    return fallback;
  }
};

const cleanUserAccounts = (list: unknown): UserAccount[] =>
  (Array.isArray(list) ? list : [])
    .filter((u): u is Partial<UserAccount> => Boolean(u && typeof u === 'object'))
    .map((u, idx) => {
      const clean: UserAccount = {
        id: typeof u.id === 'string' && u.id.trim() ? u.id : `usr-${idx + 1}`,
        username: typeof u.username === 'string' ? u.username : '',
        passwordHash: isHashedPassword(u.passwordHash) ? u.passwordHash! : '',
        role:
          u.role === 'master_owner' || u.role === 'super_admin' || u.role === 'admin'
            ? u.role
            : 'admin',
        fullName: typeof u.fullName === 'string' ? u.fullName : '',
      };
      if (typeof u.lastLogin === 'string' && u.lastLogin.trim() !== '') {
        clean.lastLogin = u.lastLogin;
      }
      return clean;
    });

const hasValidMasterAccount = (users: UserAccount[]): boolean =>
  users.some(
    (u) =>
      u.role === 'master_owner' &&
      u.username.trim() !== '' &&
      isHashedPassword(u.passwordHash)
  );

let secureCachePromise: Promise<void> | null = null;
const initSecureCache = (): Promise<void> => {
  if (secureCachePromise) return secureCachePromise;

  secureCachePromise = (async () => {
    const migrationWrites: Promise<boolean>[] = [];
    let sawLegacyV1 = false;

    const hydrate = async <T,>(
      storageKey: string,
      fallback: T
    ): Promise<{ found: boolean; raw: string | null; value: T }> => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return { found: false, raw: null, value: fallback };
        const decrypted = await decryptLocalPayload(raw, storageKey);
        if (!decrypted) return { found: false, raw, value: fallback };
        const parsed = safeJsonParse<T>(decrypted, fallback);
        if (!raw.startsWith('enc_v2$')) {
          if (raw.startsWith('enc_v1$')) sawLegacyV1 = true;
          migrationWrites.push(persistEncryptedAsync(storageKey, parsed));
        }
        return { found: true, raw, value: parsed };
      } catch {
        return { found: false, raw: null, value: fallback };
      }
    };

    const [uRes, bRes, lRes, dRes, sRes, aRes] = await Promise.all([
      hydrate<UserAccount[]>(STORAGE_KEYS.USERS, []),
      hydrate<UserAccountsBackup[]>(STORAGE_KEYS.USER_BACKUPS, []),
      hydrate<AuditLog[]>(STORAGE_KEYS.LOGS, initialAuditLogs),
      hydrate<DraftData | null>(STORAGE_KEYS.DRAFT, null),
      hydrate<DatabaseSnapshot[]>(STORAGE_KEYS.SNAPSHOTS, []),
      hydrate<AnalyticsData | null>(STORAGE_KEYS.ANALYTICS, null),
    ]);

    if (bRes.found) {
      encryptedMemCache.userBackups = Array.isArray(bRes.value) ? bRes.value : [];
    }

    if (uRes.found) {
      // Strip any legacy plaintext password fields immediately on load
      const cleanedUsers = cleanUserAccounts(uRes.value);
      encryptedMemCache.users = cleanedUsers;
      if (hasValidMasterAccount(cleanedUsers)) {
        try {
          localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
        } catch {
          // ignore
        }
      }
      if (uRes.raw && !uRes.raw.startsWith('enc_v2$')) {
        migrationWrites.push(persistEncryptedAsync(STORAGE_KEYS.USERS, cleanedUsers));
      }
    } else if (encryptedMemCache.userBackups && encryptedMemCache.userBackups.length > 0) {
      // Automatic recovery from latest valid backup if USERS payload could not be decrypted
      const latestValidBackup = encryptedMemCache.userBackups.find(
        (b) => Array.isArray(b.users) && hasValidMasterAccount(cleanUserAccounts(b.users))
      );
      if (latestValidBackup) {
        const recoveredUsers = cleanUserAccounts(latestValidBackup.users);
        encryptedMemCache.users = recoveredUsers;
        try {
          localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
        } catch {
          // ignore
        }
        migrationWrites.push(persistEncryptedAsync(STORAGE_KEYS.USERS, recoveredUsers));
      }
    }

    if (lRes.found) encryptedMemCache.logs = Array.isArray(lRes.value) ? lRes.value : [];
    if (dRes.found) encryptedMemCache.draft = dRes.value;
    if (sRes.found) encryptedMemCache.snapshots = Array.isArray(sRes.value) ? sRes.value : [];
    if (aRes.found && aRes.value) encryptedMemCache.analytics = aRes.value;

    // Wait for all migrations/re-encryptions to succeed before wiping old raw key seed
    if (migrationWrites.length > 0) {
      const results = await Promise.all(migrationWrites);
      if (results.every(Boolean)) {
        clearLegacyKeySeed();
      }
    } else if (!sawLegacyV1) {
      // Only clear if there are no undecrypted legacy enc_v1 entries left
      const hasRemainingV1 = Object.values(STORAGE_KEYS).some((k) => {
        try {
          const val = localStorage.getItem(k);
          return Boolean(val && val.startsWith('enc_v1$'));
        } catch {
          return false;
        }
      });
      if (!hasRemainingV1) {
        clearLegacyKeySeed();
      }
    }

    notifyLiveUpdate();
  })();

  return secureCachePromise;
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
  departmentVisits: (a.departmentVisits || []).slice(0, 50),
  specializationVisits: (a.specializationVisits || []).slice(0, 200),
  updatedAt: Date.now(),
  analyticsVersion: 4,
});

const parseCloudAnalyticsDoc = (raw: Record<string, unknown>): AnalyticsData => {
  const d = stripDangerousKeys(raw) as Partial<AnalyticsData>;
  return {
    ...initialAnalytics,
    totalVisits: Math.max(0, Number(d.totalVisits || 0)),
    deviceStats: {
      mobile: Math.max(0, Number(d.deviceStats?.mobile || 0)),
      desktop: Math.max(0, Number(d.deviceStats?.desktop || 0)),
      tablet: Math.max(0, Number(d.deviceStats?.tablet || 0)),
    },
    loginAttempts: {
      success: Math.max(0, Number(d.loginAttempts?.success || 0)),
      failed: Math.max(0, Number(d.loginAttempts?.failed || 0)),
    },
    downloadsCount: Math.max(0, Number(d.downloadsCount || 0)),
    printsCount: Math.max(0, Number(d.printsCount || 0)),
    calculatorUsage: {
      gpa: Math.max(0, Number(d.calculatorUsage?.gpa || 0)),
      loans: Math.max(0, Number(d.calculatorUsage?.loans || 0)),
    },
    socialClicks: Array.isArray(d.socialClicks) ? d.socialClicks : [],
    popularItems: Array.isArray(d.popularItems) ? d.popularItems : [],
    categoryVisits: Array.isArray(d.categoryVisits) ? d.categoryVisits : [],
    departmentVisits: Array.isArray(d.departmentVisits) ? d.departmentVisits : [],
    specializationVisits: Array.isArray(d.specializationVisits) ? d.specializationVisits : [],
    recentLogs: db.getAuditLogs(),
  };
};

const mutateCloudAnalytics = async (
  mutator: (current: AnalyticsData) => AnalyticsData
): Promise<void> => {
  const ref = doc(firestoreDb, 'portal_state', 'analytics');
  try {
    const updated = await withTimeout(
      runTransaction(firestoreDb, async (tx) => {
        const snap = await tx.get(ref);
        const base: AnalyticsData = snap.exists()
          ? parseCloudAnalyticsDoc(snap.data() as Record<string, unknown>)
          : {
              ...initialAnalytics,
              deviceStats: { ...initialAnalytics.deviceStats },
              loginAttempts: { ...initialAnalytics.loginAttempts },
              calculatorUsage: { gpa: 0, loans: 0 },
              socialClicks: [],
              popularItems: [],
              categoryVisits: [],
              departmentVisits: [],
              specializationVisits: [],
              recentLogs: [],
            };
        const next = mutator(base);
        const payload = stripUndefined(buildAnalyticsPayload(next));
        if (snap.exists()) {
          tx.update(ref, payload);
        } else {
          tx.set(ref, payload);
        }
        return next;
      }),
      CLOUD_TIMEOUT_MS
    );
    encryptedMemCache.analytics = { ...updated, recentLogs: db.getAuditLogs() };
    persistEncrypted(STORAGE_KEYS.ANALYTICS, encryptedMemCache.analytics);
    notifyLiveUpdate();
  } catch (error) {
    console.warn('[Analytics] Cloud sync skipped/failed:', error);
  }
};

const stripUndefined = <T,>(value: T): T => safeJsonParse(JSON.stringify(value), value);

const CLOUD_TIMEOUT_MS = 4500;

const pushLiveToCloud = async (username: string, explicitTimestamp?: number): Promise<boolean> => {
  if (!isAdminSessionActive()) return false;
  const path = 'portal_state/live';
  try {
    const ts =
      typeof explicitTimestamp === 'number' && explicitTimestamp > 0
        ? Math.max(explicitTimestamp, lastCloudLiveUpdatedAt + 1)
        : nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());

    await withTimeout(
      setDoc(doc(firestoreDb, 'portal_state', 'live'), {
        config: stripUndefined(db.getConfig()),
        categories: stripUndefined(db.getCategories().slice(0, 100)),
        resources: stripUndefined(db.getResources().slice(0, 500)),
        socialLinks: stripUndefined(db.getSocialLinks().slice(0, 100)),
        updatedAt: ts,
        updatedBy: safeStr(username, 100, 'master'),
        brandingVersion: 3,
      }),
      CLOUD_TIMEOUT_MS
    );
    lastCloudLiveUpdatedAt = ts;
    setLocalUpdatedAt(ts);
    return true;
  } catch (error) {
    console.error(`[CloudSync] Failed writing ${path}:`, error);
    return false;
  }
};

const pushDraftToCloud = async (isPending: boolean, draft: DraftData, username: string): Promise<boolean> => {
  if (!(auth.currentUser && auth.currentUser.emailVerified)) return false;
  const path = 'portal_state/draft';
  try {
    await withTimeout(
      setDoc(doc(firestoreDb, 'portal_state', 'draft'), {
        isPending,
        config: stripUndefined(draft.config),
        categories: stripUndefined((draft.categories || []).slice(0, 100)),
        resources: stripUndefined((draft.resources || []).slice(0, 500)),
        socialLinks: stripUndefined((draft.socialLinks || []).slice(0, 100)),
        updatedAt: Date.now(),
        updatedBy: safeStr(username, 100, 'superadmin'),
        brandingVersion: 3,
      }),
      CLOUD_TIMEOUT_MS
    );
    return true;
  } catch (error) {
    console.error(`[CloudSync] Failed writing ${path}:`, error);
    return false;
  }
};

const sanitizeUsersForCloud = (users: UserAccount[]): UserAccount[] =>
  users.slice(0, 50).map((u, idx) => {
    const clean: UserAccount = {
      id: safeId((u.id && u.id.trim()) || `usr-${idx + 1}-${Date.now()}`),
      username: safeStr(u.username || '', 100, ''),
      passwordHash: isHashedPassword(u.passwordHash) ? u.passwordHash : '',
      role: u.role,
      fullName: safeStr(u.fullName || u.username || '', 120, ''),
    };
    if (typeof u.lastLogin === 'string' && u.lastLogin.trim() !== '') {
      clean.lastLogin = safeStr(u.lastLogin, 64, '');
    }
    return clean;
  });

const pushAccountsToCloud = async (
  users: UserAccount[],
  masterConfigured: boolean,
  explicitTimestamp?: number
): Promise<boolean> => {
  const path = 'portal_admin/accounts';
  try {
    const sanitized = sanitizeUsersForCloud(users).filter(
      (u) => u.username.trim() !== '' && isHashedPassword(u.passwordHash)
    );
    if (sanitized.length === 0) return false;
    const ts =
      typeof explicitTimestamp === 'number' && explicitTimestamp > 0
        ? Math.max(explicitTimestamp, lastCloudAccountsUpdatedAt + 1)
        : nextMonotonicTimestamp(lastCloudAccountsUpdatedAt, getLocalAccountsUpdatedAt());

    await withTimeout(
      setDoc(doc(firestoreDb, 'portal_admin', 'accounts'), {
        users: stripUndefined(sanitized),
        masterConfigured,
        updatedAt: ts,
      }),
      CLOUD_TIMEOUT_MS
    );
    lastCloudAccountsUpdatedAt = ts;
    setLocalAccountsUpdatedAt(ts);
    return true;
  } catch (error) {
    console.error(`[CloudSync] Failed writing ${path}:`, error);
    return false;
  }
};

const pushAnalyticsToCloud = async (analytics: AnalyticsData): Promise<boolean> => {
  const path = 'portal_state/analytics';
  try {
    await withTimeout(
      setDoc(doc(firestoreDb, 'portal_state', 'analytics'), stripUndefined(buildAnalyticsPayload(analytics))),
      CLOUD_TIMEOUT_MS
    );
    return true;
  } catch (error) {
    console.error(`[CloudSync] Failed writing ${path}:`, error);
    return false;
  }
};

let cloudBootstrapped = false;

export const db = {
  isCloudAuthenticated(): boolean {
    return isVerifiedCloudSession();
  },

  async syncLiveToCloud(username = 'admin'): Promise<boolean> {
    if (!isAdminSessionActive()) return false;
    return pushLiveToCloud(username);
  },

  async signOutCloud(): Promise<void> {
    clearAdminSessionActive();
    try {
      await signOutFirebase();
    } catch {
      // ignore sign out error
    }
  },

  initCloudSync(): () => void {
    const unsubs: (() => void)[] = [];
    void initSecureCache();
    void testConnection();

    // 1) Public Live State Listener ONLY (unauthenticated students never touch draft/accounts/snapshots/logs)
    unsubs.push(
      onSnapshot(
        doc(firestoreDb, 'portal_state', 'live'),
        (snap) => {
          if (!snap.exists()) {
            if (isAdminSessionActive() && getLocalUpdatedAt() > 0) {
              void pushLiveToCloud('admin');
            }
            return;
          }
          const d = stripDangerousKeys(snap.data());
          const cloudUpdatedAt = Number(d.updatedAt || 0);
          if (cloudUpdatedAt > lastCloudLiveUpdatedAt) {
            lastCloudLiveUpdatedAt = cloudUpdatedAt;
          }
          const localUpdatedAt = getLocalUpdatedAt();
          // If this admin browser has newer local edits that never synced yet, push them to cloud
          if (localUpdatedAt > 0 && cloudUpdatedAt < localUpdatedAt) {
            if (isAdminSessionActive()) {
              void pushLiveToCloud('admin', localUpdatedAt);
            }
            return;
          }
          if (localUpdatedAt > 0 && cloudUpdatedAt === localUpdatedAt) {
            return;
          }
          if (d.config) {
            const normCfg = { ...initialConfig, ...d.config };
            if (cloudUpdatedAt === 0 && localUpdatedAt === 0) {
              if (normCfg.siteTitle === 'بوابة لجنة كلية الهندسة') normCfg.siteTitle = initialConfig.siteTitle;
              if (
                !normCfg.footerText ||
                normCfg.footerText.includes('جميع الحقوق') ||
                normCfg.footerText === 'البوابة الرقمية الموحدة لطلبة كلية الهندسة. نجمع لكم الروابط، الخطط، والخدمات لتسهيل مسيرتكم الأكاديمية.'
              ) {
                normCfg.footerText = initialConfig.footerText;
              }
              if (!normCfg.footerNote) {
                normCfg.footerNote = initialConfig.footerNote;
              }
              if (
                !normCfg.heroSubtitle ||
                normCfg.heroSubtitle.includes('حاسبات، وخطط دراسية، وأدلة، ومصادر منظمة')
              ) {
                normCfg.heroSubtitle = initialConfig.heroSubtitle;
                normCfg.introText = initialConfig.heroSubtitle;
              }
              if (
                !normCfg.deptCompassTitle ||
                normCfg.deptCompassTitle === 'بوصلة التخصصات الهندسية'
              ) {
                normCfg.deptCompassTitle = initialConfig.deptCompassTitle;
              }
              if (normCfg.deptCompassAllLabel === 'عرض جميع التخصصات') {
                normCfg.deptCompassAllLabel = initialConfig.deptCompassAllLabel;
              }
              if (normCfg.deptCompassDialTitle === 'اختر التخصص') {
                normCfg.deptCompassDialTitle = initialConfig.deptCompassDialTitle;
              }
              if (
                normCfg.deptHubTitle === 'تخصصات كلية الهندسة' ||
                normCfg.deptHubTitle === 'التخصصات التابعة لكلية الهندسة'
              ) {
                normCfg.deptHubTitle = initialConfig.deptHubTitle;
              }
              if (normCfg.navDepartmentsLabel === 'التخصصات') {
                normCfg.navDepartmentsLabel = initialConfig.navDepartmentsLabel;
              }
              if (normCfg.deptGroupLabel === 'جروب التخصص') {
                normCfg.deptGroupLabel = initialConfig.deptGroupLabel;
              }
              if (normCfg.deptAttachmentsHeading === 'ملفات ومرفقات وروابط التخصص') {
                normCfg.deptAttachmentsHeading = initialConfig.deptAttachmentsHeading;
              }
              if (
                typeof normCfg.deptCompassSubtitle === 'string' &&
                normCfg.deptCompassSubtitle.includes('اضغط على أي تخصص')
              ) {
                normCfg.deptCompassSubtitle = initialConfig.deptCompassSubtitle;
              }
              if (Array.isArray(normCfg.menuTopics)) {
                normCfg.menuTopics = normCfg.menuTopics.map((t) =>
                  t.label === 'تخصصات كلية الهندسة' || t.label === 'التخصصات التابعة لكلية الهندسة'
                    ? { ...t, label: 'أقسام كلية الهندسة' }
                    : t
                );
              }
            }
            if (!Array.isArray(d.config.academicEvents)) {
              normCfg.academicEvents = initialConfig.academicEvents;
            }
            if (Array.isArray(normCfg.departments)) {
              normCfg.departments = normCfg.departments.map((dept) => ({
                ...dept,
                description:
                  typeof dept.description === 'string' && dept.description.trim().startsWith('اكتب هنا')
                    ? ''
                    : dept.description,
                studies: Array.isArray(dept.studies)
                  ? dept.studies.filter((s) => typeof s === 'string' && !s.trim().startsWith('اكتب هنا'))
                  : [],
                careers: Array.isArray(dept.careers)
                  ? dept.careers.filter((s) => typeof s === 'string' && !s.trim().startsWith('اكتب هنا'))
                  : [],
              }));
              if (!d.config.defaultSubSpecsInitializedV1) {
                const ensured = ensureDefaultSubSpecializations(normCfg.departments);
                normCfg.departments = ensured.departments;
              }
            }
            if (typeof d.config.showDeptDescription !== 'boolean') {
              normCfg.showDeptDescription = false;
            }
            if (!d.config.homeSubtitlesClearedV2) {
              normCfg.deptCompassSubtitle = '';
              normCfg.calculatorsSectionSubtitle = '';
              normCfg.sectionsSubtitle = '';
              normCfg.socialSectionSubtitle = '';
              if (!normCfg.calculatorsSectionTitle || normCfg.calculatorsSectionTitle === 'الحاسبات الأكاديمية') {
                normCfg.calculatorsSectionTitle = 'الحاسبات';
              }
              if (normCfg.menuCalculatorsTitle === 'الحاسبات الأكاديمية') {
                normCfg.menuCalculatorsTitle = 'الحاسبات';
              }
              if (Array.isArray(normCfg.menuTopics)) {
                normCfg.menuTopics = normCfg.menuTopics.map((t) =>
                  t.id === 'topic-calcs' && t.label === 'الحاسبات الأكاديمية'
                    ? { ...t, label: 'الحاسبات' }
                    : t
                );
              }
              if (Array.isArray(normCfg.footerBrowseLinks)) {
                normCfg.footerBrowseLinks = normCfg.footerBrowseLinks.map((lnk) =>
                  lnk.label === 'الحاسبات الأكاديمية'
                    ? { ...lnk, label: 'الحاسبات' }
                    : lnk
                );
              }
              normCfg.homeSubtitlesClearedV2 = true;
            }
            trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(normCfg));
          }
          if (Array.isArray(d.categories)) {
            let incomingCats = (d.categories as Category[]).map((c) =>
              c.id === 'specializations' && c.name === 'التخصصات الهندسية'
                ? { ...c, name: 'الأقسام الهندسية' }
                : c
            );
            const alreadyInitialized = Boolean(d.config?.calendarCategoryInitialized);
            const hasCalendarCat = incomingCats.some(
              (c) => c.id === 'university-calendar' || c.name === 'التقويم الجامعي' || c.showAcademicCalendar
            );
            if (!hasCalendarCat && !alreadyInitialized && !localStorage.getItem(STORAGE_KEYS.CALENDAR_CAT_SEEDED)) {
              const calendarCat = initialCategories.find((c) => c.id === 'university-calendar');
              if (calendarCat) {
                incomingCats = [incomingCats[0], calendarCat, ...incomingCats.slice(1)]
                  .filter(Boolean)
                  .map((c, idx) => ({ ...c, order: idx + 1 }));
                trySetLocalStorage(STORAGE_KEYS.CALENDAR_CAT_SEEDED, 'true');
              }
            }
            trySetLocalStorage(STORAGE_KEYS.CATEGORIES, JSON.stringify(incomingCats));
          }
          if (Array.isArray(d.resources)) trySetLocalStorage(STORAGE_KEYS.RESOURCES, JSON.stringify(d.resources));
          if (Array.isArray(d.socialLinks)) trySetLocalStorage(STORAGE_KEYS.SOCIAL, JSON.stringify(d.socialLinks));
          if (cloudUpdatedAt > localUpdatedAt) {
            setLocalUpdatedAt(cloudUpdatedAt);
          }
          notifyLiveUpdate();
        },
        (error) => {
          console.error('[CloudSync] Live listener error:', error);
        }
      )
    );

    // Proactively sync hashed accounts on startup so mobile/incognito browsers stay up to date
    void db.fetchLatestUsersFromCloud();

    // 2) Authenticated Cloud Admin Listeners ONLY after verified sign-in
    let adminUnsubs: (() => void)[] = [];
    const clearAdminListeners = () => {
      adminUnsubs.forEach((u) => u());
      adminUnsubs = [];
    };

    const unsubAuth = onFirebaseAuthChange((user) => {
      clearAdminListeners();
      if (!user || !user.emailVerified) return;

      const bootstrapAdminDocs = async () => {
        if (cloudBootstrapped) return;
        cloudBootstrapped = true;

        try {
          const liveRef = doc(firestoreDb, 'portal_state', 'live');
          const liveSnap = await getDoc(liveRef);
          if (!liveSnap.exists()) {
            await pushLiveToCloud('admin');
          }
        } catch {
          // ignore if viewer does not have admin role
        }
      };

      void bootstrapAdminDocs();

      adminUnsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_state', 'draft'),
          (snap) => {
            if (!snap.exists()) return;
            const d = stripDangerousKeys(snap.data());
            localStorage.setItem(STORAGE_KEYS.DRAFT_PENDING, d.isPending ? 'true' : 'false');
            const draftObj: DraftData = {
              config: { ...initialConfig, ...(d.config || {}) },
              categories: d.categories || db.getCategories(),
              resources: d.resources || db.getResources(),
              socialLinks: d.socialLinks || db.getSocialLinks(),
            };
            encryptedMemCache.draft = draftObj;
            persistEncrypted(STORAGE_KEYS.DRAFT, draftObj);
            notifyLiveUpdate();
          },
          () => {
            // Permission denied expected if signed-in Google account is not an admin
          }
        )
      );

      adminUnsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_admin', 'accounts'),
          (snap) => {
            if (!snap.exists()) return;
            const d = stripDangerousKeys(snap.data());
            if (Array.isArray(d.users) && d.users.length > 0) {
              const cleaned = sanitizeUsersForCloud(d.users as UserAccount[]);
              encryptedMemCache.users = cleaned;
              persistEncrypted(STORAGE_KEYS.USERS, cleaned);
            }
            if (typeof d.masterConfigured === 'boolean') {
              localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, d.masterConfigured ? 'true' : 'false');
            }
            notifyLiveUpdate();
          },
          () => {
            // Permission denied expected if signed-in Google account is not an admin
          }
        )
      );

      adminUnsubs.push(
        onSnapshot(
          doc(firestoreDb, 'portal_state', 'analytics'),
          (snap) => {
            if (!snap.exists()) return;
            const merged = parseCloudAnalyticsDoc(snap.data() as Record<string, unknown>);
            encryptedMemCache.analytics = merged;
            persistEncrypted(STORAGE_KEYS.ANALYTICS, merged);
            localStorage.setItem(STORAGE_KEYS.ANALYTICS_V2_CLEANED, 'true');
            notifyLiveUpdate();
          },
          () => {
            // ignore if non-admin
          }
        )
      );
    });

    // Count session visit cleanly
    if (!sessionStorage.getItem('eng_visit_counted_v4')) {
      sessionStorage.setItem('eng_visit_counted_v4', 'true');
      db.incrementVisit();
    }

    return () => {
      clearAdminListeners();
      unsubAuth();
      unsubs.forEach((u) => u());
    };
  },

  async refreshAdminCollections(): Promise<void> {
    if (!isAdminSessionActive()) return;

    // Also pull latest live state so admin dashboard is never stale
    try {
      const liveSnap = await withTimeout(getDoc(doc(firestoreDb, 'portal_state', 'live')), CLOUD_TIMEOUT_MS);
      if (liveSnap.exists()) {
        const d = stripDangerousKeys(liveSnap.data());
        const cloudUpdatedAt = Number(d.updatedAt || 0);
        const localUpdatedAt = getLocalUpdatedAt();
        if (cloudUpdatedAt > lastCloudLiveUpdatedAt) lastCloudLiveUpdatedAt = cloudUpdatedAt;
        if (cloudUpdatedAt > localUpdatedAt) {
          if (d.config) trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify({ ...initialConfig, ...d.config }));
          if (Array.isArray(d.categories)) trySetLocalStorage(STORAGE_KEYS.CATEGORIES, JSON.stringify(d.categories));
          if (Array.isArray(d.resources)) trySetLocalStorage(STORAGE_KEYS.RESOURCES, JSON.stringify(d.resources));
          if (Array.isArray(d.socialLinks)) trySetLocalStorage(STORAGE_KEYS.SOCIAL, JSON.stringify(d.socialLinks));
          setLocalUpdatedAt(cloudUpdatedAt);
        } else if (localUpdatedAt > cloudUpdatedAt) {
          void pushLiveToCloud('admin', localUpdatedAt);
        }
      } else if (getLocalUpdatedAt() > 0) {
        void pushLiveToCloud('admin', getLocalUpdatedAt());
      }
    } catch {
      // offline or error
    }

    await db.fetchLatestUsersFromCloud();
    await db.fetchLatestAnalyticsFromCloud();

    if (!(auth.currentUser && auth.currentUser.emailVerified)) {
      notifyLiveUpdate();
      return;
    }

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
        const s = stripDangerousKeys(docSnap.data()) as DatabaseSnapshot;
        if (!s.isPermanent && now - (s.createdAt || 0) > twentyFourHours) {
          void deleteDoc(doc(firestoreDb, 'portal_snapshots', s.id));
          continue;
        }
        cloudSnaps.push(s);
      }
      if (cloudSnaps.length > 0) {
        encryptedMemCache.snapshots = cloudSnaps;
        persistEncrypted(STORAGE_KEYS.SNAPSHOTS, cloudSnaps);
      }
    } catch {
      // non-admin or offline
    }

    try {
      const logQuery = query(
        collection(firestoreDb, 'portal_logs'),
        where('createdAt', '>=', 0),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const logRes = await getDocs(logQuery);
      const cloudLogs = logRes.docs.map((d) => stripDangerousKeys(d.data()) as AuditLog);
      if (cloudLogs.length > 0) {
        encryptedMemCache.logs = cloudLogs;
        persistEncrypted(STORAGE_KEYS.LOGS, cloudLogs);
      }
    } catch {
      // non-admin or offline
    }

    notifyLiveUpdate();
  },

  async ensureReady(): Promise<void> {
    await initSecureCache();
    const pendingUsers = pendingPersistWrites.get(STORAGE_KEYS.USERS);
    if (pendingUsers) {
      await pendingUsers;
    }
  },

  async fetchLatestUsersFromCloud(): Promise<UserAccount[]> {
    await db.ensureReady();
    try {
      const accSnap = await withTimeout(
        getDoc(doc(firestoreDb, 'portal_admin', 'accounts')),
        CLOUD_TIMEOUT_MS
      );
      if (accSnap.exists()) {
        const d = stripDangerousKeys(accSnap.data());
        const cloudUpdatedAt = Number(d?.updatedAt || 0);
        if (cloudUpdatedAt > lastCloudAccountsUpdatedAt) {
          lastCloudAccountsUpdatedAt = cloudUpdatedAt;
        }
        const localUsers = db.getUsers();
        const localUpdatedAt = getLocalAccountsUpdatedAt();

        if (Array.isArray(d?.users) && d.users.length > 0) {
          const cloudUsers = sanitizeUsersForCloud(d.users as UserAccount[]).filter(
            (u) => u.username.trim() !== '' && isHashedPassword(u.passwordHash)
          );
          if (cloudUsers.length > 0) {
            if (localUsers.length === 0 || cloudUpdatedAt >= localUpdatedAt) {
              encryptedMemCache.users = cloudUsers;
              await persistEncryptedAsync(STORAGE_KEYS.USERS, cloudUsers);
              if (cloudUpdatedAt > 0) setLocalAccountsUpdatedAt(cloudUpdatedAt);
              const configured = Boolean(d.masterConfigured) || hasValidMasterAccount(cloudUsers);
              try {
                localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, configured ? 'true' : 'false');
              } catch {
                // ignore
              }
              notifyLiveUpdate();
              return cloudUsers;
            }
          }
        }

        // If local has newer valid hashed accounts that never synced to cloud, push them now
        if (localUsers.length > 0 && hasValidMasterAccount(localUsers) && localUpdatedAt > cloudUpdatedAt) {
          void pushAccountsToCloud(localUsers, true, localUpdatedAt);
        }
      } else {
        // Cloud doc does not exist yet: seed it from valid local hashed accounts if present
        const localUsers = db.getUsers().filter(
          (u) => u.username.trim() !== '' && isHashedPassword(u.passwordHash)
        );
        if (localUsers.length > 0 && hasValidMasterAccount(localUsers)) {
          void pushAccountsToCloud(localUsers, true);
        }
      }
    } catch {
      // offline, timeout, or error — fall back to local cache
    }
    return db.getUsers();
  },

  async authenticateAdmin(
    usernameInput: string,
    passwordInput: string,
    allowMaster: boolean
  ): Promise<UserAccount | null> {
    const cleanUser = usernameInput.trim().toLowerCase();
    const rawPass = passwordInput;
    if (!cleanUser || !rawPass || cleanUser.length > 100 || rawPass.length > 256) {
      return null;
    }

    const findMatch = async (list: UserAccount[]): Promise<UserAccount | null> => {
      for (const u of list) {
        if (!allowMaster && u.role === 'master_owner') continue;
        const uName = (u.username || '').trim().toLowerCase();
        if (!uName || !constantTimeStringEqual(uName, cleanUser)) continue;
        if (!u.passwordHash || !isHashedPassword(u.passwordHash)) continue;
        const matched = await verifyPassword(rawPass, u.passwordHash);
        if (matched) return u;
      }
      return null;
    };

    let users = await db.fetchLatestUsersFromCloud();
    let matchedUser = await findMatch(users);

    // Fallback: if cloud returned a list that didn't match, try once more against current memory cache
    if (!matchedUser && encryptedMemCache.users && encryptedMemCache.users !== users) {
      matchedUser = await findMatch(encryptedMemCache.users);
      if (matchedUser) users = encryptedMemCache.users;
    }

    if (!matchedUser) {
      // Mitigate username enumeration timing attacks
      await runConstantTimingDummyCheck(rawPass);
      return null;
    }

    // Grant active admin session BEFORE any cloud sync calls
    setAdminSessionActive();

    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    // Transparently upgrade legacy pbkdf2_v1 hashes to OWASP pbkdf2_v2 (310,000 iterations)
    if (needsHashUpgrade(matchedUser.passwordHash)) {
      const upgradedHash = await hashPassword(rawPass);
      const updatedList = users.map((u) =>
        u.id === matchedUser?.id && u.username === matchedUser.username
          ? {
              ...u,
              passwordHash: upgradedHash,
              lastLogin: nowStamp,
            }
          : u
      );
      await db.saveUsersAsync(updatedList);
      void db.syncLiveToCloud(matchedUser.username);
      return { ...matchedUser, passwordHash: upgradedHash, lastLogin: nowStamp };
    }

    // Update lastLogin timestamp asynchronously without blocking auth success
    const stampedList = users.map((u) =>
      u.id === matchedUser?.id && u.username === matchedUser.username
        ? { ...u, lastLogin: nowStamp }
        : u
    );
    encryptedMemCache.users = stampedList;
    persistEncrypted(STORAGE_KEYS.USERS, stampedList);

    // If this browser has newer local edits from before cloud sync was connected, push them immediately
    const localUpdatedAt = getLocalUpdatedAt();
    if (localUpdatedAt > 0 && localUpdatedAt > lastCloudLiveUpdatedAt) {
      void pushLiveToCloud(matchedUser.username, localUpdatedAt);
    }

    return { ...matchedUser, lastLogin: nowStamp };
  },

  getConfig(): SiteConfig {
    const data = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(initialConfig));
      return initialConfig;
    }
    const parsed = safeJsonParse<SiteConfig | null>(data, null);
    if (!parsed) return initialConfig;

    const hasLocalAdminEdits = getLocalUpdatedAt() > 0;
    let changed = false;
    if (!hasLocalAdminEdits) {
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
      if (parsed.deptCompassTitle === 'بوصلة التخصصات الهندسية') {
        parsed.deptCompassTitle = initialConfig.deptCompassTitle;
        changed = true;
      }
      if (parsed.deptCompassAllLabel === 'عرض جميع التخصصات') {
        parsed.deptCompassAllLabel = initialConfig.deptCompassAllLabel;
        changed = true;
      }
      if (parsed.deptCompassDialTitle === 'اختر التخصص') {
        parsed.deptCompassDialTitle = initialConfig.deptCompassDialTitle;
        changed = true;
      }
      if (
        parsed.deptHubTitle === 'التخصصات التابعة لكلية الهندسة' ||
        parsed.deptHubTitle === 'تخصصات كلية الهندسة'
      ) {
        parsed.deptHubTitle = initialConfig.deptHubTitle;
        changed = true;
      }
      if (parsed.navDepartmentsLabel === 'التخصصات') {
        parsed.navDepartmentsLabel = initialConfig.navDepartmentsLabel;
        changed = true;
      }
      if (parsed.deptGroupLabel === 'جروب التخصص') {
        parsed.deptGroupLabel = initialConfig.deptGroupLabel;
        changed = true;
      }
      if (parsed.deptAttachmentsHeading === 'ملفات ومرفقات وروابط التخصص') {
        parsed.deptAttachmentsHeading = initialConfig.deptAttachmentsHeading;
        changed = true;
      }
      if (
        typeof parsed.deptCompassSubtitle === 'string' &&
        parsed.deptCompassSubtitle.includes('اضغط على أي تخصص')
      ) {
        parsed.deptCompassSubtitle = initialConfig.deptCompassSubtitle;
        changed = true;
      }
      if (Array.isArray(parsed.menuTopics)) {
        const updatedTopics = parsed.menuTopics.map((t) =>
          t.label === 'التخصصات التابعة لكلية الهندسة' || t.label === 'تخصصات كلية الهندسة'
            ? { ...t, label: 'أقسام كلية الهندسة' }
            : t
        );
        if (JSON.stringify(updatedTopics) !== JSON.stringify(parsed.menuTopics)) {
          parsed.menuTopics = updatedTopics;
          changed = true;
        }
      }
      if (parsed.menuSocialTitle === 'الروابط الرسمية') {
        parsed.menuSocialTitle = 'الروابط الخاصة باللجنة';
        changed = true;
      }
      if (!parsed.footerNote && initialConfig.footerNote) {
        parsed.footerNote = initialConfig.footerNote;
        changed = true;
      }
      if (
        !parsed.heroSubtitle ||
        parsed.heroSubtitle.includes('حاسبات، وخطط دراسية، وأدلة، ومصادر منظمة')
      ) {
        parsed.heroSubtitle = initialConfig.heroSubtitle;
        parsed.introText = initialConfig.heroSubtitle;
        changed = true;
      }
      if (typeof parsed.showDeptDescription !== 'boolean') {
        parsed.showDeptDescription = false;
        changed = true;
      }
    }
    if (Array.isArray(parsed.departments)) {
      let cleanedDepts = parsed.departments.map((dept) => ({
        ...dept,
        description:
          typeof dept.description === 'string' && dept.description.trim().startsWith('اكتب هنا')
            ? ''
            : dept.description,
        studies: Array.isArray(dept.studies)
          ? dept.studies.filter((s) => typeof s === 'string' && !s.trim().startsWith('اكتب هنا'))
          : [],
        careers: Array.isArray(dept.careers)
          ? dept.careers.filter((s) => typeof s === 'string' && !s.trim().startsWith('اكتب هنا'))
          : [],
      }));
      if (!parsed.defaultSubSpecsInitializedV1) {
        const ensured = ensureDefaultSubSpecializations(cleanedDepts);
        if (ensured.changed) {
          cleanedDepts = ensured.departments;
        }
      }
      if (JSON.stringify(cleanedDepts) !== JSON.stringify(parsed.departments)) {
        parsed.departments = cleanedDepts;
        changed = true;
      }
    }
    if (!parsed.servicesRenamedV1) {
      if (!parsed.sectionsTitle || parsed.sectionsTitle === 'الأقسام والمصادر') {
        parsed.sectionsTitle = 'خدماتنا';
      }
      if (parsed.menuCategoriesTitle === 'الأقسام والمصادر') {
        parsed.menuCategoriesTitle = 'خدماتنا';
      }
      if (Array.isArray(parsed.menuTopics)) {
        parsed.menuTopics = parsed.menuTopics.map((t) =>
          t.id === 'topic-sections' && t.label === 'الأقسام والمصادر'
            ? { ...t, label: 'خدماتنا' }
            : t
        );
      }
      if (
        !parsed.sectionsSubtitle ||
        parsed.sectionsSubtitle === 'اختر القسم الذي تحتاجه للوصول إلى الخطط والأدلة والملفات الأكاديمية المعتمدة.'
      ) {
        parsed.sectionsSubtitle = initialConfig.sectionsSubtitle;
      }
      parsed.servicesRenamedV1 = true;
      changed = true;
    }
    if (!parsed.homeSubtitlesClearedV2) {
      parsed.deptCompassSubtitle = '';
      parsed.calculatorsSectionSubtitle = '';
      parsed.sectionsSubtitle = '';
      parsed.socialSectionSubtitle = '';
      if (!parsed.calculatorsSectionTitle || parsed.calculatorsSectionTitle === 'الحاسبات الأكاديمية') {
        parsed.calculatorsSectionTitle = 'الحاسبات';
      }
      if (parsed.menuCalculatorsTitle === 'الحاسبات الأكاديمية') {
        parsed.menuCalculatorsTitle = 'الحاسبات';
      }
      if (Array.isArray(parsed.menuTopics)) {
        parsed.menuTopics = parsed.menuTopics.map((t) =>
          t.id === 'topic-calcs' && t.label === 'الحاسبات الأكاديمية'
            ? { ...t, label: 'الحاسبات' }
            : t
        );
      }
      if (Array.isArray(parsed.footerBrowseLinks)) {
        parsed.footerBrowseLinks = parsed.footerBrowseLinks.map((lnk) =>
          lnk.label === 'الحاسبات الأكاديمية'
            ? { ...lnk, label: 'الحاسبات' }
            : lnk
        );
      }
      parsed.homeSubtitlesClearedV2 = true;
      changed = true;
    }
    if (changed) {
      trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(parsed));
    }
    return {
      ...initialConfig,
      ...parsed,
      customCategoryIcons: Array.isArray(parsed.customCategoryIcons)
        ? parsed.customCategoryIcons
        : [],
      departments:
        Array.isArray(parsed.departments) && parsed.departments.length > 0
          ? parsed.departments
          : initialConfig.departments,
      heroStats:
        Array.isArray(parsed.heroStats) && parsed.heroStats.length > 0
          ? parsed.heroStats
          : initialConfig.heroStats,
      academicEvents: Array.isArray(parsed.academicEvents)
        ? parsed.academicEvents
        : initialConfig.academicEvents,
      menuTopics: Array.isArray(parsed.menuTopics)
        ? parsed.menuTopics
        : initialConfig.menuTopics,
      menuCustomItems: Array.isArray(parsed.menuCustomItems)
        ? parsed.menuCustomItems
        : initialConfig.menuCustomItems,
    };
  },

  saveConfig(config: SiteConfig, username = 'master', isDraftOnly = false): boolean {
    const cleanConfig = stripDangerousKeys({
      ...config,
      calendarCategoryInitialized: true,
      defaultSubSpecsInitializedV1: true,
      servicesRenamedV1: true,
      homeSubtitlesClearedV2: true,
    });
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.config = cleanConfig;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة إعدادات بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الإعدادات', 'تم حفظ تعديل النصوص أو الهيكلة في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return true;
    }
    db.createSnapshot(`تحديث الإعدادات بواسطة ${username}`);
    const saved = trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(cleanConfig));
    if (!saved) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.config = cleanConfig;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث إعدادات الموقع', 'تم تعديل إعدادات أو نصوص أو ألوان الموقع وتطبيقها مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    return true;
  },

  getCategories(): Category[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
      localStorage.setItem(STORAGE_KEYS.CALENDAR_CAT_SEEDED, 'true');
      return initialCategories;
    }
    let parsed = safeJsonParse<Category[]>(data, initialCategories);
    let catsChanged = false;
    parsed = parsed.map((c) => {
      if (c.id === 'specializations' && c.name === 'التخصصات الهندسية') {
        catsChanged = true;
        return { ...c, name: 'الأقسام الهندسية' };
      }
      return c;
    });
    const hasCalendarCat = parsed.some(
      (c) => c.id === 'university-calendar' || c.name === 'التقويم الجامعي' || c.showAcademicCalendar
    );
    if (!hasCalendarCat && !localStorage.getItem(STORAGE_KEYS.CALENDAR_CAT_SEEDED)) {
      const calendarCat = initialCategories.find((c) => c.id === 'university-calendar');
      if (calendarCat) {
        const merged = [parsed[0], calendarCat, ...parsed.slice(1)]
          .filter(Boolean)
          .map((c, idx) => ({ ...c, order: idx + 1 }));
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(merged));
        localStorage.setItem(STORAGE_KEYS.CALENDAR_CAT_SEEDED, 'true');
        return merged;
      }
    }
    if (catsChanged) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(parsed));
    }
    return parsed;
  },

  saveCategories(categories: Category[], username = 'master', isDraftOnly = false): boolean {
    const cleanCats = stripDangerousKeys(categories);
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.categories = cleanCats;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة الأقسام بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الأقسام', 'تم تعديل الأقسام في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return true;
    }
    db.createSnapshot(`تحديث التصنيفات بواسطة ${username}`);
    const saved = trySetLocalStorage(STORAGE_KEYS.CATEGORIES, JSON.stringify(cleanCats));
    if (!saved) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.categories = cleanCats;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث الأقسام والخطط', 'تم تحديث الأقسام والخطط الدراسية على الموقع مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    return true;
  },

  getResources(): Resource[] {
    const data = localStorage.getItem(STORAGE_KEYS.RESOURCES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(initialResources));
      return initialResources;
    }
    return safeJsonParse<Resource[]>(data, initialResources);
  },

  saveResources(resources: Resource[], username = 'master', isDraftOnly = false): boolean {
    const cleanRes = stripDangerousKeys(resources);
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.resources = cleanRes;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة المحتويات بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة المحتويات', 'تم تعديل محتويات الأقسام في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return true;
    }
    db.createSnapshot(`تحديث الموارد بواسطة ${username}`);
    const saved = trySetLocalStorage(STORAGE_KEYS.RESOURCES, JSON.stringify(cleanRes));
    if (!saved) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.resources = cleanRes;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث محتويات الأقسام', 'تم تحديث الروابط والملفات داخل الأقسام مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    return true;
  },

  getSocialLinks(): SocialLink[] {
    const data = localStorage.getItem(STORAGE_KEYS.SOCIAL);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(initialSocialLinks));
      return initialSocialLinks;
    }
    return safeJsonParse<SocialLink[]>(data, initialSocialLinks);
  },

  saveSocialLinks(links: SocialLink[], username = 'master', isDraftOnly = false): boolean {
    const cleanLinks = stripDangerousKeys(links);
    if (isDraftOnly) {
      const draft = db.getDraft();
      draft.socialLinks = cleanLinks;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      db.setDraftPending(true);
      db.createSnapshotFromData(`مسودة الروابط بواسطة ${username}`, draft, false);
      db.logAction(username, 'تعديل مسودة الروابط', 'تم تعديل روابط الصفحات والجروبات في المسودة بانتظار التعميم');
      void pushDraftToCloud(true, draft, username);
      return true;
    }
    db.createSnapshot(`تحديث روابط التواصل بواسطة ${username}`);
    const saved = trySetLocalStorage(STORAGE_KEYS.SOCIAL, JSON.stringify(cleanLinks));
    if (!saved) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    if (!db.isDraftPending()) {
      const draft = db.getDraft();
      draft.socialLinks = cleanLinks;
      encryptedMemCache.draft = draft;
      persistEncrypted(STORAGE_KEYS.DRAFT, draft);
      void pushDraftToCloud(false, draft, username);
    }
    db.logAction(username, 'تحديث الصفحات والجروبات', 'تم تحديث روابط الصفحات والجروبات الرسمية مباشرة');
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    return true;
  },

  getDraft(): DraftData {
    const pending = db.isDraftPending();
    if (pending) {
      const draftObj =
        encryptedMemCache.draft || readSyncFallback<DraftData | null>(STORAGE_KEYS.DRAFT, null);
      if (draftObj) {
        if (
          draftObj.config &&
          !draftObj.config.defaultSubSpecsInitializedV1 &&
          Array.isArray(draftObj.config.departments)
        ) {
          const ensured = ensureDefaultSubSpecializations(draftObj.config.departments);
          if (ensured.changed) {
            return {
              ...draftObj,
              config: { ...draftObj.config, departments: ensured.departments },
            };
          }
        }
        return draftObj;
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

  publishDraft(username = 'superadmin'): boolean {
    const draft = db.getDraft();
    const ok1 = trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(draft.config));
    const ok2 = trySetLocalStorage(STORAGE_KEYS.CATEGORIES, JSON.stringify(draft.categories));
    const ok3 = trySetLocalStorage(STORAGE_KEYS.RESOURCES, JSON.stringify(draft.resources));
    const ok4 = trySetLocalStorage(STORAGE_KEYS.SOCIAL, JSON.stringify(draft.socialLinks));
    if (!ok1 || !ok2 || !ok3 || !ok4) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    db.createSnapshot(`نسخة معتمدة بعد التعميم بواسطة ${username}`, true);
    db.setDraftPending(false);
    db.logAction(username, 'تعميم التعديلات على الموقع', 'تم رفع وتعميم كافة تعديلات المسودة على الموقع الرسمي للطلاب');
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    void pushDraftToCloud(false, draft, username);
    return true;
  },

  discardDraft(username = 'superadmin'): void {
    encryptedMemCache.draft = null;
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
    if (encryptedMemCache.users) return encryptedMemCache.users;
    const syncList = readSyncFallback<UserAccount[]>(STORAGE_KEYS.USERS, []);
    if (Array.isArray(syncList) && syncList.length > 0) {
      const cleaned = syncList.map((u, idx) => ({
        id: u.id || `usr-${idx + 1}`,
        username: u.username,
        passwordHash: isHashedPassword(u.passwordHash) ? u.passwordHash : '',
        role: u.role,
        fullName: u.fullName,
        ...(u.lastLogin ? { lastLogin: u.lastLogin } : {}),
      }));
      encryptedMemCache.users = cleaned;
      return cleaned;
    }
    return [];
  },

  async saveUsersAsync(users: UserAccount[], autoBackupLabel?: string): Promise<boolean> {
    await db.ensureReady();
    if (autoBackupLabel) {
      const previous = db.getUsers();
      if (previous.length > 0) {
        const clonedUsers = sanitizeUsersForCloud(
          safeJsonParse<UserAccount[]>(JSON.stringify(previous), [])
        );
        const backups = db.getUserBackups();
        const newBackup: UserAccountsBackup = {
          id: safeId(`ubkp-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          createdAt: Date.now(),
          label: safeStr(autoBackupLabel, 180, 'نسخة احتياطية لحسابات الأدمنز'),
          users: clonedUsers,
        };
        const nextBackups = [newBackup, ...backups].slice(0, 25);
        encryptedMemCache.userBackups = nextBackups;
        await persistEncryptedAsync(STORAGE_KEYS.USER_BACKUPS, nextBackups);
      }
    }
    const sanitized = sanitizeUsersForCloud(stripDangerousKeys(users));
    const saved = await persistEncryptedAsync(STORAGE_KEYS.USERS, sanitized);
    if (!saved) {
      return false;
    }
    encryptedMemCache.users = sanitized;

    const hasConfiguredMaster = hasValidMasterAccount(sanitized);
    if (hasConfiguredMaster) {
      try {
        localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
      } catch {
        // ignore
      }
    }
    const ts = nextMonotonicTimestamp(lastCloudAccountsUpdatedAt, getLocalAccountsUpdatedAt());
    setLocalAccountsUpdatedAt(ts);
    notifyLiveUpdate();
    await pushAccountsToCloud(sanitized, hasConfiguredMaster || db.isMasterConfigured(), ts);
    return true;
  },

  saveUsers(users: UserAccount[], autoBackupLabel?: string): void {
    void db.saveUsersAsync(users, autoBackupLabel);
  },

  getUserBackups(): UserAccountsBackup[] {
    if (encryptedMemCache.userBackups) return encryptedMemCache.userBackups;
    const syncBackups = readSyncFallback<UserAccountsBackup[]>(STORAGE_KEYS.USER_BACKUPS, []);
    encryptedMemCache.userBackups = Array.isArray(syncBackups) ? syncBackups : [];
    return encryptedMemCache.userBackups;
  },

  createUserBackup(label: string, snapshotUsers?: UserAccount[]): UserAccountsBackup {
    const backups = db.getUserBackups();
    const sourceUsers = snapshotUsers ?? db.getUsers();
    const clonedUsers = sanitizeUsersForCloud(
      safeJsonParse<UserAccount[]>(JSON.stringify(sourceUsers), [])
    );
    const newBackup: UserAccountsBackup = {
      id: safeId(`ubkp-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt: Date.now(),
      label: safeStr(label, 180, 'نسخة احتياطية لحسابات الأدمنز'),
      users: clonedUsers,
    };
    const next = [newBackup, ...backups].slice(0, 25);
    encryptedMemCache.userBackups = next;
    persistEncrypted(STORAGE_KEYS.USER_BACKUPS, next);
    return newBackup;
  },

  restoreUserBackup(id: string, actorUsername = 'master'): boolean {
    const backups = db.getUserBackups();
    const target = backups.find((b) => b.id === id);
    if (!target || !Array.isArray(target.users) || target.users.length === 0) {
      return false;
    }
    const restoredUsers = safeJsonParse<UserAccount[]>(JSON.stringify(target.users), []);
    db.saveUsers(restoredUsers, `نسخة تلقائية قبل استعادة (${target.label})`);
    db.logAction(actorUsername, 'استعادة نسخة حسابات الأدمنز', `تمت استعادة نسخة الحسابات: ${target.label}`);
    return true;
  },

  async importUserAccounts(
    rawList: unknown,
    actorUsername = 'master'
  ): Promise<{ ok: boolean; message: string }> {
    const cleanInput = stripDangerousKeys(rawList);
    if (!Array.isArray(cleanInput) || cleanInput.length === 0) {
      return { ok: false, message: 'ملف النسخة الاحتياطية لا يحتوي على حسابات صالحة' };
    }
    const validRoles = new Set(['admin', 'super_admin', 'master_owner']);
    const sanitized: UserAccount[] = [];
    for (let i = 0; i < Math.min(cleanInput.length, 50); i++) {
      const item = cleanInput[i] as Partial<UserAccount> | null;
      if (!item || typeof item !== 'object') continue;
      const uname = typeof item.username === 'string' ? safeStr(item.username, 100, '') : '';
      const rawHash = typeof item.passwordHash === 'string' ? item.passwordHash : '';
      const role =
        typeof item.role === 'string' && validRoles.has(item.role)
          ? (item.role as UserAccount['role'])
          : null;
      if (!uname || !rawHash || !role) continue;
      const passwordHash = isHashedPassword(rawHash) ? rawHash : await hashPassword(rawHash);
      const importedItem: UserAccount = {
        id: typeof item.id === 'string' && item.id.trim() ? safeId(item.id) : `usr-${Date.now()}-${i}`,
        username: uname,
        passwordHash,
        role,
        fullName:
          typeof item.fullName === 'string' && item.fullName.trim()
            ? safeStr(item.fullName, 120, uname)
            : uname,
      };
      if (typeof item.lastLogin === 'string' && item.lastLogin.trim() !== '') {
        importedItem.lastLogin = safeStr(item.lastLogin, 64, '');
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
    encryptedMemCache.userBackups = backups;
    persistEncrypted(STORAGE_KEYS.USER_BACKUPS, backups);
  },

  exportUserAccountsJSON(): string {
    const safeUsers = sanitizeUsersForCloud(db.getUsers());
    return JSON.stringify(
      {
        type: 'eng_committee_admin_accounts_backup_hashed',
        exportedAt: new Date().toISOString(),
        users: safeUsers,
      },
      null,
      2
    );
  },

  isMasterConfigured(): boolean {
    const users = db.getUsers();
    if (hasValidMasterAccount(users)) {
      return true;
    }
    if (localStorage.getItem(STORAGE_KEYS.MASTER_CONFIGURED) !== 'true') {
      return false;
    }
    const backups = encryptedMemCache.userBackups ?? [];
    return backups.some((b) => Array.isArray(b.users) && hasValidMasterAccount(cleanUserAccounts(b.users)));
  },

  async setupMasterAccount(username: string, password: string): Promise<boolean> {
    await db.ensureReady();
    // Always fetch latest cloud accounts first so a new phone/browser never overwrites an existing owner
    await db.fetchLatestUsersFromCloud();
    // Hard lock: prevent overwriting an already configured owner account
    if (db.isMasterConfigured()) {
      return false;
    }
    const users = db.getUsers();
    const existingIndex = users.findIndex((u) => u.role === 'master_owner');
    const hashed = await hashPassword(password);
    const masterObj: UserAccount = {
      id: 'usr-master-confirmed-v4',
      username: safeStr(username, 100, 'owner'),
      passwordHash: hashed,
      role: 'master_owner',
      fullName: 'المسؤول الرئيسي',
      lastLogin: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };
    const nextUsers = [...users];
    if (existingIndex >= 0) {
      nextUsers[existingIndex] = masterObj;
    } else {
      nextUsers.push(masterObj);
    }

    const saved = await persistEncryptedAsync(STORAGE_KEYS.USERS, nextUsers);
    if (!saved) {
      // Fail honestly without marking master as configured
      return false;
    }

    encryptedMemCache.users = nextUsers;
    try {
      localStorage.setItem(STORAGE_KEYS.MASTER_CONFIGURED, 'true');
    } catch {
      return false;
    }

    const ts = nextMonotonicTimestamp(lastCloudAccountsUpdatedAt, getLocalAccountsUpdatedAt());
    setLocalAccountsUpdatedAt(ts);
    setAdminSessionActive();

    const backupObj: UserAccountsBackup = {
      id: safeId(`ubkp-${Date.now()}-${Math.floor(Math.random() * 1000)}`),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt: Date.now(),
      label: 'إنشاء واعتماد الأدمن الرئيسي',
      users: sanitizeUsersForCloud(nextUsers),
    };
    const nextBackups = [backupObj, ...db.getUserBackups()].slice(0, 25);
    encryptedMemCache.userBackups = nextBackups;
    await persistEncryptedAsync(STORAGE_KEYS.USER_BACKUPS, nextBackups);

    db.logAction(username, 'اعتماد بيانات الدخول', 'تم إنشاء واعتماد بيانات الدخول بنجاح');
    notifyLiveUpdate();
    await pushAccountsToCloud(nextUsers, true, ts);
    return true;
  },

  getSnapshots(): DatabaseSnapshot[] {
    const list =
      encryptedMemCache.snapshots ?? readSyncFallback<DatabaseSnapshot[]>(STORAGE_KEYS.SNAPSHOTS, []);
    if (!Array.isArray(list) || list.length === 0) return [];
    const now = Date.now();
    const twentyFourHours = 24 * 60 * 60 * 1000;
    const filtered = list.filter((snap) => {
      if (snap.isPermanent) return true;
      const age = now - (snap.createdAt || 0);
      return age <= twentyFourHours;
    });
    if (filtered.length !== list.length) {
      encryptedMemCache.snapshots = filtered;
      persistEncrypted(STORAGE_KEYS.SNAPSHOTS, filtered);
    }
    return filtered;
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
      data: stripDangerousKeys(payload),
    };
    const next = [newSnap, ...snapshots].slice(0, 30);
    encryptedMemCache.snapshots = next;
    persistEncrypted(STORAGE_KEYS.SNAPSHOTS, next);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      void setDoc(doc(firestoreDb, 'portal_snapshots', id), newSnap).catch((error) => {
        handleFirestoreError(error, OperationType.CREATE, `portal_snapshots/${id}`);
      });
    }
  },

  togglePermanentSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const target = snapshots.find((s) => s.id === id);
    if (!target) return;
    const nextVal = !target.isPermanent;
    const updated = snapshots.map((s) => (s.id === id ? { ...s, isPermanent: nextVal } : s));
    encryptedMemCache.snapshots = updated;
    persistEncrypted(STORAGE_KEYS.SNAPSHOTS, updated);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      void updateDoc(doc(firestoreDb, 'portal_snapshots', id), { isPermanent: nextVal }).catch((error) => {
        handleFirestoreError(error, OperationType.UPDATE, `portal_snapshots/${id}`);
      });
    }
  },

  deleteSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const updated = snapshots.filter((s) => s.id !== id);
    encryptedMemCache.snapshots = updated;
    persistEncrypted(STORAGE_KEYS.SNAPSHOTS, updated);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      void deleteDoc(doc(firestoreDb, 'portal_snapshots', id)).catch((error) => {
        handleFirestoreError(error, OperationType.DELETE, `portal_snapshots/${id}`);
      });
    }
  },

  restoreSnapshot(id: string, username = 'superadmin'): boolean {
    const snapshots = db.getSnapshots();
    const snap = snapshots.find((s) => s.id === id);
    if (!snap) return false;
    const cleanData = stripDangerousKeys(snap.data);
    const ok1 = trySetLocalStorage(STORAGE_KEYS.CONFIG, JSON.stringify(cleanData.config));
    const ok2 = trySetLocalStorage(STORAGE_KEYS.CATEGORIES, JSON.stringify(cleanData.categories));
    const ok3 = trySetLocalStorage(STORAGE_KEYS.RESOURCES, JSON.stringify(cleanData.resources));
    const ok4 = trySetLocalStorage(STORAGE_KEYS.SOCIAL, JSON.stringify(cleanData.socialLinks));
    if (!ok1 || !ok2 || !ok3 || !ok4) {
      return false;
    }
    const ts = nextMonotonicTimestamp(lastCloudLiveUpdatedAt, getLocalUpdatedAt());
    setLocalUpdatedAt(ts);
    encryptedMemCache.draft = cleanData;
    persistEncrypted(STORAGE_KEYS.DRAFT, cleanData);
    db.setDraftPending(false);
    db.logAction(username, 'استعادة نسخة سابقة', `تمت استعادة النسخة: ${snap.label}`);
    notifyLiveUpdate();
    void pushLiveToCloud(username, ts);
    void pushDraftToCloud(false, cleanData, username);
    return true;
  },

  getAuditLogs(): AuditLog[] {
    if (encryptedMemCache.logs) return encryptedMemCache.logs;
    const syncLogs = readSyncFallback<AuditLog[]>(STORAGE_KEYS.LOGS, initialAuditLogs);
    encryptedMemCache.logs = Array.isArray(syncLogs) ? syncLogs : initialAuditLogs;
    return encryptedMemCache.logs;
  },

  logAction(username: string, action: string, details: string): void {
    const logs = [...db.getAuditLogs()];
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
    encryptedMemCache.logs = logs;
    persistEncrypted(STORAGE_KEYS.LOGS, logs);

    if (auth.currentUser && auth.currentUser.emailVerified) {
      void setDoc(doc(firestoreDb, 'portal_logs', id), newLog).catch(() => {
        // non-blocking
      });
    }
  },

  getAnalytics(): AnalyticsData {
    if (!localStorage.getItem('eng_comm_analytics_v4_cleaned')) {
      encryptedMemCache.analytics = {
        ...initialAnalytics,
        deviceStats: { ...initialAnalytics.deviceStats },
        loginAttempts: { ...initialAnalytics.loginAttempts },
        calculatorUsage: { gpa: 0, loans: 0 },
        socialClicks: [],
        popularItems: [],
        categoryVisits: [],
        departmentVisits: [],
        specializationVisits: [],
      };
      persistEncrypted(STORAGE_KEYS.ANALYTICS, encryptedMemCache.analytics);
      localStorage.setItem('eng_comm_analytics_v4_cleaned', 'true');
    }

    const logs = db.getAuditLogs();
    if (encryptedMemCache.analytics) {
      return {
        ...initialAnalytics,
        ...encryptedMemCache.analytics,
        calculatorUsage: encryptedMemCache.analytics.calculatorUsage || { gpa: 0, loans: 0 },
        socialClicks: encryptedMemCache.analytics.socialClicks || [],
        departmentVisits: encryptedMemCache.analytics.departmentVisits || [],
        specializationVisits: encryptedMemCache.analytics.specializationVisits || [],
        recentLogs: logs,
      };
    }

    const parsed = readSyncFallback<AnalyticsData | null>(STORAGE_KEYS.ANALYTICS, null);
    if (!parsed) {
      const init: AnalyticsData = {
        ...initialAnalytics,
        departmentVisits: [],
        specializationVisits: [],
        recentLogs: logs,
      };
      encryptedMemCache.analytics = init;
      return init;
    }
    encryptedMemCache.analytics = parsed;
    return {
      ...initialAnalytics,
      ...parsed,
      calculatorUsage: parsed.calculatorUsage || { gpa: 0, loans: 0 },
      socialClicks: parsed.socialClicks || [],
      departmentVisits: parsed.departmentVisits || [],
      specializationVisits: parsed.specializationVisits || [],
      recentLogs: logs,
    };
  },

  async fetchLatestAnalyticsFromCloud(): Promise<AnalyticsData> {
    try {
      const snap = await withTimeout(
        getDoc(doc(firestoreDb, 'portal_state', 'analytics')),
        CLOUD_TIMEOUT_MS
      );
      if (snap.exists()) {
        const merged = parseCloudAnalyticsDoc(snap.data() as Record<string, unknown>);
        encryptedMemCache.analytics = merged;
        persistEncrypted(STORAGE_KEYS.ANALYTICS, merged);
        notifyLiveUpdate();
        return merged;
      }
    } catch {
      // offline or permission issue
    }
    return db.getAnalytics();
  },

  resetAnalytics(): void {
    const clean: AnalyticsData = {
      ...initialAnalytics,
      deviceStats: { mobile: 0, desktop: 0, tablet: 0 },
      loginAttempts: { success: 0, failed: 0 },
      calculatorUsage: { gpa: 0, loans: 0 },
      socialClicks: [],
      popularItems: [],
      categoryVisits: [],
      departmentVisits: [],
      specializationVisits: [],
      recentLogs: db.getAuditLogs(),
    };
    encryptedMemCache.analytics = clean;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, clean);
    void pushAnalyticsToCloud(clean);
  },

  incrementVisit(): void {
    const ua = navigator.userAgent;
    const devKey: 'mobile' | 'tablet' | 'desktop' = /mobile/i.test(ua)
      ? 'mobile'
      : /tablet|ipad/i.test(ua)
      ? 'tablet'
      : 'desktop';

    const local = db.getAnalytics();
    local.totalVisits += 1;
    local.deviceStats[devKey] += 1;
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => ({
      ...curr,
      totalVisits: curr.totalVisits + 1,
      deviceStats: {
        ...curr.deviceStats,
        [devKey]: (curr.deviceStats[devKey] || 0) + 1,
      },
    }));
  },

  trackLoginAttempt(success: boolean): void {
    const key = success ? 'success' : 'failed';
    const local = db.getAnalytics();
    local.loginAttempts[key] += 1;
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => ({
      ...curr,
      loginAttempts: {
        ...curr.loginAttempts,
        [key]: (curr.loginAttempts[key] || 0) + 1,
      },
    }));
  },

  trackCalculatorUsage(type: 'gpa' | 'loans'): void {
    const local = db.getAnalytics();
    if (!local.calculatorUsage) local.calculatorUsage = { gpa: 0, loans: 0 };
    local.calculatorUsage[type] += 1;
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const calc = curr.calculatorUsage || { gpa: 0, loans: 0 };
      return {
        ...curr,
        calculatorUsage: {
          ...calc,
          [type]: (calc[type] || 0) + 1,
        },
      };
    });
  },

  incrementPrint(): void {
    const local = db.getAnalytics();
    local.printsCount = (local.printsCount || 0) + 1;
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => ({
      ...curr,
      printsCount: (curr.printsCount || 0) + 1,
    }));
  },

  trackSocialClick(id: string, title: string): void {
    const cleanId = safeStr(id, 80, 'link');
    const cleanTitle = safeStr(title, 120, cleanId);
    const local = db.getAnalytics();
    if (!local.socialClicks) local.socialClicks = [];
    const existing = local.socialClicks.find((s) => s.id === cleanId);
    if (existing) {
      existing.count += 1;
      existing.title = cleanTitle;
    } else {
      local.socialClicks.push({ id: cleanId, title: cleanTitle, count: 1 });
    }
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const list = [...(curr.socialClicks || [])];
      const idx = list.findIndex((s) => s.id === cleanId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], title: cleanTitle, count: (list[idx].count || 0) + 1 };
      } else {
        list.push({ id: cleanId, title: cleanTitle, count: 1 });
      }
      return { ...curr, socialClicks: list.slice(0, 100) };
    });
  },

  trackDownload(itemId: string, title: string): void {
    const cleanId = safeStr(itemId, 100, 'item');
    const cleanTitle = safeStr(title, 140, cleanId);
    const local = db.getAnalytics();
    local.downloadsCount += 1;
    const item = local.popularItems.find((p) => p.itemId === cleanId);
    if (item) {
      item.count += 1;
    } else {
      local.popularItems.push({ itemId: cleanId, title: cleanTitle, count: 1 });
    }
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const list = [...(curr.popularItems || [])];
      const idx = list.findIndex((p) => p.itemId === cleanId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], title: cleanTitle, count: (list[idx].count || 0) + 1 };
      } else {
        list.push({ itemId: cleanId, title: cleanTitle, count: 1 });
      }
      return {
        ...curr,
        downloadsCount: (curr.downloadsCount || 0) + 1,
        popularItems: list.slice(0, 300),
      };
    });
  },

  trackCategoryVisit(categoryId: string): void {
    const cleanId = safeStr(categoryId, 80, 'cat');
    const local = db.getAnalytics();
    const cat = local.categoryVisits.find((c) => c.categoryId === cleanId);
    if (cat) {
      cat.count += 1;
    } else {
      local.categoryVisits.push({ categoryId: cleanId, count: 1 });
    }
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const list = [...(curr.categoryVisits || [])];
      const idx = list.findIndex((c) => c.categoryId === cleanId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], count: (list[idx].count || 0) + 1 };
      } else {
        list.push({ categoryId: cleanId, count: 1 });
      }
      return { ...curr, categoryVisits: list.slice(0, 100) };
    });
  },

  trackDepartmentVisit(deptId: string, name: string): void {
    const cleanId = safeStr(deptId, 80, 'dept');
    const cleanName = safeStr(name, 120, cleanId);
    const local = db.getAnalytics();
    if (!local.departmentVisits) local.departmentVisits = [];
    const existing = local.departmentVisits.find((d) => d.deptId === cleanId);
    if (existing) {
      existing.count += 1;
      existing.name = cleanName;
    } else {
      local.departmentVisits.push({ deptId: cleanId, name: cleanName, count: 1 });
    }
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const list = [...(curr.departmentVisits || [])];
      const idx = list.findIndex((d) => d.deptId === cleanId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], name: cleanName, count: (list[idx].count || 0) + 1 };
      } else {
        list.push({ deptId: cleanId, name: cleanName, count: 1 });
      }
      return { ...curr, departmentVisits: list.slice(0, 50) };
    });
  },

  trackSpecializationVisit(subId: string, deptId: string, name: string): void {
    const cleanSubId = safeStr(subId, 100, 'sub');
    const cleanDeptId = safeStr(deptId, 80, 'dept');
    const cleanName = safeStr(name, 140, cleanSubId);
    const local = db.getAnalytics();
    if (!local.specializationVisits) local.specializationVisits = [];
    const existing = local.specializationVisits.find((s) => s.subId === cleanSubId);
    if (existing) {
      existing.count += 1;
      existing.name = cleanName;
      existing.deptId = cleanDeptId;
    } else {
      local.specializationVisits.push({ subId: cleanSubId, deptId: cleanDeptId, name: cleanName, count: 1 });
    }
    encryptedMemCache.analytics = local;
    persistEncrypted(STORAGE_KEYS.ANALYTICS, local);

    void mutateCloudAnalytics((curr) => {
      const list = [...(curr.specializationVisits || [])];
      const idx = list.findIndex((s) => s.subId === cleanSubId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], deptId: cleanDeptId, name: cleanName, count: (list[idx].count || 0) + 1 };
      } else {
        list.push({ subId: cleanSubId, deptId: cleanDeptId, name: cleanName, count: 1 });
      }
      return { ...curr, specializationVisits: list.slice(0, 200) };
    });
  },

  getFavourites(): string[] {
    const data = localStorage.getItem(STORAGE_KEYS.FAVOURITES);
    if (!data) return [];
    const parsed = safeJsonParse<string[]>(data, []);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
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
    const sanitizedAccountsMeta = db.getUsers().map((u) => ({
      id: u.id,
      username: u.username,
      role: u.role,
      fullName: u.fullName,
      lastLogin: u.lastLogin,
    }));
    const backup = {
      config: db.getConfig(),
      categories: db.getCategories(),
      resources: db.getResources(),
      socialLinks: db.getSocialLinks(),
      accountsSummary: sanitizedAccountsMeta,
      analytics: db.getAnalytics(),
      snapshots: db.getSnapshots(),
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(backup, null, 2);
  },
};
