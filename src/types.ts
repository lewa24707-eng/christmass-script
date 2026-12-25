export type SceneId =
  | 'village'
  | 'tree'
  | 'globe'
  | 'gift'
  | 'card'
  | 'finale';

export type QualityLevel = 'high' | 'medium' | 'low';

export interface WishData {
  recipient: string;
  sender: string;
  customMessage: string;
  isPersonalized: boolean;
  fromSharedLink: boolean;
}

export interface OrnamentWish {
  id: number;
  title: string;
  text: string;
  accent: 'gold' | 'crimson';
}

export interface AudioState {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  isSupported: boolean;
  hasError: boolean;
}

export const SCENE_ORDER: SceneId[] = [
  'village',
  'tree',
  'globe',
  'gift',
  'card',
  'finale',
];

export const SCENE_LABELS: Record<SceneId, string> = {
  village: 'Village',
  tree: 'Tree',
  globe: 'Snow Globe',
  gift: 'Gift',
  card: 'Card',
  finale: 'Finale',
};

export interface ChristmasJoke {
  setup: string;
  punchline: string;
}

export const CHRISTMAS_JOKES: ChristmasJoke[] = [
  {
    setup: 'What is a New Year’s resolution?',
    punchline: 'Something that goes in one year and out the other.',
  },
  {
    setup: 'Why should you stand on your left foot on December 31?',
    punchline: 'So you start 2027 on the right foot.',
  },
  {
    setup: 'How long did my 2026 gym resolution last?',
    punchline: 'From January 1st to January 1st at 11:30 AM.',
  },
  {
    setup: 'What do cows say on New Year’s Eve?',
    punchline: 'Happy Moo Year!',
  },
  {
    setup: 'Why did the calendar go to therapy in 2027?',
    punchline: 'Because its days were numbered.',
  },
  {
    setup: 'What is the one thing I actually want to lose in 2027?',
    punchline: 'All the stress and bills from 2026.',
  },
  {
    setup: 'Why do birds fly south for New Year’s?',
    punchline: 'Because it’s way too far to walk.',
  },
  {
    setup: 'What do you tell someone you haven’t seen since December 31?',
    punchline: '“Haven’t seen you since last year!” (Still illegal.)',
  },
  {
    setup: 'My New Year’s resolution is to stop procrastinating…',
    punchline: 'I’ll start working on it next week.',
  },
  {
    setup: 'Why did the confetti get invited to every party?',
    punchline: 'It always knows how to make a grand drop.',
  },
  {
    setup: 'What’s the difference between me in 2026 and me in 2027?',
    punchline: 'Mostly the year on my receipts.',
  },
  {
    setup: 'Who stays up the latest on New Year’s Eve?',
    punchline: 'Me — pretending I have plans before falling asleep at 10:15 PM.',
  },
];

export const ORNAMENT_WISHES: OrnamentWish[] = [
  {
    id: 0,
    title: 'Big Wins',
    text: 'May 2027 finally deliver all the blessings that got stuck in loading in 2026.',
    accent: 'gold',
  },
  {
    id: 1,
    title: 'Money Vibe',
    text: 'Prediction: Your bank account stops playing hide-and-seek and starts growing.',
    accent: 'crimson',
  },
  {
    id: 2,
    title: 'Real Peace',
    text: 'Here’s to soft days, good sleep, great food, and zero unnecessary drama.',
    accent: 'gold',
  },
  {
    id: 3,
    title: 'Plot Twist',
    text: 'Warning: Random good news is about to hit you when you least expect it.',
    accent: 'crimson',
  },
  {
    id: 4,
    title: 'Resolution Truth',
    text: 'In 2027, drinking iced coffee counts as hydration. Don’t argue with science.',
    accent: 'gold',
  },
  {
    id: 5,
    title: 'Main Character',
    text: 'Your glow-up in 2027 is going to make people ask what changed.',
    accent: 'crimson',
  },
  {
    id: 6,
    title: 'Travel Energy',
    text: 'May your camera roll fill up with trips, sunsets, and unforgettable laughs.',
    accent: 'gold',
  },
  {
    id: 7,
    title: 'Grateful Crew',
    text: 'So glad you’re coming with me into 2027 — life is way funnier with you around!',
    accent: 'crimson',
  },
  {
    id: 8,
    title: 'Quick Laugh',
    text: 'May your wifi stay fast, your battery stay full, and your fries stay hot.',
    accent: 'gold',
  },
  {
    id: 9,
    title: 'Bold Moves',
    text: 'Stop overthinking and send the text, take the leap, build the dream.',
    accent: 'crimson',
  },
  {
    id: 10,
    title: 'Health & Glow',
    text: 'Wishing you strong health, happy mornings, and energy that lasts all year.',
    accent: 'gold',
  },
  {
    id: 11,
    title: 'Pure Magic',
    text: 'Cheers to 365 brand-new chances to smile louder and live bigger!',
    accent: 'crimson',
  },
];
