import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { compressForUrlHash, byteLength, isValidImageDataUrl } from './image';
import { decryptGiftPayload, encryptGiftPayload } from './crypto';
import { DEFAULT_LETTER, THEMES } from './themes';

const HASH_PREFIX_V1 = 'gift=';
const HASH_PREFIX_V2 = 'gift2=';
const KEY_HASH_PREFIX = 'k=';
const ID_RE = /^[a-f0-9-]{36}$/;

export const QR_SAFE_BYTE_LIMIT = 2400;

export const PHOTO_QUALITY_PRESETS = {
  ultra: { id: 'ultra', label: 'HD Clear', maxDim: 1080, quality: 0.86 },
};

export const EXPIRY_OPTIONS = [
  { hours: 24, label: '24 hours' },
  { hours: 168, label: '7 days' },
];

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url) {
  const clean = decodeURIComponent(b64url)
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function packImageDataUrl(dataUrl) {
  if (!isValidImageDataUrl(dataUrl)) return '';
  if (dataUrl.startsWith('data:image/webp;base64,')) {
    return `w:${dataUrl.slice('data:image/webp;base64,'.length)}`;
  }
  if (dataUrl.startsWith('data:image/jpeg;base64,')) {
    return `j:${dataUrl.slice('data:image/jpeg;base64,'.length)}`;
  }
  return dataUrl;
}

function unpackImageDataUrl(packed) {
  if (!packed || typeof packed !== 'string') return '';
  let out = '';
  if (packed.startsWith('w:')) {
    out = `data:image/webp;base64,${packed.slice(2)}`;
  } else if (packed.startsWith('j:')) {
    out = `data:image/jpeg;base64,${packed.slice(2)}`;
  } else if (packed.startsWith('data:image/')) {
    out = packed;
  }
  return isValidImageDataUrl(out) ? out : '';
}

function normalizeParsedPayload(parsed) {
  if (!parsed || !parsed.s || !parsed.r) return null;

  const photos = [0, 1, 2].map((i) => {
    const raw = Array.isArray(parsed.i) ? parsed.i[i] : '';
    const src = unpackImageDataUrl(raw);
    return src ? { full: src, name: `Memory ${i + 1}` } : null;
  });

  return {
    sender: String(parsed.s).slice(0, 30),
    receiver: String(parsed.r).slice(0, 30),
    theme: THEMES[parsed.t] ? parsed.t : 'crimson',
    letter: String(parsed.l || DEFAULT_LETTER).slice(0, 700),
    captions: [0, 1, 2].map((i) => String(parsed.c?.[i] || '').slice(0, 40)),
    songUrl: String(parsed.y || '').trim(),
    ps: String(parsed.p || '').slice(0, 180),
    photos,
    isShared: true,
    hasEmbeddedPhotos: photos.some(Boolean),
  };
}

function getRawHashFragment() {
  if (window.location.hash && window.location.hash.length > 1) {
    return window.location.hash.slice(1);
  }
  const hrefIdx = window.location.href.indexOf('#');
  return hrefIdx !== -1 ? window.location.href.slice(hrefIdx + 1) : '';
}

async function preparePayloadObject(data, includePhotos, maxDim = 1080, quality = 0.86) {
  const basePayload = {
    v: 2,
    s: (data.sender || '').trim(),
    r: (data.receiver || '').trim(),
    t: THEMES[data.theme] ? data.theme : 'crimson',
    l: (data.letter || DEFAULT_LETTER).trim(),
    c: (data.captions || ['', '', '']).map((c) => (c || '').trim()),
    y: (data.songUrl || '').trim(),
    p: (data.ps || '').trim(),
  };

  let thumbs = [];
  const validPhotos = (data.photos || []).filter((p) => p && isValidImageDataUrl(p.full));

  if (includePhotos && validPhotos.length > 0) {
    thumbs = await Promise.all(
      [0, 1, 2].map((i) => {
        const photo = data.photos?.[i];
        return photo && isValidImageDataUrl(photo.full)
          ? compressForUrlHash(photo.full, maxDim, quality)
          : '';
      })
    );
    basePayload.i = thumbs.map(packImageDataUrl);
  }

  return {
    payload: basePayload,
    thumbs,
    hasPhotos: thumbs.some(isValidImageDataUrl),
  };
}

/**
 * Zero-Knowledge Encrypted Short Link:
 * Encrypts photos + message right in the browser (AES-256-GCM), uploads ONLY unreadable
 * ciphertext to /api/gift with auto-expiry, and keeps the decryption key in #k=.
 * Resulting URL is ~100 chars — works in WhatsApp, IG, SMS, and scannable QR codes!
 */
export async function createEncryptedShareLink(data, ttlHours = 168) {
  const preset = PHOTO_QUALITY_PRESETS.ultra;
  const { payload, thumbs, hasPhotos } = await preparePayloadObject(
    data,
    true,
    preset.maxDim,
    preset.quality
  );

  const { blobBytes, keyBase64Url } = await encryptGiftPayload(payload);

  const res = await fetch(`/api/gift?ttl=${encodeURIComponent(ttlHours)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: blobBytes,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(errBody.error || `UPLOAD_FAILED_${res.status}`);
    err.status = res.status;
    err.code = errBody.error;
    throw err;
  }

  const { id, expiresAt, deleteToken } = await res.json();
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const url = `${baseUrl}?g=${id}#${KEY_HASH_PREFIX}${keyBase64Url}`;

  return {
    url,
    id,
    expiresAt,
    ttlHours,
    deleteToken,
    sizeBytes: byteLength(url),
    encryptedBytes: blobBytes.length,
    qrSafe: true,
    isEncrypted: true,
    hasPhotos,
    embeddedCount: thumbs.filter(isValidImageDataUrl).length,
    embeddedThumbs: thumbs,
  };
}

export async function deleteEncryptedShareLink(id, deleteToken) {
  const res = await fetch(
    `/api/gift?id=${encodeURIComponent(id)}&token=${encodeURIComponent(deleteToken)}`,
    { method: 'DELETE' }
  );
  if (!res.ok) {
    throw new Error('Could not delete link.');
  }
  return true;
}

export function readEncryptedLinkParams() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('g') || '';
  if (!ID_RE.test(id)) return null;

  const rawHash = getRawHashFragment();
  const idx = rawHash.indexOf(KEY_HASH_PREFIX);
  if (idx === -1) return null;

  const key = rawHash.slice(idx + KEY_HASH_PREFIX.length).split('&')[0].trim();
  if (!key) return null;

  return { id, key };
}

export async function loadEncryptedShareFromUrl({ id, key }) {
  const res = await fetch(`/api/gift?id=${encodeURIComponent(id)}`);
  if (res.status === 410) {
    throw new Error('This surprise link has expired and been automatically deleted.');
  }
  if (res.status === 404) {
    throw new Error('This surprise link was deleted or does not exist.');
  }
  if (!res.ok) {
    throw new Error('Could not load this encrypted surprise link.');
  }

  const buffer = await res.arrayBuffer();
  try {
    const parsed = await decryptGiftPayload(buffer, key);
    const normalized = normalizeParsedPayload(parsed);
    if (!normalized) throw new Error('Invalid decrypted payload.');
    return normalized;
  } catch {
    throw new Error('Could not decrypt this link — make sure the full URL including #k= was copied.');
  }
}

/**
 * Local offline fallback (no server upload at all): embeds payload in #gift2= or #gift=.
 */
export async function buildSharePayload(data, includePhotos = true, qualityPreset = 'ultra') {
  const preset = PHOTO_QUALITY_PRESETS[qualityPreset] || PHOTO_QUALITY_PRESETS.ultra;
  const { payload, thumbs, hasPhotos } = await preparePayloadObject(
    data,
    includePhotos,
    preset.maxDim,
    preset.quality
  );

  const baseUrl = window.location.href.split('#')[0].split('?')[0];
  let bestUrl = '';

  if (hasPhotos) {
    const encoded = toBase64Url(JSON.stringify(payload));
    bestUrl = `${baseUrl}#${HASH_PREFIX_V2}${encoded}`;
  } else {
    const encoded = compressToEncodedURIComponent(JSON.stringify(payload));
    bestUrl = `${baseUrl}#${HASH_PREFIX_V1}${encoded}`;
  }

  const bestSize = byteLength(bestUrl);
  return {
    url: bestUrl,
    sizeBytes: bestSize,
    qrSafe: bestSize <= QR_SAFE_BYTE_LIMIT,
    isEncrypted: false,
    hasPhotos,
    embeddedCount: thumbs.filter(isValidImageDataUrl).length,
    embeddedThumbs: thumbs,
  };
}

export function readShareFromHash() {
  const rawHash = getRawHashFragment();
  if (!rawHash) return null;

  try {
    const idx2 = rawHash.indexOf(HASH_PREFIX_V2);
    if (idx2 !== -1) {
      const encoded = rawHash.slice(idx2 + HASH_PREFIX_V2.length).split('&')[0].trim();
      const json = fromBase64Url(encoded);
      if (!json) return null;
      return normalizeParsedPayload(JSON.parse(json));
    }

    const idx1 = rawHash.indexOf(HASH_PREFIX_V1);
    if (idx1 !== -1) {
      const encoded = rawHash.slice(idx1 + HASH_PREFIX_V1.length).split('&')[0].trim();
      const json = decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      return normalizeParsedPayload(JSON.parse(json));
    }
  } catch (err) {
    console.warn('Could not decode shared gift URL:', err);
    return null;
  }

  return null;
}

export function clearShareHash() {
  const cleanUrl = window.location.pathname;
  window.history.replaceState(null, '', cleanUrl);
}
