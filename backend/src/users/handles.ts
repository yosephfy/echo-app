import { randomInt } from 'node:crypto';

const ADJECTIVES = [
  'Silver', 'Golden', 'Brave', 'Clever', 'Quiet', 'Swift', 'Gentle', 'Bright', 'Calm', 'Eager',
  'Fuzzy', 'Hidden', 'Honest', 'Kind', 'Lively', 'Lucky', 'Mellow', 'Noble', 'Patient', 'Proud',
  'Rusty', 'Sleepy', 'Soft', 'Steady', 'Sunny', 'Tender', 'Wandering', 'Warm', 'Wild', 'Witty',
  'Amber', 'Coral', 'Misty', 'Velvet', 'Twilight', 'Morning', 'Autumn', 'Winter', 'Ember', 'Pebble',
];
const NOUNS = [
  'Fox', 'Wolf', 'Eagle', 'Lion', 'Otter', 'Hawk', 'Heron', 'Finch', 'Badger', 'Lynx',
  'Raven', 'Sparrow', 'Willow', 'Cedar', 'Maple', 'Harbor', 'Meadow', 'River', 'Comet', 'Lantern',
  'Fern', 'Moss', 'Pine', 'Reed', 'Stone', 'Tide', 'Cloud', 'Dune', 'Ridge', 'Brook',
  'Owl', 'Hare', 'Wren', 'Dove', 'Crane', 'Seal', 'Moth', 'Newt', 'Bear', 'Deer',
];

/** A generated handle such as "BraveOtter42". Handles are never typed. */
export function generateHandle(digits = 2): string {
  const adj = ADJECTIVES[randomInt(ADJECTIVES.length)];
  const noun = NOUNS[randomInt(NOUNS.length)];
  const suffix = String(randomInt(0, 10 ** digits)).padStart(digits, '0');
  return `${adj}${noun}${suffix}`;
}

export const HANDLE_RE = /^[A-Z][a-z]+[A-Z][a-z]+\d{2,3}$/;
