import crypto from 'node:crypto';
import { put, list, del } from '@vercel/blob';

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB encrypted payload cap
const DEFAULT_TTL_HOURS = 24 * 7; // 7 days default auto-expiry
const ALLOWED_TTL_HOURS = new Set([24, 24 * 7]);
const ID_RE = /^[a-f0-9-]{36}$/;

function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseExpiryFromPathname(pathname) {
  const m = pathname.match(/^gifts\/(\d+)-[a-f0-9-]{36}\.bin$/);
  return m ? Number(m[1]) : 0;
}

async function findBlobById(id) {
  const { blobs } = await list({ prefix: 'gifts/' });
  return blobs.find((b) => b.pathname.endsWith(`-${id}.bin`)) || null;
}

async function cleanupExpiredBlobs() {
  try {
    const { blobs } = await list({ prefix: 'gifts/', limit: 100 });
    const now = Date.now();
    const expired = blobs
      .filter((b) => {
        const exp = parseExpiryFromPathname(b.pathname);
        return exp > 0 && exp < now;
      })
      .map((b) => b.url);
    if (expired.length > 0) {
      await del(expired);
    }
  } catch {
    // Best-effort opportunistic cleanup
  }
}

export default async function handler(req, res) {
  setNoStore(res);

  // Store-level safety check — lets client gracefully fall back locally if Blob isn't connected
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({
      error: 'ENCRYPTED_STORAGE_NOT_CONFIGURED',
      message: 'Vercel Blob storage is not connected yet.',
    });
  }

  try {
    // POST /api/gift?ttl=24|168 — Store opaque AES-256-GCM ciphertext (server NEVER sees key or photos)
    if (req.method === 'POST') {
      const requestedTtl = Number(req.query?.ttl || DEFAULT_TTL_HOURS);
      const ttlHours = ALLOWED_TTL_HOURS.has(requestedTtl) ? requestedTtl : DEFAULT_TTL_HOURS;
      const body = await readRawBody(req);

      if (!body || body.length < 32) {
        return res.status(400).json({ error: 'Invalid encrypted payload.' });
      }

      const id = crypto.randomUUID();
      const deleteToken = crypto.randomBytes(24).toString('base64url');
      const deleteHash = crypto.createHash('sha256').update(deleteToken).digest('hex');
      const expiresAt = Date.now() + ttlHours * 60 * 60 * 1000;

      // Store delete hash alongside ciphertext? Use separate tiny header record inside pathname:
      // gifts/<expiresAt>-<id>.bin (and delete token validated via companion meta hash).
      await put(`gifts/${expiresAt}-${id}.bin`, body, {
        access: 'public',
        contentType: 'application/octet-stream',
        addRandomSuffix: false,
      });

      await put(`gifts-meta/${id}.txt`, deleteHash, {
        access: 'public',
        contentType: 'text/plain',
        addRandomSuffix: false,
      });

      // Best-effort purge of any old expired ciphertext blobs
      cleanupExpiredBlobs();

      return res.status(200).json({
        id,
        expiresAt,
        ttlHours,
        deleteToken,
      });
    }

    // GET /api/gift?id=<uuid> — Fetch opaque ciphertext (or auto-delete & return 410 if expired)
    if (req.method === 'GET') {
      const id = String(req.query?.id || '');
      if (!ID_RE.test(id)) {
        return res.status(400).json({ error: 'Invalid gift ID.' });
      }

      const blob = await findBlobById(id);
      if (!blob) {
        return res.status(404).json({ error: 'Gift not found or already deleted.' });
      }

      const expiresAt = parseExpiryFromPathname(blob.pathname);
      if (expiresAt > 0 && Date.now() > expiresAt) {
        await del(blob.url).catch(() => {});
        const { blobs: meta } = await list({ prefix: `gifts-meta/${id}.txt` });
        if (meta.length) await del(meta.map((m) => m.url)).catch(() => {});
        return res.status(410).json({ error: 'This surprise link has expired and been deleted.' });
      }

      const upstream = await fetch(blob.url);
      if (!upstream.ok) {
        return res.status(404).json({ error: 'Gift not found.' });
      }

      const arrBuf = await upstream.arrayBuffer();
      res.setHeader('Content-Type', 'application/octet-stream');
      return res.status(200).send(Buffer.from(arrBuf));
    }

    // DELETE /api/gift?id=<uuid>&token=<deleteToken> — Immediate manual delete by creator
    if (req.method === 'DELETE') {
      const id = String(req.query?.id || '');
      const token = String(req.query?.token || '');
      if (!ID_RE.test(id) || !token) {
        return res.status(400).json({ error: 'Missing gift ID or delete token.' });
      }

      const { blobs: meta } = await list({ prefix: `gifts-meta/${id}.txt` });
      if (!meta.length) {
        return res.status(404).json({ error: 'Gift not found.' });
      }

      const expectedHash = (await (await fetch(meta[0].url)).text()).trim();
      const providedHash = crypto.createHash('sha256').update(token).digest('hex');
      if (expectedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(Buffer.from(expectedHash), Buffer.from(providedHash))) {
        return res.status(403).json({ error: 'Invalid delete token.' });
      }

      const blob = await findBlobById(id);
      const toDelete = [...meta.map((m) => m.url)];
      if (blob) toDelete.push(blob.url);
      await del(toDelete);

      return res.status(200).json({ deleted: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    if (err?.message === 'PAYLOAD_TOO_LARGE') {
      return res.status(413).json({ error: 'Encrypted photos exceed the 4 MB limit.' });
    }
    console.error('Gift API error:', err);
    return res.status(500).json({ error: 'Storage request failed.' });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
