import React, { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';

const BULBS = Array.from({ length: 18 }, (_, i) => i);

export default function FairyLights() {
  const lightsRef = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const bulbs = gsap.utils.toArray('i');

      gsap.from(bulbs, {
        y: -18,
        autoAlpha: 0,
        duration: 0.5,
        stagger: { each: 0.035, from: 'center' },
        ease: 'back.out(1.8)',
        clearProps: 'transform,opacity,visibility',
      });

      gsap.to(bulbs, {
        opacity: 0.35,
        scale: 0.9,
        duration: 0.9,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.14, from: 'random' },
      });

      gsap.to(bulbs, {
        rotation: 5,
        transformOrigin: 'top center',
        duration: 1.8,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.1, from: 'edges' },
      });
    }, lightsRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={lightsRef}
      className="lights fixed top-0 left-0 right-0 h-[30px] flex justify-around items-start px-1.5 border-t-2 border-[#456] z-40 pointer-events-none"
      aria-hidden="true"
    >
      {BULBS.map((i) => (
        <i key={i} />
      ))}
    </div>
  );
}
