import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/gsapSetup';
import {
  DEFAULT_CAPTIONS,
  LETTER_PRESETS,
  MAX_CAPTION_LENGTH,
  MAX_LETTER_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PS_LENGTH,
  THEMES,
} from '../utils/themes';
import { processPhotoFile } from '../utils/image';

export default function CreatorForm({ data, onChange, onPreview, onOpenShare }) {
  const sectionRef = useRef(null);
  const [error, setError] = useState('');
  const [dragIndex, setDragIndex] = useState(-1);
  const [presetIdx, setPresetIdx] = useState(0);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      // Smooth unified entrance — animate card & contents together so no empty border ever flashes
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.pill-free', { y: -12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' }, 0)
        .from('#creator-title', { y: 16, opacity: 0, duration: 0.46, clearProps: 'transform,opacity' }, 0.05)
        .from('.card', { y: 22, opacity: 0, duration: 0.5, clearProps: 'transform,opacity' }, 0.08);

      // Subtle motion-only ScrollTrigger settles inside the card (keeps fields visible, zero empty-border flash)
      gsap.utils.toArray('.card .field, .creator-actions').forEach((el) => {
        gsap.from(el, {
          y: 14,
          duration: 0.42,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 96%',
            once: true,
          },
        });
      });

      gsap.from('.theme-chip', {
        scale: 0.94,
        y: 8,
        duration: 0.36,
        stagger: 0.05,
        ease: 'back.out(1.4)',
        clearProps: 'transform',
      });

      gsap.from('.pic-col', {
        scale: 0.94,
        y: 10,
        duration: 0.4,
        stagger: 0.06,
        ease: 'back.out(1.4)',
        clearProps: 'transform',
      });

      ScrollTrigger.refresh();
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Shake alert message when validation error appears
  useEffect(() => {
    if (!error || prefersReducedMotion()) return;
    const el = sectionRef.current?.querySelector('.err-text');
    if (!el) return;
    gsap.fromTo(
      el,
      { x: -8, autoAlpha: 0.6 },
      { x: 0, autoAlpha: 1, duration: 0.42, ease: 'elastic.out(1.4, 0.35)', clearProps: 'transform' }
    );
  }, [error]);

  const updateField = (key, value) => {
    setError('');
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoSelect = async (idx, file) => {
    if (!file) return;
    try {
      setError('');
      const processed = await processPhotoFile(file);
      onChange((prev) => {
        const nextPhotos = [...prev.photos];
        nextPhotos[idx] = processed;
        return { ...prev, photos: nextPhotos };
      });
      if (!prefersReducedMotion()) {
        requestAnimationFrame(() => {
          const tile = sectionRef.current?.querySelectorAll('.pic-tile')[idx];
          if (tile) {
            gsap.fromTo(
              tile,
              { scale: 0.88 },
              { scale: 1, duration: 0.45, ease: 'back.out(1.8)', clearProps: 'transform' }
            );
          }
        });
      }
    } catch (err) {
      setError(err.message || 'Could not load that photo.');
    }
  };

  const handleRemovePhoto = (idx, e) => {
    e.stopPropagation();
    onChange((prev) => {
      const nextPhotos = [...prev.photos];
      nextPhotos[idx] = null;
      return { ...prev, photos: nextPhotos };
    });
  };

  const handleCaptionChange = (idx, value) => {
    onChange((prev) => {
      const nextCaptions = [...prev.captions];
      nextCaptions[idx] = value;
      return { ...prev, captions: nextCaptions };
    });
  };

  const handleShuffleLetter = () => {
    const next = (presetIdx + 1) % LETTER_PRESETS.length;
    setPresetIdx(next);
    updateField('letter', LETTER_PRESETS[next]);
    if (!prefersReducedMotion()) {
      const textarea = sectionRef.current?.querySelector('#letter-input');
      if (textarea) {
        gsap.fromTo(
          textarea,
          { scale: 0.985, borderColor: '#f4c55a' },
          { scale: 1, duration: 0.4, ease: 'power2.out', clearProps: 'transform,borderColor' }
        );
      }
    }
  };

  const validateForPreview = () => {
    if (!data.sender.trim() || !data.receiver.trim()) {
      setError('Add both names.');
      return false;
    }
    if (data.photos.filter(Boolean).length < 3) {
      setError('Add all 3 photos to preview the full surprise.');
      return false;
    }
    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForPreview()) return;
    setError('');
    onPreview();
  };

  const handleQuickShare = () => {
    if (!data.sender.trim() || !data.receiver.trim()) {
      setError('Add both names before generating a share link.');
      return;
    }
    setError('');
    onOpenShare();
  };

  const letterLen = data.letter.length;

  return (
    <section
      ref={sectionRef}
      className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10 gap-6"
      aria-labelledby="creator-title"
    >
      <h1 id="creator-title">Wrap up a Christmas surprise</h1>

      <form
        className="card card-candy w-full max-w-[540px] rounded-[26px] p-[9px] shadow-[0_22px_50px_rgba(0,0,0,0.36)]"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="bg-[#f7f3ea] rounded-[17px] p-[18px] sm:p-6 pb-5 sm:pb-[26px] text-[#0f1d3a]">
        {/* Names */}
        <div className="name-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="field mb-[15px]">
            <div className="flex justify-between items-center gap-2 mb-1.5">
              <label htmlFor="sender-input" className="block font-extrabold text-sm text-[#0f1d3a]">
                Your name
              </label>
            </div>
            <input
              id="sender-input"
              className="w-full border-2 border-[#d8cfb8] rounded-xl bg-white text-[#0f1d3a] px-[13px] py-[11px] font-semibold text-[15px] outline-none transition focus:border-[#1f6a4d] focus:ring-[3px] focus:ring-[#1f6a4d]/15"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              placeholder="e.g. Alex"
              value={data.sender}
              onChange={(e) => updateField('sender', e.target.value)}
            />
          </div>

          <div className="field mb-[15px]">
            <div className="flex justify-between items-center gap-2 mb-1.5">
              <label htmlFor="receiver-input" className="block font-extrabold text-sm text-[#0f1d3a]">
                Their name
              </label>
            </div>
            <input
              id="receiver-input"
              className="w-full border-2 border-[#d8cfb8] rounded-xl bg-white text-[#0f1d3a] px-[13px] py-[11px] font-semibold text-[15px] outline-none transition focus:border-[#1f6a4d] focus:ring-[3px] focus:ring-[#1f6a4d]/15"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              placeholder="e.g. Sam"
              value={data.receiver}
              onChange={(e) => updateField('receiver', e.target.value)}
            />
          </div>
        </div>

        {/* Theme picker */}
        <div className="field mb-[15px]">
          <div className="flex justify-between items-center gap-2 mb-1.5">
            <span className="block font-extrabold text-sm text-[#0f1d3a]">Card theme</span>
          </div>
          <div className="theme-row grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Card theme">
            {Object.values(THEMES).map((theme) => (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={data.theme === theme.id}
                className={`theme-chip cursor-pointer border-2 rounded-xl px-2 py-[7px] flex items-center gap-[7px] font-bold text-xs text-[#0f1d3a] transition hover:-translate-y-px ${
                  data.theme === theme.id
                    ? 'active border-[#0f1d3a] ring-2 ring-[#f4c55a] bg-[#fffaf0]'
                    : 'border-[#d8cfb8] bg-white'
                }`}
                onClick={(e) => {
                  updateField('theme', theme.id);
                  if (!prefersReducedMotion()) {
                    gsap.fromTo(
                      e.currentTarget,
                      { scale: 0.9 },
                      { scale: 1, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform' }
                    );
                  }
                }}
              >
                <span
                  className="w-[18px] h-[18px] rounded-full shrink-0 border border-black/15"
                  style={{ background: theme.swatch }}
                />
                <span>{theme.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Three photos with drag & drop + editable captions */}
        <div className="field mb-[15px]">
          <div className="flex justify-between items-center gap-2 mb-1.5">
            <span className="block font-extrabold text-sm text-[#0f1d3a]" id="photos-label">
              Three photos
            </span>
            <span className="text-xs font-bold text-[#6c6257]">Click or drag &amp; drop</span>
          </div>

          <div className="pics grid grid-cols-3 gap-2.5" aria-labelledby="photos-label">
            {[0, 1, 2].map((i) => {
              const photo = data.photos[i];
              return (
                <div className="pic-col flex flex-col gap-1.5" key={i}>
                  <label
                    htmlFor={`photo-${i}`}
                    className={`pic-tile pic-tile-dashed relative aspect-square rounded-[14px] bg-white flex flex-col items-center justify-center text-center cursor-pointer overflow-hidden font-extrabold text-base transition ${
                      photo ? 'filled p-0' : 'hover:bg-[#f2f9f5] hover:-translate-y-0.5'
                    } ${dragIndex === i ? 'bg-[#e6f5ee] border-solid scale-[1.03]' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragIndex(i);
                    }}
                    onDragLeave={() => setDragIndex(-1)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragIndex(-1);
                      const file = e.dataTransfer.files?.[0];
                      handlePhotoSelect(i, file);
                    }}
                  >
                    {photo ? (
                      <>
                        <img src={photo.full} alt={`Photo ${i + 1}`} className="w-full h-full object-cover block" />
                        <button
                          type="button"
                          className="absolute top-[5px] right-[5px] z-[5] w-6 h-6 border-0 rounded-full bg-[#0f1d3a]/80 text-white text-sm leading-none cursor-pointer flex items-center justify-center hover:bg-[#c8334a]"
                          aria-label={`Remove photo ${i + 1}`}
                          onClick={(e) => handleRemovePhoto(i, e)}
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <>
                        <span>+ {i + 1}</span>
                        <span className="text-[11px] font-bold opacity-75 mt-0.5">Add photo</span>
                      </>
                    )}
                    <input
                      id={`photo-${i}`}
                      type="file"
                      accept="image/*"
                      aria-label={`Photo ${i + 1}`}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        handlePhotoSelect(i, file);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <input
                    className="w-full border-[1.5px] border-[#dfd6c1] rounded-lg bg-[#fffdf8] text-[#3a2a20] font-semibold text-sm px-[7px] py-1 text-center outline-none focus:border-[#1f6a4d]"
                    style={{ fontFamily: 'var(--font-hand)' }}
                    type="text"
                    maxLength={MAX_CAPTION_LENGTH}
                    aria-label={`Caption for photo ${i + 1}`}
                    placeholder={DEFAULT_CAPTIONS[i]}
                    value={data.captions[i]}
                    onChange={(e) => handleCaptionChange(i, e.target.value)}
                  />
                </div>
              );
            })}
          </div>

          <p className="privacy-note mt-2 text-xs font-bold text-[#1f6a4d] bg-[#edf7f2] px-[11px] py-[7px] rounded-[10px] flex items-center gap-1.5">
            <span>🔒</span>
            <span>Photos stay 100% in your browser — never uploaded or stored on any server.</span>
          </p>
        </div>

        {/* Optional YouTube song link */}
        <div className="field mb-[15px]">
          <div className="flex justify-between items-center gap-2 mb-1.5">
            <label htmlFor="song-input" className="block font-extrabold text-sm text-[#0f1d3a]">
              Song (YouTube link, optional)
            </label>
            <span className="text-xs font-bold text-[#6c6257]">Built-in music box if empty</span>
          </div>
          <input
            id="song-input"
            className="w-full border-2 border-[#d8cfb8] rounded-xl bg-white text-[#0f1d3a] px-[13px] py-[11px] font-semibold text-[15px] outline-none transition focus:border-[#1f6a4d] focus:ring-[3px] focus:ring-[#1f6a4d]/15"
            type="url"
            placeholder="https://youtu.be/…"
            value={data.songUrl}
            onChange={(e) => updateField('songUrl', e.target.value)}
          />
        </div>

        {/* Letter with taller height + live counter + preset shuffle */}
        <div className="field mb-[15px]">
          <div className="flex justify-between items-center gap-2 mb-1.5">
            <label htmlFor="letter-input" className="block font-extrabold text-sm text-[#0f1d3a]">
              Your letter
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                className="border-0 bg-transparent p-0 font-extrabold text-xs text-[#c8334a] cursor-pointer underline hover:text-[#8d0b22]"
                onClick={handleShuffleLetter}
              >
                Inspire me
              </button>
              <span className="text-xs font-bold text-[#6c6257]">
                {letterLen}/{MAX_LETTER_LENGTH}
              </span>
            </div>
          </div>
          <textarea
            id="letter-input"
            className="w-full border-2 border-[#d8cfb8] rounded-xl bg-white text-[#0f1d3a] px-[13px] py-[11px] font-semibold text-[15px] leading-relaxed outline-none resize-y min-h-[124px] transition focus:border-[#1f6a4d] focus:ring-[3px] focus:ring-[#1f6a4d]/15"
            rows={5}
            maxLength={MAX_LETTER_LENGTH}
            value={data.letter}
            onChange={(e) => updateField('letter', e.target.value)}
          />
        </div>

        {/* Secret P.S. Wish */}
        <div className="field mb-[15px]">
          <div className="flex justify-between items-center gap-2 mb-1.5">
            <label htmlFor="ps-input" className="block font-extrabold text-sm text-[#0f1d3a]">
              Secret P.S. note (optional)
            </label>
            <span className="text-xs font-bold text-[#6c6257]">Hidden under a wax seal</span>
          </div>
          <input
            id="ps-input"
            className="w-full border-2 border-[#d8cfb8] rounded-xl bg-white text-[#0f1d3a] px-[13px] py-[11px] font-semibold text-[15px] outline-none transition focus:border-[#1f6a4d] focus:ring-[3px] focus:ring-[#1f6a4d]/15"
            type="text"
            maxLength={MAX_PS_LENGTH}
            placeholder="e.g. Check under the tree for your real gift!"
            value={data.ps}
            onChange={(e) => updateField('ps', e.target.value)}
          />
        </div>

        <div className="err-text text-[#c81e3a] font-extrabold text-sm min-h-5 mt-1.5 mb-2.5 text-center" role="alert">
          {error}
        </div>

        <div className="creator-actions flex flex-col gap-2.5">
          <button
            type="submit"
            className="btn btn-gold w-full cursor-pointer font-extrabold text-[17px] border-0 rounded-full px-6 py-3 inline-flex items-center justify-center gap-2 transition hover:brightness-105"
          >
            Preview surprise
          </button>
          <button
            type="button"
            className="btn btn-cream btn-sm w-full cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105"
            onClick={handleQuickShare}
          >
            Share / Download Free (No storage)
          </button>
        </div>
        </div>
      </form>
    </section>
  );
}
