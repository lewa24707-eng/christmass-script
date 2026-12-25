import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  MessageCircle,
  PenLine,
  Share2,
  X,
} from 'lucide-react';
import type { WishData } from '../types';
import { buildShareMessage, buildShareUrl } from '../utils/urlParams';

interface ShareControllerProps {
  isOpen: boolean;
  wish: WishData;
  onClose: () => void;
  onPersonalizeNew: () => void;
}

export function ShareController({
  isOpen,
  wish,
  onClose,
  onPersonalizeNew,
}: ShareControllerProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const shareUrl = buildShareUrl(wish.recipient, wish.sender, wish.customMessage);
  const shareText = buildShareMessage(wish.recipient, wish.sender);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${shareText}\n${shareUrl}`
  )}`;

  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      setShareFeedback(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const fallbackCopy = (text: string): boolean => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyLink = async () => {
    let success = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        success = true;
      } catch {
        success = fallbackCopy(shareUrl);
      }
    } else {
      success = fallbackCopy(shareUrl);
    }

    if (success) {
      setCopied(true);
      setShareFeedback('Personalized link copied.');
      window.setTimeout(() => setCopied(false), 2600);
    } else {
      setShareFeedback('Select and copy the link above manually.');
    }
  };

  const handleNativeShare = async () => {
    if (!canUseNativeShare) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: wish.recipient
          ? `Happy New Year 2027, ${wish.recipient}`
          : 'Happy New Year 2027',
        text: shareText,
        url: shareUrl,
      });
      setShareFeedback('Shared successfully.');
    } catch (err) {
      const error = err as { name?: string };
      if (error?.name !== 'AbortError') {
        setShareFeedback('Sharing was unavailable. Use WhatsApp, Instagram, or Copy Link.');
      }
    }
  };

  const handleCopyTextForInstagram = async () => {
    const payload = `${shareText}\n${shareUrl}`;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(payload);
        ok = true;
      } catch {
        ok = fallbackCopy(payload);
      }
    } else {
      ok = fallbackCopy(payload);
    }
    setShareFeedback(
      ok
        ? 'Message & link copied! Paste it into your Instagram DM, Bio, or Story Link Sticker.'
        : 'Copy the link above and paste it into your Instagram DM or Story.'
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#03050F]/85 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="safe-pb w-full max-w-md rounded-2xl border border-[#F5D37A]/35 bg-[#0C0B20] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="share-modal-title"
                  className="font-display text-[1.9rem] leading-tight font-medium text-[#FFF8E9]"
                >
                  Share Your 2027 Wish
                </h3>
                <p className="mt-1.5 text-sm text-[#E8EEF7]/70">
                  {wish.isPersonalized
                    ? 'Names and your personal note stay preserved in this link.'
                    : 'Share this Happy New Year 2027 surprise on WhatsApp or Instagram.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#FFF8E9]/70 transition-colors hover:bg-[#FFF8E9]/10 hover:text-[#FFF8E9]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-[#E8C77B]/20 bg-[#050E18] px-4 py-3 text-left">
              <p className="mb-1 text-[10px] font-medium tracking-[0.16em] text-[#E8C77B]/85 uppercase">
                Message Preview
              </p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-[#FFF8E9]/84">
                {shareText}
              </p>
            </div>

            <div className="mt-4">
              <label
                htmlFor="share-url-preview"
                className="mb-2 block text-xs font-medium tracking-[0.12em] text-[#E8C77B] uppercase"
              >
                Personalized Link
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-[#E8C77B]/25 bg-[#040B13] px-3 py-2.5">
                <input
                  id="share-url-preview"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full min-w-0 bg-transparent text-xs text-[#FFF8E9]/82 focus:outline-none sm:text-sm"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md bg-[#E8C77B]/18 px-3 py-1.5 text-xs font-medium text-[#F6E2AE] hover:bg-[#E8C77B]/28 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {canUseNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="btn-champagne inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold tracking-[0.15em] uppercase whitespace-nowrap"
                >
                  <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Share via Apps</span>
                </button>
              )}

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1CA851] px-6 py-3 text-xs font-bold tracking-[0.15em] text-white uppercase whitespace-nowrap transition-transform hover:scale-[1.01] active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCopyTextForInstagram}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] px-6 py-3 text-xs font-bold tracking-[0.15em] text-white uppercase whitespace-nowrap transition-transform hover:scale-[1.01] active:scale-[0.98]"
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

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#FFF8E9]/18 bg-transparent px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#FFF8E9]/88 uppercase transition-colors hover:border-[#E8C77B]/50 hover:text-[#F6E2AE] whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Copy Personalized Link</span>
                  </>
                )}
              </button>
            </div>

            {shareFeedback && (
              <p role="status" className="mt-4 text-center text-xs text-[#F6E2AE]">
                {shareFeedback}
              </p>
            )}

            <div className="mt-6 border-t border-[#FFF8E9]/10 pt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPersonalizeNew();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 text-xs font-medium tracking-[0.14em] text-[#FFF8E9]/72 uppercase transition-colors hover:text-[#E8C77B] whitespace-nowrap"
              >
                <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Create Another Greeting</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
