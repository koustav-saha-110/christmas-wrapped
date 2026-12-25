import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';
import {
  buildSharePayload,
  createEncryptedShareLink,
  deleteEncryptedShareLink,
  EXPIRY_OPTIONS,
} from '../utils/share';
import { formatBytes } from '../utils/image';
import { downloadFestiveQrCard, downloadKeepsakeCard } from '../utils/exportCard';

const QR_DARK_COLOR = {
  crimson: '#4a0410',
  midnight: '#0f1d3a',
  emerald: '#0c3d29',
};

export default function ShareModal({ data, onClose }) {
  const backdropRef = useRef(null);
  const uploadedPhotoCount = data.photos.filter(Boolean).length;
  const hasAnyPhoto = uploadedPhotoCount > 0;

  const [ttlHours, setTtlHours] = useState(168);
  const [includePhotos, setIncludePhotos] = useState(hasAnyPhoto);
  const [shareInfo, setShareInfo] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState('');
  const [fallbackNote, setFallbackNote] = useState('');

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(backdropRef.current, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' });
      gsap.from('.modal-box', {
        y: 34,
        scale: 0.92,
        autoAlpha: 0,
        duration: 0.45,
        ease: 'back.out(1.4)',
        clearProps: 'transform,opacity,visibility',
      });
    }, backdropRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!qrDataUrl || prefersReducedMotion()) return;
    gsap.from('.qr-panel', {
      scale: 0.85,
      autoAlpha: 0,
      duration: 0.42,
      ease: 'back.out(1.7)',
      clearProps: 'transform,opacity,visibility',
    });
  }, [qrDataUrl]);

  useEffect(() => {
    if (!status || prefersReducedMotion()) return;
    gsap.from('.share-status', {
      y: 8,
      autoAlpha: 0,
      duration: 0.32,
      ease: 'power2.out',
      clearProps: 'transform,opacity,visibility',
    });
  }, [status]);

  const generateLink = async (opts = { ttl: ttlHours, photos: includePhotos }) => {
    setBusy(true);
    setStatus('');
    setFallbackNote('');
    setShareInfo(null);
    setQrDataUrl('');

    try {
      let info;
      if (opts.photos && hasAnyPhoto) {
        // Strict < 1 KB privacy-first flow: zero-knowledge AES-256-GCM encrypted short link (~115 bytes!)
        try {
          info = await createEncryptedShareLink(data, opts.ttl);
        } catch (err) {
          setFallbackNote(
            err?.status === 503
              ? 'Encrypted short links (< 1 KB) need Vercel Blob connected: Vercel Dashboard → Storage → Create Store → Blob (Public) → Connect → Redeploy.'
              : err?.status === 404
                ? 'Run on your deployed Vercel site (or `npx vercel dev`) to create ~115-byte encrypted short links with HD photos. Plain `vite dev` does not serve `/api/gift`.'
                : `Encrypted upload failed (${err?.message || 'unknown error'}). Check that your Vercel Blob store is Public and connected.`
          );
          return;
        }
      } else {
        info = await buildSharePayload(data, false, 'ultra');
      }

      setShareInfo(info);
      if (info.qrSafe) {
        const qr = await QRCode.toDataURL(info.url, {
          width: 480,
          margin: 2,
          color: { dark: QR_DARK_COLOR[data.theme] || '#4a0410', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        });
        setQrDataUrl(qr);
      }
    } catch {
      setStatus('Could not generate link. Try downloading the Keepsake Card PNG below.');
    } finally {
      setBusy(false);
    }
  };

  // Auto-generate text-only compact QR link immediately; for encrypted photos, let user click or auto-run
  useEffect(() => {
    if (!hasAnyPhoto || !includePhotos) {
      generateLink({ ttl: ttlHours, photos: false });
    } else {
      setShareInfo(null);
      setQrDataUrl('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includePhotos]);

  const handleClose = () => {
    if (prefersReducedMotion()) {
      onClose();
      return;
    }
    const ctx = gsap.context(() => {
      gsap.to('.modal-box', { y: 20, scale: 0.94, autoAlpha: 0, duration: 0.22, ease: 'power2.in' });
      gsap.to(backdropRef.current, {
        autoAlpha: 0,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => onClose(),
      });
    }, backdropRef);
    return () => ctx.revert();
  };

  const copyTextFallback = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  const handleCopy = async (e) => {
    if (!shareInfo?.url) return;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareInfo.url);
        ok = true;
      } else {
        ok = copyTextFallback(shareInfo.url);
      }
    } catch {
      ok = copyTextFallback(shareInfo.url);
    }

    if (ok) {
      setCopied(true);
      setStatus(
        shareInfo.isEncrypted
          ? 'Copied private encrypted short link!'
          : 'Copied free link!'
      );
      if (!prefersReducedMotion() && e?.currentTarget) {
        gsap.fromTo(
          e.currentTarget,
          { scale: 0.92 },
          { scale: 1, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform' }
        );
      }
      setTimeout(() => setCopied(false), 2200);
    } else {
      setStatus('Select and copy the link manually.');
    }
  };

  const handleDeleteNow = async () => {
    if (!shareInfo?.id || !shareInfo?.deleteToken) return;
    setDeleting(true);
    try {
      await deleteEncryptedShareLink(shareInfo.id, shareInfo.deleteToken);
      setShareInfo(null);
      setQrDataUrl('');
      setStatus('🗑️ Link and encrypted data permanently deleted.');
    } catch {
      setStatus('Could not delete right now. It will still auto-expire automatically.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadQr = async () => {
    if (!qrDataUrl) return;
    try {
      await downloadFestiveQrCard(data, qrDataUrl);
      setStatus('Downloaded framed festive QR card!');
    } catch {
      const a = document.createElement('a');
      a.href = qrDataUrl;
      a.download = `christmas-qr-${(data.receiver || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
    }
  };

  const handleDownloadPng = async () => {
    setBusy(true);
    try {
      await downloadKeepsakeCard(data);
      setStatus('Downloaded PNG keepsake card!');
    } catch {
      setStatus('Could not export card image.');
    } finally {
      setBusy(false);
    }
  };

  const btnGoldSm =
    'btn-gold btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105 disabled:opacity-60';
  const btnCreamSm =
    'btn-cream btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105 disabled:opacity-60';

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[120] bg-[#0a060e]/70 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      onClick={handleClose}
    >
      <div
        className="modal-box modal-candy w-full max-w-[480px] rounded-3xl p-1.5 shadow-[0_26px_60px_rgba(0,0,0,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="bg-[#f7f3ea] text-[#0f1d3a] rounded-[18px] p-6 pb-5 max-h-[88vh] overflow-y-auto text-center"
          data-lenis-prevent
        >
          <h2
            id="share-title"
            className="text-[#6b0616] text-[36px] mb-1.5"
            style={{ textShadow: 'none' }}
          >
            Share your surprise
          </h2>
          <div className="inline-block bg-[#e6f5ee] text-[#145a3d] border border-[#9fd7bd] text-xs font-extrabold px-3 py-1 rounded-full mb-3.5">
            🔐 End-to-End Encrypted • 100% Free • Auto-Expires
          </div>

          {hasAnyPhoto && (
            <>
              <label className="flex items-center justify-between gap-3 text-left bg-white border-2 border-[#dfd6c1] rounded-[14px] px-[13px] py-[11px] my-2.5 cursor-pointer">
                <div>
                  <strong className="block text-[13.5px] text-[#0f1d3a]">
                    Include HD photos (encrypted short link)
                  </strong>
                  <small className="block text-[11.5px] text-[#665e53] leading-snug">
                    Photos are encrypted with <strong>AES-256-GCM</strong> in your browser before
                    leaving your device. The key stays in <code>#k=</code> so the server can never
                    view them.
                  </small>
                </div>
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-[#1f6a4d] shrink-0 cursor-pointer"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                />
              </label>

              {includePhotos && (
                <div className="mb-3">
                  <div className="grid grid-cols-2 gap-2 mb-2.5" role="radiogroup" aria-label="Link auto-expiry">
                    {EXPIRY_OPTIONS.map((opt) => (
                      <button
                        key={opt.hours}
                        type="button"
                        role="radio"
                        aria-checked={ttlHours === opt.hours}
                        onClick={() => setTtlHours(opt.hours)}
                        className={`cursor-pointer rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold transition ${
                          ttlHours === opt.hours
                            ? 'border-[#1f6a4d] bg-[#e6f5ee] text-[#145a3d]'
                            : 'border-[#dfd6c1] bg-white text-[#5b5349]'
                        }`}
                      >
                        Auto-delete: {opt.label}
                      </button>
                    ))}
                  </div>

                  {!shareInfo && (
                    <button
                      type="button"
                      disabled={busy}
                      className={`${btnGoldSm} w-full`}
                      onClick={() => generateLink({ ttl: ttlHours, photos: true })}
                    >
                      {busy ? 'Encrypting & creating short link…' : '🔐 Generate Private Short Link'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {busy && !hasAnyPhoto && (
            <p className="text-xs font-bold text-[#5b5349] mb-2.5">Preparing your free link…</p>
          )}

          {fallbackNote && (
            <div className="text-xs font-bold text-[#7a4b00] bg-[#fff4d6] border border-[#f4c55a] px-2.5 py-2 rounded-[10px] mb-2.5">
              {fallbackNote}
            </div>
          )}

          {shareInfo && !busy && (
            <>
              {shareInfo.isEncrypted && (
                <div className="text-xs font-bold text-[#145a3d] bg-[#e6f5ee] border border-[#9fd7bd] px-2.5 py-2 rounded-[10px] mb-2.5">
                  ✅ Private short link ready with {shareInfo.embeddedCount} HD photo
                  {shareInfo.embeddedCount === 1 ? '' : 's'}! Auto-deletes after{' '}
                  {shareInfo.ttlHours === 24 ? '24 hours' : '7 days'}.
                </div>
              )}

              {shareInfo.qrSafe && qrDataUrl && (
                <div className="qr-panel bg-white rounded-2xl p-3.5 inline-flex flex-col items-center gap-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] my-1.5 mb-3">
                  <img
                    src={qrDataUrl}
                    alt="QR code for your Christmas surprise link"
                    className="w-[190px] h-[190px] block rounded-lg"
                  />
                  <button type="button" className={btnCreamSm} onClick={handleDownloadQr}>
                    Download QR
                  </button>
                </div>
              )}

              <input
                type="text"
                readOnly
                value={shareInfo.url}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.target.select()}
                aria-label="Generated shareable link"
                title={shareInfo.url}
                className="w-full bg-white border-[1.5px] border-[#d8cfb8] rounded-xl px-[11px] py-[9px] font-mono font-semibold text-xs text-[#333] mb-2.5 outline-none focus:border-[#1f6a4d]"
              />

              <div className="text-xs font-bold text-[#5b5349] mb-2.5">
                {shareInfo.isEncrypted
                  ? `Encrypted link: ${shareInfo.url.length} chars • Ciphertext: ${formatBytes(shareInfo.encryptedBytes)} (unreadable without #k=)`
                  : `Link size: ${formatBytes(shareInfo.sizeBytes)}`}
              </div>

              <div className="flex flex-wrap gap-2.5 justify-center mt-1.5">
                <button type="button" className={btnGoldSm} onClick={handleCopy}>
                  {copied ? 'Copied! ✓' : 'Copy link'}
                </button>
                <a
                  className={`${btnCreamSm} no-underline`}
                  href={shareInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open link ↗
                </a>
                {shareInfo.isEncrypted && shareInfo.deleteToken && (
                  <button
                    type="button"
                    disabled={deleting}
                    className="btn-cream btn-sm cursor-pointer font-extrabold text-xs border-0 rounded-full px-3.5 py-2 text-[#a30d25]"
                    onClick={handleDeleteNow}
                  >
                    {deleting ? 'Deleting…' : 'Delete now'}
                  </button>
                )}
              </div>
            </>
          )}

          <div className="border-t-[1.5px] border-dashed border-[#d8cfb8] mt-3.5 pt-3.5">
            <div className="text-[13px] font-extrabold text-[#5b5349] uppercase tracking-wider mb-2.5">
              Save a Keepsake Image
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              <button type="button" className={`${btnCreamSm} w-full`} onClick={handleDownloadPng}>
                Download Keepsake Card (.png)
              </button>
            </div>
          </div>

          {status && <p className="share-status text-xs font-bold text-[#145a3d] mt-2.5">{status}</p>}

          <div className="flex flex-wrap gap-3 justify-center mt-3.5">
            <button type="button" className={btnCreamSm} onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
