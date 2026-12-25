# A Christmas Surprise (React + Tailwind CSS v4 + GSAP + Vercel Blob)

A free interactive Christmas surprise creator — create a personalized holiday story with HD Polaroid memories, a scrollable handwritten letter, music, and festive animations, and share it with a **short `?g=...` link and scannable QR code** powered by **Vercel Blob**.

## Stack
- **React 18 + Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **GSAP + ScrollTrigger + Lenis** (smooth scrolling & animations)
- **Vercel Blob** (`@vercel/blob` via `/api/surprise.js`) for short shareable links + crisp HD photos
- **QRCode + lz-string** (QR generation & backward-compatible legacy `#gift=` links)

## Setup on Vercel
1. Deploy this repo to Vercel (already configured via `vercel.json`).
2. In your Vercel project dashboard, go to **Storage → Create → Blob** and connect it to this project.
   - Vercel automatically sets `BLOB_READ_WRITE_TOKEN` for Production & Preview.
3. Redeploy (or push a new commit) so `/api/surprise` picks up the token.

## Run Locally
- Frontend only: `npm run dev`
- Frontend + `/api/surprise` (Vercel Blob): `npx vercel dev` (after `npx vercel env pull`)

## Build
```bash
npm run build
```
