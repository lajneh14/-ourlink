/**
 * أدوات التشفير الفعلي باستخدام Web Crypto API:
 * - تجزئة كلمات المرور بخوارزمية PBKDF2-SHA256 مع ملح عشوائي 16 بايت (310,000 دورة وفق معيار OWASP)
 *   مع دعم التحقق العكسي الآمن للهاشات السابقة (pbkdf2_v1$) لمنع فقدان أي حساب قائم
 * - مقارنة ثابتة الزمن (Constant-time) لمنع هجمات التوقيت
 * - تشفير البيانات المحلية بخوارزمية AES-256-GCM مع AAD (Additional Authenticated Data) مرتبط بكل مفتاح
 * - حفظ مفتاح التشفير غير قابل للاستخراج (extractable: false) داخل IndexedDB بدلاً من localStorage
 * - توليد كلمات مرور عشوائية آمنة باستخدام crypto.getRandomValues بدون انحياز
 * - حماية JSON من هجمات Prototype Pollution والتداخل العميق
 */

const LEGACY_KEY_SEED_STORAGE = 'eng_comm_vk_v1';
const KEY_DB_NAME = 'eng_comm_vault_ks_v2';
const KEY_STORE_NAME = 'keys';
const AES_KEY_RECORD_ID = 'aes_gcm_256_master';

const PBKDF2_V2_ITERATIONS = 310000;
const MAX_PASSWORD_LENGTH = 256;
const MAX_OBJECT_DEPTH = 64;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

