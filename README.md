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
- **100% Free, Zero Image Storage Sharing**:
  - **Shareable URL (`#gift2=...`)** with selectable **Balanced / HD Clear / Ultra HD** WebP photo quality embedded directly in the `#` hash fragment (never sent to any server)
  - **Compact QR Code** when photo embedding is turned off
  - **Download Keepsake Card (`.png`)** rendered via `<canvas>` right in the browser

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
