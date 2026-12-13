// A list saved on the phone, with the one queue its changes go through.
//
// The reminder list and each log are kept this way. A change waits its turn,
// reads the latest list, makes its one change and saves the result before the
// next change starts, so two changes made together are both kept. A read waits
// for the changes already in line.

import type { ReadingStorage, SavingStorage } from './phone-storage.ts';
import { createTurns, type TakeTurn } from './turns.ts';

export interface SavedListRead<T> {
    items: T[];
    /** The list could not be read. It is not known, which is not the same as empty. */
    failed: boolean;
    raw: string | null;
}

export type SavedListChange<T> = (items: T[]) => T[] | Promise<T[]>;

export interface SavedListStore<T> {
    read(): Promise<SavedListRead<T>>;
    /**
     * Make one change to the latest list. Saves nothing when it fails: with
     * `SavedListUnread` when the list cannot be read.
     */
    change(patch: SavedListChange<T>): Promise<T[]>;
    /** Do other work on the saved list in its own turn, with no change under way. */
    takeTurn: TakeTurn;
    /** Hear of every change once it is saved. Gives back the way to stop. */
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
            return { items: raw ? itemsIn(raw) : [], failed: false, raw };
        } catch {
            return { items: [], failed: true, raw: null };
        }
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
            // Told apart from the queue, so a hearer that fails cannot stop
            // the next change.
            run.then(() => hearers.forEach((heard) => heard())).catch(() => undefined);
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
