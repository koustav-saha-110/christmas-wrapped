import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/gsapSetup';
import {
  ChristmasTreeArt,
  DefaultPolaroidArt,
} from './FestiveArt';
import { DEFAULT_CAPTIONS, getChristmasCountdown } from '../utils/themes';
import { parseYouTubeId } from '../utils/audio';
import forYouImg from '../assets/for-you.jpg';
import merryCatImg from '../assets/merry-christmas.jpg';
import hugKittenImg from '../assets/sending-a-hug.jpg';
import santaKnockGif from '../assets/santa-knock.gif';
import sadSantaGif from '../assets/sad-santa.gif';
import snowmanDanceGif from '../assets/snowman-dance.gif';
import endHugGif from '../assets/end-hug.gif';
import giftMemoriesImg from '../assets/gift-memories.webp';
import giftLetterImg from '../assets/gift-letter.webp';
import giftSongImg from '../assets/gift-song.webp';

const ORDER = ['knock', 'merry', 'gifts', 'memories', 'letter', 'music', 'end'];

export default function SurpriseFlow({
  data,
  isPreview,
  musicPlaying,
  onToggleMusic,
  onExitToEditor,
  onOpenShare,
  onBurst,
  onCelebrate,
  onScrollToTop,
  onSongActiveChange,
}) {
  const containerRef = useRef(null);
  const [screen, setScreen] = useState('knock');
  const [openedGifts, setOpenedGifts] = useState({
    memories: false,
    letter: false,
    music: false,
  });
  const [psRevealed, setPsRevealed] = useState(false);
  const [wishMessage, setWishMessage] = useState('');
  const [zoomItem, setZoomItem] = useState(null);

  const countdown = useMemo(() => getChristmasCountdown(), []);
  const ytId = useMemo(() => parseYouTubeId(data.songUrl), [data.songUrl]);

  const allOpened = openedGifts.memories && openedGifts.letter && openedGifts.music;
  const openedCount = Object.values(openedGifts).filter(Boolean).length;

  // Pause Jingle Bells while the YouTube song plays on "Turn it up", and resume when leaving
  const onSongActiveRef = useRef(onSongActiveChange);
  onSongActiveRef.current = onSongActiveChange;
  useEffect(() => {
    const songActive = screen === 'music' && Boolean(ytId);
    onSongActiveRef.current?.(songActive);
    return () => {
      if (songActive) onSongActiveRef.current?.(false);
    };
  }, [screen, ytId]);

  // Mark a gift as opened whenever its screen is visited (via gift click OR Back/Next nav)
  useEffect(() => {
    if (screen === 'memories' || screen === 'letter' || screen === 'music') {
      setOpenedGifts((prev) => (prev[screen] ? prev : { ...prev, [screen]: true }));
    }
  }, [screen]);

  const go = (target) => {
    setScreen(target);
    if (onScrollToTop) {
      onScrollToTop(false);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (target === 'merry' || target === 'end') {
      onCelebrate?.();
    }
  };

  // GSAP screen transition & ScrollTrigger animations
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Animate core header elements of active screen
      if (gsap.utils.toArray('.countdown-pill, .tree-progress').length) {
        tl.from('.countdown-pill, .tree-progress', {
          y: -12,
          autoAlpha: 0,
          duration: 0.38,
          clearProps: 'transform,opacity,visibility',
        });
      }

      if (gsap.utils.toArray('.art-wrap').length) {
        const artEls = gsap.utils.toArray('.art-wrap');
        tl.from(
          artEls,
          {
            scale: 0.8,
            y: 22,
            autoAlpha: 0,
            duration: 0.55,
            ease: 'back.out(1.6)',
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.15'
        );

        // Ambient GSAP character motion synced cleanly with entrance
        artEls.forEach((el) => {
          if (el.classList.contains('sad')) {
            gsap.to(el, {
              y: 6,
              rotation: -5,
              duration: 1.4,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
              delay: 0.55,
            });
          } else {
            gsap.to(el, {
              y: -10,
              rotation: 2.5,
              duration: 1.5,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
              delay: 0.55,
            });
          }
        });
      }

      // Tree entrance on gifts screen
      if (gsap.utils.toArray('.tree-btn').length) {
        tl.from(
          '.tree-btn',
          {
            scale: 0.82,
            y: 24,
            autoAlpha: 0,
            duration: 0.58,
            ease: 'back.out(1.5)',
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.22'
        );
      }

      if (gsap.utils.toArray('.scr h1, .scr h2').length) {
        tl.from(
          '.scr h1, .scr h2',
          {
            y: 20,
            scale: 0.96,
            autoAlpha: 0,
            duration: 0.5,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.3'
        );
      }

      if (gsap.utils.toArray('.subtitle, .hand, .pol-hint').length) {
        tl.from(
          '.subtitle, .hand, .pol-hint',
          {
            y: 14,
            autoAlpha: 0,
            duration: 0.42,
            stagger: 0.08,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.25'
        );
      }

      // Polaroids developing animation with ScrollTrigger
      const polaroids = gsap.utils.toArray('.pol');
      if (polaroids.length) {
        gsap.from(polaroids, {
          y: 44,
          scale: 0.9,
          autoAlpha: 0,
          filter: 'sepia(0.85) blur(7px)',
          duration: 0.78,
          stagger: polaroids.length > 3 ? 0.1 : 0.16,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility,filter',
          scrollTrigger: {
            trigger: '.pols',
            start: 'top 92%',
            once: true,
          },
        });
      }

      // Gift boxes elastic entrance + idle wiggle on unopened gifts
      const giftTiles = gsap.utils.toArray('.gift-tile');
      if (giftTiles.length) {
        gsap.from(giftTiles, {
          y: 34,
          scale: 0.85,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.12,
          ease: 'back.out(1.7)',
          clearProps: 'transform,opacity,visibility',
        });

        gsap.utils.toArray('.gift-tile:not(.done)').forEach((tile, idx) => {
          gsap.to(tile, {
            rotation: idx % 2 === 0 ? 3.5 : -3.5,
            duration: 0.65,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            repeatDelay: 1.4,
            delay: 0.7 + idx * 0.25,
          });
        });
      }

      // Letter stationery gentle unfurl + inner copy stagger
      if (gsap.utils.toArray('.paper').length) {
        const letterTl = gsap.timeline();
        letterTl
          .from('.paper', {
            y: 32,
            scaleY: 0.94,
            transformOrigin: 'top center',
            autoAlpha: 0,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          })
          .from(
            '.paper-greeting, .paper-text, .paper-sig, .wax-seal-btn',
            {
              y: 12,
              autoAlpha: 0,
              duration: 0.42,
              stagger: 0.12,
              ease: 'power2.out',
              clearProps: 'transform,opacity,visibility',
            },
            '-=0.25'
          );
      }

      // Music embed / music box card
      if (gsap.utils.toArray('.yt-box, .music-box-card').length) {
        gsap.from('.yt-box, .music-box-card', {
          y: 26,
          scale: 0.95,
          autoAlpha: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });
      }

      // Action buttons stagger up
      if (gsap.utils.toArray('.scr .btn-row .btn').length) {
        tl.from(
          '.scr .btn-row .btn',
          {
            y: 16,
            autoAlpha: 0,
            duration: 0.4,
            stagger: 0.08,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.2'
        );
      }

      ScrollTrigger.refresh();
    }, containerRef);

    return () => ctx.revert();
  }, [screen]);

  // Extra pop when revealing the secret P.S. note
  useEffect(() => {
    if (!psRevealed || prefersReducedMotion()) return;
    gsap.from('.ps-reveal', {
      y: 12,
      scale: 0.96,
      autoAlpha: 0,
      duration: 0.42,
      ease: 'back.out(1.6)',
      clearProps: 'transform,opacity,visibility',
    });
  }, [psRevealed]);

  // Preview badge slide-in on mount
  useLayoutEffect(() => {
    if (!isPreview || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.wm-badge', {
        x: 24,
        autoAlpha: 0,
        duration: 0.5,
        ease: 'back.out(1.6)',
        clearProps: 'transform,opacity,visibility',
      });
    }, containerRef);
    return () => ctx.revert();
  }, [isPreview]);

  // Persistent bottom story nav entrance
  const showNav = screen !== 'knock' && screen !== 'nope';
  useEffect(() => {
    if (!showNav || prefersReducedMotion()) return;
    const nav = containerRef.current?.querySelector('.story-nav');
    if (!nav) return;
    gsap.fromTo(
      nav,
      { y: 26, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45, ease: 'back.out(1.5)', clearProps: 'transform,opacity,visibility' }
    );
  }, [showNav]);

  // Tree wish toast elastic pop
  useEffect(() => {
    if (!wishMessage || prefersReducedMotion()) return;
    const el = containerRef.current?.querySelector('.wish-pop');
    if (!el) return;
    gsap.fromTo(
      el,
      { y: 14, scale: 0.88, autoAlpha: 0 },
      { y: 0, scale: 1, autoAlpha: 1, duration: 0.42, ease: 'back.out(1.8)', clearProps: 'transform,opacity,visibility' }
    );
  }, [wishMessage]);

  // Polaroid lightbox zoom pop-in
  useEffect(() => {
    if (!zoomItem || prefersReducedMotion()) return;
    const card = containerRef.current?.querySelector('.lightbox-card');
    if (!card) return;
    gsap.fromTo(
      card,
      { scale: 0.8, y: 24, autoAlpha: 0, rotation: -3 },
      { scale: 1, y: 0, autoAlpha: 1, rotation: 0, duration: 0.42, ease: 'back.out(1.6)', clearProps: 'transform,opacity,visibility' }
    );
  }, [zoomItem]);

  // Celebratory tree pulse + GSAP radiant glow once gifts light up the tree
  useEffect(() => {
    if (screen !== 'gifts' || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      if (openedCount > 0) {
        gsap.to('.tree-twinkle', {
          opacity: 0.42,
          duration: 0.75,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          stagger: 0.16,
        });
      }

      if (allOpened) {
        gsap.fromTo(
          '.tree-btn',
          { scale: 0.92 },
          { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' }
        );
        gsap.to('.tree-btn', {
          filter: 'brightness(1.25) saturate(1.32) drop-shadow(0 0 40px rgba(255, 224, 138, 1))',
          duration: 1.4,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [allOpened, openedCount, screen]);

  // Subtle heartbeat pulse on unopened wax seal & gentle float on status pills
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      if (screen === 'letter' && !psRevealed && gsap.utils.toArray('.wax-seal-btn').length) {
        gsap.to('.wax-seal-btn', {
          scale: 1.05,
          duration: 0.85,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 0.7,
        });
      }

      if (gsap.utils.toArray('.countdown-pill, .tree-progress').length) {
        gsap.to('.countdown-pill, .tree-progress', {
          y: -4,
          duration: 1.6,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 0.5,
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [screen, psRevealed]);

  const handleOpenGift = (giftKey, targetScreen) => {
    setOpenedGifts((prev) => {
      const next = { ...prev, [giftKey]: true };
      if (next.memories && next.letter && next.music && !allOpened) {
        setTimeout(() => onCelebrate?.(), 180);
      }
      return next;
    });
    onBurst?.();
    go(targetScreen);
  };

  const handleTreeClick = (e) => {
    if (!allOpened) {
      setWishMessage(`Open all 3 gifts to light up the tree! (${openedCount}/3)`);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    onBurst?.(rect.left + rect.width / 2, rect.top + 36, 56);
    onCelebrate?.();
    setWishMessage('✨ Make a Christmas wish — it’s already twinkling! ✨');
  };

  const handleNext = () => {
    const idx = ORDER.indexOf(screen);
    if (idx === -1) return go('merry');
    const next = ORDER[(idx + 1) % ORDER.length];
    go(next);
  };

  const handleBack = () => {
    if (screen === 'nope') return go('knock');
    const idx = ORDER.indexOf(screen);
    if (idx <= 0) return go('knock');
    go(ORDER[idx - 1]);
  };

  const handleWatchAgain = () => {
    setPsRevealed(false);
    setWishMessage('');
    setOpenedGifts({ memories: false, letter: false, music: false });
    go('knock');
  };

  // Single featured hero Polaroid for the "Merry Christmas" screen
  const renderPolaroids = () => {
    const firstIdx = data.photos?.[0] ? 0 : data.photos?.findIndex(Boolean);
    const i = firstIdx >= 0 ? firstIdx : 0;
    const photo = data.photos?.[i];
    const caption = data.captions?.[i] || DEFAULT_CAPTIONS[i] || '';
    return (
      <div className="pols flex justify-center w-full mt-[18px] mb-3 mx-auto p-1">
        <figure
          className="pol pol-hero m-0 w-[min(260px,74vw)] sm:w-[min(290px,78vw)] bg-[#fffdf8] p-[11px] pb-8 sm:p-[13px] sm:pb-10 rounded-[3px] shadow-[0_14px_30px_rgba(0,0,0,0.38)] text-[#3a2a20] cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={`View featured memory: ${caption}`}
          onClick={() => setZoomItem({ src: photo?.full || null, caption, fallbackIndex: i })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setZoomItem({ src: photo?.full || null, caption, fallbackIndex: i });
            }
          }}
        >
          {photo?.full ? (
            <img className="w-full aspect-square object-cover block rounded-[2px] bg-[#1f6a4d]" src={photo.full} alt={caption} />
          ) : (
            <DefaultPolaroidArt index={i} />
          )}
          <figcaption
            className="text-2xl sm:text-[25px] font-semibold mt-[9px] sm:mt-2.5 text-center leading-tight text-[#36251b]"
            style={{ fontFamily: 'var(--font-hand)' }}
          >
            {caption}
          </figcaption>
        </figure>
      </div>
    );
  };

  // 6-card 3x2 Polaroid collage interleaving 3 adorable preset cards with the user's 3 photos
  const momentsCards = [
    { key: 'for-you', src: forYouImg, caption: 'for you', fallbackIndex: 0 },
    {
      key: 'user-0',
      src: data.photos?.[0]?.full || null,
      caption: data.captions?.[0] || DEFAULT_CAPTIONS[0] || 'that day',
      fallbackIndex: 0,
    },
    { key: 'merry-cat', src: merryCatImg, caption: 'merry christmas', fallbackIndex: 1 },
    {
      key: 'user-1',
      src: data.photos?.[1]?.full || null,
      caption: data.captions?.[1] || DEFAULT_CAPTIONS[1] || 'still smiling',
      fallbackIndex: 1,
    },
    { key: 'hug-kitten', src: hugKittenImg, caption: 'sending a hug', fallbackIndex: 2 },
    {
      key: 'user-2',
      src: data.photos?.[2]?.full || null,
      caption: data.captions?.[2] || DEFAULT_CAPTIONS[2] || 'more of this',
      fallbackIndex: 2,
    },
  ];

  const renderMomentsCollage = () => (
    <div className="pols grid grid-cols-3 gap-x-3 gap-y-4 sm:gap-x-7 sm:gap-y-6 w-full max-w-[780px] mt-2 mx-auto px-1.5 pt-2 pb-4 sm:px-4 sm:pt-3 sm:pb-4 items-start">
      {momentsCards.map((item) => (
        <figure
          key={item.key}
          className="pol pol-portrait m-0 w-full bg-white p-[6px] pb-[20px] sm:p-[11px] sm:pb-[30px] rounded-[2px] shadow-[0_16px_36px_rgba(0,0,0,0.44)] text-[#3a2a20] cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={`View moment: ${item.caption}`}
          onClick={() =>
            setZoomItem({ src: item.src, caption: item.caption, fallbackIndex: item.fallbackIndex })
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setZoomItem({ src: item.src, caption: item.caption, fallbackIndex: item.fallbackIndex });
            }
          }}
        >
          {item.src ? (
            <img className="w-full aspect-[3/3.25] object-cover block rounded-[1px] bg-[#1f6a4d]" src={item.src} alt={item.caption} />
          ) : (
            <DefaultPolaroidArt index={item.fallbackIndex} />
          )}
          <figcaption
            className="text-[clamp(13px,3.8vw,18px)] sm:text-[clamp(20px,2.5vw,26px)] font-semibold mt-[6px] sm:mt-[10px] text-center leading-tight text-[#1f1713]"
            style={{ fontFamily: 'var(--font-hand)' }}
          >
            {item.caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );

  const btnGold =
    'btn btn-gold cursor-pointer font-extrabold text-[17px] border-0 rounded-full px-6 py-3 inline-flex items-center justify-center gap-2 transition hover:brightness-105';
  const btnGoldSm =
    'btn btn-gold btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105';
  const btnCream =
    'btn btn-cream cursor-pointer font-extrabold text-[17px] border-0 rounded-full px-6 py-3 inline-flex items-center justify-center gap-2 transition hover:brightness-105';
  const btnCreamSm =
    'btn btn-cream btn-sm cursor-pointer font-extrabold text-sm border-0 rounded-full px-4 py-[9px] inline-flex items-center justify-center gap-2 transition hover:brightness-105';

  return (
    <div ref={containerRef}>
      {isPreview && (
        <div className="wm-badge fixed top-12 right-12 z-[45] text-[9px] font-extrabold tracking-[1.5px] uppercase backdrop-blur-md pointer-events-none text-zinc-400">
          Preview
        </div>
      )}

      {/* Screen 2: Knock Knock */}
      {screen === 'knock' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <div className="art-wrap w-[clamp(190px,46vw,240px)] rounded-[18px] overflow-hidden mx-auto mb-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.34)] will-change-transform">
            <img src={santaKnockGif} alt="Animated waving Santa Claus" className="w-full h-auto block" />
          </div>
          <h1>Knock, knock {data.receiver}!</h1>
          <p className="subtitle text-[17px] max-w-[520px] text-center mx-auto mb-3.5 opacity-95 leading-snug">
            {data.sender} left a little Christmas surprise at your door.
          </p>
          <div className="btn-row flex flex-wrap gap-3.5 justify-center mt-[18px]">
            <button type="button" className={btnGold} onClick={() => go('merry')}>
              Open the door
            </button>
            <button type="button" className={btnCream} onClick={() => go('nope')}>
              No
            </button>
          </div>
        </section>
      )}

      {/* Screen 3: Nope */}
      {screen === 'nope' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <div className="art-wrap sad w-[clamp(190px,46vw,240px)] rounded-[18px] overflow-hidden mx-auto mb-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.34)] will-change-transform origin-bottom">
            <img src={sadSantaGif} alt="Sad puppy eyes reaction GIF" className="w-full h-auto block" />
          </div>
          <h1>Santa came all this way…</h1>
          <p className="subtitle text-[17px] max-w-[520px] text-center mx-auto mb-3.5 opacity-95 leading-snug">
            Even Rudolph is giving you the puppy eyes.
          </p>
          <div className="btn-row flex flex-wrap gap-3.5 justify-center mt-[18px]">
            <button type="button" className={btnGold} onClick={() => go('knock')}>
              Okay, go back
            </button>
          </div>
        </section>
      )}

      {/* Screen 4: Merry Christmas Hero */}
      {screen === 'merry' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <h1>Merry Christmas 🎄</h1>
          {renderPolaroids()}
          <p className="hand hand-gold text-[clamp(24px,4.5vw,34px)] font-semibold mt-2.5 mx-auto text-center">
            For {data.receiver}, with love from {data.sender}
          </p>
        </section>
      )}

      {/* Screen 6: Open all three to light the tree */}
      {screen === 'gifts' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <h2>
            {allOpened ? 'You lit up the tree! ✨' : 'Open all three to light the tree'}
          </h2>
          <div className="tree-progress text-sm font-extrabold bg-black/25 px-3.5 py-[5px] rounded-full mb-3">
            {allOpened ? '3 / 3 gifts opened — tap the star!' : `${openedCount} / 3 gifts opened`}
          </div>

          <button
            type="button"
            className={`tree-btn border-0 bg-transparent p-0 cursor-pointer w-[clamp(170px,36vw,240px)] mt-1.5 mb-3 mx-auto relative lit-${openedCount} ${allOpened ? 'lit' : ''
              }`}
            onClick={handleTreeClick}
            aria-label={allOpened ? 'Tap lit Christmas tree to make a wish' : 'Christmas tree'}
          >
            <ChristmasTreeArt lit={allOpened} litCount={openedCount} />
          </button>

          <div className="gifts-row flex flex-wrap justify-center items-end gap-3.5 sm:gap-7 mt-2.5">
            <button
              type="button"
              className={`gift-tile border-0 bg-transparent rounded-[18px] p-1 sm:px-2 sm:py-1.5 w-24 sm:w-[118px] cursor-pointer flex flex-col items-center gap-2.5 font-extrabold text-sm sm:text-[15px] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] will-change-transform ${openedGifts.memories ? 'done text-[#ffe08a]' : 'text-[#f7f3ea]'
                }`}
              onClick={() => handleOpenGift('memories', 'memories')}
            >
              <span className="gift-icon-wrap w-[78px] h-[74px] sm:w-24 sm:h-[92px] flex items-center justify-center">
                <img className="max-w-full max-h-full w-auto h-auto object-contain block" src={giftMemoriesImg} alt="" />
              </span>
              <span>Memories</span>
            </button>

            <button
              type="button"
              className={`gift-tile border-0 bg-transparent rounded-[18px] p-1 sm:px-2 sm:py-1.5 w-24 sm:w-[118px] cursor-pointer flex flex-col items-center gap-2.5 font-extrabold text-sm sm:text-[15px] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] will-change-transform ${openedGifts.letter ? 'done text-[#ffe08a]' : 'text-[#f7f3ea]'
                }`}
              onClick={() => handleOpenGift('letter', 'letter')}
            >
              <span className="gift-icon-wrap w-[78px] h-[74px] sm:w-24 sm:h-[92px] flex items-center justify-center">
                <img className="max-w-full max-h-full w-auto h-auto object-contain block" src={giftLetterImg} alt="" />
              </span>
              <span>Letter</span>
            </button>

            <button
              type="button"
              className={`gift-tile border-0 bg-transparent rounded-[18px] p-1 sm:px-2 sm:py-1.5 w-24 sm:w-[118px] cursor-pointer flex flex-col items-center gap-2.5 font-extrabold text-sm sm:text-[15px] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] will-change-transform ${openedGifts.music ? 'done text-[#ffe08a]' : 'text-[#f7f3ea]'
                }`}
              onClick={() => handleOpenGift('music', 'music')}
            >
              <span className="gift-icon-wrap w-[78px] h-[74px] sm:w-24 sm:h-[92px] flex items-center justify-center">
                <img className="max-w-full max-h-full w-auto h-auto object-contain block" src={giftSongImg} alt="" />
              </span>
              <span>Song</span>
            </button>
          </div>

          {wishMessage && (
            <div className="wish-pop mt-3.5 px-[18px] py-2.5 rounded-full bg-[#fff3c4]/95 text-[#6b0616] font-extrabold text-sm shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
              {wishMessage}
            </div>
          )}
        </section>
      )}

      {/* Screen 7: Polaroid Memories Gallery (6-card 3x2 collage) */}
      {screen === 'memories' && (
        <section className="scr min-h-screen px-[18px] pt-[54px] pb-[118px] flex flex-col items-center justify-center relative z-10">
          <h2>Our little moments ❤️</h2>
          {renderMomentsCollage()}
        </section>
      )}

      {/* Screen 8: Letter */}
      {screen === 'letter' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <h2>A note for you</h2>
          <article
            className="paper paper-lined w-full max-w-[580px] h-[min(56vh,410px)] overflow-y-auto overscroll-contain text-[#3a2a20] rounded-lg px-5 py-[22px] pb-[26px] sm:px-[30px] sm:pt-6 sm:pb-[34px] shadow-[0_22px_48px_rgba(0,0,0,0.36)] text-[clamp(23px,4.4vw,28px)] font-semibold text-left relative"
            style={{ fontFamily: 'var(--font-hand)' }}
            data-lenis-prevent
            tabIndex={0}
            aria-label="Scrollable Christmas letter"
          >
            <p className="paper-greeting font-bold text-[#6b0616] m-0 mb-3 text-[clamp(25px,4.8vw,31px)]">
              Dear {data.receiver},
            </p>
            <p className="paper-text whitespace-pre-wrap break-words m-0">{data.letter}</p>
            <div className="paper-sig text-left font-bold text-[#6b0616] mt-6 text-[clamp(25px,4.8vw,31px)]">
              From {data.sender}
            </div>

            {data.ps && data.ps.trim() && (
              <div className="mt-5 pt-2.5 text-center">
                {!psRevealed ? (
                  <button
                    type="button"
                    className="wax-seal-btn border-0 rounded-full text-[#fff6e0] px-5 py-2.5 font-extrabold text-sm cursor-pointer transition hover:scale-105"
                    style={{ fontFamily: 'var(--font-sans)' }}
                    onClick={() => {
                      setPsRevealed(true);
                      onBurst?.();
                    }}
                  >
                    💌 Tap wax seal for secret P.S.
                  </button>
                ) : (
                  <p className="ps-reveal mt-3 mb-0 bg-[#fff3c4] border-l-4 border-[#c8334a] rounded-lg px-3.5 py-2.5 text-left text-[#7d0c20] leading-snug">
                    <strong>P.S.</strong> {data.ps}
                  </p>
                )}
              </div>
            )}
          </article>

        </section>
      )}

      {/* Screen 9: Song */}
      {screen === 'music' && (
        <section className="scr min-h-screen px-4 sm:px-[18px] pt-[76px] sm:pt-[86px] pb-[104px] flex flex-col items-center justify-center relative z-10">
          <h2>Turn it up</h2>
          <div className="art-wrap w-[clamp(145px,40vw,220px)] rounded-[18px] overflow-hidden mx-auto mb-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.34)] will-change-transform shrink-0">
            <img src={snowmanDanceGif} alt="Dancing snowman GIF" className="w-full h-auto block" />
          </div>
          {ytId ? (
            <div className="yt-box w-full max-w-[620px] border-[4px] sm:border-[5px] border-[#f4c55a] rounded-[16px] sm:rounded-[18px] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.42)] bg-black mt-2.5 box-border shrink-0">
              <div className="relative w-full h-0 pb-[56.25%]">
                <iframe
                  key={ytId}
                  src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&playsinline=1&rel=0`}
                  title="Christmas Song"
                  className="absolute inset-0 w-full h-full border-0 block"
                  allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          ) : (
            <div className="music-box-card max-w-[460px] w-full bg-[#fffaf0]/15 border-[1.5px] border-[#ffe08a]/50 backdrop-blur-md rounded-[20px] px-6 py-5 text-center mt-2">
              <p className="m-0 mb-3 text-[17px] font-bold">
                Play Jingle Bells
              </p>
              <button type="button" className={btnGold} onClick={onToggleMusic}>
                {musicPlaying ? '⏸ Pause Jingle Bells' : '▶ Play Jingle Bells'}
              </button>
            </div>
          )}

        </section>
      )}

      {/* Screen 10: Finale */}
      {screen === 'end' && (
        <section className="scr min-h-screen px-[18px] pt-[86px] pb-[104px] flex flex-col items-center justify-center gap-1 relative z-10">
          <div className="art-wrap w-[clamp(210px,44vw,270px)] aspect-square rounded-[10px] overflow-hidden bg-[#ffe6ef] shadow-[0_18px_40px_rgba(0,0,0,0.34)] mx-auto mb-3.5 will-change-transform">
            <img src={endHugGif} alt="Two cute puppies hugging" className="w-full h-full object-cover block" />
          </div>
          <h1>Merry Christmas, {data.receiver}</h1>

          <div className="btn-row flex flex-col items-center gap-3 mt-3">
            <button type="button" className={`${btnCream} min-w-[168px]`} onClick={handleWatchAgain}>
              Watch again
            </button>
            {isPreview ? (
              <button type="button" className={`${btnGold} min-w-[168px]`} onClick={onOpenShare}>
                Generate link
              </button>
            ) : (
              <button type="button" className={`${btnGold} min-w-[168px]`} onClick={onExitToEditor}>
                Create your own
              </button>
            )}
          </div>
        </section>
      )}

      {/* Persistent bottom navigation during playback */}
      {screen !== 'knock' && screen !== 'nope' && (
        <nav
          className={`story-nav fixed bottom-3.5 left-1/2 -translate-x-1/2 flex gap-3 z-[45] ${screen === 'end' ? 'bg-transparent p-0 backdrop-blur-none' : 'bg-black/25 px-2.5 py-[7px] rounded-full backdrop-blur-md'
            }`}
          aria-label="Story navigation"
        >
          <button type="button" className={btnCreamSm} onClick={handleBack}>
            Back
          </button>
          {isPreview && screen !== 'end' && (
            <button type="button" className={btnCreamSm} onClick={onExitToEditor}>
              Edit
            </button>
          )}
          {screen !== 'end' && (
            <button type="button" className={btnGoldSm} onClick={handleNext}>
              Next
            </button>
          )}
        </nav>
      )}

      {/* Polaroid Lightbox Modal */}
      {zoomItem && (
        <div
          className="fixed inset-0 z-[120] bg-[#0a060e]/70 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged Polaroid"
          onClick={() => setZoomItem(null)}
        >
          <figure
            className="lightbox-card bg-[#fffdf8] p-4 pb-6 rounded-lg max-w-[min(92vw,480px)] shadow-[0_26px_60px_rgba(0,0,0,0.55)] text-[#3a2a20] text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {zoomItem.src ? (
              <img src={zoomItem.src} alt={zoomItem.caption} className="w-full max-h-[62vh] object-contain rounded block" />
            ) : (
              <div className="w-[min(76vw,320px)] mx-auto">
                <DefaultPolaroidArt index={zoomItem.fallbackIndex} />
              </div>
            )}
            <figcaption className="text-[28px] font-bold mt-2.5" style={{ fontFamily: 'var(--font-hand)' }}>
              {zoomItem.caption}
            </figcaption>
            <div className="flex flex-wrap gap-3 justify-center mt-3">
              <button type="button" className={btnCreamSm} onClick={() => setZoomItem(null)}>
                Close
              </button>
            </div>
          </figure>
        </div>
      )}
    </div>
  );
}
