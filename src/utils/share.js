import { decompressFromEncodedURIComponent } from 'lz-string';
import { compressForUrlHash, isValidImageDataUrl } from './image';
import { DEFAULT_LETTER, THEMES } from './themes';

const HASH_PREFIX_V1 = 'gift=';
const HASH_PREFIX_V2 = 'gift2=';
const QUERY_PARAM = 'g';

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
  if (!parsed || !parsed.sender || !parsed.receiver) return null;

  const photos = [0, 1, 2].map((i) => {
    const src = parsed.photoUrls?.[i] || '';
    return src ? { full: src, name: `Memory ${i + 1}` } : null;
  });

  return {
    id: parsed.id || '',
    sender: String(parsed.sender).slice(0, 30),
    receiver: String(parsed.receiver).slice(0, 30),
    theme: THEMES[parsed.theme] ? parsed.theme : 'crimson',
    letter: String(parsed.letter || DEFAULT_LETTER).slice(0, 700),
    captions: [0, 1, 2].map((i) => String(parsed.captions?.[i] || '').slice(0, 40)),
    songUrl: String(parsed.songUrl || '').trim(),
    ps: String(parsed.ps || '').slice(0, 180),
    photos,
    isShared: true,
    hasEmbeddedPhotos: photos.some(Boolean),
  };
}

function normalizeLegacyHashPayload(parsed) {
  if (!parsed || !parsed.s || !parsed.r) return null;
  return normalizeParsedPayload({
    sender: parsed.s,
    receiver: parsed.r,
    theme: parsed.t,
    letter: parsed.l,
    captions: parsed.c,
    songUrl: parsed.y,
    ps: parsed.p,
    photoUrls: [0, 1, 2].map((i) => unpackImageDataUrl(Array.isArray(parsed.i) ? parsed.i[i] : '')),
  });
}

function getRawHashFragment() {
  if (window.location.hash && window.location.hash.length > 1) {
    return window.location.hash.slice(1);
  }
  const hrefIdx = window.location.href.indexOf('#');
  return hrefIdx !== -1 ? window.location.href.slice(hrefIdx + 1) : '';
}

/**
 * Returns the short ?g=<id> share ID from the current URL, if present.
 */
export function getShareIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const id = (params.get(QUERY_PARAM) || '').trim();
  return /^[A-Za-z0-9_-]{6,16}$/.test(id) ? id : '';
}

/**
 * Uploads the surprise + sharp HD WebP photos to Vercel Blob via /api/surprise
 * and returns a short, shareable URL like https://your-app.vercel.app/?g=abc12345
 */
export async function uploadSurpriseToBlob(data) {
  const compressedPhotos = await Promise.all(
    [0, 1, 2].map((i) => {
      const photo = data.photos?.[i];
      if (!photo?.full) return '';
      // If already a Blob CDN URL, we pass empty (caller handles re-use/new uploads)
      if (!isValidImageDataUrl(photo.full)) return '';
      return compressForUrlHash(photo.full, 1080, 0.86);
    })
  );

  const res = await fetch('/api/surprise', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: (data.sender || '').trim(),
      receiver: (data.receiver || '').trim(),
      theme: THEMES[data.theme] ? data.theme : 'crimson',
      letter: (data.letter || DEFAULT_LETTER).trim(),
      captions: (data.captions || ['', '', '']).map((c) => (c || '').trim()),
      songUrl: (data.songUrl || '').trim(),
      ps: (data.ps || '').trim(),
      photos: compressedPhotos,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.id) {
    throw new Error(
      payload.error ||
        'Could not create short link. If testing locally, run "npx vercel dev" instead of "npm run dev".'
    );
  }

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const url = `${baseUrl}?${QUERY_PARAM}=${encodeURIComponent(payload.id)}`;

  return {
    id: payload.id,
    url,
    photoCount: payload.photoCount || 0,
  };
}

/**
 * Loads a shared surprise by its short ?g=<id> from Vercel Blob.
 */
export async function fetchSurpriseById(id) {
  const res = await fetch(`/api/surprise?id=${encodeURIComponent(id)}`);
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'This surprise link could not be loaded.');
  }
  const normalized = normalizeParsedPayload(payload);
  if (!normalized) {
    throw new Error('This surprise link is incomplete.');
  }
  return normalized;
}

/**
 * Backward-compatible reader for older #gift= / #gift2= hash links.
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
      return normalizeLegacyHashPayload(JSON.parse(json));
    }

    const idx1 = rawHash.indexOf(HASH_PREFIX_V1);
    if (idx1 !== -1) {
      const encoded = rawHash.slice(idx1 + HASH_PREFIX_V1.length).split('&')[0].trim();
      const json = decompressFromEncodedURIComponent(encoded);
      if (!json) return null;
      return normalizeLegacyHashPayload(JSON.parse(json));
    }
  } catch (err) {
    console.warn('Could not decode legacy hash gift URL:', err);
    return null;
  }

  return null;
}

export function clearShareFromUrl() {
  if (window.location.search || window.location.hash) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}
