/**
 * تعقيم روابط URL ومسارات الصور والمرفقات لمنع هجمات XSS وحقن javascript:/data:
 */

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/g;

const SAFE_DOWNLOAD_DATA_PREFIXES = [
  'data:application/pdf;base64,',
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/webp;base64,',
  'data:text/plain;base64,',
  'data:application/msword;base64,',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,',
  'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,',
  'data:application/vnd.ms-excel;base64,',
];

const SAFE_IMAGE_DATA_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').trim();
  if (!cleaned || cleaned === '#') return null;

  // Allow safe internal relative paths (/path) but reject protocol-relative (//evil)
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if (
      protocol === 'https:' ||
      protocol === 'http:' ||
      protocol === 'mailto:' ||
      protocol === 'tel:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeImageUrl(raw?: string | null, fallback = ''): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').trim();
  if (!cleaned) return fallback;

  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  if (SAFE_IMAGE_DATA_RE.test(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

const BASE64_BODY_RE = /^[A-Za-z0-9+/=\s]+$/;

export function sanitizeDownloadDataUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').trim();
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  if (lower.startsWith('data:image/svg')) return null;

  const matchedPrefix = SAFE_DOWNLOAD_DATA_PREFIXES.find((prefix) => lower.startsWith(prefix));
  if (matchedPrefix) {
    const body = cleaned.slice(matchedPrefix.length);
    return body.length > 0 && BASE64_BODY_RE.test(body) ? cleaned : null;
  }

  return sanitizeExternalUrl(cleaned);
}
