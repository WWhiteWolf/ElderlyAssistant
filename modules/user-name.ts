// The person's name, as Settings saves it and Home greets them by it.

import { SAVED } from '../constants/saved-names.ts';
import { savedOrSaid } from './not-saved.ts';
import type { ReadingStorage, SavingStorage } from './phone-storage.ts';

/** The name, or nothing when none has been given. */
export async function readUserName(storage: ReadingStorage): Promise<string | null> {
    return await storage.getItem(SAVED.userName.name) || null;
}

/** Save the name. The answer is whether it was saved. */
export function writeUserName(storage: SavingStorage, name: string): Promise<boolean> {
    return savedOrSaid(() => storage.setItem(SAVED.userName.name, name), SAVED.userName.name);
}
