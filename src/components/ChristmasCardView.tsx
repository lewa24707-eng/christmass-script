import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Laugh, PenLine } from 'lucide-react';
import { CHRISTMAS_JOKES, type WishData } from '../types';
import { sanitizeMessage, sanitizeName } from '../utils/urlParams';

interface ChristmasCardViewProps {
  wish: WishData;
  initialMode: 'edit' | 'view';
  onSave: (recipient: string, sender: string, customMessage: string) => void;
  onSkip: () => void;
  onContinueToFinale: () => void;
  onRevealSound: () => void;
}

const FRIENDLY_PARAGRAPHS = [
  'Merry Christmas! Hope today is packed with great food, loud laughs, zero stress, and people who make your cheeks hurt from smiling.',
  'Honestly, life moves way too fast, so thank you for being someone who actually makes it fun. Take a real break, sleep in, and pretend calories don’t exist for the next few days — that’s official holiday law.',
  'Here’s to leaving all the weird plot twists of this year behind and walking into 2027 with good health, big wins, peace of mind, and way more stories worth laughing about.',
];

function CornerFiligree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" aria-hidden="true" className={className}>
      <path
        d="M2 42V12C2 6.47715 6.47715 2 12 2H42"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.58"
      />
      <path
        d="M9 42V16C9 12.134 12.134 9 16 9H42"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeOpacity="0.28"
      />
    </svg>
  );
}

