import { Category, Resource, SiteConfig, SocialLink, UserAccount, AuditLog, AnalyticsData } from '../types';
import { initialCategories, initialResources, initialConfig, initialSocialLinks, initialUsers, initialAuditLogs, initialAnalytics } from '../data/initialData';

const STORAGE_KEYS = {
  CONFIG: 'eng_comm_config_v1',
  CATEGORIES: 'eng_comm_categories_v1',
  RESOURCES: 'eng_comm_resources_v1',
  SOCIAL: 'eng_comm_social_v1',
  USERS: 'eng_comm_users_v1',
  LOGS: 'eng_comm_logs_v1',
  ANALYTICS: 'eng_comm_analytics_v1',
  FAVOURITES: 'eng_comm_favs_v1',
  SNAPSHOTS: 'eng_comm_snapshots_v1'
};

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

export const db = {
  getConfig(): SiteConfig {
    const data = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(initialConfig));
      return initialConfig;
    }
    try {
      const parsed: SiteConfig = JSON.parse(data);
      if (parsed.announcementText && parsed.announcementText.includes('أهلًا بكم زوارنا')) {
        parsed.announcementText = 'تنويه: هذا موقع طلابي غير رسمي يمثل البوابة الرقمية للجنة كلية الهندسة';
        localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      return initialConfig;
    }
  },

  saveConfig(config: SiteConfig, username = 'superadmin'): void {
    db.createSnapshot(`تحديث الإعدادات بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    db.logAction(username, 'تحديث إعدادات الموقع', 'تم تعديل عنوان أو وصف الموقع العام');
  },

  getCategories(): Category[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
      return initialCategories;
    }
    try { return JSON.parse(data); } catch { return initialCategories; }
  },

  saveCategories(categories: Category[], username = 'superadmin'): void {
    db.createSnapshot(`تحديث التصنيفات بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  },

  getResources(): Resource[] {
    const data = localStorage.getItem(STORAGE_KEYS.RESOURCES);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(initialResources));
      return initialResources;
    }
    try { return JSON.parse(data); } catch { return initialResources; }
  },

  saveResources(resources: Resource[], username = 'superadmin'): void {
    db.createSnapshot(`تحديث الموارد بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(resources));
  },

  getSocialLinks(): SocialLink[] {
    const data = localStorage.getItem(STORAGE_KEYS.SOCIAL);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(initialSocialLinks));
      return initialSocialLinks;
    }
    try { return JSON.parse(data); } catch { return initialSocialLinks; }
  },

  saveSocialLinks(links: SocialLink[], username = 'superadmin'): void {
    db.createSnapshot(`تحديث روابط التواصل بواسطة ${username}`);
    localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(links));
  },

  getUsers(): UserAccount[] {
    const data = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!data) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
      return initialUsers;
    }
    try { return JSON.parse(data); } catch { return initialUsers; }
  },

  saveUsers(users: UserAccount[]): void {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },

  getSnapshots(): DatabaseSnapshot[] {
    const data = localStorage.getItem(STORAGE_KEYS.SNAPSHOTS);
    if (!data) return [];
    try {
      const list: DatabaseSnapshot[] = JSON.parse(data);
      const now = Date.now();
      const twentyFourHours = 24 * 60 * 60 * 1000;
      // Keep permanent snapshots indefinitely, and keep non-permanent snapshots for 24 hours
      const filtered = list.filter(snap => {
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
    const snapshots = db.getSnapshots();
    const newSnap: DatabaseSnapshot = {
      id: 'snap-' + Date.now(),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      createdAt: Date.now(),
      label,
      isPermanent,
      data: {
        config: db.getConfig(),
        categories: db.getCategories(),
        resources: db.getResources(),
        socialLinks: db.getSocialLinks()
      }
    };
    snapshots.unshift(newSnap);
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(snapshots));
  },

  togglePermanentSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const updated = snapshots.map(s => s.id === id ? { ...s, isPermanent: !s.isPermanent } : s);
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(updated));
  },

  deleteSnapshot(id: string): void {
    const snapshots = db.getSnapshots();
    const updated = snapshots.filter(s => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(updated));
  },

  restoreSnapshot(id: string, username = 'superadmin'): boolean {
    const snapshots = db.getSnapshots();
    const snap = snapshots.find(s => s.id === id);
    if (!snap) return false;
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(snap.data.config));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(snap.data.categories));
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(snap.data.resources));
    localStorage.setItem(STORAGE_KEYS.SOCIAL, JSON.stringify(snap.data.socialLinks));
    db.logAction(username, 'استعادة نسخة سابقة', `تمت استعادة النسخة: ${snap.label}`);
    return true;
  },

  isDraftPending(): boolean {
    return localStorage.getItem('eng_comm_draft_pending_v1') === 'true';
  },

  setDraftPending(val: boolean): void {
    localStorage.setItem('eng_comm_draft_pending_v1', val ? 'true' : 'false');
  },

  publishDraft(username = 'superadmin'): void {
    db.createSnapshot(`نسخة معتمدة بعد تعميم التعديلات بواسطة ${username}`, true);
    localStorage.setItem('eng_comm_draft_pending_v1', 'false');
    db.logAction(username, 'تعميم التعديلات على الموقع', 'تم رفع وتعميم كافة تعديلات المسودة على الموقع الرسمي للطلاب');
  },

  isMasterConfigured(): boolean {
    return localStorage.getItem('eng_comm_master_configured_v1') === 'true';
  },

  setupMasterAccount(username: string, password: string): void {
    const users = db.getUsers();
    const existingIndex = users.findIndex(u => u.role === 'master_owner');
    const masterObj: UserAccount = {
      username: username.trim(),
      passwordHash: password,
      plainPassword: password,
      role: 'master_owner',
      fullName: 'الأدمن المخفي (المالك الرئيسي)',
      lastLogin: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    if (existingIndex >= 0) {
      users[existingIndex] = masterObj;
    } else {
      users.push(masterObj);
    }
    db.saveUsers(users);
    localStorage.setItem('eng_comm_master_configured_v1', 'true');
    db.logAction(username, 'تهيئة حساب المالك', 'تم إنشاء أو تحديث بيانات المالك الرئيسي بنجاح');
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
    const newLog: AuditLog = {
      id: 'log-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      username: username || 'visitor',
      action,
      details
    };
    logs.unshift(newLog);
    if (logs.length > 200) logs.pop();
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  },

  getAnalytics(): AnalyticsData {
    const data = localStorage.getItem(STORAGE_KEYS.ANALYTICS);
    const logs = db.getAuditLogs();
    if (!data) {
      const init: AnalyticsData = { ...initialAnalytics, recentLogs: logs };
      localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(init));
      return init;
    }
    try {
      const parsed: AnalyticsData = JSON.parse(data);
      parsed.recentLogs = logs;
      return parsed;
    } catch {
      return { ...initialAnalytics, recentLogs: logs };
    }
  },

  incrementVisit(): void {
    const analytics = db.getAnalytics();
    analytics.totalVisits += 1;
    const ua = navigator.userAgent;
    if (/mobile/i.test(ua)) {
      analytics.deviceStats.mobile += 1;
    } else if (/tablet|ipad/i.test(ua)) {
      analytics.deviceStats.tablet += 1;
    } else {
      analytics.deviceStats.desktop += 1;
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
  },

  trackDownload(itemId: string, title: string): void {
    const analytics = db.getAnalytics();
    analytics.downloadsCount += 1;
    const item = analytics.popularItems.find(p => p.itemId === itemId);
    if (item) {
      item.count += 1;
    } else {
      analytics.popularItems.push({ itemId, title, count: 1 });
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
  },

  trackCategoryVisit(categoryId: string): void {
    const analytics = db.getAnalytics();
    let cat = analytics.categoryVisits.find(c => c.categoryId === categoryId);
    if (cat) {
      cat.count += 1;
    } else {
      analytics.categoryVisits.push({ categoryId, count: 1 });
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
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
      updated = favs.filter(id => id !== itemId);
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
      logs: db.getAuditLogs(),
      analytics: db.getAnalytics(),
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(backup, null, 2);
  }
};
