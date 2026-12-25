import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Laugh,
  MessageCircle,
  PenLine,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import galaHero from '../assets/images/new_year_2027_gala_1798230735697.jpg';
import {
  CHRISTMAS_JOKES,
  ORNAMENT_WISHES,
  type AudioState,
  type OrnamentWish,
  type WishData,
} from '../types';
import { audioEngine } from '../utils/audioEngine';
import {
  buildShareMessage,
  buildShareUrl,
  clearBrowserUrlParams,
  readWishFromUrl,
  sanitizeName,
  updateBrowserUrl,
} from '../utils/urlParams';
import { Snowfall } from './Snowfall';
import { Fireworks } from './Fireworks';
import { ChristmasGift } from './ChristmasGift';
import { ChristmasCountdown } from './ChristmasCountdown';
import { MusicController } from './MusicController';
import { ShareController } from './ShareController';

const GALA_BULB_COLORS = [
  '#F5D37A',
  '#F299B0',
  '#E8EEF7',
  '#C4B5FD',
  '#FFE7A3',
];

function GalaLightsStrip() {
  const bulbs = Array.from({ length: 14 });
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-around overflow-hidden px-1"
    >
      <svg
        className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full text-[#F5D37A]/38"
        viewBox="0 0 1000 32"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 4 Q 125 26 250 6 T 500 6 T 750 6 T 1000 4"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
      {bulbs.map((_, i) => {
        const color = GALA_BULB_COLORS[i % GALA_BULB_COLORS.length];
        const drop = i % 2 === 0 ? 'mt-2' : 'mt-3.5';
        return (
          <motion.span
            key={i}
            animate={{ opacity: [0.45, 1, 0.45], scale: [0.88, 1.18, 0.88] }}
            transition={{
              duration: 1.5 + (i % 4) * 0.35,
              delay: (i % 5) * 0.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`${drop} block h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3`}
            style={{
              backgroundColor: color,
              boxShadow: `0 0 12px ${color}, 0 0 24px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
}

interface AnimatedNextButtonProps {
  label: string;
  onClick: () => void;
}

function AnimatedNextButton({ label, onClick }: AnimatedNextButtonProps) {
  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Pulsing champagne & rose-gold aura halo */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [1, 1.26, 1], opacity: [0.45, 0.9, 0.45] }}
        transition={{ duration: 1.55, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#F5D37A]/70 via-[#F299B0]/65 to-[#A78BFA]/65 blur-md"
      />
      {/* Expanding ripple ring */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.42], opacity: [0.7, 0] }}
        transition={{ duration: 1.65, repeat: Infinity, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 rounded-full border border-[#F5D37A]/80"
      />

      <motion.button
        type="button"
        onClick={onClick}
        animate={{ y: [0, -5, 0], scale: [1, 1.045, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.09 }}
        whileTap={{ scale: 0.91 }}
        className="relative inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-full border-2 border-[#FFF8E9]/85 bg-gradient-to-r from-[#E2B24E] via-[#FFF0BE] to-[#E2B24E] px-10 py-3.5 text-sm font-bold tracking-[0.18em] text-[#140E28] uppercase shadow-[0_12px_36px_rgba(245,211,122,0.52)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E9]"
      >
        {/* Continuous diagonal shimmer sweep */}
        <motion.span
          aria-hidden="true"
          animate={{ x: ['-160%', '220%'] }}
          transition={{
            duration: 1.7,
            repeat: Infinity,
            repeatDelay: 0.45,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute inset-y-0 w-16 -skew-x-24 bg-gradient-to-r from-transparent via-white/85 to-transparent"
        />

        <span className="relative z-10">{label}</span>

        <motion.span
          aria-hidden="true"
          animate={{ x: [0, 6, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 inline-flex items-center"
        >
          <ArrowRight className="h-5 w-5 stroke-[2.6]" />
        </motion.span>
      </motion.button>
    </div>
  );
}

const NEW_YEAR_TOAST = [
  'We survived 2026 — honestly, that alone deserves champagne and a standing ovation.',
  'Here’s to 365 brand-new days of big wins, loud laughs, soft mornings, and zero weird plot twists.',
  'May your goals actually stick, your bank account smile, and your favorite people stay right by your side all through 2027!',
];

type Step = 0 | 1 | 2 | 3 | 4 | 5;

const stepVariants = {
  initial: { opacity: 0, scale: 0.9, y: 28 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 1.07, y: -24 },
};

export function ViralChristmasWish() {
  const [wish, setWish] = useState<WishData>(() => readWishFromUrl());
  const [step, setStep] = useState<Step>(0);
  const [curtainSplitting, setCurtainSplitting] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [hasCreatedOwn, setHasCreatedOwn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [igCopied, setIgCopied] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [activeStar, setActiveStar] = useState<OrnamentWish | null>(null);
  const [jokeIdx, setJokeIdx] = useState(() =>
    Math.floor(Math.random() * CHRISTMAS_JOKES.length)
  );
  const [showPunchline, setShowPunchline] = useState(false);
  const [audio, setAudio] = useState<AudioState>(() => ({
    musicEnabled: false,
    sfxEnabled: true,
    isSupported: audioEngine.isSupported(),
    hasError: false,
  }));

  const userMutedRef = useRef(false);

  const ensureMusicStarted = useCallback(() => {
    if (userMutedRef.current) return;
    const ok = audioEngine.startMusic();
    if (ok) {
      setAudio((prev) =>
        prev.musicEnabled ? prev : { ...prev, musicEnabled: true, hasError: false }
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      audioEngine.stopMusic();
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    setAudio((prev) => {
      const nextEnabled = !prev.musicEnabled;
      if (nextEnabled) {
        userMutedRef.current = false;
        audioEngine.setSfxEnabled(true);
        const ok = audioEngine.startMusic();
        return ok
          ? { ...prev, musicEnabled: true, sfxEnabled: true, hasError: false }
          : { ...prev, musicEnabled: false, hasError: true };
      }
      userMutedRef.current = true;
      audioEngine.setSfxEnabled(false);
      audioEngine.stopMusic();
      return { ...prev, musicEnabled: false, sfxEnabled: false };
    });
  }, []);

  const handleGiftOpened = useCallback(() => {
    ensureMusicStarted();
    audioEngine.playGreetingReveal();
    setCurtainSplitting(true);
    window.setTimeout(() => {
      setStep(1);
    }, 620);
  }, [ensureMusicStarted]);

  const goNext = useCallback(() => {
    ensureMusicStarted();
    audioEngine.playOrnamentBell();
    setStep((prev) => {
      const next = Math.min(5, prev + 1) as Step;
      if (next === 1 || next === 5) {
        audioEngine.playFireworkBloom();
      }
      return next;
    });
  }, [ensureMusicStarted]);

  const goBack = useCallback(() => {
    audioEngine.playSoftTap();
    setStep((prev) => (prev > 1 ? ((prev - 1) as Step) : 1));
  }, []);

  const handleQuickNameSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeName(nameInput);
    if (!clean) return;
    ensureMusicStarted();
    audioEngine.playFireworkBloom();
    setWish({
      recipient: '',
      sender: clean,
      customMessage: '',
      isPersonalized: true,
      fromSharedLink: false,
    });
    updateBrowserUrl('', clean, '');
    setHasCreatedOwn(true);
    setNameInput('');
  };

  const shareUrl = buildShareUrl(wish.recipient, wish.sender, wish.customMessage);
  const shareText = buildShareMessage(wish.recipient, wish.sender);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${shareText}\n${shareUrl}`
  )}`;

  const handleQuickCopy = async () => {
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      audioEngine.playSoftTap();
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleInstagramShare = async () => {
    const payload = `${shareText}\n${shareUrl}`;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(payload);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setIgCopied(true);
      audioEngine.playSoftTap();
      window.setTimeout(() => setIgCopied(false), 4500);
    }
  };

  const handleNextJoke = () => {
    ensureMusicStarted();
    audioEngine.playSoftTap();
    setShowPunchline(false);
    setJokeIdx((prev) => {
      let next = Math.floor(Math.random() * CHRISTMAS_JOKES.length);
      if (next === prev) next = (prev + 1) % CHRISTMAS_JOKES.length;
      return next;
    });
  };

  const handleTapStar = (item: OrnamentWish) => {
    ensureMusicStarted();
    audioEngine.playOrnamentBell();
    setActiveStar(item);
  };

  const handleReplay = () => {
    audioEngine.playSoftTap();
    setCurtainSplitting(false);
    setActiveStar(null);
    setShowPunchline(false);
    setStep(0);
  };

  const displayName = wish.sender || wish.recipient || '';
  const currentJoke = CHRISTMAS_JOKES[jokeIdx];

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-gradient-to-b from-[#050814] via-[#150E2F] to-[#0A1428] text-[#FFF8E9]">
      {/* Gala champagne, rose-gold & silver lights along top edge */}
      <GalaLightsStrip />

      {/* Rising golden champagne bubbles & drifting rose-gold sparkles */}
      <Snowfall intensity={step >= 1 ? 'festive' : 'gentle'} />

      {/* Dazzling New Year fireworks across hero & finale steps */}
      {(step === 1 || step === 5) && (
        <Fireworks onFireworkBloom={() => audioEngine.playFireworkBloom()} />
      )}

      {/* Top whisper chrome: back button (steps 2-5) + single mute toggle */}
      <div className="safe-pt fixed inset-x-0 top-7 z-40 flex items-center justify-between px-4 sm:px-6">
        <div>
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#F5D37A]/38 bg-[#09081A]/80 text-[#F6E2AE] transition-colors hover:border-[#F5D37A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <MusicController
          audio={audio}
          onToggleMusic={handleToggleSound}
          onToggleSfx={handleToggleSound}
        />
      </div>

      {/* STEP 0: Midnight Indigo Velvet Curtain + 2027 Surprise Gift Opener */}
      <AnimatePresence>
        {step === 0 && (
          <motion.div
            key="curtain-stage"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
          >
            <motion.div
              aria-hidden="true"
              animate={curtainSplitting ? { x: '-102%' } : { x: '0%' }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
              className="absolute inset-y-0 left-0 w-1/2 border-r border-[#F5D37A]/35 bg-gradient-to-r from-[#090617] via-[#21144A] to-[#120C2E] shadow-2xl"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.0) 18px, rgba(245,211,122,0.06) 36px)',
              }}
            />

            <motion.div
              aria-hidden="true"
              animate={curtainSplitting ? { x: '102%' } : { x: '0%' }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
              className="absolute inset-y-0 right-0 w-1/2 border-l border-[#F5D37A]/35 bg-gradient-to-l from-[#090617] via-[#21144A] to-[#120C2E] shadow-2xl"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.0) 18px, rgba(245,211,122,0.06) 36px)',
              }}
            />

            <motion.div
              animate={
                curtainSplitting
                  ? { opacity: 0, scale: 1.12 }
                  : { opacity: 1, scale: 1 }
              }
              transition={{ duration: 0.45 }}
              className="relative z-10 w-full"
            >
              <ChristmasGift
                dedicationText={
                  wish.sender
                    ? `${wish.sender} sent you a New Year 2027 surprise 🎆`
                    : wish.recipient
                      ? `A special 2027 surprise for ${wish.recipient} 🎆`
                      : 'A Special New Year 2027 Surprise 🎆'
                }
                onTriggerOpenSound={() => {
                  ensureMusicStarted();
                  audioEngine.playGiftOpen();
                }}
                onOpened={handleGiftOpened}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EVENT-DRIVEN FULL-SCREEN GALA STAGE (zero scroll!) */}
      <main className="safe-pb relative z-20 mx-auto flex h-dvh w-full max-w-lg flex-col items-center justify-center px-5 pt-16 pb-8 text-center">
        <AnimatePresence mode="wait">
          {/* STEP 1: Dazzling Happy New Year 2027 Hero + Live Countdown */}
          {step === 1 && (
            <motion.section
              key="step-1"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center justify-between gap-3.5"
            >
              <div className="flex flex-col items-center">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.22em] text-[#F5D37A] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{wish.sender ? 'Cheers to you' : 'Midnight Gala'}</span>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </p>

                {displayName && (
                  <motion.h1
                    key={displayName}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                    className="font-display mt-0.5 text-[clamp(2.1rem,9vw,3.3rem)] leading-[1.02] font-semibold text-[#F6E2AE]"
                    style={{
                      textShadow:
                        '0 0 28px rgba(245,211,122,0.55), 0 4px 18px rgba(0,0,0,0.7)',
                    }}
                  >
                    {displayName}
                  </motion.h1>
                )}

                <p className="mt-0.5 text-[11px] font-medium tracking-[0.24em] text-[#E8EEF7]/80 uppercase">
                  {displayName ? 'wishes you a dazzling' : 'Wishing you a dazzling'}
                </p>

                <motion.h2
                  animate={{ scale: [1, 1.025, 1] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="font-display text-[clamp(2.4rem,10vw,3.8rem)] leading-[0.98] font-semibold text-[#FFF8E9]"
                  style={{
                    textShadow:
                      '0 0 32px rgba(242,153,176,0.45), 0 6px 22px rgba(0,0,0,0.8)',
                  }}
                >
                  Happy New Year
                </motion.h2>

                <motion.p
                  animate={{ opacity: [0.85, 1, 0.85] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="font-display mt-0.5 bg-gradient-to-r from-[#F5D37A] via-[#FFF4D2] to-[#F299B0] bg-clip-text text-[clamp(2.6rem,11vw,3.9rem)] leading-none font-bold tracking-[0.06em] text-transparent"
                  style={{ filter: 'drop-shadow(0 0 18px rgba(245,211,122,0.4))' }}
                >
                  2027
                </motion.p>

                <ChristmasCountdown />
              </div>

              <div className="relative h-[200px] w-full max-w-[260px] overflow-hidden rounded-[2rem] border-2 border-[#F5D37A]/60 bg-[#070616] p-1.5 shadow-[0_18px_46px_rgba(0,0,0,0.65)] sm:h-[240px] sm:max-w-[290px]">
                <img
                  src={galaHero}
                  alt="Golden champagne fireworks bursting over a glowing midnight city skyline"
                  className="h-full w-full rounded-[1.6rem] object-cover"
                />
              </div>

              <div className="pt-1.5">
                <AnimatedNextButton label="Next" onClick={goNext} />
              </div>
            </motion.section>
          )}

          {/* STEP 2: Champagne Toast & Friendly New Year Message */}
          {step === 2 && (
            <motion.section
              key="step-2"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-6"
            >
              <div className="w-full rounded-2xl border border-[#F5D37A]/40 bg-[#0C0B20]/90 px-6 py-8 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.24em] text-[#F5D37A] uppercase">
                  {wish.recipient ? `Cheers, ${wish.recipient}!` : 'A Toast To 2027'}
                </p>

                {wish.customMessage && (
                  <p className="font-display my-4 border-y border-[#F5D37A]/25 py-3 text-xl italic leading-relaxed text-[#F6E2AE]">
                    “{wish.customMessage}”
                  </p>
                )}

                <div className="mt-4 space-y-3.5">
                  {NEW_YEAR_TOAST.map((line, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.14 + i * 0.18, duration: 0.45 }}
                      className="font-display text-[1.24rem] leading-relaxed text-[#FFF8E9]/94 sm:text-[1.36rem]"
                    >
                      {line}
                    </motion.p>
                  ))}
                </div>

                {wish.sender && (
                  <motion.p
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.72, duration: 0.4 }}
                    className="font-display mt-5 text-2xl italic text-[#F5D37A]"
                  >
                    — {wish.sender}
                  </motion.p>
                )}
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 3: Interactive 2027 Fortune Stars */}
          {step === 3 && (
            <motion.section
              key="step-3"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-6"
            >
              <div className="w-full rounded-2xl border border-[#F5D37A]/38 bg-[#181036]/86 px-5 py-6 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#F5D37A] uppercase">
                  Pick Your 2027 Fortune Star!
                </p>
                <p className="mt-1 text-xs text-[#E8EEF7]/74">
                  Tap any glowing star to reveal your vibe for the year
                </p>

                <div className="mt-5 grid grid-cols-4 gap-3.5">
                  {ORNAMENT_WISHES.slice(0, 8).map((item, idx) => {
                    const selected = activeStar?.id === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        onClick={() => handleTapStar(item)}
                        whileTap={{ scale: 0.86 }}
                        whileHover={{ scale: 1.12, rotate: 8 }}
                        aria-label={`Reveal fortune ${item.title}`}
                        className="group flex flex-col items-center justify-center focus:outline-none"
                      >
                        <span
                          className={`flex h-13 w-13 items-center justify-center rounded-full border-2 transition-shadow ${
                            selected
                              ? 'border-[#FFF8E9] shadow-[0_0_24px_rgba(245,211,122,0.95)]'
                              : 'border-[#F5D37A]/55'
                          } ${
                            item.accent === 'gold'
                              ? 'bg-gradient-to-br from-[#FFF0BE] via-[#E2B24E] to-[#9E721D] text-[#140E28]'
                              : 'bg-gradient-to-br from-[#F9B4C7] via-[#C94B7C] to-[#4C1D63] text-[#FFF8E9]'
                          }`}
                        >
                          <Star className="h-5 w-5 fill-current" aria-hidden="true" />
                        </span>
                        <span className="mt-1.5 text-[10px] tracking-[0.1em] text-[#E8EEF7]/72">
                          #{idx + 1}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-5 min-h-[84px]">
                  <AnimatePresence mode="wait">
                    {activeStar ? (
                      <motion.div
                        key={activeStar.id}
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="rounded-xl border border-[#F5D37A]/35 bg-[#09081A]/90 px-4 py-3"
                      >
                        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#F5D37A] uppercase">
                          {activeStar.title}
                        </p>
                        <p className="font-display mt-1 text-lg italic leading-snug text-[#FFF8E9]">
                          “{activeStar.text}”
                        </p>
                      </motion.div>
                    ) : (
                      <p className="font-display pt-5 text-lg italic text-[#E8EEF7]/55">
                        Tap a star to unlock your 2027 prediction!
                      </p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 4: New Year Laugh Break (Random Joke) */}
          {step === 4 && (
            <motion.section
              key="step-4"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-6"
            >
              <div className="w-full rounded-2xl border border-[#F5D37A]/40 bg-[#0D1A33]/90 px-6 py-8 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#F5D37A] uppercase">
                  New Year Laugh Break
                </p>

                <p className="font-display mt-4 text-[1.5rem] leading-snug text-[#FFF8E9] sm:text-[1.7rem]">
                  {currentJoke.setup}
                </p>

                <div className="mt-5 min-h-[68px]">
                  <AnimatePresence mode="wait">
                    {showPunchline ? (
                      <motion.p
                        key={`punch-${jokeIdx}`}
                        initial={{ opacity: 0, scale: 0.9, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="font-display text-[1.45rem] italic text-[#F6E2AE]"
                      >
                        {currentJoke.punchline}
                      </motion.p>
                    ) : (
                      <motion.button
                        key="show-punch"
                        type="button"
                        onClick={() => {
                          ensureMusicStarted();
                          audioEngine.playSoftTap();
                          setShowPunchline(true);
                        }}
                        whileTap={{ scale: 0.94 }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#F5D37A]/60 bg-[#09081A]/85 px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F6E2AE] uppercase hover:bg-[#F5D37A]/18"
                      >
                        <Laugh className="h-4 w-4" aria-hidden="true" />
                        <span>Reveal Punchline</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={handleNextJoke}
                  className="mt-3 text-xs font-medium tracking-[0.14em] text-[#E8EEF7]/72 uppercase transition-colors hover:text-[#F5D37A]"
                >
                  Tell Another Joke
                </button>
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 5: Grand 2027 Fireworks Finale + WhatsApp & Instagram Share */}
          {step === 5 && (
            <motion.section
              key="step-5"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-5"
            >
              <div className="w-full rounded-2xl border border-[#F5D37A]/48 bg-[#09081A]/88 px-6 py-7 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#F5D37A] uppercase">
                  Share The 2027 Energy
                </p>

                <h2 className="font-display mt-2 text-[clamp(2rem,8vw,2.75rem)] leading-tight font-semibold text-[#FFF8E9]">
                  {hasCreatedOwn ? `Ready, ${wish.sender}!` : 'Send It With Your Name'}
                </h2>

                <p className="mt-1.5 text-xs text-[#E8EEF7]/76">
                  {hasCreatedOwn
                    ? 'Tap below to share on WhatsApp or Instagram!'
                    : 'Type your name to create your own 2027 surprise link.'}
                </p>

                <div className="mt-5">
                  {hasCreatedOwn ? (
                    <div className="flex flex-col gap-2.5">
                      <motion.a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        animate={{ scale: [1, 1.035, 1] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1CA851] px-5 text-xs font-bold tracking-[0.14em] text-white uppercase shadow-[0_10px_28px_rgba(28,168,81,0.45)]"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Share on WhatsApp</span>
                      </motion.a>

                      <a
                        href="https://www.instagram.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleInstagramShare}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] px-5 text-xs font-bold tracking-[0.14em] text-white uppercase shadow-[0_10px_28px_rgba(225,48,108,0.38)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        >
                          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                        </svg>
                        <span>Share on Instagram</span>
                      </a>

                      {igCopied && (
                        <p
                          role="status"
                          className="text-center text-[11px] text-[#F6E2AE]"
                        >
                          Copied! Paste it into your Instagram DM or Story Link Sticker.
                        </p>
                      )}

                      <div className="flex items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleQuickCopy}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F5D37A]/45 bg-[#1B133D] px-4 text-xs font-semibold tracking-[0.1em] text-[#F6E2AE] uppercase"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNameInput(wish.sender);
                            setHasCreatedOwn(false);
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#FFF8E9]/22 px-4 text-xs font-medium tracking-[0.1em] text-[#FFF8E9]/85 uppercase"
                        >
                          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleQuickNameSubmit}
                      className="flex flex-col gap-3"
                    >
                      <input
                        type="text"
                        value={nameInput}
                        maxLength={40}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Enter your name here..."
                        aria-label="Enter your name to personalize and share"
                        className="min-h-[48px] w-full rounded-full border border-[#F5D37A]/55 bg-[#050814] px-5 text-center text-base text-[#FFF8E9] placeholder-[#E8EEF7]/45 focus:border-[#F5D37A] focus:outline-none"
                      />
                      <motion.button
                        type="submit"
                        disabled={!nameInput.trim()}
                        animate={
                          nameInput.trim()
                            ? { scale: [1, 1.035, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 1.4, repeat: Infinity }}
                        className="btn-champagne inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 text-xs font-bold tracking-[0.16em] uppercase disabled:opacity-45"
                      >
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Create My 2027 Link</span>
                      </motion.button>
                    </form>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-5 border-t border-[#FFF8E9]/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsShareOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-[#F6E2AE] uppercase hover:text-[#FFF8E9]"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-[#E8EEF7]/72 uppercase hover:text-[#F5D37A]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay Surprise</span>
                  </button>
                </div>
              </div>

              <p className="text-xs tracking-[0.14em] text-[#E8EEF7]/84">
                Created by Amani{' '}
                <span className="font-semibold text-[#F5D37A]">
                  @NexusTechSolutions
                </span>
              </p>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Detailed Share / Custom Link Dialog */}
      <ShareController
        isOpen={isShareOpen}
        wish={wish}
        onClose={() => setIsShareOpen(false)}
        onPersonalizeNew={() => {
          clearBrowserUrlParams();
          setIsShareOpen(false);
          setHasCreatedOwn(false);
          setNameInput('');
        }}
      />
    </div>
  );
}
