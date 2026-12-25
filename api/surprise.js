import crypto from 'node:crypto';
import { list, put } from '@vercel/blob';

const VALID_ID = /^[A-Za-z0-9_-]{6,16}$/;
const MAX_LETTER = 700;
const MAX_PS = 180;
const MAX_NAME = 30;
const MAX_CAPTION = 40;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB per photo safety cap
const VALID_THEMES = new Set(['crimson', 'midnight', 'emerald']);

function parseJsonBody(req) {
  if (!req.body) return null;
  if (typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(String(req.body));
  } catch {
    return null;
  }
}

function decodeDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|webp|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const ext = mimeType === 'image/webp' ? 'webp' : mimeType === 'image/png' ? 'png' : 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;
  return { mimeType, ext, buffer };
}

function makeShortId() {
  return crypto.randomBytes(6).toString('base64url'); // 8 URL-safe chars
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({
      error:
        'Vercel Blob is not connected yet. Connect a Blob store in Vercel (Storage → Blob) to set BLOB_READ_WRITE_TOKEN.',
    });
  }

  if (req.method === 'POST') {
    try {
      const body = parseJsonBody(req);
      if (!body) {
        return res.status(400).json({ error: 'Invalid JSON request body.' });
      }

      const sender = String(body.sender || '').trim().slice(0, MAX_NAME);
      const receiver = String(body.receiver || '').trim().slice(0, MAX_NAME);
      if (!sender || !receiver) {
        return res.status(400).json({ error: 'Both sender and receiver names are required.' });
      }

      const theme = VALID_THEMES.has(body.theme) ? body.theme : 'crimson';
      const letter = String(body.letter || '').trim().slice(0, MAX_LETTER);
      const ps = String(body.ps || '').trim().slice(0, MAX_PS);
      const songUrl = String(body.songUrl || '').trim().slice(0, 300);
      const captions = [0, 1, 2].map((i) =>
        String(Array.isArray(body.captions) ? body.captions[i] || '' : '')
          .trim()
          .slice(0, MAX_CAPTION)
      );

      const id = makeShortId();
      const inputPhotos = Array.isArray(body.photos) ? body.photos.slice(0, 3) : [];
      const photoUrls = ['', '', ''];

      await Promise.all(
        [0, 1, 2].map(async (i) => {
          const decoded = decodeDataUrl(inputPhotos[i]);
          if (!decoded) return;
          const uploaded = await put(`surprises/${id}/photo-${i}.${decoded.ext}`, decoded.buffer, {
            access: 'public',
            contentType: decoded.mimeType,
            addRandomSuffix: false,
            allowOverwrite: false,
          });
          photoUrls[i] = uploaded.url;
        })
      );

      const record = {
        id,
        sender,
        receiver,
        theme,
        letter,
        captions,
        songUrl,
        ps,
        photoUrls,
        createdAt: new Date().toISOString(),
      };

      await put(`surprises/${id}/data.json`, JSON.stringify(record), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: false,
      });

      return res.status(200).json({
        id,
        photoCount: photoUrls.filter(Boolean).length,
      });
    } catch (err) {
      console.error('POST /api/surprise error:', err);
      return res.status(500).json({ error: 'Could not save surprise to Vercel Blob.' });
    }
  }

  if (req.method === 'GET') {
    try {
      const id = String(req.query?.id || '').trim();
      if (!VALID_ID.test(id)) {
        return res.status(400).json({ error: 'Invalid surprise link ID.' });
      }

      const { blobs } = await list({ prefix: `surprises/${id}/data.json`, limit: 1 });
      const metaBlob = blobs.find((b) => b.pathname === `surprises/${id}/data.json`);
      if (!metaBlob) {
        return res.status(404).json({ error: 'Surprise link not found.' });
      }

      const metaRes = await fetch(metaBlob.url);
      if (!metaRes.ok) {
        return res.status(404).json({ error: 'Surprise data could not be loaded.' });
      }

      const data = await metaRes.json();
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      return res.status(200).json(data);
    } catch (err) {
      console.error('GET /api/surprise error:', err);
      return res.status(500).json({ error: 'Could not load surprise.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
