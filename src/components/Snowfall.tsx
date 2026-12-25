import { useEffect, useRef } from 'react';

interface SnowfallProps {
  intensity?: 'calm' | 'gentle' | 'festive';
}

interface SparkleParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swayPhase: number;
  swaySpeed: number;
  opacity: number;
  isChampagne: boolean;
}

export function Snowfall({ intensity = 'gentle' }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let animFrameId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 768;
    const baseCount =
      intensity === 'calm'
        ? isMobile
          ? 28
          : 46
        : intensity === 'festive'
          ? isMobile
            ? 56
            : 96
          : isMobile
            ? 42
            : 76;

    const particles: SparkleParticle[] = Array.from(
      { length: baseCount },
      (_, idx) => {
        const depth = Math.random();
        const isChampagne = idx % 3 !== 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: isChampagne
            ? 1.0 + Math.random() * 1.9
            : 1.0 + depth * 2.2,
          speedY: isChampagne
            ? -(14 + Math.random() * 26)
            : 10 + depth * 22,
          driftX: (Math.random() - 0.5) * 14,
          swayAmp: 7 + depth * 18,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 0.5 + Math.random() * 0.85,
          opacity: isChampagne
            ? 0.34 + Math.random() * 0.48
            : 0.28 + depth * 0.46,
          isChampagne,
        };
      }
    );

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.isChampagne
          ? `rgba(245, 211, 122, ${p.opacity.toFixed(2)})`
          : `rgba(242, 153, 176, ${p.opacity.toFixed(2)})`;
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawStaticFrame();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.swayPhase += p.swaySpeed * dt;
        p.y += p.speedY * dt;
        p.x += (p.driftX + Math.sin(p.swayPhase) * p.swayAmp) * dt * 0.65;

        if (!p.isChampagne && p.y > height + 8) {
          p.y = -8;
          p.x = Math.random() * width;
        } else if (p.isChampagne && p.y < -12) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }

        if (p.x > width + 12) p.x = -12;
        if (p.x < -12) p.x = width + 12;

        if (p.isChampagne) {
          const glow = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.radius * 3.4
          );
          glow.addColorStop(0, `rgba(255, 232, 158, ${p.opacity.toFixed(2)})`);
          glow.addColorStop(1, 'rgba(245, 211, 122, 0)');
          ctx.beginPath();
          ctx.fillStyle = glow;
          ctx.arc(p.x, p.y, p.radius * 3.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 153, 176, ${p.opacity.toFixed(2)})`;
          ctx.fill();
        }
      }

      animFrameId = window.requestAnimationFrame(tick);
    };

    animFrameId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
