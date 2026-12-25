import { DEFAULT_CAPTIONS, DEFAULT_LETTER } from './themes';

const THEME_BG = {
  crimson: ['#e0213d', '#a30d25', '#4a0410'],
  midnight: ['#1f3b73', '#0f1d3a', '#070e1d'],
  emerald: ['#1f7a55', '#0f4731', '#072217'],
};

const THEME_STRIPE = {
  crimson: '#c8334a',
  midnight: '#1f4f9c',
  emerald: '#c8334a',
};

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function breakLongWord(ctx, word, maxWidth) {
  const parts = [];
  let chunk = '';
  for (const ch of word) {
    const test = chunk + ch;
    if (chunk && ctx.measureText(test).width > maxWidth) {
      parts.push(chunk);
      chunk = ch;
    } else {
      chunk = test;
    }
  }
  if (chunk) parts.push(chunk);
  return parts;
}

/**
 * Wraps text into as many lines as needed so no part of the message is ever cut off.
 */
function wrapText(ctx, text, maxWidth) {
  const paragraphs = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const rawWords = para.split(/\s+/).filter(Boolean);
    if (rawWords.length === 0) {
      lines.push('');
      continue;
    }

    // Split any single word wider than the available line width
    const words = rawWords.flatMap((w) =>
      ctx.measureText(w).width > maxWidth ? breakLongWord(ctx, w, maxWidth) : [w]
    );

    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines;
}

/**
 * Generates a high-resolution PNG keepsake card right in the browser.
 * The card height grows dynamically to fit the entire letter + P.S. note.
 * Nothing is uploaded anywhere.
 */
export async function downloadKeepsakeCard(data) {
  // Explicitly load the canvas fonts so measureText() and fillText() match identically
  if (document.fonts?.load) {
    await Promise.allSettled([
      document.fonts.load('700 84px "Mountains of Christmas"'),
      document.fonts.load('600 35px "Caveat"'),
      document.fonts.load('700 40px "Caveat"'),
      document.fonts.load('700 30px "Caveat"'),
      document.fonts.load('700 38px "Caveat"'),
      document.fonts.load('700 22px "Nunito"'),
    ]);
  }
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1200;
  const cardX = 110;
  const cardY = 720;
  const cardW = W - 220;
  const innerPadX = 56;
  // Extra 16px safety buffer prevents italic/cursive overhang on right edge
  const textMaxW = cardW - innerPadX * 2 - 16;
  const lineHeight = 46;
  const psLineHeight = 40;

  // Measure text first so the lined card & canvas grow to fit the entire message
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');

  const letterFont = '600 35px "Caveat", cursive, Georgia, serif';
  const greetingFont = '700 40px "Caveat", cursive, Georgia, serif';
  const psFont = '700 30px "Caveat", cursive, Georgia, serif';
  const sigFont = '700 38px "Caveat", cursive, Georgia, serif';

  const greetingText = `Dear ${data.receiver || 'friend'},`;
  const letterText = (data.letter || DEFAULT_LETTER).trim();
  const psText = data.ps && data.ps.trim() ? `P.S. ${data.ps.trim()}` : '';
  const sigText = `From ${data.sender || 'With love'}`;

  mctx.font = greetingFont;
  const greetingLines = wrapText(mctx, greetingText, textMaxW);

  mctx.font = letterFont;
  const letterLines = wrapText(mctx, letterText, textMaxW);

  mctx.font = psFont;
  const psLines = psText ? wrapText(mctx, psText, textMaxW) : [];

  mctx.font = sigFont;
  const sigLines = wrapText(mctx, sigText, textMaxW);

  const topStripeH = 20;
  const greetingStartY = cardY + 84;
  const letterStartY = greetingStartY + Math.max(1, greetingLines.length) * 48 + 16;
  const afterLetterY = letterStartY + Math.max(1, letterLines.length) * lineHeight;
  const psGap = psLines.length > 0 ? 28 : 0;
  const psStartY = afterLetterY + psGap;
  const afterPsY = psLines.length > 0 ? psStartY + psLines.length * psLineHeight : afterLetterY;
  const sigStartY = afterPsY + 56;
  const afterSigY = sigStartY + (Math.max(1, sigLines.length) - 1) * 44;
  const minCardH = 560;
  const neededCardH = afterSigY - cardY + 52;
  const cardH = Math.max(minCardH, neededCardH);
  const finalSigStartY = sigStartY + Math.max(0, cardY + cardH - 42 - afterSigY);
  const H = cardY + cardH + 150;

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

  // Subtle falling snow dots scaled with card height
  const snowCount = Math.round((H / 1520) * 90);
  for (let i = 0; i < snowCount; i += 1) {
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

    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';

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

    ctx.fillStyle = '#2f2018';
    ctx.font = '600 30px "Caveat", cursive, Georgia, serif';
    const cap = (data.captions?.[i] || DEFAULT_CAPTIONS[i] || '').slice(0, 26);
    ctx.fillText(cap, 0, ph / 2 - 26);

    ctx.restore();
  }

  // Lined Letter Card (auto-sized to fit full message)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  // Top theme accent stripe
  ctx.fillStyle = THEME_STRIPE[data.theme] || '#c8334a';
  ctx.fillRect(cardX, cardY, cardW, topStripeH);

  // Horizontal ruled lines covering the entire card height
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 2;
  for (let y = greetingStartY + 10; y < cardY + cardH - 28; y += lineHeight) {
    ctx.beginPath();
    ctx.moveTo(cardX + 44, y);
    ctx.lineTo(cardX + cardW - 44, y);
    ctx.stroke();
  }

  // Greeting ("Dear name,")
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b0616';
  ctx.font = greetingFont;
  greetingLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + innerPadX, greetingStartY + idx * 48);
  });

  // Full letter body (zero truncation!)
  ctx.fillStyle = '#3a2a20';
  ctx.font = letterFont;
  letterLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + innerPadX, letterStartY + idx * lineHeight);
  });

  // Optional full P.S. note
  if (psLines.length > 0) {
    ctx.fillStyle = '#a30d25';
    ctx.font = psFont;
    psLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + innerPadX, psStartY + idx * psLineHeight);
    });
  }

  // Signature ("From name")
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6b0616';
  ctx.font = sigFont;
  sigLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + cardW - innerPadX, finalSigStartY + idx * 44);
  });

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