function SignatureFlourish() {
  return (
    <svg
      viewBox="0 0 220 28"
      fill="none"
      aria-hidden="true"
      className="mx-auto mt-1 h-6 w-44 text-[#E8C77B]"
    >
      <motion.path
        d="M8 18 C 48 6, 98 26, 146 11 C 172 3, 198 15, 212 9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={{ delay: 1.05, duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function ChristmasCardView({
  wish,
  initialMode,
  onSave,
  onSkip,
  onContinueToFinale,
  onRevealSound,
}: ChristmasCardViewProps) {
  const [mode, setMode] = useState<'edit' | 'view'>(initialMode);
  const [recipient, setRecipient] = useState(wish.recipient);
  const [sender, setSender] = useState(wish.sender);
  const [customMessage, setCustomMessage] = useState(wish.customMessage);
  const [error, setError] = useState<string | null>(null);
  const [jokeIdx, setJokeIdx] = useState(() =>
    Math.floor(Math.random() * CHRISTMAS_JOKES.length)
  );
  const [showPunchline, setShowPunchline] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setRecipient(wish.recipient);
    setSender(wish.sender);
    setCustomMessage(wish.customMessage);
  }, [wish.recipient, wish.sender, wish.customMessage]);

  useEffect(() => {
    if (mode === 'view') {
      onRevealSound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTo = sanitizeName(recipient);
    const cleanFrom = sanitizeName(sender);
    const cleanMsg = sanitizeMessage(customMessage);

    if (!cleanTo && !cleanFrom && !cleanMsg) {
      setError('Add a name or quick note, or hit Skip to use the friendly wish.');
      return;
    }

    setError(null);
    onSave(cleanTo, cleanFrom, cleanMsg);
    setMode('view');
  };

  const handleNextJoke = () => {
    onRevealSound();
    setShowPunchline(false);
    setJokeIdx((prev) => {
      let next = Math.floor(Math.random() * CHRISTMAS_JOKES.length);
      if (next === prev) next = (prev + 1) % CHRISTMAS_JOKES.length;
      return next;
    });
  };

  const currentJoke = CHRISTMAS_JOKES[jokeIdx];
  const salutation = wish.recipient ? `Hey ${wish.recipient}!` : 'Hey Friend!';
  const signature = wish.sender
    ? `Cheers, ${wish.sender}`
    : wish.recipient
      ? 'Cheers & warm vibes'
      : 'Cheers this Christmas';

  return (
    <div className="relative z-20 flex min-h-dvh w-full items-center justify-center px-4 pt-20 pb-28 sm:px-6">
      <AnimatePresence mode="wait">
        {mode === 'edit' ? (
          <motion.div
            key="card-edit"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-lg rounded-2xl border border-[#E8C77B]/28 bg-[#07111D]/92 p-6 shadow-2xl sm:p-10"
          >
            <div className="text-center">
              <p className="text-xs font-medium tracking-[0.2em] text-[#E8C77B] uppercase">
                Personalize Your Card
              </p>
              <h2 className="font-display mt-2 text-[clamp(2rem,4.5vw,2.6rem)] leading-tight font-medium text-[#FFF8E9]">
                Make It Personal
              </h2>
              <p className="mt-2 text-sm text-[#FFF8E9]/72">
                Your names and optional note get packed right into the share link.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              <div>
                <label
                  htmlFor="card-recipient"
                  className="mb-1.5 block text-xs font-medium tracking-[0.14em] text-[#E8C77B] uppercase"
                >
                  Friend’s Name
                </label>
                <input
                  id="card-recipient"
                  type="text"
                  maxLength={48}
                  value={recipient}
                  placeholder="e.g., Mary"
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    if (error) setError(null);
                  }}
                  className="min-h-[46px] w-full rounded-lg border border-[#E8C77B]/26 bg-[#050C15] px-4 py-2.5 text-base text-[#FFF8E9] placeholder-[#FFF8E9]/30 focus:border-[#E8C77B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="card-sender"
                  className="mb-1.5 block text-xs font-medium tracking-[0.14em] text-[#E8C77B] uppercase"
                >
                  Your Name
                </label>
                <input
                  id="card-sender"
                  type="text"
                  maxLength={48}
                  value={sender}
                  placeholder="e.g., Amani"
                  onChange={(e) => {
                    setSender(e.target.value);
                    if (error) setError(null);
                  }}
                  className="min-h-[46px] w-full rounded-lg border border-[#E8C77B]/26 bg-[#050C15] px-4 py-2.5 text-base text-[#FFF8E9] placeholder-[#FFF8E9]/30 focus:border-[#E8C77B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="card-message"
                  className="mb-1.5 flex items-center justify-between text-xs font-medium tracking-[0.14em] text-[#E8C77B] uppercase"
                >
                  <span>Inside Joke or Note (Optional)</span>
                  <span className="font-sans text-[11px] tracking-normal text-[#FFF8E9]/45 normal-case">
                    {customMessage.length}/260
                  </span>
                </label>
                <textarea
                  id="card-message"
                  rows={3}
                  maxLength={260}
                  value={customMessage}
                  placeholder="Say something fun, warm, or totally random..."
                  onChange={(e) => {
                    setCustomMessage(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full resize-none rounded-lg border border-[#E8C77B]/26 bg-[#050C15] px-4 py-3 text-sm leading-relaxed text-[#FFF8E9] placeholder-[#FFF8E9]/30 focus:border-[#E8C77B] focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-center text-sm text-[#F6D08B]">
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="submit"
                  className="btn-champagne inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold tracking-[0.15em] uppercase whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E9]"
                >
                  <span>Open My Christmas Card</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSkip();
                    setMode('view');
                  }}
                  className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#FFF8E9]/70 uppercase transition-colors hover:text-[#E8C77B]"
                >
                  Skip — Keep It Friendly for Everyone
                </button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="card-view"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-2xl flex-col items-center"
          >
            <article className="relative w-full overflow-hidden rounded-2xl border border-[#E8C77B]/30 bg-[#07111D]/92 px-6 py-9 text-center shadow-2xl sm:px-14 sm:py-12">
              <CornerFiligree className="pointer-events-none absolute top-3.5 left-3.5 h-8 w-8 text-[#E8C77B] sm:top-5 sm:left-5 sm:h-10 sm:w-10" />
              <CornerFiligree className="pointer-events-none absolute top-3.5 right-3.5 h-8 w-8 rotate-90 text-[#E8C77B] sm:top-5 sm:right-5 sm:h-10 sm:w-10" />
              <CornerFiligree className="pointer-events-none absolute bottom-3.5 right-3.5 h-8 w-8 rotate-180 text-[#E8C77B] sm:bottom-5 sm:right-5 sm:h-10 sm:w-10" />
              <CornerFiligree className="pointer-events-none absolute bottom-3.5 left-3.5 h-8 w-8 -rotate-90 text-[#E8C77B] sm:bottom-5 sm:left-5 sm:h-10 sm:w-10" />

              <p className="text-xs font-medium tracking-[0.22em] text-[#E8C77B] uppercase">
                Christmas 2026
              </p>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.6 }}
                className="font-display mt-2.5 text-[clamp(2.1rem,5vw,3.1rem)] leading-[1.1] font-medium text-[#FFF8E9] text-balance"
              >
                {salutation}
              </motion.h2>

              <div className="mx-auto my-5 flex items-center justify-center gap-3 sm:my-6">
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E8C77B]/70 sm:w-24" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#E8C77B]" />
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#E8C77B]/70 sm:w-24" />
              </div>

              {wish.customMessage && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.65 }}
                  className="font-display mx-auto mb-6 max-w-[52ch] border-y border-[#E8C77B]/20 py-4 text-[1.28rem] italic leading-relaxed text-[#F6E2AE] sm:text-[1.48rem]"
                >
                  “{wish.customMessage}”
                </motion.p>
              )}

              <div className="mx-auto max-w-[56ch] space-y-4 sm:space-y-5">
                {FRIENDLY_PARAGRAPHS.map((p, idx) => (
                  <motion.p
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: (wish.customMessage ? 0.45 : 0.3) + idx * 0.14,
                      duration: 0.65,
                    }}
                    className="font-display text-[1.18rem] leading-[1.6] text-[#FFF8E9]/92 sm:text-[1.34rem]"
                  >
                    {p}
                  </motion.p>
                ))}
              </div>

              {/* Interactive Random Christmas Joke Box */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.85, duration: 0.6 }}
                className="mx-auto mt-7 max-w-md rounded-xl border border-[#E8C77B]/24 bg-[#102A25]/45 px-5 py-4"
              >
                <p className="text-[11px] font-medium tracking-[0.18em] text-[#E8C77B] uppercase">
                  Holiday Laugh Break
                </p>
                <p className="font-display mt-2 text-[1.2rem] text-[#FFF8E9]">
                  {currentJoke.setup}
                </p>
                <AnimatePresence mode="wait">
                  {showPunchline ? (
                    <motion.p
                      key={`p-${jokeIdx}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="font-display mt-1.5 text-[1.22rem] italic text-[#F6E2AE]"
                    >
                      {currentJoke.punchline}
                    </motion.p>
                  ) : (
                    <motion.button
                      key="reveal-btn"
                      type="button"
                      onClick={() => setShowPunchline(true)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#E8C77B]/40 bg-[#07111D]/70 px-4 py-1.5 text-[11px] font-medium tracking-[0.1em] text-[#F6E2AE] uppercase hover:border-[#E8C77B]"
                    >
                      <Laugh className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reveal Punchline</span>
                    </motion.button>
                  )}
                </AnimatePresence>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleNextJoke}
                    className="text-[11px] font-medium tracking-[0.12em] text-[#FFF8E9]/62 uppercase transition-colors hover:text-[#E8C77B]"
                  >
                    Tell Another Joke
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.0, duration: 0.65 }}
                className="mt-7"
              >
                <p className="font-display text-[1.55rem] italic text-[#F6E2AE] sm:text-[1.85rem]">
                  {signature}
                </p>
                <SignatureFlourish />
              </motion.div>

              <p className="mt-6 text-[11px] tracking-[0.12em] text-[#FFF8E9]/45">
                Created by Amani <span className="text-[#E8C77B]/75">@NexusTechSolutions</span>
              </p>
            </article>

            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
              <button
                type="button"
                onClick={onContinueToFinale}
                className="btn-champagne inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-8 py-3 text-xs font-semibold tracking-[0.15em] uppercase whitespace-nowrap"
              >
                <span>Enter the Grand Finale</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMode('edit')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#FFF8E9]/18 bg-[#07111D]/80 px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-[#FFF8E9]/82 uppercase transition-colors hover:border-[#E8C77B]/50 hover:text-[#F6E2AE] whitespace-nowrap"
              >
                <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{wish.fromSharedLink ? 'Create Your Own' : 'Edit Card'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
