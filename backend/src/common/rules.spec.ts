import { isValidAvatarId, isValidMood, normalizeMood, RULES } from './rules';
import * as mobile from '../../../mobile/src/lib/rules';

describe('shared rules', () => {
  it('are identical in the backend and the app', () => {
    expect(mobile.RULES).toEqual(RULES);
    for (const word of ['calm', 'Tired', 'a', 'two words', 'вдохновлён', 'x'.repeat(21)]) {
      expect(mobile.isValidMood(word)).toBe(isValidMood(word));
      expect(mobile.normalizeMood(word)).toBe(normalizeMood(word));
    }
    for (const id of ['a01', 'a12', 'a13', '']) {
      expect(mobile.isValidAvatarId(id)).toBe(isValidAvatarId(id));
    }
  });

  it('validates mood words', () => {
    expect(isValidMood('calm')).toBe(true);
    expect(isValidMood('Тихий')).toBe(true);
    expect(isValidMood('x')).toBe(false);
    expect(isValidMood('two words')).toBe(false);
    expect(isValidMood('c4lm')).toBe(false);
    expect(isValidMood('x'.repeat(21))).toBe(false);
  });
});
