/**
 * Client-side image compression helpers.
 * Photos NEVER leave the user's browser or get uploaded to any server.
 */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function drawResized(img, maxDim, mimeType, quality) {
  const canvas = document.createElement('canvas');
  let { width, height } = img;
  if (width > height && width > maxDim) {
    height = Math.round((height * maxDim) / width);
    width = maxDim;
  } else if (height >= width && height > maxDim) {
    width = Math.round((width * maxDim) / height);
    height = maxDim;
  }
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // Prefer WebP when browser supports it for much smaller sizes
  let out = canvas.toDataURL(mimeType, quality);
  if (mimeType === 'image/webp' && !out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/jpeg', quality);
  }
  if (!out || out === 'data:,' || out.length < 64) {
    out = canvas.toDataURL('image/jpeg', Math.min(0.8, quality + 0.1));
  }
  return out;
}

export function isValidImageDataUrl(src) {
  return typeof src === 'string' && src.startsWith('data:image/') && src.length > 64;
}

/**
 * Compresses an uploaded image file strictly in memory inside the browser.
 * Returns { full, name } where `full` is a crisp data URL (~900px) for preview & offline HTML export.
 */
export async function processPhotoFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP, etc.).');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);
  const full = drawResized(img, 1200, 'image/jpeg', 0.9);
  return {
    full,
    name: file.name || 'photo.jpg',
  };
}

/**
 * Produces a sharp compressed photo data URL strictly for client-side URL hash sharing.
 * Uses WebP (much clearer at smaller sizes) with automatic JPEG fallback.
 */
export async function compressForUrlHash(dataUrl, maxDim = 480, quality = 0.72) {
  if (!dataUrl) return '';
  const img = await loadImage(dataUrl);
  return drawResized(img, maxDim, 'image/webp', quality);
}

/**
 * Rough UTF-8 byte length helper.
 */
export function byteLength(str) {
  return new TextEncoder().encode(str).length;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