const THEME_CANDY = {
  crimson: ['#c4122f', '#ffffff'],
  midnight: ['#1f4f9c', '#f4c55a'],
  emerald: ['#1a724d', '#fdf3dc'],
};

const THEME_ACCENT_TEXT = {
  crimson: '#6b0616',
  midnight: '#0f1d3a',
  emerald: '#0c3d29',
};

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Exports a print-ready, theme-matched festive framed QR code card PNG
 * ("Scan for a surprise! • For {receiver}, from {sender}").
 */
export async function downloadFestiveQrCard(data, qrDataUrl) {
  if (!qrDataUrl) return;

  if (document.fonts?.load) {
    await Promise.allSettled([
      document.fonts.load('700 66px "Mountains of Christmas"'),
      document.fonts.load('600 38px "Caveat"'),
      document.fonts.load('700 24px "Nunito"'),
    ]);
  }
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 900;
  const H = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Theme radial gradient background
  const [c1, c2, c3] = THEME_BG[data.theme] || THEME_BG.crimson;
  const grad = ctx.createRadialGradient(W / 2, 0, 60, W / 2, H * 0.45, H * 0.9);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle snowfall dots
  for (let i = 0; i < 65; i += 1) {
    const sx = (i * 173 + 31) % W;
    const sy = (i * 257 + 49) % H;
    const sr = 1.5 + (i % 4) * 1.1;
    ctx.fillStyle = `rgba(255, 250, 240, ${0.24 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top fairy lights
  const bulbColors = ['#ff5f7e', '#38d39f', '#5eb8ff', '#ffd26a'];
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(W, 20);
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const x = 44 + (i * (W - 88)) / 11;
    const color = bulbColors[i % bulbColors.length];
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, 34, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Candy-cane outer card frame
  const outerX = 76;
  const outerY = 104;
  const outerW = W - 152;
  const outerH = H - 180;
  const borderW = 16;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  drawRoundRect(ctx, outerX, outerY, outerW, outerH, 42);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.restore();

  // Diagonal candy-cane stripe clipped to outer rounded rect
  const [stripeA, stripeB] = THEME_CANDY[data.theme] || THEME_CANDY.crimson;
  ctx.save();
  drawRoundRect(ctx, outerX, outerY, outerW, outerH, 42);
  ctx.clip();
  ctx.fillStyle = stripeB;
  ctx.fillRect(outerX, outerY, outerW, outerH);
  ctx.fillStyle = stripeA;
  ctx.translate(outerX + outerW / 2, outerY + outerH / 2);
  ctx.rotate(Math.PI / 4);
  for (let s = -outerH; s < outerH; s += 44) {
    ctx.fillRect(s, -outerH, 22, outerH * 2);
  }
  ctx.restore();

  // Solid warm cream inner panel
  drawRoundRect(ctx, outerX + borderW, outerY + borderW, outerW - borderW * 2, outerH - borderW * 2, 28);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();

  const accentText = THEME_ACCENT_TEXT[data.theme] || '#6b0616';

  // Top festive ornament line
  ctx.textAlign = 'center';
  ctx.font = '46px serif';
  ctx.fillText('🎁', W / 2, outerY + 88);

  // Heading
  ctx.fillStyle = accentText;
  ctx.font = '700 66px "Mountains of Christmas", Georgia, serif';
  ctx.fillText('Scan for a surprise!', W / 2, outerY + 174);

  // Recipient / sender caption
  ctx.fillStyle = '#3a2a20';
  ctx.font = '600 38px "Caveat", cursive, Georgia, serif';
  const toFrom = `For ${data.receiver || 'you'}, from ${data.sender || 'me'}`;
  ctx.fillText(toFrom, W / 2, outerY + 230);

  // Crisp white QR frame with soft shadow
  const qrBoxSize = 480;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = outerY + 276;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.12)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#e6dcc5';
  ctx.lineWidth = 3;
  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
  ctx.stroke();

  const qrImg = await loadImg(qrDataUrl);
  const qrPad = 26;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrImg, qrBoxX + qrPad, qrBoxY + qrPad, qrBoxSize - qrPad * 2, qrBoxSize - qrPad * 2);
  ctx.imageSmoothingEnabled = true;

  // Footer instructions
  ctx.fillStyle = accentText;
  ctx.font = '700 24px "Nunito", sans-serif';
  ctx.fillText('Point your phone camera to unwrap', W / 2, qrBoxY + qrBoxSize + 68);

  ctx.fillStyle = '#7a6d5e';
  ctx.font = '600 20px "Nunito", sans-serif';
  ctx.fillText('🎄  Merry Christmas  •  Made with love  🎄', W / 2, qrBoxY + qrBoxSize + 112);

  // Trigger download
  const outUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  const safeName = (data.receiver || 'gift').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
  a.href = outUrl;
  a.download = `christmas-qr-card-${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
