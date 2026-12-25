import React, { useEffect, useRef, useState } from 'react';
import FairyLights from './components/FairyLights';
import Snowfall from './components/Snowfall';
import SparkleCanvas from './components/SparkleCanvas';
import CreatorForm from './components/CreatorForm';
import SurpriseFlow from './components/SurpriseFlow';
import ShareModal from './components/ShareModal';
import { DoorOverlay, PresentOverlay } from './components/IntroOverlays';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { gsap, prefersReducedMotion } from './utils/gsapSetup';
import { INITIAL_FORM_DATA } from './utils/themes';
import {
  clearShareFromUrl,
  fetchSurpriseById,
  getShareIdFromUrl,
  readShareFromHash,
} from './utils/share';
import { preloadAllAssets } from './utils/assets';
import { musicBox } from './utils/audio';

export default function App() {
  const sparkleRef = useRef(null);

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [initialShareId] = useState(() => getShareIdFromUrl());
  const [sharedData, setSharedData] = useState(() => (initialShareId ? null : readShareFromHash()));
  const [mode, setMode] = useState(() => {
    if (initialShareId) return 'loading';
    return readShareFromHash() ? 'shared' : 'creator';
  });
  const [loadError, setLoadError] = useState('');
  const [overlayStage, setOverlayStage] = useState(() =>
    !initialShareId && readShareFromHash() ? 'present' : 'none'
  );
  const [flowKey, setFlowKey] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const userMutedRef = useRef(false);
  const songActiveRef = useRef(false);

  const isOverlayActive = overlayStage !== 'none' || shareOpen;
  const { scrollToTop } = useSmoothScroll({ paused: isOverlayActive });

  // Preload all GIFs, 3D gift cutouts, and Polaroid images immediately on first load
  useEffect(() => {
    preloadAllAssets();
  }, []);

  // Subtle snowfall depth parallax synced to scroll + tactile button press
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.to('.snow-layer', {
        y: -70,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
        },
      });
    });

    const onBtnPointerDown = (e) => {
      const btn = e.target?.closest?.('.btn');
      if (!btn || btn.disabled) return;
      gsap.fromTo(
        btn,
        { scale: 0.94 },
        { scale: 1, duration: 0.32, ease: 'back.out(2.2)', clearProps: 'transform' }
      );
    };
    document.addEventListener('pointerdown', onBtnPointerDown, { passive: true });

    return () => {
      ctx.revert();
      document.removeEventListener('pointerdown', onBtnPointerDown);
    };
  }, []);

  const activeData = mode === 'shared' && sharedData ? sharedData : formData;

  // Apply selected theme cleanly on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeData.theme || 'crimson');
  }, [activeData.theme]);

  // Fetch shared surprise from Vercel Blob when opened via ?g=<id>
  useEffect(() => {
    if (!initialShareId) return undefined;
    let active = true;
    setLoadError('');

    fetchSurpriseById(initialShareId)
      .then((incoming) => {
        if (!active) return;
        setSharedData(incoming);
        setMode('shared');
        setFlowKey((k) => k + 1);
        setOverlayStage('present');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || 'This surprise link could not be loaded.');
        setMode('error');
      });

    return () => {
      active = false;
    };
  }, [initialShareId]);

  // Listen for hash changes if user pastes a legacy #gift/#gift2 link
  useEffect(() => {
    const onHashChange = () => {
      const incoming = readShareFromHash();
      if (incoming) {
        setShareOpen(false);
        setSharedData(incoming);
        setMode('shared');
        setFlowKey((k) => k + 1);
        setOverlayStage('present');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      musicBox.stop();
    };
  }, []);

  // Auto-start music immediately on open; if the browser blocks autoplay until
  // the first gesture, resume cleanly on the very first click/tap/keypress.
  useEffect(() => {
    const tryStart = () => {
      if (userMutedRef.current || songActiveRef.current) return;
      const started = musicBox.start();
      if (started) {
        setMusicPlaying(true);
        cleanup();
      } else {
        // Also re-check after resume promise settles
        window.setTimeout(() => {
          if (!userMutedRef.current && !songActiveRef.current && musicBox.isRunning()) {
            setMusicPlaying(true);
            cleanup();
          }
        }, 120);
      }
    };

    const onFirstGesture = () => {
      tryStart();
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
    };

    tryStart();
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true });

    return cleanup;
  }, []);

  const handleSongActiveChange = (active) => {
    songActiveRef.current = active;
    if (active) {
      musicBox.stop();
      setMusicPlaying(false);
    } else if (!userMutedRef.current) {
      musicBox.start();
      setMusicPlaying(true);
    }
  };

  const handleToggleMusic = () => {
    if (musicBox.isPlaying && musicBox.isRunning()) {
      userMutedRef.current = true;
      musicBox.stop();
      setMusicPlaying(false);
    } else {
      userMutedRef.current = false;
      musicBox.start();
      setMusicPlaying(true);
    }
  };

  const handleBurst = (x, y, count) => {
    sparkleRef.current?.burst(x, y, count);
  };

  const handleCelebrate = () => {
    sparkleRef.current?.celebrate();
  };

  const handleStartPreview = () => {
    setMode('preview');
    setFlowKey((k) => k + 1);
    setOverlayStage('present');
    handleBurst();
  };

  const handleExitToEditor = () => {
    clearShareFromUrl();
    setSharedData(null);
    setLoadError('');
    setMode('creator');
    setOverlayStage('none');
    scrollToTop(false);
  };

  return (
    <div className="min-h-screen relative">
      <FairyLights />
      <Snowfall />
      <SparkleCanvas ref={sparkleRef} />

      {mode === 'loading' && (
        <section className="scr min-h-screen px-6 flex flex-col items-center justify-center relative z-10 text-center">
          <h2>Unwrapping your surprise…</h2>
          <p className="text-[17px] opacity-90">Loading photos &amp; memories</p>
        </section>
      )}

      {mode === 'error' && (
        <section className="scr min-h-screen px-6 flex flex-col items-center justify-center relative z-10 text-center gap-3">
          <h2>Couldn&apos;t open this link</h2>
          <p className="text-[17px] opacity-90 max-w-md">{loadError}</p>
          <button
            type="button"
            className="btn btn-gold cursor-pointer font-extrabold text-[17px] border-0 rounded-full px-6 py-3 mt-2"
            onClick={handleExitToEditor}
          >
            Create your own surprise
          </button>
        </section>
      )}

      {mode === 'creator' && (
        <CreatorForm
          data={formData}
          onChange={setFormData}
          onPreview={handleStartPreview}
          onOpenShare={() => setShareOpen(true)}
        />
      )}

      {(mode === 'preview' || mode === 'shared') && (
        <SurpriseFlow
          key={flowKey}
          data={activeData}
          isPreview={mode === 'preview'}
          musicPlaying={musicPlaying}
          onToggleMusic={handleToggleMusic}
          onExitToEditor={handleExitToEditor}
          onOpenShare={() => setShareOpen(true)}
          onBurst={handleBurst}
          onCelebrate={handleCelebrate}
          onScrollToTop={scrollToTop}
          onSongActiveChange={handleSongActiveChange}
        />
      )}

      {overlayStage === 'present' && (
        <PresentOverlay
          receiver={activeData.receiver}
          onBurst={handleBurst}
          onDone={() => setOverlayStage('door')}
        />
      )}

      {overlayStage === 'door' && (
        <DoorOverlay onBurst={handleCelebrate} onDone={() => setOverlayStage('none')} />
      )}

      {shareOpen && <ShareModal data={activeData} onClose={() => setShareOpen(false)} />}
    </div>
  );
}
