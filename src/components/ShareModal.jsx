import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';
import {
  buildSharePayload,
  PHOTO_QUALITY_PRESETS,
} from '../utils/share';
import { formatBytes } from '../utils/image';
import { downloadKeepsakeCard } from '../utils/exportCard';

export default function ShareModal({ data, onClose }) {
  const backdropRef = useRef(null);
  const uploadedPhotoCount = data.photos.filter(Boolean).length;
  const hasAnyPhoto = uploadedPhotoCount > 0;
  const [includePhotos, setIncludePhotos] = useState(hasAnyPhoto);
  const [qualityPreset, setQualityPreset] = useState('ultra');
  const [shareInfo, setShareInfo] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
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
    if (!shareInfo?.hasPhotos || prefersReducedMotion()) return;
    gsap.from('.share-thumb-img', {
      scale: 0.6,
      y: 10,
      autoAlpha: 0,
      duration: 0.38,
      stagger: 0.08,
      ease: 'back.out(1.9)',
      clearProps: 'transform,opacity,visibility',
    });
  }, [shareInfo]);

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

  useEffect(() => {
    let active = true;
    setBusy(true);
    setStatus('');

    buildSharePayload(data, includePhotos, qualityPreset)
      .then(async (info) => {
        if (!active) return;
        setShareInfo(info);
        if (info.qrSafe) {
          const qr = await QRCode.toDataURL(info.url, {
            width: 260,
            margin: 2,
            color: { dark: '#4a0410', light: '#ffffff' },
            errorCorrectionLevel: 'M',
          });
          if (active) setQrDataUrl(qr);
        } else {
          setQrDataUrl('');
        }
      })
      .catch(() => {
        if (active) setStatus('Could not generate link. Try turning off embedded photos.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, [data, includePhotos, qualityPreset]);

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
        shareInfo.hasPhotos
          ? `Copied link with ${shareInfo.embeddedCount} embedded photo${shareInfo.embeddedCount === 1 ? '' : 's'}!`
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

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `christmas-qr-${(data.receiver || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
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
    'btn-gold btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105';
  const btnCreamSm =
    'btn-cream btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105';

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
          100% Free • No Payment • Zero Server Storage
        </div>

        {busy && (
          <p className="text-xs font-bold text-[#5b5349] mb-2.5">
            Compressing &amp; preparing your free link…
          </p>
        )}

        {shareInfo && !busy && (
          <>
            {shareInfo.hasPhotos && shareInfo.embeddedThumbs?.length > 0 && (
              <div
                className="flex justify-center items-center gap-2 my-1.5 mb-3"
                aria-label="Photos included in this link"
              >
                {[0, 1, 2].map((i) => {
                  const src = shareInfo.embeddedThumbs[i];
                  return src ? (
                    <img
                      key={i}
                      src={src}
                      alt={`Included photo ${i + 1}`}
                      className="share-thumb-img w-[60px] h-[60px] object-cover rounded-lg border-[2.5px] border-white shadow-[0_4px_12px_rgba(0,0,0,0.22)]"
                    />
                  ) : (
                    <div
                      key={i}
                      title={`Photo ${i + 1} missing — will show illustration`}
                      className="share-thumb-img w-[60px] h-[60px] rounded-lg border-2 border-dashed border-[#c8334a]/50 bg-white/80 flex items-center justify-center text-[11px] font-extrabold text-[#c8334a]"
                    >
                      #{i + 1}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-xs font-bold text-[#5b5349] mb-2.5">
              Link size: {formatBytes(shareInfo.sizeBytes)} •{' '}
              {shareInfo.hasPhotos
                ? `${shareInfo.embeddedCount} photo${shareInfo.embeddedCount === 1 ? '' : 's'} included inside link (zero server storage)`
                : 'Uses festive illustrated Polaroids (no photos stored)'}
            </div>

            <div className="flex flex-wrap gap-3 justify-center mt-1.5">
              <button type="button" className={btnGoldSm} onClick={handleCopy}>
                {copied ? 'Copied! ✓' : 'Copy free link'}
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

        <div className="border-t-[1.5px] border-dashed border-[#d8cfb8] mt-3.5 pt-3.5">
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
