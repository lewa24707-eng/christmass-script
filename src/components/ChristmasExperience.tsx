import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ORNAMENT_WISHES,
  type AudioState,
  type OrnamentWish,
  type SceneId,
  type WishData,
} from '../types';
import { detectDeviceCapabilities } from '../utils/deviceQuality';
import { audioEngine } from '../utils/audioEngine';
import {
  clearBrowserUrlParams,
  readWishFromUrl,
  updateBrowserUrl,
} from '../utils/urlParams';
import { ChristmasWorld } from '../three/ChristmasWorld';
import { SceneLoading } from './SceneLoading';
import { MusicController } from './MusicController';
import { ChristmasCardView } from './ChristmasCardView';
import { ShareController } from './ShareController';
import { WebGLFallback } from './WebGLFallback';
import { ChristmasCountdown } from './ChristmasCountdown';
import { QuickNameBar } from './QuickNameBar';

export function ChristmasExperience() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<ChristmasWorld | null>(null);

  const [caps] = useState(() => detectDeviceCapabilities());
  const [webglActive, setWebglActive] = useState(() => caps.webglAvailable);
  const [loading, setLoading] = useState(() => caps.webglAvailable);
  const [scene, setScene] = useState<SceneId>('village');
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [wish, setWish] = useState<WishData>(() => readWishFromUrl());
  const [cardMode, setCardMode] = useState<'edit' | 'view'>(() =>
    readWishFromUrl().fromSharedLink ? 'view' : 'edit'
  );
  const [activeOrnament, setActiveOrnament] = useState<OrnamentWish | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<number[]>([]);
  const discoveredCount = discoveredIds.length;
  const [isOpeningGift, setIsOpeningGift] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [audio, setAudio] = useState<AudioState>(() => ({
    musicEnabled: false,
    sfxEnabled: true,
    isSupported: audioEngine.isSupported(),
    hasError: false,
  }));

  const userMutedRef = useRef(false);
  const isOpeningGiftRef = useRef(isOpeningGift);
  isOpeningGiftRef.current = isOpeningGift;
  const wishRef = useRef(wish);
  wishRef.current = wish;

  const ensureMusicStarted = useCallback(() => {
    if (userMutedRef.current) return;
    const ok = audioEngine.startMusic();
    if (ok) {
      setAudio((prev) =>
        prev.musicEnabled ? prev : { ...prev, musicEnabled: true, hasError: false }
      );
    }
  }, []);

  // Music weaves in automatically on the visitor's very first interaction anywhere
  useEffect(() => {
    if (!audioEngine.isSupported()) return;
    const unlock = () => ensureMusicStarted();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    window.addEventListener('wheel', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('wheel', unlock);
    };
  }, [ensureMusicStarted]);

  const glideToZone = useCallback((next: SceneId) => {
    setActiveOrnament(null);
    setIsCardOpen(false);
    if (next === 'gift') {
      setIsOpeningGift(false);
      worldRef.current?.resetGift();
    }
    setScene(next);
    worldRef.current?.scrollToZone(next);
  }, []);

  const handleOpenCardOverlay = useCallback(
    (mode?: 'edit' | 'view') => {
      ensureMusicStarted();
      audioEngine.playGreetingReveal();
      setCardMode(
        mode ?? (wishRef.current.fromSharedLink ? 'view' : 'edit')
      );
      setIsCardOpen(true);
    },
    [ensureMusicStarted]
  );

  const handleOpenGift = useCallback(() => {
    if (isOpeningGiftRef.current) return;
    setIsOpeningGift(true);
    ensureMusicStarted();
    audioEngine.playGiftOpen();

    if (worldRef.current) {
      worldRef.current.openGift(() => {
        setIsOpeningGift(false);
        setCardMode(wishRef.current.fromSharedLink ? 'view' : 'edit');
        setIsCardOpen(true);
      });
    }
  }, [ensureMusicStarted]);

  // Mount Three.js continuous looping 3D world once
  useEffect(() => {
    if (!caps.webglAvailable || !mountRef.current) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let world: ChristmasWorld | null = null;
    try {
      world = new ChristmasWorld(
        mountRef.current,
        caps.defaultQuality,
        caps.isSoftwareGl,
        prefersReduced,
        {
          onZoneChange: (zone) => {
            setScene((prev) => {
              if (prev !== zone) {
                if (zone !== 'tree') setActiveOrnament(null);
                return zone;
              }
              return prev;
            });
          },
          onOrnamentTap: (id) => {
            ensureMusicStarted();
            audioEngine.playOrnamentBell();
            const found =
              ORNAMENT_WISHES.find((w) => w.id === id) || ORNAMENT_WISHES[0];
            setActiveOrnament(found);
            setDiscoveredIds((prev) =>
              prev.includes(found.id) ? prev : [...prev, found.id]
            );
          },
          onGlobeStarTap: () => {
            ensureMusicStarted();
            audioEngine.playSoftTap();
            glideToZone('gift');
          },
          onGlobeShake: () => {
            ensureMusicStarted();
            audioEngine.playGlobeShake();
          },
          onGiftTap: () => {
            handleOpenGift();
          },
          onFireworkBloom: () => {
            audioEngine.playFireworkBloom();
          },
          onContextLost: () => setWebglActive(false),
          onContextRestored: () => setWebglActive(true),
          onReady: () => {
            window.setTimeout(() => setLoading(false), 320);
          },
        }
      );
      worldRef.current = world;
    } catch {
      setWebglActive(false);
      setLoading(false);
    }

    return () => {
      world?.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const handleSaveCard = (
    recipient: string,
    sender: string,
    customMessage: string
  ) => {
    audioEngine.playSoftTap();
    setWish({
      recipient,
      sender,
      customMessage,
      isPersonalized: Boolean(recipient || sender || customMessage),
      fromSharedLink: false,
    });
    updateBrowserUrl(recipient, sender, customMessage);
  };

  const handleSkipCard = () => {
    audioEngine.playSoftTap();
    setWish({
      recipient: '',
      sender: '',
      customMessage: '',
      isPersonalized: false,
      fromSharedLink: false,
    });
    clearBrowserUrlParams();
  };

  const handleCreateAnother = () => {
    audioEngine.playSoftTap();
    setIsShareOpen(false);
    handleOpenCardOverlay('edit');
  };

  const handleQuickCreateAndShare = useCallback(
    (senderName: string) => {
      ensureMusicStarted();
      audioEngine.playFireworkBloom();
      worldRef.current?.launchFireworkSalvo();
      setWish({
        recipient: '',
        sender: senderName,
        customMessage: '',
        isPersonalized: true,
        fromSharedLink: false,
      });
      updateBrowserUrl('', senderName, '');
      setIsShareOpen(true);
    },
    [ensureMusicStarted]
  );

  const handleReplay = () => {
    audioEngine.playSoftTap();
    setIsShareOpen(false);
    setIsCardOpen(false);
    setActiveOrnament(null);
    setDiscoveredIds([]);
    setIsOpeningGift(false);
    worldRef.current?.resetGift();
    worldRef.current?.setAutoCruise(false);
    glideToZone('village');
  };

  const introDedication =
    wish.recipient && wish.sender
      ? `For ${wish.recipient} · From ${wish.sender}`
      : wish.recipient
        ? `For ${wish.recipient}`
        : wish.sender
          ? `From ${wish.sender}`
          : 'Christmas 2026';

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#06101C] text-[#FFF8E9]">
      {/* Full-bleed live continuous looping 3D world */}
      {webglActive && (
        <div
          ref={mountRef}
          className="fixed inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        />
      )}

      {/* Minimal loading veil */}
      <SceneLoading visible={loading} />

      {/* Whisper-quiet corner chrome: wordmark + single speaker icon only */}
      <header className="safe-pt safe-px pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between py-4 sm:px-8">
        <button
          type="button"
          onClick={handleReplay}
          className="pointer-events-auto font-display text-lg font-medium tracking-[0.06em] text-[#FFF8E9]/88 transition-colors hover:text-[#E8C77B] whitespace-nowrap shrink-0 sm:text-xl"
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.55)' }}
        >
          A Christmas Wish
        </button>

        <div className="pointer-events-auto">
          <MusicController
            audio={audio}
            onToggleMusic={handleToggleSound}
            onToggleSfx={handleToggleSound}
          />
        </div>
      </header>

      {/* Graceful fallback when WebGL is unavailable */}
      {!webglActive ? (
        <WebGLFallback
          scene={isCardOpen ? 'card' : scene}
          wish={wish}
          cardMode={cardMode}
          onGoScene={(next) => {
            if (next === 'card') {
              setIsCardOpen(true);
            } else {
              setIsCardOpen(false);
              setScene(next);
            }
          }}
          onSaveCard={handleSaveCard}
          onSkipCard={handleSkipCard}
          onOpenShare={() => setIsShareOpen(true)}
          onReplay={handleReplay}
          onOrnamentSound={() => audioEngine.playOrnamentBell()}
          onGiftSound={() => audioEngine.playGiftOpen()}
          onRevealSound={() => audioEngine.playGreetingReveal()}
          onFireworkSound={() => audioEngine.playFireworkBloom()}
        />
      ) : (
        /* Unbroken floating story whispers driven purely by position in the infinite 3D loop */
        <main className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            {/* Opened greeting card (triggered when unwrapping the gift or reading at the overlook) */}
            {isCardOpen ? (
              <motion.section
                key="story-card-overlay"
                data-scroll-lock="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="pointer-events-auto h-full w-full overflow-y-auto bg-[#050C16]/72"
              >
                <ChristmasCardView
                  wish={wish}
                  initialMode={cardMode}
                  onSave={handleSaveCard}
                  onSkip={handleSkipCard}
                  onContinueToFinale={() => {
                    ensureMusicStarted();
                    audioEngine.playSoftTap();
                    glideToZone('finale');
                  }}
                  onRevealSound={() => audioEngine.playGreetingReveal()}
                />
              </motion.section>
            ) : scene === 'village' && !loading ? (
              <motion.section
                key="loop-village"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-28 pb-12 text-center"
              >
                <div>
                  {wish.sender ? (
                    <p
                      className="text-xs font-medium tracking-[0.2em] text-[#E8C77B] uppercase"
                      style={{ textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}
                    >
                      <span className="font-semibold text-[#FFF8E9]">{wish.sender}</span>{' '}
                      sent you a special surprise
                    </p>
                  ) : (
                    <p className="text-[11px] font-medium tracking-[0.28em] text-[#E8C77B]/90 uppercase">
                      {introDedication}
                    </p>
                  )}
                  <h1
                    className="font-display mt-3 max-w-2xl text-[clamp(3rem,8vw,5.8rem)] leading-[0.96] font-medium text-[#FFF8E9] text-balance"
                    style={{ textShadow: '0 8px 36px rgba(0,0,0,0.68)' }}
                  >
                    Merry Christmas
                  </h1>
                  <ChristmasCountdown />
                </div>

                <div className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      ensureMusicStarted();
                      audioEngine.playSoftTap();
                      worldRef.current?.setAutoCruise(false);
                      worldRef.current?.scrollToZone('tree');
                    }}
                    className="btn-champagne inline-flex min-h-[48px] items-center justify-center rounded-full px-10 py-3 text-xs font-semibold tracking-[0.2em] uppercase whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E9]"
                  >
                    Enter the Village
                  </button>
                  <QuickNameBar onCreateAndShare={handleQuickCreateAndShare} />
                  <p
                    className="text-[11px] tracking-[0.16em] text-[#FFF8E9]/62 uppercase"
                    style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                  >
                    Scroll or swipe to drift through the endless night
                  </p>
                </div>
              </motion.section>
            ) : scene === 'tree' ? (
              <motion.section
                key="loop-tree"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-20 pb-10 text-center"
              >
                <div className="max-w-lg">
                  <AnimatePresence mode="wait">
                    {activeOrnament ? (
                      <motion.div
                        key={activeOrnament.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.45 }}
                      >
                        <p className="text-[11px] font-medium tracking-[0.24em] text-[#E8C77B] uppercase">
                          {activeOrnament.title}
                        </p>
                        <p
                          className="font-display mt-1.5 text-[clamp(1.35rem,3vw,1.9rem)] italic leading-snug text-[#FFF8E9]"
                          style={{ textShadow: '0 4px 24px rgba(0,0,0,0.88)' }}
                        >
                          “{activeOrnament.text}”
                        </p>
                      </motion.div>
                    ) : (
                      <motion.p
                        key="tree-hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="font-display text-2xl italic text-[#FFF8E9]/92 sm:text-3xl"
                        style={{ textShadow: '0 4px 22px rgba(0,0,0,0.8)' }}
                      >
                        Tap any ornament for a wish or joke
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <p
                    className="text-[11px] tracking-[0.18em] text-[#FFF8E9]/62 uppercase"
                    style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                  >
                    Drag sideways to turn · Scroll to keep wandering
                  </p>
                  {discoveredCount > 0 && (
                    <span className="text-[11px] tracking-[0.14em] text-[#E8C77B]/80 tabular-nums">
                      {discoveredCount} of {ORNAMENT_WISHES.length} wishes found
                    </span>
                  )}
                </div>
              </motion.section>
            ) : scene === 'globe' ? (
              <motion.section
                key="loop-globe"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-20 pb-10 text-center"
              >
                <p
                  className="font-display max-w-md text-2xl italic text-[#FFF8E9]/94 sm:text-3xl"
                  style={{ textShadow: '0 4px 22px rgba(0,0,0,0.82)' }}
                >
                  Drag to turn, swipe quickly to shake, or tap the star inside
                </p>

                <p
                  className="text-[11px] tracking-[0.18em] text-[#FFF8E9]/60 uppercase"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                >
                  Scroll to continue past the village clearing
                </p>
              </motion.section>
            ) : scene === 'card' ? (
              <motion.section
                key="loop-overlook"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-22 pb-10 text-center"
              >
                <p
                  className="font-display max-w-lg text-2xl italic text-[#FFF8E9]/92 sm:text-3xl"
                  style={{ textShadow: '0 4px 22px rgba(0,0,0,0.82)' }}
                >
                  From the quiet ridge above the pines
                </p>

                <div className="pointer-events-auto flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenCardOverlay()}
                    className="border-b border-[#E8C77B]/60 pb-1 text-xs font-medium tracking-[0.2em] text-[#F6E2AE] uppercase transition-colors hover:border-[#FFF8E9] hover:text-[#FFF8E9]"
                    style={{ textShadow: '0 2px 12px rgba(0,0,0,0.78)' }}
                  >
                    Read the Christmas Card
                  </button>
                  <p
                    className="text-[11px] tracking-[0.18em] text-[#FFF8E9]/55 uppercase"
                    style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                  >
                    Or scroll on toward the gift
                  </p>
                </div>
              </motion.section>
            ) : scene === 'gift' ? (
              <motion.section
                key="loop-gift"
                initial={{ opacity: 0 }}
                animate={{ opacity: isOpeningGift ? 0 : 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-20 pb-10 text-center"
              >
                <h2
                  className="font-display text-3xl italic text-[#FFF8E9]/95 sm:text-4xl"
                  style={{ textShadow: '0 4px 24px rgba(0,0,0,0.82)' }}
                >
                  Tap the velvet gift to unwrap it
                </h2>

                <p
                  className="text-[11px] tracking-[0.18em] text-[#FFF8E9]/58 uppercase"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                >
                  Scroll to rise into the midnight sky
                </p>
              </motion.section>
            ) : (
              <motion.section
                key="loop-finale"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
                className="safe-pb flex flex-1 flex-col items-center justify-between px-6 pt-24 pb-10 text-center"
              >
                <p className="text-[11px] font-medium tracking-[0.26em] text-[#E8C77B]/92 uppercase">
                  {introDedication}
                </p>

                <div className="max-w-2xl">
                  <h2
                    className="font-display text-[clamp(2.2rem,5.2vw,3.9rem)] leading-[1.1] font-medium text-[#FFF8E9] text-balance"
                    style={{ textShadow: '0 8px 34px rgba(0,0,0,0.84)' }}
                  >
                    May the magic of Christmas stay with you, today and always.
                  </h2>
                  <p
                    className="mt-4 text-xs tracking-[0.18em] text-[#FFF8E9]/68 uppercase"
                    style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
                  >
                    Tap the sky for fireworks · Scroll to return to the village
                  </p>
                </div>

                <div className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-4">
                  <QuickNameBar onCreateAndShare={handleQuickCreateAndShare} />

                  <div className="flex flex-wrap items-center justify-center gap-6">
                    <button
                      type="button"
                      onClick={() => setIsShareOpen(true)}
                      className="border-b border-[#E8C77B]/55 pb-1 text-xs font-medium tracking-[0.18em] text-[#F6E2AE] uppercase transition-colors hover:border-[#FFF8E9] hover:text-[#FFF8E9] whitespace-nowrap"
                    >
                      Share Link
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateAnother}
                      className="border-b border-[#E8C77B]/55 pb-1 text-xs font-medium tracking-[0.18em] text-[#F6E2AE] uppercase transition-colors hover:border-[#FFF8E9] hover:text-[#FFF8E9] whitespace-nowrap"
                    >
                      Write Note
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        ensureMusicStarted();
                        audioEngine.playSoftTap();
                        worldRef.current?.launchFireworkSalvo();
                        worldRef.current?.setAutoCruise(true);
                      }}
                      className="border-b border-[#FFF8E9]/38 pb-1 text-xs font-medium tracking-[0.18em] text-[#FFF8E9]/80 uppercase transition-colors hover:border-[#E8C77B] hover:text-[#F6E2AE] whitespace-nowrap"
                    >
                      Wander Loop
                    </button>
                  </div>

                  <p className="text-xs tracking-[0.14em] text-[#FFF8E9]/76">
                    Created by Amani{' '}
                    <span className="font-medium text-[#E8C77B]">
                      @NexusTechSolutions
                    </span>
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      )}

      {/* Personalized share dialog */}
      <ShareController
        isOpen={isShareOpen}
        wish={wish}
        onClose={() => setIsShareOpen(false)}
        onPersonalizeNew={handleCreateAnother}
      />
    </div>
  );
}
