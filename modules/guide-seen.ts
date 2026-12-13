// Whether Home's first pop-up has been seen.

import { SAVED } from '../constants/saved-names.ts';
import type { ReadingStorage, SavingStorage } from './phone-storage.ts';

// Seen since the app was started, whether or not that could be saved.
let seenSinceStart = false;

export async function readGuideSeen(storage: ReadingStorage): Promise<boolean> {
    return seenSinceStart || await storage.getItem(SAVED.userGuideSeen.name) === 'true';
}

/**
 * Write down that it has been seen. Quiet when that fails: the pop-up simply
 * comes again the next time the app is started.
 */
export async function markGuideSeen(storage: SavingStorage): Promise<void> {
    seenSinceStart = true;
    await storage.setItem(SAVED.userGuideSeen.name, 'true').catch(() => undefined);
}
