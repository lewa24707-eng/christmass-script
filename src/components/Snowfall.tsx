import { useEffect, useRef } from 'react';

interface SnowfallProps {
  intensity?: 'calm' | 'gentle' | 'festive';
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swayPhase: number;
  swaySpeed: number;
  opacity: number;
  isGoldDust: boolean;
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
            ? 52
            : 96
          : isMobile
            ? 42
            : 78;

    const flakes: Snowflake[] = Array.from({ length: baseCount }, (_, idx) => {
      const depth = Math.random(); // 0 distant -> 1 close
      const isGoldDust = idx % 9 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: isGoldDust
          ? 0.9 + Math.random() * 1.4
          : 0.7 + depth * 2.4,
        speedY: isGoldDust
          ? -(6 + Math.random() * 10)
          : 14 + depth * 32,
        driftX: (Math.random() - 0.5) * 10,
        swayAmp: 6 + depth * 18,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.4 + Math.random() * 0.7,
        opacity: isGoldDust
          ? 0.25 + Math.random() * 0.45
          : 0.22 + depth * 0.56,
        isGoldDust,
      };
    });

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = f.isGoldDust
          ? `rgba(232, 199, 123, ${f.opacity.toFixed(2)})`
          : `rgba(242, 246, 250, ${f.opacity.toFixed(2)})`;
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

      for (const f of flakes) {
        f.swayPhase += f.swaySpeed * dt;
        f.y += f.speedY * dt;
        f.x += (f.driftX + Math.sin(f.swayPhase) * f.swayAmp) * dt * 0.65;

        if (!f.isGoldDust && f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        } else if (f.isGoldDust && f.y < -12) {
          f.y = height + 10;
          f.x = Math.random() * width;
        }

        if (f.x > width + 12) f.x = -12;
        if (f.x < -12) f.x = width + 12;

        if (f.isGoldDust) {
          const glow = ctx.createRadialGradient(
            f.x,
            f.y,
            0,
            f.x,
            f.y,
            f.radius * 3.2
          );
          glow.addColorStop(0, `rgba(246, 226, 174, ${f.opacity.toFixed(2)})`);
          glow.addColorStop(1, 'rgba(232, 199, 123, 0)');
          ctx.beginPath();
          ctx.fillStyle = glow;
          ctx.arc(f.x, f.y, f.radius * 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 246, 250, ${f.opacity.toFixed(2)})`;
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
