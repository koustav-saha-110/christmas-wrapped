import { randomBytes } from 'node:crypto';
import { put, get, del } from '@vercel/blob';

const ID_RE = /^[A-Za-z0-9_-]{6,20}$/;
const TTL_DAYS = 14;
const MAX_PAYLOAD_BYTES = 4.2 * 1024 * 1024; // safely under Vercel 4.5 MB serverless body limit

function isValidImageDataUrl(src) {
  return typeof src === 'string' && src.startsWith('data:image/') && src.length > 64;
}

function makeShortId() {
  return randomBytes(8).toString('base64url').slice(0, 10);
}

function blobPath(id) {
  return `surprises/${id}.json`;
}

function isAccessMismatch(err) {
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('private store') || msg.includes('public store') || msg.includes('access');
}

async function putAutoAccess(pathname, body) {
  const opts = {
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  };
  try {
    return await put(pathname, body, { ...opts, access: 'public' });
  } catch (err) {
    if (isAccessMismatch(err)) {
      return put(pathname, body, { ...opts, access: 'private' });
    }
    throw err;
  }
}

async function getAutoAccess(pathname) {
  try {
    return await get(pathname, { access: 'public' });
  } catch (err) {
    if (isAccessMismatch(err)) {
      return get(pathname, { access: 'private' });
    }
    throw err;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({
      error: 'BLOB_NOT_CONFIGURED',
      message:
        'Vercel Blob is not connected yet. In Vercel Dashboard → Storage → Blob, connect a store to this project, then Redeploy.',
    });
  }

  // GET /api/surprise?id=xxxxxxxxxx — fetch a shared surprise
  if (req.method === 'GET') {
    const id = String(req.query?.id || '').trim();
    if (!ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid surprise code.' });
    }

    try {
      const result = await getAutoAccess(blobPath(id));
      if (!result || result.statusCode !== 200 || !result.stream) {
        return res.status(404).json({ error: 'Surprise not found or expired.' });
      }

      const text = await new Response(result.stream).text();
      const record = JSON.parse(text);

      if (record.expiresAt && Date.now() > record.expiresAt) {
        await del(blobPath(id)).catch(() => {});
        return res.status(410).json({ error: 'This Christmas surprise has expired.' });
      }

      return res.status(200).json(record);
    } catch (err) {
      console.error('GET /api/surprise error:', err);
      return res.status(404).json({ error: 'Surprise not found or expired.' });
    }
  }

  // POST /api/surprise — save a surprise with 14-day expiry and return a short ID
  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || typeof body !== 'object') {
        return res.status(400).json({ error: 'Invalid request body.' });
      }

      const sender = String(body.sender || '').trim().slice(0, 30);
      const receiver = String(body.receiver || '').trim().slice(0, 30);
      if (!sender || !receiver) {
        return res.status(400).json({ error: 'Sender and receiver names are required.' });
      }

      const photos = [0, 1, 2].map((i) => {
        const src = Array.isArray(body.photos) ? body.photos[i] : '';
        return isValidImageDataUrl(src) ? src : '';
      });

      const record = {
        v: 3,
        sender,
        receiver,
        theme: ['crimson', 'midnight', 'emerald'].includes(body.theme) ? body.theme : 'crimson',
        letter: String(body.letter || '').slice(0, 700),
        captions: [0, 1, 2].map((i) => String(body.captions?.[i] || '').slice(0, 40)),
        songUrl: String(body.songUrl || '').trim().slice(0, 300),
        ps: String(body.ps || '').slice(0, 180),
        photos,
        createdAt: Date.now(),
        expiresAt: Date.now() + TTL_DAYS * 24 * 60 * 60 * 1000,
      };

      const serialized = JSON.stringify(record);
      if (Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({
          error: 'Photos are too large together. Please try smaller images.',
        });
      }

      const id = makeShortId();
      await putAutoAccess(blobPath(id), serialized);

      return res.status(201).json({
        id,
        expiresInDays: TTL_DAYS,
      });
    } catch (err) {
      console.error('POST /api/surprise error:', err);
      return res.status(500).json({
        error: err?.message || 'Could not generate QR code right now. Please try again.',
      });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
