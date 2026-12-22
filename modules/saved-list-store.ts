// A list saved on the phone, with the one queue its changes go through.
//
// The reminder list and each log are kept this way. A change waits its turn,
// reads the latest list, makes its one change and saves the result before the
// next change starts, so two changes made together are both kept. A read waits
// for the changes already in line.

import type { ReadingStorage, SavingStorage } from './phone-storage.ts';
import { createTurns, type TakeTurn } from './turns.ts';

/**
 * What a read gave. A list that could not be read is not known, which is not
 * the same as empty, so it has no items: the TypeScript check stops whoever
 * asks for them before asking whether the read failed.
 */
export type SavedListRead<T> =
    | { failed: false; items: T[]; raw: string | null }
    | { failed: true };

export type SavedListChange<T> = (items: T[]) => T[] | Promise<T[]>;

export interface SavedListStore<T> {
    read(): Promise<SavedListRead<T>>;
    /**
     * Make one change to the latest list. Saves nothing when it fails: with
     * `SavedListUnread` when the list cannot be read.
     */
    change(patch: SavedListChange<T>): Promise<T[]>;
    /**
     * Put this list in place of whatever is saved, in its turn, without
     * reading what is there, so a list that cannot be read is mended. Throws
     * when it cannot be saved.
     */
    putInPlace(items: T[]): Promise<void>;
    /** Do other work on the saved list in its own turn, with no change under way. */
    takeTurn: TakeTurn;
    /**
     * Hear of every change, once it is saved or has failed. After one that
     * failed, the list may be one that can no longer be read. Gives back the
     * way to stop. A hearer reads, and never makes a change, or it would hear
     * its own without end.
     */
    onChange(heard: () => void): () => void;
}

/** A change was asked of a list that could not be read, so nothing was changed. */
export class SavedListUnread extends Error {
    /** The name the list is saved under. */
    readonly listName: string;

    constructor(listName: string) {
        super(`The list saved as ${listName} could not be read.`);
        this.listName = listName;
    }
}

/** The text a list is saved as. */
export function textOfList(items: unknown[]): string {
    return JSON.stringify(items);
}

/** The list in the saved text. Throws when the text is damaged or is not a list. */
export function listInText(raw: string): unknown[] {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('The saved text is not a list.');
    return parsed;
}

/**
 * Make the store for the list saved under `name`. `itemsIn` reads the list out
 * of the saved text, and throws when it cannot. The storage is the phone's, or
 * a stand-in for a test.
 */
export function createSavedListStore<T>(
    storage: ReadingStorage & SavingStorage,
    name: string,
    itemsIn: (raw: string) => T[],
): SavedListStore<T> {
    const takeTurn = createTurns();
    const hearers = new Set<() => void>();

    const readNow = async (): Promise<SavedListRead<T>> => {
        try {
            const raw = await storage.getItem(name);
            return { failed: false, items: raw ? itemsIn(raw) : [], raw };
        } catch {
            return { failed: true };
        }
    };

    // The hearers are told once a save has settled, saved or failed. Told
    // apart from the queue, so a hearer that fails cannot stop the next change.
    const tell = () => hearers.forEach((heard) => heard());
    const telling = (run: Promise<unknown>): void => {
        run.then(tell, tell).catch(() => undefined);
    };

    return {
        read: () => takeTurn(readNow),

        change(patch) {
            const run = takeTurn(async () => {
                const current = await readNow();
                if (current.failed) throw new SavedListUnread(name);
                const next = await patch(current.items);
                await storage.setItem(name, textOfList(next));
                return next;
            });
            telling(run);
            return run;
        },

        putInPlace(items) {
            const run = takeTurn(() => storage.setItem(name, textOfList(items)));
            telling(run);
            return run;
        },

        takeTurn,

        onChange(heard) {
            hearers.add(heard);
            return () => {
                hearers.delete(heard);
            };
        },
    };
}
