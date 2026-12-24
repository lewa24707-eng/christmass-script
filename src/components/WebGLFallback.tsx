import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, RotateCcw, Share2 } from 'lucide-react';
import { ORNAMENT_WISHES, type SceneId, type WishData } from '../types';
import { ChristmasCardView } from './ChristmasCardView';
import { ChristmasGift } from './ChristmasGift';
import { Snowfall } from './Snowfall';
import { Fireworks } from './Fireworks';

interface WebGLFallbackProps {
  scene: SceneId;
  wish: WishData;
  cardMode: 'edit' | 'view';
  onGoScene: (s: SceneId) => void;
  onSaveCard: (to: string, from: string, msg: string) => void;
  onSkipCard: () => void;
  onOpenShare: () => void;
  onReplay: () => void;
  onOrnamentSound: () => void;
  onGiftSound: () => void;
  onRevealSound: () => void;
  onFireworkSound: () => void;
}

const WIDE_SCENE = '/src/assets/images/christmas_forest_wide_1798139691907.jpg';
const PORTRAIT_SCENE =
  '/src/assets/images/christmas_forest_portrait_1798139691326.jpg';

export function WebGLFallback({
  scene,
  wish,
  cardMode,
  onGoScene,
  onSaveCard,
  onSkipCard,
  onOpenShare,
  onReplay,
  onOrnamentSound,
  onGiftSound,
  onRevealSound,
  onFireworkSound,
}: WebGLFallbackProps) {
  const [pickedWishIdx, setPickedWishIdx] = useState(0);

  const cycleWish = () => {
    onOrnamentSound();
    setPickedWishIdx((i) => (i + 1) % ORNAMENT_WISHES.length);
  };

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-[#06101C]">
      <img
        src={WIDE_SCENE}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 hidden h-full w-full object-cover opacity-80 md:block"
      />
      <img
        src={PORTRAIT_SCENE}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 block h-full w-full object-cover object-bottom opacity-80 md:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,16,28,0.72) 0%, rgba(6,16,28,0.5) 50%, rgba(6,16,28,0.85) 100%)',
        }}
      />

      <Snowfall intensity={scene === 'finale' ? 'festive' : 'gentle'} />
      {scene === 'finale' && <Fireworks onFireworkBloom={onFireworkSound} />}

      <div className="relative z-20 min-h-dvh w-full">
        <AnimatePresence mode="wait">
          {scene === 'village' && (
            <motion.section
              key="fb-village"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex min-h-dvh flex-col items-center justify-center px-6 text-center"
            >
              <p className="text-xs font-medium tracking-[0.22em] text-[#E8C77B] uppercase">
                {wish.recipient ? `For ${wish.recipient}` : 'Christmas 2026'}
              </p>
              <h1 className="font-display mt-4 text-[clamp(3rem,8vw,5.4rem)] leading-[1.0] font-medium text-[#FFF8E9]">
                Merry Christmas
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-[#FFF8E9]/82">
                Some moments deserve more than an ordinary message. Step into a
                quiet winter world made with love.
              </p>
              <button
                type="button"
                onClick={() => onGoScene('tree')}
                className="btn-champagne mt-9 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase"
              >
                <span>Enter the Christmas World</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.section>
          )}

          {scene === 'tree' && (
            <motion.section
              key="fb-tree"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex min-h-dvh flex-col items-center justify-center px-6 text-center"
            >
              <p className="text-xs font-medium tracking-[0.22em] text-[#E8C77B] uppercase">
                Interactive Wish Tree
              </p>
              <h2 className="font-display mt-3 text-4xl font-medium text-[#FFF8E9] sm:text-5xl">
                {ORNAMENT_WISHES[pickedWishIdx].title}
              </h2>
              <p className="font-display mt-4 max-w-md text-xl italic text-[#FFF8E9]/88">
                “{ORNAMENT_WISHES[pickedWishIdx].text}”
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={cycleWish}
                  className="rounded-full border border-[#E8C77B]/45 bg-[#07111D]/80 px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#F6E2AE] uppercase"
                >
                  Reveal Next Wish
                </button>
                <button
                  type="button"
                  onClick={() => onGoScene('globe')}
                  className="btn-champagne rounded-full px-7 py-3 text-xs font-semibold tracking-[0.15em] uppercase"
                >
                  Continue
                </button>
              </div>
            </motion.section>
          )}

          {scene === 'globe' && (
            <motion.section
              key="fb-globe"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex min-h-dvh flex-col items-center justify-center px-6 text-center"
            >
              <div className="flex h-52 w-52 items-center justify-center rounded-full border border-[#E8C77B]/40 bg-[#0A1828]/65 shadow-[0_0_60px_rgba(232,199,123,0.18)]">
                <span className="font-display text-xl italic text-[#F6E2AE]">
                  Winter Snow Globe
                </span>
              </div>
              <button
                type="button"
                onClick={() => onGoScene('gift')}
                className="btn-champagne mt-8 rounded-full px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase"
              >
                Open the Gift
              </button>
            </motion.section>
          )}

          {scene === 'gift' && (
            <motion.section key="fb-gift" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ChristmasGift
                onOpened={() => onGoScene('card')}
                onBack={() => onGoScene('globe')}
                onTriggerOpenSound={onGiftSound}
              />
            </motion.section>
          )}

          {scene === 'card' && (
            <motion.section key="fb-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ChristmasCardView
                wish={wish}
                initialMode={cardMode}
                onSave={onSaveCard}
                onSkip={onSkipCard}
                onContinueToFinale={() => onGoScene('finale')}
                onRevealSound={onRevealSound}
              />
            </motion.section>
          )}

          {scene === 'finale' && (
            <motion.section
              key="fb-finale"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex min-h-dvh flex-col items-center justify-center px-6 text-center"
            >
              <h2 className="font-display max-w-2xl text-[clamp(2.2rem,5.4vw,3.8rem)] leading-[1.12] font-medium text-[#FFF8E9]">
                May the magic of Christmas stay with you, today and always.
              </h2>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="btn-champagne inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold tracking-[0.15em] uppercase"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share My Greeting</span>
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[#E8C77B]/40 bg-[#07111D]/80 px-7 py-3.5 text-xs font-medium tracking-[0.15em] text-[#FFF8E9] uppercase"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Replay Experience</span>
                </button>
              </div>
              <p className="mt-10 text-xs tracking-[0.14em] text-[#FFF8E9]/55">
                Created by Amani <span className="text-[#E8C77B]">@NexusTechSolutions</span>
              </p>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