let cachedAesKeyPromise: Promise<CryptoKey | null> | null = null;
let cachedLegacyKeyPromise: Promise<CryptoKey | null> | null = null;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function constantTimeStringEqual(a: string, b: string): boolean {
  const bytesA = textEncoder.encode(a);
  const bytesB = textEncoder.encode(b);
  const len = Math.max(bytesA.length, bytesB.length, 1);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < len; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

async function derivePbkdf2Bits(
  secret: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return new Uint8Array(bits);
}

export function isHashedPassword(value?: string): boolean {
  return (
    typeof value === 'string' &&
    (value.startsWith('pbkdf2_v2$') || value.startsWith('pbkdf2_v1$'))
  );
}

export async function hashPassword(password: string): Promise<string> {
  const bounded = password.slice(0, MAX_PASSWORD_LENGTH);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2Bits(bounded, salt, PBKDF2_V2_ITERATIONS);
  return `pbkdf2_v2$${PBKDF2_V2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash || password.length > MAX_PASSWORD_LENGTH || !isHashedPassword(storedHash)) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 4 || (parts[0] !== 'pbkdf2_v2' && parts[0] !== 'pbkdf2_v1')) {
    return false;
  }
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 1000000) {
    return false;
  }
  try {
    const salt = base64ToBytes(parts[2]);
    const expected = base64ToBytes(parts[3]);
    if (salt.length < 16 || expected.length !== 32) return false;
    const actual = await derivePbkdf2Bits(password, salt, iterations);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function needsHashUpgrade(storedHash?: string): boolean {
  return typeof storedHash === 'string' && storedHash.startsWith('pbkdf2_v1$');
}

// Dummy verification target to reduce username-enumeration timing differences
let dummyHashPromise: Promise<string> | null = null;
export async function runConstantTimingDummyCheck(password: string): Promise<void> {
  try {
    if (!dummyHashPromise) {
      dummyHashPromise = hashPassword('dummy-timing-shield-never-matches-00');
    }
    const dh = await dummyHashPromise;
    await verifyPassword(password.slice(0, MAX_PASSWORD_LENGTH), dh);
  } catch {
    // ignore
  }
}

export function generateCryptoPassword(length = 16): string {
  const safeLen = Math.max(12, Math.min(64, Math.floor(length)));
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%&*!-_=+';
  const maxValid = Math.floor(0xffffffff / charset.length) * charset.length;
  let result = '';
  const buf = new Uint32Array(1);
  while (result.length < safeLen) {
    crypto.getRandomValues(buf);
    if (buf[0] < maxValid) {
      result += charset[buf[0] % charset.length];
    }
  }
  return result;
}

const IDB_TIMEOUT_MS = 1500;

function openKeyDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(db);
      }
    };
    const timer = window.setTimeout(() => finish(null), IDB_TIMEOUT_MS);
    try {
      const req = indexedDB.open(KEY_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(KEY_STORE_NAME)) {
          idb.createObjectStore(KEY_STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const idb = req.result;
        idb.onversionchange = () => {
          try {
            idb.close();
          } catch {
            // ignore
          }
          cachedAesKeyPromise = null;
        };
        if (settled) {
          try {
            idb.close();
          } catch {
            // ignore
          }
          return;
        }
        finish(idb);
      };
      req.onerror = () => finish(null);
      req.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

function idbGetKey(idb: IDBDatabase): Promise<CryptoKey | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (key: CryptoKey | null) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(key);
      }
    };
    const timer = window.setTimeout(() => finish(null), IDB_TIMEOUT_MS);
    try {
      const tx = idb.transaction(KEY_STORE_NAME, 'readonly');
      const req = tx.objectStore(KEY_STORE_NAME).get(AES_KEY_RECORD_ID);
      req.onsuccess = () => finish(req.result instanceof CryptoKey ? req.result : null);
      req.onerror = () => finish(null);
      tx.onerror = () => finish(null);
      tx.onabort = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

function idbPutKey(idb: IDBDatabase, key: CryptoKey): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(ok);
      }
    };
    const timer = window.setTimeout(() => finish(false), IDB_TIMEOUT_MS);
    try {
      const tx = idb.transaction(KEY_STORE_NAME, 'readwrite');
      const req = tx.objectStore(KEY_STORE_NAME).put(key, AES_KEY_RECORD_ID);
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
      req.onerror = () => finish(false);
    } catch {
      finish(false);
    }
  });
}

let hasPersistentKeyCached = false;
let sessionFallbackKey: CryptoKey | null = null;
let inFlightKeyPromise: Promise<CryptoKey | null> | null = null;

export function hasPersistentEncryptionKey(): boolean {
  return hasPersistentKeyCached;
}

async function getNonExtractableAesKey(): Promise<CryptoKey | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  if (cachedAesKeyPromise) {
    const k = await cachedAesKeyPromise;
    if (k && hasPersistentKeyCached) return k;
    cachedAesKeyPromise = null;
  }

  // Deduplicate concurrent lookups/generations so parallel hydrate() calls
  // never generate multiple conflicting keys on first browser load.
  if (inFlightKeyPromise) {
    return inFlightKeyPromise;
  }

  inFlightKeyPromise = (async (): Promise<CryptoKey | null> => {
    const idb = await openKeyDatabase();
    if (idb) {
      try {
        const existing = await idbGetKey(idb);
        if (existing) {
          hasPersistentKeyCached = true;
          cachedAesKeyPromise = Promise.resolve(existing);
          return existing;
        }
        const generated = await crypto.subtle.generateKey(
          { name: 'AES-GCM', length: 256 },
          false, // non-extractable: JS cannot read raw key bytes
          ['encrypt', 'decrypt']
        );
        const saved = await idbPutKey(idb, generated);
        if (saved) {
          hasPersistentKeyCached = true;
          cachedAesKeyPromise = Promise.resolve(generated);
          return generated;
        }
      } finally {
        try {
          idb.close();
        } catch {
          // ignore
        }
      }
    }

    // Fallback when IndexedDB is unavailable: reuse single in-memory non-extractable key during this tab session
    if (!sessionFallbackKey) {
      sessionFallbackKey = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    }
    return sessionFallbackKey;
  })();

  try {
    return await inFlightKeyPromise;
  } finally {
    inFlightKeyPromise = null;
  }
}

async function getLegacyBrowserAesKey(): Promise<CryptoKey | null> {
  if (cachedLegacyKeyPromise) return cachedLegacyKeyPromise;
  cachedLegacyKeyPromise = (async () => {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    try {
      const rawB64 = localStorage.getItem(LEGACY_KEY_SEED_STORAGE) || '';
      if (!rawB64) return null;
      const decoded = base64ToBytes(rawB64);
      if (decoded.length !== 32) return null;
      return crypto.subtle.importKey(
        'raw',
        decoded as BufferSource,
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );
    } catch {
      return null;
    }
  })();
  return cachedLegacyKeyPromise;
}

export function clearLegacyKeySeed(): void {
  try {
    localStorage.removeItem(LEGACY_KEY_SEED_STORAGE);
    cachedLegacyKeyPromise = null;
  } catch {
    // ignore
  }
}

export async function encryptLocalPayload(
  plaintext: string,
  aadContext = 'default'
): Promise<string | null> {
  try {
    const key = await getNonExtractableAesKey();
    if (!key) return null;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const additionalData = textEncoder.encode(`eng_portal_aad_v2:${aadContext}`);
    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv as BufferSource,
        additionalData: additionalData as BufferSource,
      },
      key,
      textEncoder.encode(plaintext)
    );
    return `enc_v2$${bytesToBase64(iv)}$${bytesToBase64(new Uint8Array(encrypted))}`;
  } catch {
    // Fail closed: never return plaintext for sensitive storage
    return null;
  }
}

export async function decryptLocalPayload(
  payload: string,
  aadContext = 'default'
): Promise<string | null> {
  if (!payload) return null;
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;

  if (payload.startsWith('enc_v2$')) {
    try {
      const parts = payload.split('$');
      if (parts.length !== 3) return null;
      const iv = base64ToBytes(parts[1]);
      const cipherBytes = base64ToBytes(parts[2]);
      if (iv.length !== 12 || cipherBytes.length === 0) return null;
      const key = await getNonExtractableAesKey();
      if (!key) return null;
      const additionalData = textEncoder.encode(`eng_portal_aad_v2:${aadContext}`);
      const decrypted = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv as BufferSource,
          additionalData: additionalData as BufferSource,
        },
        key,
        cipherBytes as BufferSource
      );
      return textDecoder.decode(decrypted);
    } catch {
      return null;
    }
  }

  if (payload.startsWith('enc_v1$')) {
    try {
      const parts = payload.split('$');
      if (parts.length !== 3) return null;
      const iv = base64ToBytes(parts[1]);
      const cipherBytes = base64ToBytes(parts[2]);
      const legacyKey = await getLegacyBrowserAesKey();
      if (!legacyKey) return null;
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as BufferSource },
        legacyKey,
        cipherBytes as BufferSource
      );
      return textDecoder.decode(decrypted);
    } catch {
      return null;
    }
  }

  // Legacy plaintext (caller should re-encrypt immediately with enc_v2)
  return payload;
}

export function stripDangerousKeys<T>(input: T, depth = 0): T {
  if (depth > MAX_OBJECT_DEPTH || input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    clean[key] = stripDangerousKeys(val, depth + 1);
  }
  return clean as T;
}

export function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    const parsed = JSON.parse(raw);
    return stripDangerousKeys(parsed) as T;
  } catch {
    return fallback;
  }
}
