import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const COLORS = ['#ffe08a', '#f4c55a', '#ff6b81', '#38d39f', '#74b9ff', '#ffffff'];

const SparkleCanvas = forwardRef(function SparkleCanvas(_, ref) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const ctx = canvas.getContext('2d');

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = particlesRef.current;

      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= p.decay;
        p.rot += p.vrot;

        if (p.life <= 0) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'star') {
          ctx.beginPath();
          for (let s = 0; s < 5; s += 1) {
            const outerA = (s * 2 * Math.PI) / 5 - Math.PI / 2;
            const innerA = outerA + Math.PI / 5;
            ctx.lineTo(Math.cos(outerA) * p.size, Math.sin(outerA) * p.size);
            ctx.lineTo(Math.cos(innerA) * (p.size * 0.45), Math.sin(innerA) * (p.size * 0.45));
          }
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'confetti') {
          ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafRef.current = window.requestAnimationFrame(loop);
    };

    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    burst(x = window.innerWidth / 2, y = window.innerHeight * 0.45, count = 48) {
      const shapes = ['star', 'confetti', 'circle'];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.6 + Math.random() * 7.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.6,
          gravity: 0.14,
          life: 1,
          decay: 0.012 + Math.random() * 0.012,
          size: 4 + Math.random() * 5,
          color: COLORS[i % COLORS.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.2,
          shape: shapes[i % shapes.length],
        });
      }
    },
    celebrate() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.burst(w * 0.28, h * 0.36, 36);
      setTimeout(() => this.burst(w * 0.72, h * 0.32, 36), 160);
      setTimeout(() => this.burst(w * 0.5, h * 0.24, 48), 320);
    },
  }));

  return <canvas ref={canvasRef} className="fx-canvas fixed inset-0 w-full h-full pointer-events-none z-[60]" aria-hidden="true" />;
});

export default SparkleCanvas;
