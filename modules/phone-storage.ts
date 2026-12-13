// The phone's storage, as the whole app uses it.
//
// When a save fails, the iPhone's storage goes on handing back the value it
// could not save, until the app is closed. So a save that fails here first
// puts back what was there, and the app never reads a change that was not
// saved. Everything waits its turn, so nothing is read before the putting back
// is done.
//
// Only this file uses the storage library. `scheduler/tests/notsaved.test.ts`
// fails when another one does.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createTurns } from './turns.ts';

export interface KeyValueStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
}

/** The half that reads and the half that saves, for a file that takes nothing off. */
export type ReadingStorage = Pick<KeyValueStorage, 'getItem'>;
export type SavingStorage = Pick<KeyValueStorage, 'setItem'>;

/** This storage, with what was there put back when a save fails. The tests hand in a stand-in. */
export function withPutBack(storage: KeyValueStorage): KeyValueStorage {
    const takeTurn = createTurns();

    const put = (key: string, value: string | null) =>
        value === null ? storage.removeItem(key) : storage.setItem(key, value);

    const change = (key: string, value: string | null) => takeTurn(async () => {
        // What cannot be read cannot be put back, and the save still goes ahead.
        const before = await storage.getItem(key).catch(() => undefined);
        try {
            await put(key, value);
        } catch (problem) {
            if (before !== undefined) await put(key, before).catch(() => undefined);
            throw problem;
        }
    });

    return {
        getItem: (key) => takeTurn(() => storage.getItem(key)),
        setItem: change,
        removeItem: (key) => change(key, null),
    };
}

export const phoneStorage = withPutBack(AsyncStorage);
