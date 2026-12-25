import { byteLength, compressForUrlHash, isValidImageDataUrl } from './image';
import { DEFAULT_LETTER, THEMES } from './themes';

const QUERY_PARAM = 'g';
const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024; // safely under Vercel's 4.5 MB body limit

const UPLOAD_TIERS = [
  [1080, 0.84],
  [900, 0.78],
  [760, 0.72],
];

function normalizeRecord(parsed) {
  if (!parsed || !parsed.sender || !parsed.receiver) return null;

  const photos = [0, 1, 2].map((i) => {
    const src = Array.isArray(parsed.photos) ? parsed.photos[i] : '';
    return isValidImageDataUrl(src) ? { full: src, name: `Memory ${i + 1}` } : null;
  });

  return {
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

/**
 * Compresses the 3 uploaded photos to sharp HD WebP (auto-stepping down only if
 * total payload exceeds 3.8 MB) and stores them via /api/surprise, returning a
 * tiny ~40-character URL built specifically for instant QR code scanning.
 */
export async function createShortShareUrl(data) {
  const baseFields = {
    sender: (data.sender || '').trim(),
    receiver: (data.receiver || '').trim(),
    theme: THEMES[data.theme] ? data.theme : 'crimson',
    letter: (data.letter || DEFAULT_LETTER).trim(),
    captions: (data.captions || ['', '', '']).map((c) => (c || '').trim()),
    songUrl: (data.songUrl || '').trim(),
    ps: (data.ps || '').trim(),
  };

  let photos = ['', '', ''];
  let serialized = '';

  for (const [maxDim, quality] of UPLOAD_TIERS) {
    photos = await Promise.all(
      [0, 1, 2].map((i) => {
        const photo = data.photos?.[i];
        return photo && isValidImageDataUrl(photo.full)
          ? compressForUrlHash(photo.full, maxDim, quality)
          : '';
      })
    );
    serialized = JSON.stringify({ ...baseFields, photos });
    if (byteLength(serialized) <= MAX_UPLOAD_BYTES) break;
  }

  const res = await fetch('/api/surprise', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: serialized,
  });

  let body = {};
  try {
    body = await res.json();
  } catch {
    throw new Error(
      'Short QR API is not running locally. Deploy to Vercel (with a Blob store connected) or run "npx vercel dev".'
    );
  }

  if (!res.ok) {
    throw new Error(body.message || body.error || 'Could not create QR code.');
  }

  const url = `${window.location.origin}/?${QUERY_PARAM}=${encodeURIComponent(body.id)}`;
  return {
    id: body.id,
    url,
    expiresInDays: body.expiresInDays || 14,
    photoCount: photos.filter(isValidImageDataUrl).length,
  };
}

/**
 * Returns the short surprise ID from the current URL query string (`?g=...`), if present.
 */
export function readGiftIdFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const id = (params.get(QUERY_PARAM) || '').trim();
  return id || null;
}

/**
 * Fetches a shared surprise by short ID from /api/surprise.
 */
export async function fetchSharedSurprise(id) {
  const res = await fetch(`/api/surprise?id=${encodeURIComponent(id)}`);
  let body = {};
  try {
    body = await res.json();
  } catch {
    throw new Error('Could not load this Christmas surprise.');
  }

  if (!res.ok) {
    throw new Error(body.error || 'This Christmas surprise could not be found or has expired.');
  }

  const normalized = normalizeRecord(body);
  if (!normalized) {
    throw new Error('This Christmas surprise data is invalid.');
  }
  return normalized;
}

export function clearShareUrl() {
  if (typeof window === 'undefined') return;
  if (window.location.search || window.location.hash) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}
