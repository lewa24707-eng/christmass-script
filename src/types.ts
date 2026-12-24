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
    setup: 'What do you call a snowman with a six-pack?',
    punchline: 'An abdominal snowman.',
  },
  {
    setup: 'Why did Santa go to music school?',
    punchline: 'So he could improve his wrapping skills.',
  },
  {
    setup: 'What kind of motorbike does Santa ride?',
    punchline: 'A Holly Davidson.',
  },
  {
    setup: 'Why does Santa have three gardens?',
    punchline: 'So he can ho-ho-ho.',
  },
  {
    setup: 'What do elves learn in school?',
    punchline: 'The elf-abet.',
  },
  {
    setup: 'Why did the Christmas tree go to the barber?',
    punchline: 'It needed a trim.',
  },
  {
    setup: 'What do you get if you cross a bell with a skunk?',
    punchline: 'Jingle smells.',
  },
  {
    setup: 'How does a snowman get around town?',
    punchline: 'By riding an icicle.',
  },
  {
    setup: 'What is Santa’s favorite type of music?',
    punchline: 'Wrap music — obviously.',
  },
  {
    setup: 'Why are Christmas trees so bad at knitting?',
    punchline: 'They keep dropping their needles.',
  },
  {
    setup: 'What do you call Santa when he takes a break?',
    punchline: 'Santa Pause.',
  },
  {
    setup: 'Who delivers presents to baby sharks?',
    punchline: 'Santa Jaws.',
  },
];

export const ORNAMENT_WISHES: OrnamentWish[] = [
  {
    id: 0,
    title: 'Good Vibes Only',
    text: 'May your Christmas be high on laughter, full on good food, and zero on stress.',
    accent: 'gold',
  },
  {
    id: 1,
    title: 'Holiday Joke',
    text: 'Why did Santa get a parking ticket? He left his sleigh in a snow-towing zone.',
    accent: 'crimson',
  },
  {
    id: 2,
    title: 'Snack Blessing',
    text: 'May your plate always be stacked high and your snacks stay mysteriously full.',
    accent: 'gold',
  },
  {
    id: 3,
    title: 'Grateful Heart',
    text: 'Honestly, life is way better with friends like you. Thanks for all the laughs this year!',
    accent: 'crimson',
  },
  {
    id: 4,
    title: 'Elf Wisdom',
    text: 'Calories on Christmas don’t count. That’s basic holiday science.',
    accent: 'gold',
  },
  {
    id: 5,
    title: 'Real Peace',
    text: 'Hope you get real rest, slow mornings, and zero alarm clocks for a bit.',
    accent: 'crimson',
  },
  {
    id: 6,
    title: 'Big Energy',
    text: 'Here’s to louder laughs, bigger wins, and way more adventures in the new year.',
    accent: 'gold',
  },
  {
    id: 7,
    title: 'Fresh Start',
    text: 'Whatever went sideways this year, we’re leaving it behind and upgrading for 2027.',
    accent: 'crimson',
  },
  {
    id: 8,
    title: 'Quick Laugh',
    text: 'What do you call a broke Santa? Saint Nicholas.',
    accent: 'gold',
  },
  {
    id: 9,
    title: 'Family & Crew',
    text: 'May the people around you bring warmth, jokes that hit, and hugs that last.',
    accent: 'crimson',
  },
  {
    id: 10,
    title: 'Health & Joy',
    text: 'Wishing you strong health, full sleep, and good news popping up out of nowhere.',
    accent: 'gold',
  },
  {
    id: 11,
    title: 'Bright Ahead',
    text: 'Here’s to making memories next year that we’ll still be laughing about next Christmas.',
    accent: 'crimson',
  },
];
