import React, { useLayoutEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';

export function PresentOverlay({ receiver, onDone, onBurst }) {
  const overlayRef = useRef(null);
  const wiggleRef = useRef(null);
  const [opening, setOpening] = useState(false);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('h1', { y: -26, autoAlpha: 0, scale: 0.94, duration: 0.55 })
        .from('.subtitle', { y: 12, autoAlpha: 0, duration: 0.38 }, '-=0.25')
        .from('.giftbox-stage', { scale: 0.72, y: 26, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.7)' }, '-=0.2');

      wiggleRef.current = gsap.to('.giftbox-stage', {
        rotation: 4,
        scale: 1.03,
        duration: 0.55,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 0.7,
      });
    }, overlayRef);

    return () => ctx.revert();
  }, []);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    onBurst?.();

    if (prefersReducedMotion()) {
      onDone();
      return;
    }

    wiggleRef.current?.kill();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => onDone() });
      tl.to('.giftbox-stage', { rotation: 0, scale: 1.06, duration: 0.16, ease: 'power2.out' })
        .to('.giftbox-lid', { y: -120, x: -40, rotation: -38, autoAlpha: 0, duration: 0.55, ease: 'power3.out' }, '<')
        .to('.giftbox-bow', { scale: 1.25, duration: 0.25, ease: 'power2.out' }, '<')
        .to('.giftbox-ray', { scale: 18, opacity: 1, duration: 0.6, ease: 'power2.out' }, '<0.05')
        .to(overlayRef.current, { autoAlpha: 0, duration: 0.35, ease: 'power2.inOut' }, '-=0.18');
    }, overlayRef);

    return () => ctx.revert();
  };

  return (
    <div
      ref={overlayRef}
      className="present-overlay-bg fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center"
    >
      <h1>A Christmas surprise{receiver ? ` for ${receiver}` : ''}!</h1>
      <p className="subtitle text-[17px] max-w-[520px] text-center mx-auto mb-3.5 opacity-95 leading-snug">
        Tap the gift box to unwrap it
      </p>
      <div
        className="giftbox-stage relative w-[190px] h-[170px] cursor-pointer my-4 mb-6 will-change-transform"
        role="button"
        tabIndex={0}
        aria-label="Open gift box"
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleOpen();
        }}
      >
        <div className="giftbox-ray absolute left-1/2 top-[40%] w-6 h-6 rounded-full -translate-x-1/2 -translate-y-1/2 scale-0 opacity-0 pointer-events-none" />
        <div className="giftbox-body absolute bottom-0 left-[15px] w-[160px] h-[118px] rounded-t-lg rounded-b-xl shadow-[0_22px_44px_rgba(0,0,0,0.45)] overflow-hidden" />
        <div className="giftbox-lid absolute top-[22px] left-1.5 w-[178px] h-10 rounded-lg shadow-[0_8px_18px_rgba(0,0,0,0.28)]">
          <div className="giftbox-bow absolute -top-6 left-1/2 -translate-x-1/2 text-[46px] leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)]">
            🎀
          </div>
        </div>
      </div>
    </div>
  );
}

export function DoorOverlay({ onDone, onBurst }) {
  const overlayRef = useRef(null);
  const pulseRef = useRef(null);
  const [opening, setOpening] = useState(false);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('h2', { y: -22, autoAlpha: 0, duration: 0.5 })
        .from('.door-frame', { scale: 0.85, y: 24, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.5)' }, '-=0.2')
        .from('.btn', { y: 16, autoAlpha: 0, duration: 0.4, clearProps: 'transform,opacity,visibility' }, '-=0.18');

      pulseRef.current = gsap.to('.door-wreath', {
        scale: 1.1,
        rotation: 6,
        duration: 0.9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 0.6,
      });
    }, overlayRef);

    return () => ctx.revert();
  }, []);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    onBurst?.();

    if (prefersReducedMotion()) {
      onDone();
      return;
    }

    pulseRef.current?.kill();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => onDone() });
      tl.to('.door-leaf', {
        rotationY: -112,
        transformOrigin: 'left center',
        duration: 0.85,
        ease: 'power3.inOut',
      })
        .to(
          '.door-frame',
          {
            scale: 1.08,
            boxShadow: '0 0 0 12px #f7f3ea, 0 0 90px rgba(255,224,138,0.85)',
            duration: 0.65,
            ease: 'power2.out',
          },
          '<0.1'
        )
        .to(overlayRef.current, { autoAlpha: 0, duration: 0.4, ease: 'power2.inOut' }, '-=0.22');
    }, overlayRef);

    return () => ctx.revert();
  };

  return (
    <div
      ref={overlayRef}
      className="door-overlay-bg fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center"
    >
      <h2>Someone&apos;s at the door…</h2>
      <p className="subtitle text-[17px] max-w-[520px] text-center mx-auto mb-3.5 opacity-95 leading-snug">
        Tap the door to unwrap it
      </p>
      <div
        className="door-frame relative w-[210px] h-[300px] rounded-t-[110px] rounded-b-lg my-4 mb-6 cursor-pointer"
        role="button"
        tabIndex={0}
        aria-label="Open the pine door"
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleOpen();
        }}
      >
        <div className="door-leaf absolute inset-0 rounded-t-[108px] rounded-b-md flex flex-col items-center justify-center">
          <span className="door-wreath text-[62px] drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)]">🎀</span>
        </div>
      </div>
    </div>
  );
}
