import { DEFAULT_CAPTIONS, DEFAULT_LETTER } from './themes';

const THEME_BG = {
  crimson: ['#e0213d', '#a30d25', '#4a0410'],
  midnight: ['#1f3b73', '#0f1d3a', '#070e1d'],
  emerald: ['#1f7a55', '#0f4731', '#072217'],
};

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const paragraphs = text.split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines) lines.push(current);
    if (lines.length >= maxLines) break;
  }

  return lines;
}

/**
 * Generates a high-resolution PNG keepsake card right in the browser.
 * Nothing is uploaded anywhere.
 */
export async function downloadKeepsakeCard(data) {
  const W = 1200;
  const H = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Festive radial gradient background
  const [c1, c2, c3] = THEME_BG[data.theme] || THEME_BG.crimson;
  const grad = ctx.createRadialGradient(W / 2, 0, 80, W / 2, H * 0.45, H * 0.9);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle falling snow dots
  for (let i = 0; i < 90; i += 1) {
    const sx = (i * 197 + 43) % W;
    const sy = (i * 313 + 71) % H;
    const sr = 1.5 + (i % 4) * 1.1;
    ctx.fillStyle = `rgba(255, 250, 240, ${0.25 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top fairy lights
  const bulbColors = ['#ff5f7e', '#38d39f', '#5eb8ff', '#ffd26a'];
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(W, 22);
  ctx.stroke();

  for (let i = 0; i < 16; i += 1) {
    const x = 40 + (i * (W - 80)) / 15;
    const color = bulbColors[i % bulbColors.length];
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, 38, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7f3ea';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.font = '700 84px "Mountains of Christmas", Georgia, serif';
  ctx.fillText('Merry Christmas', W / 2, 162);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffd97d';
  ctx.font = '600 44px "Caveat", cursive, Georgia, serif';
  ctx.fillText(`For ${data.receiver || 'you'}, with love from ${data.sender || 'me'}`, W / 2, 224);

  // Polaroids row
  const angles = [-0.07, 0.02, 0.07];
  const xs = [260, 600, 940];
  const ys = [465, 450, 465];
  const pw = 290;
  const ph = 350;

  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(xs[i], ys[i]);
    ctx.rotate(angles[i]);

    // Shadow + cream frame
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';

    // Photo slot
    const ix = -pw / 2 + 18;
    const iy = -ph / 2 + 18;
    const iw = pw - 36;
    const ih = pw - 36;

    const photo = data.photos?.[i];
    if (photo?.full) {
      try {
        const img = await loadImg(photo.full);
        const scale = Math.max(iw / img.width, ih / img.height);
        const sw = iw / scale;
        const sh = ih / scale;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh, ix, iy, iw, ih);
      } catch {
        ctx.fillStyle = '#1f6a4d';
        ctx.fillRect(ix, iy, iw, ih);
      }
    } else {
      const slotGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
      slotGrad.addColorStop(0, i === 0 ? '#234c6a' : i === 1 ? '#7c1e34' : '#1b5540');
      slotGrad.addColorStop(1, '#0f1d3a');
      ctx.fillStyle = slotGrad;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = '#ffd97d';
      ctx.font = '72px serif';
      ctx.fillText(i === 0 ? '🏠' : i === 1 ? '☕' : '🎄', 0, iy + ih / 2 + 24);
    }

    // Caption
    ctx.fillStyle = '#2f2018';
    ctx.font = '600 30px "Caveat", cursive, Georgia, serif';
    const cap = (data.captions?.[i] || DEFAULT_CAPTIONS[i] || '').slice(0, 26);
    ctx.fillText(cap, 0, ph / 2 - 26);

    ctx.restore();
  }

  // Lined Letter Card
  const cardX = 110;
  const cardY = 720;
  const cardW = W - 220;
  const cardH = 650;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Top berry stripe
  ctx.fillStyle = '#c8334a';
  ctx.fillRect(cardX, cardY, cardW, 20);

  // Horizontal ruled lines
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 2;
  for (let y = cardY + 96; y < cardY + cardH - 36; y += 46) {
    ctx.beginPath();
    ctx.moveTo(cardX + 46, y);
    ctx.lineTo(cardX + cardW - 46, y);
    ctx.stroke();
  }

  // Letter copy
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3a2a20';
  ctx.font = '600 35px "Caveat", cursive, Georgia, serif';
  const letterText = (data.letter || DEFAULT_LETTER).trim();
  const lines = wrapText(ctx, letterText, cardW - 110, 9);
  lines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 56, cardY + 86 + idx * 46);
  });

  if (data.ps && data.ps.trim()) {
    ctx.fillStyle = '#a30d25';
    ctx.font = '700 30px "Caveat", cursive, Georgia, serif';
    const psLines = wrapText(ctx, `P.S. ${data.ps.trim()}`, cardW - 110, 2);
    psLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 56, cardY + cardH - 116 + idx * 42);
    });
  }

  // Signature
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6b0616';
  ctx.font = '700 38px "Caveat", cursive, Georgia, serif';
  ctx.fillText(`— ${data.sender || 'With love'}`, cardX + cardW - 56, cardY + cardH - 34);

  // Subtle bottom stamp
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(247, 243, 234, 0.72)';
  ctx.font = '700 22px "Nunito", sans-serif';
  ctx.fillText('🎄  December 25  •  Made with love  🎄', W / 2, H - 56);

  // Trigger download
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  const safeName = (data.receiver || 'friend').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
  a.href = url;
  a.download = `christmas-surprise-for-${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
