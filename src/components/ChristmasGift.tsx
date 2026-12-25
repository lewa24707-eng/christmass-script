import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface ChristmasGiftProps {
  onOpened: () => void;
  onBack?: () => void;
  onTriggerOpenSound: () => void;
  dedicationText?: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  shape: 'dot' | 'diamond' | 'ribbon';
}

export function ChristmasGift({
  onOpened,
  onBack,
  onTriggerOpenSound,
  dedicationText,
}: ChristmasGiftProps) {
  const [isOpening, setIsOpening] = useState(false);
  const [hasBurst, setHasBurst] = useState(false);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasBurst) return;
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = width / 2;
    const originY = height / 2 - 12;
    const colors = ['#FFF8E9', '#F5D37A', '#F299B0', '#C4B5FD', '#E8EEF7'];

    const particles: BurstParticle[] = Array.from({ length: 145 }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
      const speed = 130 + Math.random() * 440;
      const shapeRoll = i % 7;
      return {
        x: originX + (Math.random() - 0.5) * 60,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: shapeRoll === 0 ? 4.5 + Math.random() * 3.5 : 2 + Math.random() * 3.6,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.9,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 6,
        shape:
          shapeRoll === 0 ? 'ribbon' : shapeRoll < 3 ? 'diamond' : 'dot',
      };
    });

    let rafId = 0;
    let last = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      ctx.clearRect(0, 0, width, height);

      let alive = 0;
      for (const p of particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive += 1;

        p.vy += 290 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotSpeed * dt;

        const alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 1.45));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.4);
          ctx.lineTo(p.size * 0.75, 0);
          ctx.lineTo(0, p.size * 1.4);
          ctx.lineTo(-p.size * 0.75, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.9, -p.size * 0.25, p.size * 1.8, p.size * 0.5);
        } else {
          ctx.shadowColor = '#E8C77B';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (alive > 0) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    rafId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasBurst]);

  const handleOpen = () => {
    if (isOpening) return;
    setIsOpening(true);
    setHasBurst(true);
    onTriggerOpenSound();

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    timerRef.current = window.setTimeout(
      () => {
        onOpened();
      },
      prefersReduced ? 320 : 1480
    );
  };

  return (
    <div className="relative z-20 flex min-h-dvh w-full flex-col items-center justify-center px-6 pt-20 pb-14 text-center">
      {/* Burst golden particle overlay */}
      <canvas
        ref={burstCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />

      {/* Quiet introductory text */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: isOpening ? 0 : 1, y: isOpening ? -10 : 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 max-w-md sm:mb-12"
      >
        <p className="font-display text-sm tracking-[0.22em] text-[#E8C77B] uppercase">
          {dedicationText || 'Wrapped with Care'}
        </p>
        <h2 className="font-display mt-3 text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.08] font-medium text-[#FFF8E9] text-balance">
          A 2027 Surprise Awaits
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#E8EEF7]/72 sm:text-base">
          Tap the golden ribbon to kick off your New Year celebration.
        </p>
      </motion.div>

      {/* Interactive 3D gift box */}
      <motion.button
        type="button"
        onClick={handleOpen}
        disabled={isOpening}
        aria-label="Open your Christmas gift"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: 1,
          scale: isOpening ? 1.06 : 1,
        }}
        whileHover={isOpening ? undefined : { scale: 1.045 }}
        whileTap={isOpening ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="group relative flex cursor-pointer items-center justify-center rounded-full p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C77B] focus-visible:ring-offset-4 focus-visible:ring-offset-[#07111D] disabled:cursor-default"
      >
        {/* Ambient golden halo behind the box */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full transition-all duration-1000 ${
            isOpening
              ? 'scale-[2.2] opacity-100'
              : 'animate-gold-halo opacity-60 group-hover:opacity-85'
          }`}
          style={{
            background: isOpening
              ? 'radial-gradient(circle, rgba(255,248,233,0.92) 0%, rgba(232,199,123,0.58) 32%, rgba(232,199,123,0) 70%)'
              : 'radial-gradient(circle, rgba(232,199,123,0.34) 0%, rgba(232,199,123,0.12) 45%, rgba(232,199,123,0) 72%)',
          }}
        />

        {/* Soft floor shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 h-8 w-48 rounded-full bg-black/60 blur-xl transition-transform duration-700 sm:w-56"
          style={{
            transform: isOpening ? 'scale(0.82)' : 'scale(1)',
          }}
        />

        {/* 3D CSS Box Stage */}
        <div
          className={`gift-stage relative flex h-[196px] w-[196px] items-center justify-center sm:h-[228px] sm:w-[228px] ${
            isOpening ? '' : 'animate-gift-float'
          }`}
        >
          <div
            className="gift-cube relative h-[146px] w-[146px] transition-transform duration-700 ease-out sm:h-[168px] sm:w-[168px]"
            style={{
              transform: isOpening
                ? 'rotateX(-14deg) rotateY(-24deg) translateY(28px)'
                : 'rotateX(-18deg) rotateY(-28deg)',
            }}
          >
            {/* Glowing warm light pouring out from inside when open */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[6%] transition-all duration-700"
              style={{
                transform: 'translateY(-36px) translateZ(0px)',
                opacity: isOpening ? 1 : 0,
                background:
                  'radial-gradient(circle at 50% 60%, rgba(255,252,238,0.98) 0%, rgba(246,226,174,0.72) 38%, rgba(232,199,123,0) 78%)',
                filter: 'blur(8px)',
                height: '180%',
                top: '-82%',
              }}
            />

            {/* BASE: Front Face */}
            <div
              className="gift-face gift-box-velvet absolute inset-0 border border-[#E8C77B]/20"
              style={{ transform: 'translateZ(var(--box-half, 73px))' }}
            >
              <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[17%] -translate-x-1/2" />
              <div className="ribbon-gold-h absolute inset-x-0 top-[46%] h-[15%]" />
            </div>

            {/* BASE: Right Face */}
            <div
              className="gift-face gift-box-velvet-dark absolute inset-0 border border-[#E8C77B]/15"
              style={{
                transform: 'rotateY(90deg) translateZ(var(--box-half, 73px))',
              }}
            >
              <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[17%] -translate-x-1/2" />
              <div className="ribbon-gold-h absolute inset-x-0 top-[46%] h-[15%]" />
              <div className="absolute inset-0 bg-black/22" />
            </div>

            {/* BASE: Back Face */}
            <div
              className="gift-face gift-box-velvet-dark absolute inset-0"
              style={{
                transform: 'rotateY(180deg) translateZ(var(--box-half, 73px))',
              }}
            >
              <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[17%] -translate-x-1/2" />
            </div>

            {/* BASE: Left Face */}
            <div
              className="gift-face gift-box-velvet-dark absolute inset-0"
              style={{
                transform: 'rotateY(-90deg) translateZ(var(--box-half, 73px))',
              }}
            >
              <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[17%] -translate-x-1/2" />
            </div>

            {/* BASE: Interior bottom glow */}
            <div
              className="absolute inset-0"
              style={{
                transform: 'rotateX(90deg) translateZ(var(--box-half, 73px))',
                background: isOpening
                  ? 'radial-gradient(circle, #FFF8E9 0%, #E8C77B 55%, #102A25 100%)'
                  : '#061210',
                transition: 'background 450ms ease',
              }}
            />

            {/* LID ASSEMBLY — smoothly lifts & hinges open */}
            <motion.div
              className="gift-cube absolute inset-[-5%] h-[28%] w-[110%]"
              style={{
                transformOrigin: 'center bottom',
                top: '-10%',
              }}
              animate={
                isOpening
                  ? {
                      y: -86,
                      rotateX: 112,
                      rotateZ: -8,
                      opacity: 0.92,
                    }
                  : {
                      y: 0,
                      rotateX: 0,
                      rotateZ: 0,
                      opacity: 1,
                    }
              }
              transition={{
                duration: 0.85,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {/* Lid Front */}
              <div
                className="gift-face gift-box-velvet absolute inset-0 border border-[#E8C77B]/35 shadow-lg"
                style={{ transform: 'translateZ(var(--lid-half, 80px))' }}
              >
                <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" />
              </div>

              {/* Lid Right */}
              <div
                className="gift-face gift-box-velvet-dark absolute inset-0 border border-[#E8C77B]/20"
                style={{
                  transform: 'rotateY(90deg) translateZ(var(--lid-half, 80px))',
                }}
              >
                <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" />
                <div className="absolute inset-0 bg-black/18" />
              </div>

              {/* Lid Back */}
              <div
                className="gift-face gift-box-velvet-dark absolute inset-0"
                style={{
                  transform: 'rotateY(180deg) translateZ(var(--lid-half, 80px))',
                }}
              />

              {/* Lid Left */}
              <div
                className="gift-face gift-box-velvet-dark absolute inset-0"
                style={{
                  transform: 'rotateY(-90deg) translateZ(var(--lid-half, 80px))',
                }}
              />

              {/* Lid Top — centered at y=0 so all four lid rims meet seamlessly */}
              <div
                className="gift-face absolute inset-x-0 top-0 border border-[#E8C77B]/35"
                style={{
                  height: 'var(--lid-depth, 160px)',
                  transformOrigin: 'center center',
                  transform: 'translateY(-50%) rotateX(90deg)',
                  background:
                    'linear-gradient(145deg, #3B2878 0%, #1F1748 65%, #0D0B22 100%)',
                }}
              >
                <div className="ribbon-gold-v absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2" />
                <div className="ribbon-gold-h absolute inset-x-0 top-1/2 h-[16%] -translate-y-1/2" />
              </div>

              {/* Sculpted Golden Satin Bow perched on lid center */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute top-[-32px] left-1/2 flex items-end justify-center"
                style={{
                  transform: 'translateX(-50%) translateZ(0px)',
                  transformStyle: 'preserve-3d',
                }}
                animate={
                  isOpening
                    ? { y: -20, scale: 1.08, opacity: 0.35 }
                    : { y: 0, scale: 1, opacity: 1 }
                }
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                {/* Left upper loop */}
                <span
                  className="ribbon-gold-h block h-11 w-14 rounded-[55%_55%_10%_55%] border border-[#FFF4CE]/55 shadow-lg"
                  style={{
                    transform: 'rotate(-26deg) translateX(6px)',
                    marginRight: '-12px',
                  }}
                />
                {/* Central gold knot */}
                <span
                  className="relative z-10 block h-8 w-8 rounded-full border border-[#FFF8E9]/70 shadow-[0_6px_18px_rgba(0,0,0,0.5)]"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 28%, #FFF3C8 0%, #E8C77B 46%, #9E772B 100%)',
                  }}
                />
                {/* Right upper loop */}
                <span
                  className="ribbon-gold-h block h-11 w-14 rounded-[55%_55%_55%_10%] border border-[#FFF4CE]/55 shadow-lg"
                  style={{
                    transform: 'rotate(26deg) translateX(-6px)',
                    marginLeft: '-12px',
                  }}
                />
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Responsive 3D half-depth CSS variables */}
        <style>{`
          .gift-cube {
            --box-half: 73px;
            --lid-half: 80px;
            --lid-depth: 160px;
            --lid-top-z: 80px;
          }
          @media (min-width: 640px) {
            .gift-cube {
              --box-half: 84px;
              --lid-half: 92px;
              --lid-depth: 184px;
              --lid-top-z: 92px;
            }
          }
        `}</style>
      </motion.button>

      {/* Subtle tap prompt & back link */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isOpening ? 0 : 1 }}
        transition={{ delay: 0.25, duration: 0.5 }}
        className="mt-8 flex flex-col items-center gap-4"
      >
        <button
          type="button"
          onClick={handleOpen}
          disabled={isOpening}
          className="btn-champagne inline-flex min-h-[48px] items-center justify-center rounded-full px-8 py-3 text-xs font-semibold tracking-[0.16em] uppercase whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111D]"
        >
          Tap to Open 2027
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-xs tracking-[0.12em] text-[#FFF8E9]/55 uppercase transition-colors hover:text-[#E8C77B] focus:outline-none focus-visible:underline"
          >
            Back
          </button>
        )}
      </motion.div>
    </div>
  );
}
