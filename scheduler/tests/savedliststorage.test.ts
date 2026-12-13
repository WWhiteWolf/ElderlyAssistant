// Controlled concurrency checks for the one physical saved-list queue.

import { createSavedReminderListStore } from '../../modules/reminder-list-storage.ts';
import type { ReadingStorage, SavingStorage } from '../../modules/phone-storage.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { itemsRead } from './helpers.ts';
import { assert, assertSame, asyncTest } from './runner.ts';

interface Deferred {
    promise: Promise<void>;
    resolve: () => void;
}

function deferred(): Deferred {
    let resolve!: () => void;
    const promise = new Promise<void>((done) => {
        resolve = done;
    });
    return { promise, resolve };
}

function memoryBackend(initial: ReminderItem[]): {
    storage: ReadingStorage & SavingStorage;
    writes: string[];
} {
    let raw: string | null = JSON.stringify(initial);
    const writes: string[] = [];
    return {
        storage: {
            async getItem() {
                return raw;
            },
            async setItem(_key, value) {
                writes.push(value);
                raw = value;
            },
        },
        writes,
    };
}

function fixedReadBackend(raw: string | null): ReadingStorage & SavingStorage {
    return {
        async getItem() {
            return raw;
        },
        async setItem() {},
    };
}

function dailyItem(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'daily',
        kind: 'daily',
        label: 'Breakfast',
        completed: true,
        ...changes,
    };
}

function personItem(): ReminderItem {
    return {
        id: 'person',
        kind: 'bucketlist',
        label: 'Call Pat',
    };
}

export async function runSavedListStorageTests(): Promise<void> {
    await asyncTest('A successful read of an empty saved list stays known and empty', async () => {
        const store = createSavedReminderListStore(fixedReadBackend('[]'));
        assertSame(
            await store.read(),
            { failed: false, items: [], raw: '[]' },
            'an empty list must not be marked unreadable',
        );
    });

    await asyncTest('A storage read failure stays failed instead of becoming empty', async () => {
        const store = createSavedReminderListStore({
            async getItem() {
                throw new Error('unreadable');
            },
            async setItem() {},
        });
        const saved = await store.read();
        assert(saved.failed, 'the failed read must remain visible to its caller');
    });

    await asyncTest('Broken saved JSON stays failed instead of becoming empty', async () => {
        const store = createSavedReminderListStore(fixedReadBackend('{not json'));
        const saved = await store.read();
        assert(saved.failed, 'broken JSON must remain visible to its caller');
    });

    await asyncTest('A saved value that is not a list stays failed', async () => {
        const store = createSavedReminderListStore(fixedReadBackend('{"item":"Breakfast"}'));
        const saved = await store.read();
        assert(saved.failed, 'a non-list value must remain visible to its caller');
    });

    await asyncTest('A person change waits for an active rollover and keeps both results', async () => {
        const backend = memoryBackend([dailyItem()]);
        const store = createSavedReminderListStore(backend.storage);
        const rolloverStarted = deferred();
        const releaseRollover = deferred();

        const rollover = store.change(async (items) => {
            rolloverStarted.resolve();
            await releaseRollover.promise;
            return items.map((one) =>
                one.id === 'daily' ? { ...one, completed: false } : one
            );
        });
        await rolloverStarted.promise;
        const personChange = store.change((items) => [...items, personItem()]);
        releaseRollover.resolve();
        await Promise.all([rollover, personChange]);

        const final = itemsRead(await store.read());
        assertSame(
            final.map((one) => [one.id, one.completed]),
            [['daily', false], ['person', undefined]],
            'the later person change must read the rolled-over list',
        );
    });

    await asyncTest('A rollover waits for an active person change and keeps both results', async () => {
        const backend = memoryBackend([dailyItem()]);
        const store = createSavedReminderListStore(backend.storage);
        const personStarted = deferred();
        const releasePerson = deferred();

        const personChange = store.change(async (items) => {
            personStarted.resolve();
            await releasePerson.promise;
            return [...items, personItem()];
        });
        await personStarted.promise;
        const rollover = store.change((items) =>
            items.map((one) =>
                one.id === 'daily' ? { ...one, completed: false } : one
            )
        );
        releasePerson.resolve();
        await Promise.all([personChange, rollover]);

        const final = itemsRead(await store.read());
        assertSame(
            final.map((one) => [one.id, one.completed]),
            [['daily', false], ['person', undefined]],
            'the later rollover must read the list containing the person change',
        );
    });

    await asyncTest('A read waits for an active transaction and receives its finished result', async () => {
        const backend = memoryBackend([dailyItem()]);
        const store = createSavedReminderListStore(backend.storage);
        const transactionStarted = deferred();
        const releaseTransaction = deferred();

        const transaction = store.change(async (items) => {
            transactionStarted.resolve();
            await releaseTransaction.promise;
            return [...items, personItem()];
        });
        await transactionStarted.promise;

        let readFinished = false;
        const read = store.read().then((saved) => {
            readFinished = true;
            return saved;
        });
        await Promise.resolve();
        await Promise.resolve();
        assert(!readFinished, 'the read must still be waiting for the active transaction');

        releaseTransaction.resolve();
        await transaction;
        const finished = [dailyItem(), personItem()];
        assertSame(
            await read,
            { failed: false, items: finished, raw: JSON.stringify(finished) },
            'the waiting read must receive the transaction’s finished list and raw value',
        );
    });

    await asyncTest('An open page hears of a change that failed, and then finds the list cannot be read', async () => {
        const { storage } = memoryBackend([dailyItem()]);
        let answers = true;
        const store = createSavedReminderListStore({
            async getItem(key) {
                if (!answers) throw new Error('unreadable');
                return storage.getItem(key);
            },
            setItem: storage.setItem,
        });
        const heard: boolean[] = [];
        let reading: Promise<void> = Promise.resolve();
        store.onChange(() => {
            reading = store.read().then((saved) => { heard.push(saved.failed); });
        });
        await store.change((items) => items);
        await reading;
        answers = false;
        await store.change((items) => items).catch(() => undefined);
        await reading;
        assertSame(heard, [false, true], 'once for the change saved, once for the one that was not');
    });

    await asyncTest('Two ordinary patches both run in arrival order', async () => {
        const backend = memoryBackend([]);
        const store = createSavedReminderListStore(backend.storage);
        const order: string[] = [];

        const first = store.change((items) => {
            order.push(`first:${items.length}`);
            return [...items, dailyItem({ completed: false })];
        });
        const second = store.change((items) => {
            order.push(`second:${items.length}`);
            return [...items, personItem()];
        });
        await Promise.all([first, second]);

        const final = itemsRead(await store.read());
        assertSame(
            [order, final.map((one) => one.id), backend.writes.length],
            [['first:0', 'second:1'], ['daily', 'person'], 2],
            'each patch must run once against the result before it',
        );
    });
}
