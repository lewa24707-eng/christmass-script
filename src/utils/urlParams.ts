import type { WishData } from '../types';

const MAX_NAME_LENGTH = 48;
const MAX_MESSAGE_LENGTH = 260;

export function sanitizeName(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}

export function sanitizeMessage(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F<>]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_MESSAGE_LENGTH);
}

/** Parses short viral wishing-link names like `?n=Mercy-` cleanly into `Mercy`. */
function parseShortName(raw: string | null): string {
  if (!raw) return '';
  return sanitizeName(raw.replace(/-+/g, ' '));
}

export function readWishFromUrl(): WishData {
  try {
    const params = new URLSearchParams(window.location.search);
    const recipient = sanitizeName(params.get('to'));
    const sender =
      sanitizeName(params.get('from')) || parseShortName(params.get('n'));
    const customMessage = sanitizeMessage(params.get('msg'));
    const hasAny = Boolean(recipient || sender || customMessage);

    return {
      recipient,
      sender,
      customMessage,
      isPersonalized: hasAny,
      fromSharedLink: hasAny,
    };
  } catch {
    return {
      recipient: '',
      sender: '',
      customMessage: '',
      isPersonalized: false,
      fromSharedLink: false,
    };
  }
}

export function buildShareUrl(
  recipient: string,
  sender: string,
  customMessage = ''
): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';

  const cleanTo = sanitizeName(recipient);
  const cleanFrom = sanitizeName(sender);
  const cleanMsg = sanitizeMessage(customMessage);

  // Use clean short viral format (?n=Name&t=w) when only sender name is set
  if (cleanFrom && !cleanTo && !cleanMsg) {
    const slug = cleanFrom.replace(/\s+/g, '-');
    url.searchParams.set('n', slug);
    url.searchParams.set('t', 'w');
    return url.toString();
  }

  if (cleanTo) url.searchParams.set('to', cleanTo);
  if (cleanFrom) url.searchParams.set('from', cleanFrom);
  if (cleanMsg) url.searchParams.set('msg', cleanMsg);

  return url.toString();
}

export function updateBrowserUrl(
  recipient: string,
  sender: string,
  customMessage = ''
): void {
  try {
    const next = buildShareUrl(recipient, sender, customMessage);
    window.history.replaceState({}, '', next);
  } catch {
    // Gracefully ignore restricted history API environments
  }
}

export function clearBrowserUrlParams(): void {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore if unavailable
  }
}

export function buildShareMessage(recipient: string, sender: string): string {
  const cleanTo = sanitizeName(recipient);
  const cleanFrom = sanitizeName(sender);

  if (cleanTo && cleanFrom) {
    return `🥂✨ Have you seen this, ${cleanTo}???\n*${cleanFrom}* sent you a special Happy New Year 2027 surprise 🎆\n💁 *Open This*\n👇👇👇👇`;
  }
  if (cleanFrom) {
    return `🥂✨ Have you seen this???\n*${cleanFrom}* sent you a special Happy New Year 2027 surprise 🎆\n💁 *Open This*\n👇👇👇👇`;
  }
  if (cleanTo) {
    return `🥂✨ Have you seen this, ${cleanTo}???\nSomeone sent you a special Happy New Year 2027 surprise 🎆\n💁 *Open This*\n👇👇👇👇`;
  }
  return `🥂✨ Have you seen this???\nSomeone sent you a special Happy New Year 2027 surprise 🎆\n💁 *Open This*\n👇👇👇👇`;
}
