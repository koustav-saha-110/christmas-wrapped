export const THEMES = {
  crimson: {
    id: 'crimson',
    label: 'Crimson & Gold',
    swatch: 'linear-gradient(135deg, #e0213d, #6b0616)',
    accent: '#f4c55a',
  },
  midnight: {
    id: 'midnight',
    label: 'Starry Night',
    swatch: 'linear-gradient(135deg, #1b3160, #081226)',
    accent: '#f4c55a',
  },
  emerald: {
    id: 'emerald',
    label: 'Pine Forest',
    swatch: 'linear-gradient(135deg, #1f7a55, #0a2d1f)',
    accent: '#ffd97d',
  },
};

export const DEFAULT_LETTER =
  'Merry Christmas! This year felt warmer because you were in it. I hope your December is full of cake, fairy lights and zero stress. Thank you for being my favourite person to share things with.';

export const LETTER_PRESETS = [
  DEFAULT_LETTER,
  'Merry Christmas to my favorite human! Here is to cozy nights, warm cocoa, terrible holiday puns, and all the bright memories waiting for us next year. So glad I get to do life with you.',
  'Sending you a pocketful of snow, a sky full of fairy lights, and the biggest holiday hug! May your new year be kind, gentle, and stuffed with everything that makes you smile.',
  'Wishing you a calm, sparkly Christmas filled with good food, loud laughter, and the people who make your heart feel at home. Thank you for making ordinary days feel magical.',
];

export const DEFAULT_CAPTIONS = ['that day', 'still smiling', 'more of this'];

export const MAX_LETTER_LENGTH = 700;
export const MAX_PS_LENGTH = 180;
export const MAX_NAME_LENGTH = 30;
export const MAX_CAPTION_LENGTH = 40;

export const INITIAL_FORM_DATA = {
  sender: '',
  receiver: '',
  photos: [null, null, null],
  captions: ['', '', ''],
  songUrl: '',
  letter: DEFAULT_LETTER,
  ps: '',
  theme: 'crimson',
};

export function getChristmasCountdown() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();

  if (month === 11 && date === 25) {
    return { isToday: true, days: 0, label: "It's Christmas Day! ✨" };
  }

  let target = new Date(year, 11, 25);
  if (now > target) {
    target = new Date(year + 1, 11, 25);
  }
  const startOfToday = new Date(year, month, date);
  const diffDays = Math.round((target - startOfToday) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return { isToday: false, days: 1, label: 'Christmas Eve magic ✨' };
  }
  return {
    isToday: false,
    days: diffDays,
    label: `${diffDays} days until next Christmas`,
  };
}
