// Tests for the App's log: where lines land, what drops off, what a
// backup file carries of it, and the opening.

import { createAppLog, type AppLine, type ItemLine } from '../../modules/app-log.ts';
import { backupFileText } from '../../modules/backup-file.ts';
import { readBackup, restoreOf, type CheckedBackup } from '../../modules/backup-restore.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { completeOpening } from '../opening.ts';
import { memoryStorage } from './helpers.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';

const LIST = SAVED.reminderList.name;
const APP_POCKET = `${SAVED.appLog.name}_app`;
const DEC_POCKET = `${SAVED.appLog.name}_items_2026-12`;
const NOV_POCKET = `${SAVED.appLog.name}_items_2026-11`;

function dec(day: number, hour = 12, minute = 0): number {
    return new Date(2026, 11, day, hour, minute).getTime();
}

function nov(day: number): number {
    return new Date(2026, 10, day, 12, 0).getTime();
}

const pills: ReminderItem = { id: 'pills', kind: 'daily', label: 'Pills', hour: 9, minute: 0 };

function doneLine(at: number, due: number, id = 'pills'): ItemLine {
    return { at, id, kind: 'daily', name: 'Pills', what: 'done', due, from: 'alert' };
}

/** A storage that refuses every read and write. */
const refusing = {
    getItem: async (): Promise<string | null> => { throw new Error('no'); },
    setItem: async (): Promise<void> => { throw new Error('no'); },
    removeItem: async (): Promise<void> => { throw new Error('no'); },
};

export async function runAppLogTests(): Promise<void> {
    await asyncTest('Each line lands in its own month\'s pocket', async () => {
        const { storage, store } = memoryStorage();
        const log = createAppLog(storage);
        await log.itemLine(doneLine(nov(20), nov(20)));
        await log.itemLine(doneLine(dec(15, 9, 5), dec(15, 9)));
        assertSame(
            [JSON.parse(store[NOV_POCKET] ?? '[]').length, JSON.parse(store[DEC_POCKET] ?? '[]').length],
            [1, 1],
            'one line in each month',
        );
    });

    await asyncTest('App lines past two weeks drop off as new ones are written', async () => {
        const { storage, store } = memoryStorage();
        const log = createAppLog(storage);
        await log.appLine({ at: dec(1), what: 'opened' });
        await log.appLine({ at: dec(16), what: 'replace' });
        const kept = JSON.parse(store[APP_POCKET] ?? '[]') as AppLine[];
        assertSame(kept.map((line) => line.what), ['replace'], 'the two-week-old line is gone');
    });

    await asyncTest('The opening writes its line and sweeps the pockets past thirteen months', async () => {
        const seeded = {
            [`${SAVED.appLog.name}_items_2025-12`]: '[]',   // twelve months back: kept
            [`${SAVED.appLog.name}_items_2025-11`]: '[]',   // thirteen back: swept
            [`${SAVED.appLog.name}_items_2024-10`]: '[]',   // twenty-six back: swept
            [`${SAVED.appLog.name}_items_2024-09`]: '[]',   // past the sweep: left, harmless
        };
        const { storage, store } = memoryStorage(seeded);
        const log = createAppLog(storage);
        await log.opened(dec(15));
        assertSame(
            [
                `${SAVED.appLog.name}_items_2025-12` in store,
                `${SAVED.appLog.name}_items_2025-11` in store,
                `${SAVED.appLog.name}_items_2024-10` in store,
                `${SAVED.appLog.name}_items_2024-09` in store,
                (JSON.parse(store[APP_POCKET] ?? '[]') as AppLine[]).map((line) => line.what),
            ],
            [true, false, false, true, ['opened']],
            'kept, swept, swept, left, and the line written',
        );
    });

    await asyncTest('A damaged pocket answers what it can, and a refusing storage is quiet', async () => {
        const { storage } = memoryStorage({
            [DEC_POCKET]: 'not json',
            [NOV_POCKET]: JSON.stringify([doneLine(nov(20), nov(20))]),
        });
        const log = createAppLog(storage);
        assertSame(Object.keys(JSON.parse(await log.gathered(dec(15))).items), ['2026-11'], 'the readable month still answers');

        const refused = createAppLog(refusing);
        await refused.itemLine(doneLine(dec(15), dec(15)));
        await refused.appLine({ at: dec(15), what: 'opened' });
        await refused.opened(dec(15));
        assertSame(await refused.gathered(dec(15)), JSON.stringify({ items: {}, app: [] }), 'empty, quietly');
    });

    await asyncTest('Gathered carries both records for the backup file', async () => {
        const { storage } = memoryStorage();
        const log = createAppLog(storage);
        await log.itemLine(doneLine(dec(15, 9, 5), dec(15, 9)));
        await log.appLine({ at: dec(15), what: 'opened' });
        const gathered = JSON.parse(await log.gathered(dec(15)));
        assertSame(
            [gathered.items['2026-12'].length, gathered.app.length],
            [1, 1],
            'one line in each record',
        );
    });

    await asyncTest('The lines for sending are the same log the backup file carries, and a made line keeps its reminder whole', async () => {
        const { storage } = memoryStorage();
        const log = createAppLog(storage);
        await log.itemLine({ at: dec(15, 9), id: 'pills', kind: 'daily', name: 'Pills', what: 'made', from: 'page', item: pills });
        await log.appLine({ at: dec(15), what: 'send' });
        const lines = await log.lines(dec(15));
        assertSame(JSON.stringify(lines), await log.gathered(dec(15)), 'one gathering, as lines or as text');
        assertSame(lines.items['2026-12'][0].item, pills, 'the reminder as it was saved');
        assertSame(await createAppLog(refusing).lines(dec(15)), { items: {}, app: [] }, 'empty, quietly, when it cannot be read');
    });

    test('A backup file made without reminders is refused', () => {
        const made = dec(10, 9, 5);
        const whole = readBackup(backupFileText({ [LIST]: JSON.stringify([pills]) }, new Date(made)), dec(15));
        assert(typeof whole !== 'string', 'the whole file is taken');

        const withoutList = readBackup(
            backupFileText({ [SAVED.appLog.name]: '{"items":{},"app":[]}' }, new Date(made)),
            dec(15),
        );
        assertSame(withoutList, 'unreadableReminders', 'a rescue file cannot be put on a phone');
    });

    test('Replace leaves every pocket of the phone\'s log as it is', () => {
        const backup = readBackup(
            backupFileText({
                [LIST]: JSON.stringify([pills]),
                [SAVED.appLog.name]: '{"items":{},"app":[]}',
            }, new Date(dec(10))),
            dec(15),
        );
        assert(typeof backup !== 'string', 'the file is taken');
        const restore = restoreOf(backup as CheckedBackup, dec(15));
        assertSame(
            Object.keys(restore).filter((name) => name.startsWith(SAVED.appLog.name)),
            [],
            'no log name is written or cleared',
        );
    });

    await asyncTest('The opening logs itself before anything else runs', async () => {
        const order: string[] = [];
        const step = (name: string) => async () => { order.push(name); };
        await completeOpening({
            askApplePurchase: () => { order.push('purchase ask'); },
            logOpened: step('log'),
            readHolidayDates: step('dates'),
            runScheduler: step('run'),
            showHealthNotice: step('health'),
            showNewYearNotice: step('newYear'),
        });
        assertSame(order, ['purchase ask', 'log', 'dates', 'run', 'health', 'newYear'], 'the purchase ask fires, then the log line, before anything else');
    });
}
