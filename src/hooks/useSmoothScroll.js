import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/gsapSetup';

/**
 * Sets up a single Lenis smooth-scroll instance synced directly to GSAP's ticker
 * and ScrollTrigger. Automatically pauses Lenis when a modal or fullscreen intro
 * overlay is active, and respects prefers-reduced-motion.
 */
export function useSmoothScroll({ paused = false } = {}) {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      infinite: false,
    });

    lenisRef.current = lenis;

    // Keep ScrollTrigger in lockstep with Lenis virtual scroll
    lenis.on('scroll', ScrollTrigger.update);

    // Drive Lenis from GSAP's unified RAF ticker
    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Refresh ScrollTrigger whenever window resizes or fonts finish loading
    let alive = true;
    document.fonts?.ready?.then(() => {
      if (alive) ScrollTrigger.refresh();
    });

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (paused) {
      lenis.stop();
    } else {
      lenis.start();
      ScrollTrigger.refresh();
    }
  }, [paused]);

  const scrollToTop = (immediate = false) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate });
    } else {
      window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
    }
  };

  return { lenisRef, scrollToTop };
}
