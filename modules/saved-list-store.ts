// A list saved on the phone, with the one queue its changes go through.
//
// The reminder list and each log are kept this way. A change waits its turn,
// reads the latest list, makes its one change and saves the result before the
// next change starts, so two changes made together are both kept. A read waits
// for the changes already in line.

/** Where a list is saved. The phone's storage, or a stand-in for a test. */
export interface SavedListStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
}

export interface SavedListRead<T> {
    items: T[];
    /** The list could not be read. It is not known, which is not the same as empty. */
    failed: boolean;
    raw: string | null;
}

export type SavedListChange<T> = (items: T[]) => T[] | Promise<T[]>;

export interface SavedListStore<T> {
    read(): Promise<SavedListRead<T>>;
    /** Make one change to the latest list. Fails, and saves nothing, when the list cannot be read. */
    change(patch: SavedListChange<T>): Promise<T[]>;
    /** Hear of every change once it is saved. Gives back the way to stop. */
    onChange(heard: () => void): () => void;
}

/** The list in the saved text. Throws when the text is damaged or is not a list. */
export function listInText(raw: string): unknown[] {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('The saved text is not a list.');
    return parsed;
}

/**
 * Make the store for the list saved under `name`. `itemsIn` reads the list out
 * of the saved text, and throws when it cannot.
 */
export function createSavedListStore<T>(
    storage: SavedListStorage,
    name: string,
    itemsIn: (raw: string) => T[],
): SavedListStore<T> {
    let transactionTail: Promise<void> = Promise.resolve();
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
        async read() {
            await transactionTail;
            return readNow();
        },

        change(patch) {
            const run = transactionTail.then(async () => {
                const current = await readNow();
                if (current.failed) {
                    throw new Error(`The list saved as ${name} could not be read.`);
                }
                const next = await patch(current.items);
                await storage.setItem(name, JSON.stringify(next));
                return next;
            });
            transactionTail = run.then(
                () => undefined,
                () => undefined,
            );
            // Told apart from the queue, so a hearer that fails cannot stop
            // the next change.
            run.then(() => hearers.forEach((heard) => heard())).catch(() => undefined);
            return run;
        },

        onChange(heard) {
            hearers.add(heard);
            return () => {
                hearers.delete(heard);
            };
        },
    };
}
