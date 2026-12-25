import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup';

const GLYPHS = ['❄', '•', '•'];

export default function Snowfall() {
  const layerRef = useRef(null);

  const flakes = useMemo(() => {
    return Array.from({ length: 45 }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 13 + 29) % 233280) / 233280;

      return {
        id: i,
        glyph: GLYPHS[i % 3],
        left: `${(r1 * 100).toFixed(2)}vw`,
        fontSize: `${(10 + r2 * 16).toFixed(1)}px`,
        opacity: Number((0.35 + r3 * 0.55).toFixed(2)),
        duration: 7 + r2 * 11,
        sway: (r3 - 0.5) * 90,
        startProgress: r3,
      };
    });
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const nodes = gsap.utils.toArray('.flake');
      nodes.forEach((el, idx) => {
        const cfg = flakes[idx];
        const tween = gsap.fromTo(
          el,
          { y: -40, x: 0, rotation: 0 },
          {
            y: () => window.innerHeight + 60,
            x: cfg.sway,
            rotation: cfg.glyph === '❄' ? 360 : 90,
            duration: cfg.duration,
            ease: 'none',
            repeat: -1,
          }
        );
        // Pre-seed position so snowflakes fill the screen immediately on frame 1
        tween.progress(cfg.startProgress);
      });
    }, layerRef);

    return () => ctx.revert();
  }, [flakes]);

  return (
    <div
      ref={layerRef}
      className="snow-layer fixed inset-0 pointer-events-none overflow-hidden z-[2]"
      aria-hidden="true"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="flake fixed -top-10 text-white pointer-events-none select-none will-change-transform"
          style={{
            left: f.left,
            fontSize: f.fontSize,
            opacity: f.opacity,
          }}
        >
          {f.glyph}
        </span>
      ))}
    </div>
  );
}
