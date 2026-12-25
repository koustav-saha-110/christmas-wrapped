import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { compressForUrlHash, byteLength, isValidImageDataUrl } from './image';
import { DEFAULT_LETTER, THEMES } from './themes';

const HASH_PREFIX_V1 = 'gift=';
const HASH_PREFIX_V2 = 'gift2=';
export const QR_SAFE_BYTE_LIMIT = 2400;

// Sharp quality presets for zero-storage #hash URLs.
export const PHOTO_QUALITY_PRESETS = {
  ultra: { id: 'ultra', label: 'Ultra HD', maxDim: 1920, quality: 0.99 },
};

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

/**
 * Strips the repeated data-URI header to make URL payloads smaller & cleaner.
 */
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

/**
 * Builds a zero-storage shareable URL where the entire greeting (and photos,
 * when enabled) lives directly in the URL #hash fragment.
 * Uses adaptive compression so 3 photos stay safe for browser URLs/clipboards.
 */
export async function buildSharePayload(data, includePhotos = true, qualityPreset = 'ultra') {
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

  const baseUrl = window.location.href.split('#')[0];
  let bestUrl = '';
  let bestSize = 0;
  let bestThumbs = [];
  let hasPhotos = false;

  const validPhotos = (data.photos || []).filter((p) => p && isValidImageDataUrl(p.full));

  if (includePhotos && validPhotos.length > 0) {
    const preset = PHOTO_QUALITY_PRESETS[qualityPreset] || PHOTO_QUALITY_PRESETS.ultra;
    const compressed = await Promise.all(
      [0, 1, 2].map((i) => {
        const photo = data.photos?.[i];
        return photo && isValidImageDataUrl(photo.full)
          ? compressForUrlHash(photo.full, preset.maxDim, preset.quality)
          : '';
      })
    );

    const packed = compressed.map(packImageDataUrl);
    const payload = { ...basePayload, i: packed };
    const encoded = toBase64Url(JSON.stringify(payload));
    bestUrl = `${baseUrl}#${HASH_PREFIX_V2}${encoded}`;
    bestSize = byteLength(bestUrl);
    bestThumbs = compressed;
    hasPhotos = packed.some(Boolean);
  } else {
    const encoded = compressToEncodedURIComponent(JSON.stringify(basePayload));
    bestUrl = `${baseUrl}#${HASH_PREFIX_V1}${encoded}`;
    bestSize = byteLength(bestUrl);
    bestThumbs = [];
    hasPhotos = false;
  }

  return {
    url: bestUrl,
    sizeBytes: bestSize,
    qrSafe: bestSize <= QR_SAFE_BYTE_LIMIT,
    hasPhotos,
    embeddedCount: bestThumbs.filter(isValidImageDataUrl).length,
    embeddedThumbs: bestThumbs,
  };
}

/**
 * Reads and decodes a shared greeting (v2 base64url or v1 lz-string) from the current URL hash.
 */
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
    console.warn('Could not decode shared gift URL (it may have been truncated when copied):', err);
    return null;
  }

  return null;
}

export function clearShareHash() {
  if (window.location.hash) {
    window.history.replaceState(null, '', window.location.href.split('#')[0]);
  }
}
