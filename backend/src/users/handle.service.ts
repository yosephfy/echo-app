// backend/src/users/handle.service.ts
import { Injectable } from '@nestjs/common';

const ADJECTIVES = ['Silver', 'Golden', 'Brave', 'Clever', 'Quiet', 'Swift'];
const NOUNS = ['Fox', 'Wolf', 'Eagle', 'Lion', 'Otter', 'Hawk'];
const MAX_SUFFIX = 99;

@Injectable()
export class HandleService {
  /** Generate a random handle like "BraveOtter42" */
  generateHandle(): string {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const suffix = Math.floor(Math.random() * (MAX_SUFFIX + 1));
    return `${adj}${noun}${suffix}`;
  }
}
