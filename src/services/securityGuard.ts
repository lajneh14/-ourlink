export interface DeviceTelemetry {
  deviceType: 'mobile' | 'tablet' | 'desktop';
  os: string;
  browser: string;
  screenResolution: string;
  timezone: string;
}

export function collectDeviceTelemetry(): DeviceTelemetry {
  const ua = navigator.userAgent || '';
  const width = window.innerWidth;
  const deviceType: 'mobile' | 'tablet' | 'desktop' =
    width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';

  let os = 'غير معروف';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'غير معروف';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua)) browser = 'Apple Safari';

  const screenResolution = `${window.screen.width}x${window.screen.height}`;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  return { deviceType, os, browser, screenResolution, timezone };
}

export async function hashVaultPasscode(passcode: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`eng_tasharak_vault_v2:${passcode}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Escalating brute-force limiter persisted in sessionStorage per portal
const LOCKOUT_STORAGE_PREFIX = 'eng_sec_lock_v2_';
const authFailures = new Map<string, { count: number; lockedUntilMs: number }>();

function loadLockEntry(scope: string): { count: number; lockedUntilMs: number } {
  const mem = authFailures.get(scope);
  if (mem) return mem;
  try {
    const raw = sessionStorage.getItem(`${LOCKOUT_STORAGE_PREFIX}${scope}`);
    if (!raw) return { count: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw) as { count?: unknown; lockedUntilMs?: unknown };
    const entry = {
      count: typeof parsed.count === 'number' && Number.isFinite(parsed.count) ? Math.max(0, Math.floor(parsed.count)) : 0,
      lockedUntilMs: typeof parsed.lockedUntilMs === 'number' && Number.isFinite(parsed.lockedUntilMs) ? parsed.lockedUntilMs : 0,
    };
    authFailures.set(scope, entry);
    return entry;
  } catch {
    return { count: 0, lockedUntilMs: 0 };
  }
}

function saveLockEntry(scope: string, entry: { count: number; lockedUntilMs: number }): void {
  authFailures.set(scope, entry);
  try {
    sessionStorage.setItem(`${LOCKOUT_STORAGE_PREFIX}${scope}`, JSON.stringify(entry));
  } catch {
    // ignore storage errors
  }
}

export function getAuthLockoutRemainingSeconds(scope: string): number {
  const entry = loadLockEntry(scope);
  const remaining = entry.lockedUntilMs - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

export function recordFailedAuthAttempt(scope: string): number {
  const prev = loadLockEntry(scope);
  const nextCount = prev.count + 1;
  let lockMs = 0;
  if (nextCount >= 15) lockMs = 600_000;
  else if (nextCount >= 12) lockMs = 300_000;
  else if (nextCount >= 8) lockMs = 120_000;
  else if (nextCount >= 5) lockMs = 30_000;
  saveLockEntry(scope, {
    count: nextCount,
    lockedUntilMs: lockMs > 0 ? Date.now() + lockMs : prev.lockedUntilMs,
  });
  return lockMs > 0 ? Math.ceil(lockMs / 1000) : 0;
}

export function resetAuthAttempts(scope: string): void {
  authFailures.delete(scope);
  try {
    sessionStorage.removeItem(`${LOCKOUT_STORAGE_PREFIX}${scope}`);
  } catch {
    // ignore
  }
}

export function validateAdminPassword(username: string, password: string): string | null {
  const cleanUser = username.trim().toLowerCase();
  if (!password || password.trim().length < 8) {
    return 'كلمة المرور يجب أن لا تقل عن 8 خانات للأمان';
  }
  if (password.length > 256) {
    return 'كلمة المرور طويلة جداً';
  }
  if (cleanUser && password.trim().toLowerCase() === cleanUser) {
    return 'لا يمكن أن تكون كلمة المرور مطابقة لاسم المستخدم';
  }
  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function installRuntimeProtection(onDevToolsDetected: (detected: boolean) => void): () => void {
  const handleContextMenu = (e: MouseEvent) => {
    if (!isEditableTarget(e.target)) {
      e.preventDefault();
    }
  };

  const handleDragStart = (e: DragEvent) => {
    e.preventDefault();
  };

  const handleSelectStart = (e: Event) => {
    if (!isEditableTarget(e.target)) {
      e.preventDefault();
    }
  };

  const handleCopyCut = (e: ClipboardEvent) => {
    if (!isEditableTarget(e.target)) {
      e.preventDefault();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    if (
      key === 'F12' ||
      (ctrlOrMeta &&
        e.shiftKey &&
        (key === 'I' || key === 'J' || key === 'C' || key === 'K' || key === 'E')) ||
      (ctrlOrMeta && e.altKey && (key === 'I' || key === 'J' || key === 'C' || key === 'U')) ||
      (ctrlOrMeta && (key === 'U' || key === 'S'))
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Detect side/bottom-docked DevTools on standalone desktop windows
  const checkDevTools = () => {
    const isDesktop =
      window.screen.width >= 1024 && !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    if (!isDesktop) {
      onDevToolsDetected(false);
      return;
    }
    const widthDiff = window.outerWidth - window.innerWidth;
    const heightDiff = window.outerHeight - window.innerHeight;
    if (window.self === window.top && (widthDiff > 180 || heightDiff > 200)) {
      onDevToolsDetected(true);
    } else {
      onDevToolsDetected(false);
    }
  };

  document.addEventListener('contextmenu', handleContextMenu);
  document.addEventListener('dragstart', handleDragStart);
  document.addEventListener('selectstart', handleSelectStart);
  document.addEventListener('copy', handleCopyCut);
  document.addEventListener('cut', handleCopyCut);
  document.addEventListener('keydown', handleKeyDown, true);
  window.addEventListener('resize', checkDevTools);
  const intervalId = window.setInterval(checkDevTools, 1000);
  checkDevTools();

  return () => {
    document.removeEventListener('contextmenu', handleContextMenu);
    document.removeEventListener('dragstart', handleDragStart);
    document.removeEventListener('selectstart', handleSelectStart);
    document.removeEventListener('copy', handleCopyCut);
    document.removeEventListener('cut', handleCopyCut);
    document.removeEventListener('keydown', handleKeyDown, true);
    window.removeEventListener('resize', checkDevTools);
    window.clearInterval(intervalId);
  };
}
