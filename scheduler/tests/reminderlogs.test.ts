// Tests for the logs: what is written, what is kept, and what happens to a
// log that cannot be read.

import { createReminderLogs, logLineText, type LogLine } from '../../modules/history-log.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { itemsRead, memoryStorage } from './helpers.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';

const WEEKLY_LOG = SAVED.weeklyLog.name;
const LOST = 'Earlier log entries could not be read.';

function dec(day: number, hour = 12, minute = 0): number {
    return new Date(2026, 11, day, hour, minute).getTime();
}

/** The day as the phone's own region writes it, so the tests pass in any. */
function shown(day: number): string {
    return new Date(dec(day)).toLocaleDateString([], { month: '2-digit', day: '2-digit' });
}

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'trash', kind: 'weekly', label: 'Trash', hour: 9, minute: 0, ...changes };
}

function phone(saved: Record<string, string | null> = {}) {
    const { storage, store } = memoryStorage(saved);
    const logs = createReminderLogs(storage);
    return {
        logs,
        store,
        storage,
        lines: async (): Promise<LogLine[]> => itemsRead(await logs.read('weekly')),
        words: async (): Promise<string[]> => itemsRead(await logs.read('weekly')).map(logLineText),
    };
}

export async function runReminderLogTests(): Promise<void> {
    await asyncTest('Done, Skip and Missed each read as their line, in the 12-hour time', async () => {
        const { logs, words } = phone();
        await logs.logMissed([{ item: weekly({ hour: 21, minute: 5 }), days: [dec(5)] }]);
        await logs.logTap(weekly({ id: 'other', label: 'Plants' }), dec(7, 9), 'skipped', dec(7, 9, 15));
        await logs.logTap(weekly(), dec(6, 9), 'done', dec(7, 0, 5));
        assertSame(await words(), [
            `${shown(7)} | 12:05 AM | Trash | Due ${shown(6)}`,
            `${shown(7)} | 9:15 AM | Plants | Skipped`,
            `${shown(5)} | 9:05 PM | Trash | Missed`,
        ], 'the newest on top');
    });

    await asyncTest('Missed lines of one day stand by their time, the later on top', async () => {
        const { logs, words } = phone();
        await logs.logMissed([
            { item: weekly({ id: 'pm', label: 'Pills', hour: 21 }), days: [dec(7)] },
            { item: weekly({ id: 'am', label: 'Pills' }), days: [dec(7)] },
        ]);
        assertSame(await words(), [
            `${shown(7)} | 9:00 PM | Pills | Missed`,
            `${shown(7)} | 9:00 AM | Pills | Missed`,
        ], 'the later one is on top');
    });

    await asyncTest('Nothing that happens takes a line off: Missed, its note and Skipped all stay', async () => {
        const { logs, lines, words } = phone();
        await logs.logMissed([{ item: weekly(), days: [dec(7)] }]);
        await logs.setNote('weekly', (await lines())[0].id, 'was away');
        await logs.logTap(weekly(), dec(7, 9), 'skipped', dec(8, 8));
        await logs.logTap(weekly(), dec(7, 9), 'done', dec(8, 9));
        assertSame(await words(), [
            `${shown(8)} | 9:00 AM | Trash | Due ${shown(7)}`,
            `${shown(8)} | 8:00 AM | Trash | Due ${shown(7)} | Skipped`,
            `${shown(7)} | 9:00 AM | Trash | Missed | was away`,
        ], 'the log keeps what happened');
    });

    await asyncTest('Changes made together are all kept, each line with an id of its own', async () => {
        const { logs, lines } = phone();
        const names = ['A', 'B', 'C', 'D'];
        await Promise.all(names.map((id) => logs.logTap(weekly({ id, label: id }), null, 'done', dec(7))));
        const kept = await lines();
        assertSame(kept.length, 4, 'no line was written over');
        assertSame(new Set(kept.map((line) => line.id)).size, 4, 'no two share an id');
        await Promise.all([
            logs.deleteLine('weekly', kept[0].id),
            logs.setNote('weekly', kept[1].id, 'noted'),
            logs.logTap(weekly({ id: 'E', label: 'E' }), null, 'done', dec(7)),
        ]);
        const after = await lines();
        assertSame(after.length, 4, 'one gone and one more');
        assert(after.some((line) => line.note === 'noted'), 'the note is kept beside the new line');
    });

    await asyncTest('A log keeps its newest fifty', async () => {
        const { logs, lines } = phone();
        for (let n = 0; n < 52; n++) await logs.logTap(weekly({ label: `${n}` }), null, 'done', dec(7));
        const kept = await lines();
        assertSame(kept.length, 50, 'fifty');
        assert(logLineText(kept[0]).includes('51') && logLineText(kept[49]).endsWith('| 2'), 'the oldest two are gone');
    });

    for (const [what, raw] of [['cut short', '[{"id":"1","wh'], ['not a list', '{"id":"1"}']]) {
        await asyncTest(`A log that is ${what} starts again, and says so`, async () => {
            const { logs, store, words } = phone({ [WEEKLY_LOG]: raw });
            assertSame(await words(), [LOST], 'the page is told before anything is written');
            assertSame(store[WEEKLY_LOG], raw, 'reading changes nothing');
            await logs.logTap(weekly(), null, 'done', dec(7, 9));
            assertSame(await words(), [`${shown(7)} | 9:00 AM | Trash`, LOST], 'the Done is on the log');
            await logs.clear('weekly');
            assertSame(await words(), [], 'and it can be cleared');
        });
    }

    await asyncTest('One bad line does not lose the good ones', async () => {
        const good = phone();
        await good.logs.logMissed([{ item: weekly(), days: [dec(6), dec(7)] }]);
        const [newer, older] = await good.lines();
        const { words } = phone({
            [WEEKLY_LOG]: JSON.stringify([newer, null, { ...older, day: '2026-02-30' }, older]),
        });
        assertSame(await words(), [logLineText(newer), LOST, logLineText(older)], 'said once, where they were');
    });

    await asyncTest('A log the phone would not hand over is left alone', async () => {
        const { storage, store } = memoryStorage();
        let answers = true;
        const logs = createReminderLogs({
            getItem: async (key) => {
                if (!answers) throw new Error('not now');
                return storage.getItem(key);
            },
            setItem: storage.setItem,
        });
        await logs.logTap(weekly(), null, 'done', dec(7));
        const before = store[WEEKLY_LOG];
        answers = false;
        assert((await logs.read('weekly')).failed, 'the page is told it is not known');
        let failed = false;
        await logs.logTap(weekly(), null, 'done', dec(8)).catch(() => { failed = true; });
        assert(failed, 'the change fails rather than starting again');
        assertSame(store[WEEKLY_LOG], before, 'the log is as it was');
        answers = true;
        await logs.logTap(weekly(), null, 'done', dec(9));
        assertSame(itemsRead(await logs.read('weekly')).length, 2, 'and it goes on once it can be read');
    });

    await asyncTest('A log that cannot be written does not keep the others from their misses', async () => {
        const { storage } = memoryStorage();
        const logs = createReminderLogs({
            getItem: storage.getItem,
            setItem: async (key, value) => {
                if (key === SAVED.dailyLog.name) throw new Error('not this one');
                await storage.setItem(key, value);
            },
        });
        await logs.logMissed([
            { item: weekly({ id: 'd', kind: 'daily' }), days: [dec(7)] },
            { item: weekly(), days: [dec(7)] },
        ]);
        assertSame(itemsRead(await logs.read('weekly')).length, 1, 'the Weekly miss is written');
    });

    await asyncTest('An open page hears each change once it is saved, until it stops', async () => {
        const { logs } = phone();
        const heard: number[] = [];
        let reading: Promise<void> = Promise.resolve();
        const stop = logs.onChange('weekly', () => {
            reading = logs.read('weekly').then((saved) => { heard.push(itemsRead(saved).length); });
        });
        await logs.logTap(weekly(), null, 'done', dec(7));
        await reading;
        await logs.logTap(weekly({ kind: 'monthly' }), null, 'done', dec(7));
        await reading;
        assertSame(heard, [1], 'its own log, with the new line there, and not another page’s');
        stop();
        await logs.clear('weekly');
        await reading;
        assertSame(heard, [1], 'nothing after it stops');
    });

    await asyncTest('A page that fails as it listens does not stop the next change', async () => {
        const { logs, lines } = phone();
        logs.onChange('weekly', () => { throw new Error('the page failed'); });
        await logs.logTap(weekly(), null, 'done', dec(7));
        await logs.logTap(weekly(), null, 'done', dec(8));
        assertSame((await lines()).length, 2, 'both are on the log');
    });

    test('A reminder with no time leaves no gap in its line', () => {
        assertSame(
            logLineText({ id: '1', what: 'missed', name: 'Walk', day: '2026-12-07', note: '' }),
            `${shown(7)} | Walk | Missed`,
            'no empty place between the bars',
        );
    });
}
