import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Gift,
  Laugh,
  MessageCircle,
  PenLine,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import forestPortrait from '../assets/images/christmas_forest_portrait_1798139691326.jpg';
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

const LIGHT_BULB_COLORS = [
  '#F6E2AE',
  '#E04D5E',
  '#4EE0A2',
  '#FFD26E',
  '#FFF8E9',
];

function FairyLightsStrip() {
  const bulbs = Array.from({ length: 14 });
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-around overflow-hidden px-1"
    >
      <svg
        className="pointer-events-none absolute inset-x-0 top-0 h-8 w-full text-[#E8C77B]/35"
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
        const color = LIGHT_BULB_COLORS[i % LIGHT_BULB_COLORS.length];
        const drop = i % 2 === 0 ? 'mt-2' : 'mt-3.5';
        return (
          <motion.span
            key={i}
            animate={{ opacity: [0.5, 1, 0.5], scale: [0.9, 1.12, 0.9] }}
            transition={{
              duration: 1.7 + (i % 4) * 0.4,
              delay: (i % 5) * 0.22,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`${drop} block h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3`}
            style={{
              backgroundColor: color,
              boxShadow: `0 0 10px ${color}, 0 0 22px ${color}`,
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
      {/* Pulsing golden aura ring */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0.85, 0.45] }}
        transition={{ duration: 1.65, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#E8C77B]/65 via-[#FFF0BE]/70 to-[#D43F54]/55 blur-md"
      />
      {/* Expanding ripple ring */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.38], opacity: [0.65, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 rounded-full border border-[#F6E2AE]/75"
      />

      <motion.button
        type="button"
        onClick={onClick}
        animate={{ y: [0, -5, 0], scale: [1, 1.04, 1] }}
        transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.09 }}
        whileTap={{ scale: 0.91 }}
        className="relative inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-full border-2 border-[#FFF4CE]/80 bg-gradient-to-r from-[#D4A246] via-[#F8E4A8] to-[#D4A246] px-10 py-3.5 text-sm font-bold tracking-[0.18em] text-[#1D1204] uppercase shadow-[0_12px_34px_rgba(232,199,123,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E9]"
      >
        {/* Continuous diagonal shimmer sweep */}
        <motion.span
          aria-hidden="true"
          animate={{ x: ['-160%', '220%'] }}
          transition={{
            duration: 1.85,
            repeat: Infinity,
            repeatDelay: 0.55,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute inset-y-0 w-16 -skew-x-24 bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />

        <span className="relative z-10">{label}</span>

        <motion.span
          aria-hidden="true"
          animate={{ x: [0, 6, 0] }}
          transition={{ duration: 0.95, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 inline-flex items-center"
        >
          <ArrowRight className="h-5 w-5 stroke-[2.6]" />
        </motion.span>
      </motion.button>
    </div>
  );
}

const FRIENDLY_WISHES = [
  'Hope today is packed with great food, loud laughs, zero stress, and people who make your cheeks hurt from smiling.',
  'Take a real break, sleep in, and pretend calories don’t exist — that’s official holiday law.',
  'Here’s to big wins, good health, peace of mind, and way more stories worth laughing about!',
];

type Step = 0 | 1 | 2 | 3 | 4 | 5;

const stepVariants = {
  initial: { opacity: 0, scale: 0.92, y: 28 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 1.06, y: -24 },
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
  const [activeOrnament, setActiveOrnament] = useState<OrnamentWish | null>(null);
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
      if (next === 5) {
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

  const handleTapOrnament = (item: OrnamentWish) => {
    ensureMusicStarted();
    audioEngine.playOrnamentBell();
    setActiveOrnament(item);
  };

  const handleReplay = () => {
    audioEngine.playSoftTap();
    setCurtainSplitting(false);
    setActiveOrnament(null);
    setShowPunchline(false);
    setStep(0);
  };

  const displayName = wish.sender || wish.recipient || '';
  const currentJoke = CHRISTMAS_JOKES[jokeIdx];

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-gradient-to-b from-[#2A0812] via-[#131C26] to-[#0B231E] text-[#FFF8E9]">
      {/* Hanging twinkling Christmas lights along the top edge */}
      <FairyLightsStrip />

      {/* Crisp lightweight snow & golden sparkle overlay */}
      <Snowfall intensity={step >= 1 ? 'festive' : 'gentle'} />

      {/* Celebratory fireworks behind the greeting steps */}
      {step === 5 && (
        <Fireworks onFireworkBloom={() => audioEngine.playFireworkBloom()} />
      )}

      {/* Top whisper chrome: back button (screens 2-5) + single mute button */}
      <div className="safe-pt fixed inset-x-0 top-7 z-40 flex items-center justify-between px-4 sm:px-6">
        <div>
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8C77B]/35 bg-[#07111D]/78 text-[#F6E2AE] transition-colors hover:border-[#E8C77B]"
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

      {/* STEP 0: Velvet Curtain + Giant Touch-to-Open Gift Box */}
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
              className="absolute inset-y-0 left-0 w-1/2 border-r border-[#E8C77B]/30 bg-gradient-to-r from-[#2D0712] via-[#5A0E22] to-[#3B0A18] shadow-2xl"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.0) 18px, rgba(255,210,140,0.05) 36px)',
              }}
            />

            <motion.div
              aria-hidden="true"
              animate={curtainSplitting ? { x: '102%' } : { x: '0%' }}
              transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
              className="absolute inset-y-0 right-0 w-1/2 border-l border-[#E8C77B]/30 bg-gradient-to-l from-[#2D0712] via-[#5A0E22] to-[#3B0A18] shadow-2xl"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.0) 18px, rgba(255,210,140,0.05) 36px)',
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
                    ? `${wish.sender} sent you a special surprise 🎁`
                    : wish.recipient
                      ? `A special Christmas surprise for ${wish.recipient} 🎁`
                      : 'A Special Christmas Surprise 🎁'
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

      {/* EVENT-DRIVEN FULL-SCREEN STAGE (zero scroll!) */}
      <main className="safe-pb relative z-20 mx-auto flex h-dvh w-full max-w-lg flex-col items-center justify-center px-5 pt-16 pb-8 text-center">
        <AnimatePresence mode="wait">
          {/* STEP 1: Shining Sender Name + Hero Photo + Live Countdown */}
          {step === 1 && (
            <motion.section
              key="step-1"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center justify-between gap-4"
            >
              <div className="flex flex-col items-center">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.2em] text-[#E8C77B] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{wish.sender ? 'Sent just for you' : 'Christmas 2026'}</span>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </p>

                {displayName && (
                  <motion.h1
                    key={displayName}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                    className="font-display mt-1 text-[clamp(2.3rem,10vw,3.6rem)] leading-[1.02] font-semibold text-[#F6E2AE]"
                    style={{
                      textShadow:
                        '0 0 26px rgba(232,199,123,0.5), 0 4px 18px rgba(0,0,0,0.65)',
                    }}
                  >
                    {displayName}
                  </motion.h1>
                )}

                <p className="mt-1 text-[11px] font-medium tracking-[0.22em] text-[#FFF8E9]/78 uppercase">
                  {displayName ? 'wishes you a very' : 'Wishing you a very'}
                </p>

                <h2
                  className="font-display text-[clamp(2.6rem,11vw,4rem)] leading-[0.98] font-semibold text-[#FFF8E9]"
                  style={{
                    textShadow:
                      '0 0 30px rgba(224,77,94,0.42), 0 6px 20px rgba(0,0,0,0.75)',
                  }}
                >
                  Merry Christmas
                </h2>

                <ChristmasCountdown />
              </div>

              <div className="relative h-[220px] w-full max-w-[260px] overflow-hidden rounded-[2rem] border-2 border-[#E8C77B]/60 bg-[#091522] p-1.5 shadow-[0_18px_44px_rgba(0,0,0,0.55)] sm:h-[260px] sm:max-w-[300px]">
                <img
                  src={forestPortrait}
                  alt="Glowing illuminated Christmas tree in a snowy winter forest"
                  className="h-full w-full rounded-[1.6rem] object-cover"
                />
              </div>

              <div className="pt-2">
                <AnimatedNextButton label="Next" onClick={goNext} />
              </div>
            </motion.section>
          )}

          {/* STEP 2: Friendly Message Card */}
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
              <div className="w-full rounded-2xl border border-[#E8C77B]/40 bg-[#0A141E]/90 px-6 py-8 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#E8C77B] uppercase">
                  {wish.recipient ? `Hey ${wish.recipient}!` : 'Just For You'}
                </p>

                {wish.customMessage && (
                  <p className="font-display my-4 border-y border-[#E8C77B]/25 py-3 text-xl italic leading-relaxed text-[#F6E2AE]">
                    “{wish.customMessage}”
                  </p>
                )}

                <div className="mt-4 space-y-3.5">
                  {FRIENDLY_WISHES.map((line, i) => (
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
                    className="font-display mt-5 text-2xl italic text-[#E8C77B]"
                  >
                    — {wish.sender}
                  </motion.p>
                )}
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 3: Interactive Hanging Ornaments */}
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
              <div className="w-full rounded-2xl border border-[#E8C77B]/35 bg-[#250A14]/84 px-5 py-6 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#E8C77B] uppercase">
                  Tap Any Ornament!
                </p>
                <p className="mt-1 text-xs text-[#FFF8E9]/70">
                  Each one hides a Christmas wish or joke
                </p>

                <div className="mt-5 grid grid-cols-4 gap-3.5">
                  {ORNAMENT_WISHES.slice(0, 8).map((item, idx) => {
                    const selected = activeOrnament?.id === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        onClick={() => handleTapOrnament(item)}
                        whileTap={{ scale: 0.88 }}
                        whileHover={{ scale: 1.1 }}
                        aria-label={`Open ornament ${item.title}`}
                        className="group flex flex-col items-center justify-center focus:outline-none"
                      >
                        <span className="h-3 w-px bg-[#E8C77B]/65" />
                        <span
                          className={`flex h-13 w-13 items-center justify-center rounded-full border-2 transition-shadow ${
                            selected
                              ? 'border-[#FFF8E9] shadow-[0_0_20px_rgba(232,199,123,0.9)]'
                              : 'border-[#E8C77B]/55'
                          } ${
                            item.accent === 'gold'
                              ? 'bg-gradient-to-br from-[#F7E3A8] via-[#CFA046] to-[#8C651D] text-[#1A1205]'
                              : 'bg-gradient-to-br from-[#D43F54] via-[#8F1526] to-[#4F0914] text-[#FFF8E9]'
                          }`}
                        >
                          <Gift className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="mt-1 text-[10px] tracking-[0.1em] text-[#FFF8E9]/68">
                          #{idx + 1}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-5 min-h-[82px]">
                  <AnimatePresence mode="wait">
                    {activeOrnament ? (
                      <motion.div
                        key={activeOrnament.id}
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="rounded-xl border border-[#E8C77B]/35 bg-[#0A141E]/90 px-4 py-3"
                      >
                        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#E8C77B] uppercase">
                          {activeOrnament.title}
                        </p>
                        <p className="font-display mt-1 text-lg italic leading-snug text-[#FFF8E9]">
                          “{activeOrnament.text}”
                        </p>
                      </motion.div>
                    ) : (
                      <p className="font-display pt-5 text-lg italic text-[#FFF8E9]/55">
                        Go ahead — pop one open!
                      </p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 4: Holiday Laugh Break (Random Christmas Joke) */}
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
              <div className="w-full rounded-2xl border border-[#E8C77B]/40 bg-[#0F2A24]/90 px-6 py-8 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#E8C77B] uppercase">
                  Holiday Laugh Break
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
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E8C77B]/60 bg-[#07111D]/85 px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F6E2AE] uppercase hover:bg-[#E8C77B]/18"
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
                  className="mt-3 text-xs font-medium tracking-[0.14em] text-[#FFF8E9]/70 uppercase transition-colors hover:text-[#E8C77B]"
                >
                  Tell Another Joke
                </button>
              </div>

              <AnimatedNextButton label="Next" onClick={goNext} />
            </motion.section>
          )}

          {/* STEP 5: Grand Fireworks Finale + Create & Share Your Own */}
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
              <div className="w-full rounded-2xl border border-[#E8C77B]/45 bg-[#08121E]/88 px-6 py-7 shadow-2xl">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#E8C77B] uppercase">
                  Pass The Magic On
                </p>

                <h2 className="font-display mt-2 text-[clamp(2rem,8vw,2.8rem)] leading-tight font-semibold text-[#FFF8E9]">
                  {hasCreatedOwn ? `Ready, ${wish.sender}!` : 'Send It With Your Name'}
                </h2>

                <p className="mt-1.5 text-xs text-[#FFF8E9]/74">
                  {hasCreatedOwn
                    ? 'Tap below to share on WhatsApp or Instagram!'
                    : 'Type your name below to make your own surprise link.'}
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
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E8C77B]/45 bg-[#102A25] px-4 text-xs font-semibold tracking-[0.1em] text-[#F6E2AE] uppercase"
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
                        className="min-h-[48px] w-full rounded-full border border-[#E8C77B]/50 bg-[#050C14] px-5 text-center text-base text-[#FFF8E9] placeholder-[#FFF8E9]/45 focus:border-[#E8C77B] focus:outline-none"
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
                        <span>Create My Surprise Link</span>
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
                    className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-[#FFF8E9]/72 uppercase hover:text-[#E8C77B]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay Gift</span>
                  </button>
                </div>
              </div>

              <p className="text-xs tracking-[0.14em] text-[#FFF8E9]/82">
                Created by Amani{' '}
                <span className="font-semibold text-[#E8C77B]">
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
