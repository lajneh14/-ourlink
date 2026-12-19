/**
 * أدوات التشفير الفعلي باستخدام Web Crypto API:
 * - تجزئة كلمات المرور بخوارزمية PBKDF2-SHA256 مع ملح عشوائي 16 بايت (120,000 دورة)
 * - مقارنة ثابتة الزمن (Constant-time) لمنع هجمات التوقيت
 * - تشفير البيانات الحساسة في المتصفح بخوارزمية AES-256-GCM
 * - توليد كلمات مرور عشوائية آمنة باستخدام crypto.getRandomValues
 * - حماية JSON من هجمات Prototype Pollution
 */

const KEY_SEED_STORAGE = 'eng_comm_vk_v1';
const PBKDF2_ITERATIONS = 120000;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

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
  return typeof value === 'string' && value.startsWith('pbkdf2_v1$');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2Bits(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_v1$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash || !isHashedPassword(storedHash)) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_v1') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 1000000) {
    return false;
  }
  try {
    const salt = base64ToBytes(parts[2]);
    const expected = base64ToBytes(parts[3]);
    const actual = await derivePbkdf2Bits(password, salt, iterations);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function generateCryptoPassword(length = 14): string {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%&*!';
  const maxValid = Math.floor(0xffffffff / charset.length) * charset.length;
  let result = '';
  const buf = new Uint32Array(1);
  while (result.length < length) {
    crypto.getRandomValues(buf);
    if (buf[0] < maxValid) {
      result += charset[buf[0] % charset.length];
    }
  }
  return result;
}

async function getOrCreateBrowserAesKey(): Promise<CryptoKey> {
  let rawB64 = '';
  try {
    rawB64 = localStorage.getItem(KEY_SEED_STORAGE) || '';
  } catch {
    rawB64 = '';
  }
  let rawBytes: Uint8Array;
  if (rawB64) {
    try {
      const decoded = base64ToBytes(rawB64);
      rawBytes = decoded.length === 32 ? decoded : crypto.getRandomValues(new Uint8Array(32));
    } catch {
      rawBytes = crypto.getRandomValues(new Uint8Array(32));
    }
  } else {
    rawBytes = crypto.getRandomValues(new Uint8Array(32));
    try {
      localStorage.setItem(KEY_SEED_STORAGE, bytesToBase64(rawBytes));
    } catch {
      // ignore storage quota errors
    }
  }

  return crypto.subtle.importKey(
    'raw',
    rawBytes as BufferSource,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptLocalPayload(plaintext: string): Promise<string> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return plaintext;
    const key = await getOrCreateBrowserAesKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      textEncoder.encode(plaintext)
    );
    return `enc_v1$${bytesToBase64(iv)}$${bytesToBase64(new Uint8Array(encrypted))}`;
  } catch {
    return plaintext;
  }
}

export async function decryptLocalPayload(payload: string): Promise<string | null> {
  if (!payload) return null;
  if (!payload.startsWith('enc_v1$')) {
    return payload;
  }
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const parts = payload.split('$');
    if (parts.length !== 3) return null;
    const iv = base64ToBytes(parts[1]);
    const cipherBytes = base64ToBytes(parts[2]);
    const key = await getOrCreateBrowserAesKey();
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes as BufferSource
    );
    return textDecoder.decode(decrypted);
  } catch {
    return null;
  }
}

export function stripDangerousKeys<T>(input: T): T {
  if (input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    clean[key] = stripDangerousKeys(val);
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
