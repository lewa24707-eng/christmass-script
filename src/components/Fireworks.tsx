import { useEffect, useRef } from 'react';

interface FireworksProps {
  onFireworkBloom?: () => void;
}

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
  trail: { x: number; y: number }[];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  drag: number;
  gravity: number;
  trail: { x: number; y: number }[];
}

interface ConfettiPiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx: number;
  angle: number;
  spin: number;
  swayPhase: number;
  color: string;
  opacity: number;
}

const GOLD_PALETTES = [
  ['#FFF8E9', '#F6DC8C', '#E8C05A'],
  ['#FFFFFF', '#D8E5F8', '#9FBFF2'],
  ['#FFF0F5', '#F299B0', '#F5D37A'],
  ['#E8D9FF', '#B794F4', '#F6DC8C'],
];

export function Fireworks({ onFireworkBloom }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bloomCallbackRef = useRef(onFireworkBloom);

  useEffect(() => {
    bloomCallbackRef.current = onFireworkBloom;
  }, [onFireworkBloom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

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

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const confettiColors = ['#F5D37A', '#F299B0', '#E8EEF7', '#B794F4', '#FFE7A3'];
    const confettiCount = width < 768 ? 38 : 64;
    const confetti: ConfettiPiece[] = Array.from(
      { length: confettiCount },
      (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        w: 4.5 + Math.random() * 5,
        h: 2.2 + Math.random() * 2.6,
        vy: 22 + Math.random() * 34,
        vx: (Math.random() - 0.5) * 18,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 3.8,
        swayPhase: Math.random() * Math.PI * 2,
        color: confettiColors[idx % confettiColors.length],
        opacity: 0.42 + Math.random() * 0.48,
      })
    );

    const explodeAt = (x: number, y: number, playAudio = true) => {
      const palette =
        GOLD_PALETTES[Math.floor(Math.random() * GOLD_PALETTES.length)];
      const isWillow = Math.random() > 0.45;
      const count = width < 768 ? 44 : 68;

      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = isWillow
          ? 70 + Math.random() * 145
          : 95 + Math.random() * 190;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: isWillow ? 1.7 + Math.random() * 0.7 : 1.15 + Math.random() * 0.55,
          size: isWillow ? 1.4 + Math.random() * 1.4 : 1.7 + Math.random() * 1.6,
          color: palette[i % palette.length],
          drag: isWillow ? 0.965 : 0.972,
          gravity: isWillow ? 88 : 112,
          trail: [],
        });
      }

      if (playAudio && bloomCallbackRef.current) {
        bloomCallbackRef.current();
      }
    };

    const launchRocket = (preferredX?: number) => {
      const x =
        preferredX ?? width * (0.14 + Math.random() * 0.72);
      const targetY = height * (0.14 + Math.random() * 0.32);
      rockets.push({
        x,
        y: height + 10,
        targetY,
        vx: (Math.random() - 0.5) * 32,
        vy: -(390 + Math.random() * 140),
        color: '#F6E2AE',
        trail: [],
      });
    };

    if (prefersReduced) {
      // Static calm golden starlight burst for reduced motion
      const drawStatic = () => {
        ctx.clearRect(0, 0, width, height);
        const centers = [
          [width * 0.24, height * 0.24],
          [width * 0.78, height * 0.2],
          [width * 0.52, height * 0.16],
        ];
        for (const [cx, cy] of centers) {
          for (let i = 0; i < 24; i += 1) {
            const a = (Math.PI * 2 * i) / 24;
            const len = 34 + (i % 3) * 20;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
            ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
            ctx.strokeStyle = 'rgba(232, 199, 123, 0.32)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
        for (const c of confetti) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.angle);
          ctx.globalAlpha = c.opacity * 0.7;
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      };
      drawStatic();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    // Track timeouts for clean teardown on unmount / replay
    const pendingTimeouts: number[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        const idx = pendingTimeouts.indexOf(id);
        if (idx >= 0) pendingTimeouts.splice(idx, 1);
        fn();
      }, ms);
      pendingTimeouts.push(id);
    };

    // Immediate opening celebratory salute
    explodeAt(width * 0.26, height * 0.24, false);
    schedule(() => explodeAt(width * 0.74, height * 0.22, false), 360);
    schedule(() => launchRocket(width * 0.5), 650);

    let nextLaunchAt = performance.now() + 1450;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.045);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (now >= nextLaunchAt) {
        launchRocket();
        if (Math.random() > 0.62) {
          schedule(() => launchRocket(), 280);
        }
        nextLaunchAt = now + 1500 + Math.random() * 1400;
      }

      // Draw drifting gold/ivory confetti
      for (const c of confetti) {
        c.swayPhase += dt * 1.4;
        c.y += c.vy * dt;
        c.x += (c.vx + Math.sin(c.swayPhase) * 16) * dt;
        c.angle += c.spin * dt;

        if (c.y > height + 16) {
          c.y = -12;
          c.x = Math.random() * width;
        }
        if (c.x < -16) c.x = width + 16;
        if (c.x > width + 16) c.x = -16;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.swayPhase)));
        ctx.restore();
      }

      // Update & draw rising rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 8) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 120 * dt;

        for (let t = 0; t < r.trail.length; t += 1) {
          const pt = r.trail[t];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.4 * ((t + 1) / r.trail.length), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(246, 226, 174, ${(0.08 + (t / r.trail.length) * 0.45).toFixed(2)})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF8E9';
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -40) {
          explodeAt(r.x, r.y, true);
          rockets.splice(i, 1);
        }
      }

      // Update & draw firework sparks with warm willow trails
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 6) s.trail.shift();

        s.vx *= Math.pow(s.drag, dt * 60);
        s.vy = s.vy * Math.pow(s.drag, dt * 60) + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const alpha = Math.max(0, 1 - Math.pow(s.life / s.maxLife, 1.35));

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let t = 1; t < s.trail.length; t += 1) {
            ctx.lineTo(s.trail[t].x, s.trail[t].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * 0.48;
          ctx.lineWidth = s.size * 0.72;
          ctx.stroke();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      for (const id of pendingTimeouts) {
        window.clearTimeout(id);
      }
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
