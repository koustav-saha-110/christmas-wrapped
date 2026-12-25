/**
 * Zero-knowledge End-to-End Encryption using the browser's built-in Web Crypto API.
 * Algorithm: AES-256-GCM (authenticated encryption — tamper-proof).
 * The decryption key lives ONLY inside the URL #hash fragment, which browsers NEVER send to servers.
 */

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url) {
  const clean = String(b64url).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encrypts a JSON-serializable object into an opaque binary Uint8Array (12-byte IV + ciphertext)
 * and returns a base64url-encoded 256-bit key to keep strictly in the URL #k= fragment.
 */
export async function encryptGiftPayload(payload) {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );

  const cipherBytes = new Uint8Array(cipherBuffer);
  const blobBytes = new Uint8Array(iv.length + cipherBytes.length);
  blobBytes.set(iv, 0);
  blobBytes.set(cipherBytes, iv.length);

  const rawKey = new Uint8Array(await crypto.subtle.exportKey('raw', key));
  return {
    blobBytes,
    keyBase64Url: bytesToBase64Url(rawKey),
  };
}

/**
 * Decrypts an opaque binary ArrayBuffer back into the original JSON object
 * using the base64url key from the URL #k= fragment.
 */
export async function decryptGiftPayload(buffer, keyBase64Url) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length <= 12) {
    throw new Error('Encrypted payload is invalid or incomplete.');
  }

  const iv = bytes.slice(0, 12);
  const ciphertext = bytes.slice(12);
  const rawKey = base64UrlToBytes(keyBase64Url);

  const key = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );

  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  const json = new TextDecoder().decode(plaintextBuffer);
  return JSON.parse(json);
}
