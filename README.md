# A Christmas Surprise (React + Tailwind CSS v4 + GSAP)

A free, zero-storage interactive Christmas surprise creator — create a personalized holiday story with Polaroid memories, a scrollable handwritten letter, music, and festive animations. **No payments, no paywalls, and zero server-side image storage.**

## Stack
- **React 18 + Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **GSAP + ScrollTrigger + Lenis** (smooth scrolling & animations across the entire app)
- **QRCode + lz-string** (compact text-only QR links)

## Features
- **3 Festive Themes**: *Crimson & Gold*, *Starry Night*, and *Pine Forest*
- **Creator Form**: Candy-cane card, drag-and-drop 3-photo upload with editable captions, *Inspire me* letter presets, live character count, optional secret wax-seal P.S. note, and optional YouTube song link
- **Interactive Intro Overlays**: Wiggling cream-and-gold gift box + 3D pine-green arched doorway
- **Story Screens**:
  - `Knock, knock!` (with animated Santa GIF & playful *No* branch with sad reaction GIF)
  - `Merry Christmas` hero with countdown badge & featured tilted Polaroid
  - `Open all three to light the tree` with floating transparent 3D gift cutouts & progressive twinkling tree lighting
  - `Our little moments` 6-card 3×2 Polaroid collage (interleaving 3 preset photos with your 3 uploaded photos + lightbox zoom)
  - `A note for you` fixed-height scrollable lined stationery (`Dear ...` / `From ...`) with wax-seal P.S. reveal
  - `Turn it up` dancing snowman GIF + auto-playing responsive YouTube song embed (auto-pauses the built-in Jingle Bells music box while playing and resumes when you leave)
  - `Merry Christmas, {name}` finale with animated hugging puppies GIF
- **Privacy-First Zero-Knowledge Sharing (100% Free)**:
  - **Encrypted Short Link (`?g=<id>#k=<key>`)**: Photos + letter are encrypted in the browser with **AES-256-GCM** (Web Crypto API) *before* upload. The decryption key lives **only** in the `#k=` URL fragment (never sent to any server). Resulting links are ~100 chars — ideal for WhatsApp, Instagram, SMS, and tiny scannable QR codes.
  - **Auto-Expires & Manual Delete**: Choose **24 hours** or **7 days** auto-expiry, or click **Delete now** in the share modal to immediately erase the ciphertext.
  - **Local Fallback**: Works seamlessly without Vercel Blob during local dev (`#gift2=` / compact QR link).
  - **Download Keepsake Card (`.png`)**: Auto-sized Canvas PNG that fits the entire letter + P.S. note.

## Enable Short Encrypted Links on Vercel (1 minute, free)
1. Deploy this repo to Vercel (`git push`).
2. In your Vercel project dashboard → **Storage** → **Create Database / Store** → choose **Blob** (free Hobby tier).
3. Connect the Blob store to your project (Vercel automatically adds `BLOB_READ_WRITE_TOKEN`) and **Redeploy**.

After that, **Generate Private Short Link** produces ~100-char end-to-end encrypted URLs with full HD photos that auto-expire automatically!

## Run Locally

```bash
npm install
npm run dev
```

Build for production (`dist/`):

```bash
npm run build
npm run preview
```

Deploy `dist/` for free on **Cloudflare Pages**, **Netlify**, or **Vercel**.
