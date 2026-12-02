/**
 * Rules that the server enforces and the app repeats for instant feedback.
 * Keep this file free of framework imports; a test compares it with
 * backend/src/common/rules.ts so the two cannot drift.
 */
export const RULES = {
  password: { min: 10 },
  mood: { min: 2, max: 20 },
  post: { textMax: 2000, photosMax: 10, hashtagsMax: 5 },
  reply: { textMax: 1000 },
  bio: { max: 300 },
  message: { max: 2000 },
  report: { reasonMax: 500 },
  code: {
    length: 6,
    lifeMinutes: 10,
    resendSeconds: 60,
    maxAttempts: 5,
    maxPerHour: 5,
  },
  cooldownHours: 24,
  popularWindowHours: 48,
  avatarIds: [
    'a01', 'a02', 'a03', 'a04', 'a05', 'a06',
    'a07', 'a08', 'a09', 'a10', 'a11', 'a12',
  ],
  intents: ['JUST_SHARING', 'ADVICE', 'VENT'],
} as const;

export type IntentValue = (typeof RULES.intents)[number];

/** A mood is one word of letters (any language), 2 to 20 characters, lowercase. */
export function normalizeMood(input: string): string {
  return input.toLocaleLowerCase();
}

export function isValidMood(input: string): boolean {
  const word = normalizeMood(input);
  const len = [...word].length;
  return (
    len >= RULES.mood.min && len <= RULES.mood.max && /^\p{L}+$/u.test(word)
  );
}

export function isValidAvatarId(id: string): boolean {
  return (RULES.avatarIds as readonly string[]).includes(id);
}
