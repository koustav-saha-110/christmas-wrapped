import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';
import { uploadSurpriseToBlob } from '../utils/share';
import { downloadKeepsakeCard } from '../utils/exportCard';

export default function ShareModal({ data, onClose }) {
  const backdropRef = useRef(null);
  const uploadedPhotoCount = data.photos.filter(Boolean).length;

  const [shareInfo, setShareInfo] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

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
      gsap.from('.modal-box > div > *', {
        y: 12,
        autoAlpha: 0,
        duration: 0.36,
        stagger: 0.05,
        delay: 0.08,
        ease: 'power2.out',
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

  const handleGenerateLink = async () => {
    setBusy(true);
    setError('');
    setStatus('');

    try {
      const info = await uploadSurpriseToBlob(data);
      setShareInfo(info);
      const qr = await QRCode.toDataURL(info.url, {
        width: 260,
        margin: 2,
        color: { dark: '#4a0410', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      });
      setQrDataUrl(qr);
      setStatus(
        info.photoCount > 0
          ? `Short link ready with ${info.photoCount} HD photo${info.photoCount === 1 ? '' : 's'}!`
          : 'Short link ready!'
      );
    } catch (err) {
      setError(err.message || 'Could not generate short link. Please try again.');
    } finally {
      setBusy(false);
    }
  };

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
      setStatus('Short link copied! Ready for WhatsApp, Instagram, or SMS.');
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

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `christmas-qr-${(data.receiver || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  const handleDownloadPng = async () => {
    setBusy(true);
    setError('');
    try {
      await downloadKeepsakeCard(data);
      setStatus('Downloaded PNG keepsake card!');
    } catch {
      setError('Could not export card image.');
    } finally {
      setBusy(false);
    }
  };

  const btnGold =
    'btn-gold cursor-pointer font-extrabold text-base border-0 rounded-full px-5 py-3 inline-flex items-center justify-center gap-2 transition hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed';
  const btnGoldSm =
    'btn-gold btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed';
  const btnCreamSm =
    'btn-cream btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed';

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
            100% Free • Short Shareable Link • HD Photos
          </div>

          {uploadedPhotoCount > 0 && (
            <div
              className="flex justify-center items-center gap-2 my-1 mb-3.5"
              aria-label="Photos to include"
            >
              {[0, 1, 2].map((i) => {
                const src = data.photos?.[i]?.full;
                return src ? (
                  <img
                    key={i}
                    src={src}
                    alt={`Photo ${i + 1}`}
                    className="w-[62px] h-[62px] object-cover rounded-lg border-[2.5px] border-white shadow-[0_4px_12px_rgba(0,0,0,0.22)]"
                  />
                ) : (
                  <div
                    key={i}
                    className="w-[62px] h-[62px] rounded-lg border-2 border-dashed border-[#c8334a]/50 bg-white/80 flex items-center justify-center text-[11px] font-extrabold text-[#c8334a]"
                  >
                    #{i + 1}
                  </div>
                );
              })}
            </div>
          )}

          {!shareInfo && (
            <button
              type="button"
              className={`${btnGold} w-full mb-2`}
              disabled={busy}
              onClick={handleGenerateLink}
            >
              {busy ? 'Uploading & creating short link…' : 'Generate short shareable link'}
            </button>
          )}

          {shareInfo && (
            <>
              {qrDataUrl && (
                <div className="qr-panel bg-white rounded-2xl p-3.5 inline-flex flex-col items-center gap-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] my-1.5 mb-3">
                  <img
                    src={qrDataUrl}
                    alt="QR code for your Christmas surprise link"
                    className="w-[196px] h-[196px] block rounded-lg"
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
                aria-label="Generated short shareable link"
                title={shareInfo.url}
                className="w-full bg-white border-[1.5px] border-[#d8cfb8] rounded-xl px-[11px] py-[9px] font-mono font-semibold text-xs text-[#333] mb-2.5 text-center outline-none focus:border-[#1f6a4d]"
              />

              <div className="flex flex-wrap gap-3 justify-center mt-1">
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
              </div>
            </>
          )}

          {error && (
            <p className="text-xs font-bold text-[#a30d25] bg-[#fdecef] px-3 py-2 rounded-[10px] mt-3">
              {error}
            </p>
          )}

          {status && <p className="share-status text-xs font-bold text-[#145a3d] mt-2.5">{status}</p>}

          <div className="border-t-[1.5px] border-dashed border-[#d8cfb8] mt-3.5 pt-3.5">
            <div className="text-[13px] font-extrabold text-[#5b5349] uppercase tracking-wider mb-2.5">
              Save a Keepsake Image
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              <button
                type="button"
                className={`${btnCreamSm} w-full`}
                disabled={busy}
                onClick={handleDownloadPng}
              >
                Download Keepsake Card (.png)
              </button>
            </div>
          </div>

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
