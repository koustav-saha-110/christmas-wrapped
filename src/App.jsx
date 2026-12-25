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
  clearShareHash,
  loadEncryptedShareFromUrl,
  readEncryptedLinkParams,
  readShareFromHash,
} from './utils/share';
import { preloadAllAssets } from './utils/assets';
import { musicBox } from './utils/audio';

export default function App() {
  const sparkleRef = useRef(null);

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [sharedData, setSharedData] = useState(() => readShareFromHash());
  const [mode, setMode] = useState(() => (readShareFromHash() ? 'shared' : 'creator'));
  const [overlayStage, setOverlayStage] = useState(() =>
    readShareFromHash() ? 'present' : 'none'
  );
  const [flowKey, setFlowKey] = useState(0);
  const [decrypting, setDecrypting] = useState(() => Boolean(readEncryptedLinkParams()));
  const [linkError, setLinkError] = useState('');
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

  // Fetch & decrypt zero-knowledge encrypted link (?g=<id>#k=<key>) purely in browser
  useEffect(() => {
    const encParams = readEncryptedLinkParams();
    if (!encParams) return undefined;

    let active = true;
    setDecrypting(true);
    setLinkError('');

    loadEncryptedShareFromUrl(encParams)
      .then((incoming) => {
        if (!active) return;
        setSharedData(incoming);
        setMode('shared');
        setFlowKey((k) => k + 1);
        setOverlayStage('present');
      })
      .catch((err) => {
        if (!active) return;
        setLinkError(err.message || 'Could not open this encrypted surprise link.');
      })
      .finally(() => {
        if (active) setDecrypting(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Listen for hash changes if user pastes a gift link
  useEffect(() => {
    const onHashChange = () => {
      const encParams = readEncryptedLinkParams();
      if (encParams) {
        setShareOpen(false);
        setDecrypting(true);
        setLinkError('');
        loadEncryptedShareFromUrl(encParams)
          .then((incoming) => {
            setSharedData(incoming);
            setMode('shared');
            setFlowKey((k) => k + 1);
            setOverlayStage('present');
          })
          .catch((err) => setLinkError(err.message || 'Could not open this link.'))
          .finally(() => setDecrypting(false));
        return;
      }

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
    clearShareHash();
    setSharedData(null);
    setLinkError('');
    setMode('creator');
    setOverlayStage('none');
    scrollToTop(false);
  };

  return (
    <div className="min-h-screen relative">
      <FairyLights />
      <Snowfall />
      <SparkleCanvas ref={sparkleRef} />

      {decrypting && (
        <section className="min-h-screen px-5 flex flex-col items-center justify-center text-center relative z-10">
          <h1>Opening your surprise…</h1>
          <p className="text-[17px] opacity-90 max-w-md">
            Decrypting securely right in your browser 🔒
          </p>
        </section>
      )}

      {!decrypting && linkError && (
        <section className="min-h-screen px-5 flex flex-col items-center justify-center text-center relative z-10">
          <h1>Oops!</h1>
          <p className="text-[17px] opacity-95 max-w-md mb-5">{linkError}</p>
          <button
            type="button"
            className="btn btn-gold cursor-pointer font-extrabold text-[17px] border-0 rounded-full px-6 py-3"
            onClick={handleExitToEditor}
          >
            Create your own ✨
          </button>
        </section>
      )}

      {!decrypting && !linkError && mode === 'creator' && (
        <CreatorForm
          data={formData}
          onChange={setFormData}
          onPreview={handleStartPreview}
          onOpenShare={() => setShareOpen(true)}
        />
      )}

      {!decrypting && !linkError && (mode === 'preview' || mode === 'shared') && (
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
