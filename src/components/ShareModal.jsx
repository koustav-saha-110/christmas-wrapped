import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';
import { createShortShareUrl } from '../utils/share';
import { downloadKeepsakeCard } from '../utils/exportCard';

export default function ShareModal({ data, onClose }) {
  const backdropRef = useRef(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [photoCount, setPhotoCount] = useState(0);
  const [busy, setBusy] = useState(true);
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
    }, backdropRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!qrDataUrl || prefersReducedMotion()) return;
    gsap.from('.qr-panel', {
      scale: 0.85,
      autoAlpha: 0,
      duration: 0.45,
      ease: 'back.out(1.7)',
      clearProps: 'transform,opacity,visibility',
    });
  }, [qrDataUrl]);

  useEffect(() => {
    let active = true;
    setBusy(true);
    setError('');
    setStatus('');

    createShortShareUrl(data)
      .then(async (info) => {
        if (!active) return;
        const qr = await QRCode.toDataURL(info.url, {
          width: 320,
          margin: 2,
          color: { dark: '#4a0410', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        });
        if (!active) return;
        setQrDataUrl(qr);
        setExpiresInDays(info.expiresInDays);
        setPhotoCount(info.photoCount);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not generate QR code.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, [data]);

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

  const handleDownloadQr = async () => {
    if (!qrDataUrl) return;
    // Wrap QR in a neat printable white padded card
    const img = new Image();
    img.onload = () => {
      const size = 640;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size + 96;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 40, 36, size - 80, size - 80);
      ctx.fillStyle = '#6b0616';
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(
        `Scan for ${data.receiver || 'you'}`,
        size / 2,
        size + 34
      );
      const a = document.createElement('a');
      const safe = (data.receiver || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = canvas.toDataURL('image/png');
      a.download = `christmas-qr-${safe}.png`;
      a.click();
      setStatus('QR code image saved!');
    };
    img.src = qrDataUrl;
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
    'btn-gold btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-5 py-2.5 inline-flex items-center justify-center gap-2 transition hover:brightness-105';
  const btnCreamSm =
    'btn-cream btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-5 py-2.5 inline-flex items-center justify-center gap-2 transition hover:brightness-105';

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
        className="modal-box modal-candy w-full max-w-[440px] rounded-3xl p-1.5 shadow-[0_26px_60px_rgba(0,0,0,0.45)]"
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
            Scan to open
          </h2>
          <div className="inline-block bg-[#e6f5ee] text-[#145a3d] border border-[#9fd7bd] text-xs font-extrabold px-3 py-1 rounded-full mb-3.5">
            100% Free • Auto-deletes in {expiresInDays} days
          </div>

          {busy && !qrDataUrl && (
            <p className="text-sm font-bold text-[#5b5349] my-8">
              Creating your HD QR code…
            </p>
          )}

          {error && (
            <div className="text-xs font-bold text-[#a30d25] bg-[#fdecef] px-3 py-3 rounded-xl my-3 leading-relaxed">
              {error}
            </div>
          )}

          {qrDataUrl && (
            <>
              <div className="qr-panel bg-white rounded-2xl p-4 inline-flex flex-col items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.1)] my-1.5 mb-3">
                <img
                  src={qrDataUrl}
                  alt="QR code to open this Christmas surprise"
                  className="w-[240px] h-[240px] block rounded-lg"
                />
              </div>

              <p className="text-xs font-bold text-[#5b5349] mb-4">
                Point any phone camera at this QR code to open the surprise with{' '}
                {photoCount} clear HD photo{photoCount === 1 ? '' : 's'}.
              </p>

              <div className="flex flex-wrap gap-3 justify-center">
                <button type="button" className={btnGoldSm} onClick={handleDownloadQr}>
                  Download QR
                </button>
              </div>
            </>
          )}

          <div className="border-t-[1.5px] border-dashed border-[#d8cfb8] mt-4 pt-4">
            <button
              type="button"
              className={`${btnCreamSm} w-full`}
              disabled={busy}
              onClick={handleDownloadPng}
            >
              Download Keepsake Card (.png)
            </button>
          </div>

          {status && <p className="text-xs font-bold text-[#145a3d] mt-2.5">{status}</p>}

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
