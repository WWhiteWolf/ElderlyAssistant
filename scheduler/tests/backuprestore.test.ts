// Restoring from a backup, from the file to the phone, over a stand-in for
// the phone's storage that can be made to fail.

import { backupFileText, type BackupData } from '../../modules/backup-file.ts';
import type { KeyValueStorage } from '../../modules/phone-storage.ts';
import { mergeWith, readBackup, replaceWith, type CheckedBackup } from '../../modules/backup-restore.ts';
import { createSavedReminderListStore } from '../../modules/reminder-list-storage.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { dayKeyOf } from '../../constants/dates.ts';
import { SAVED, type SavedKey } from '../../constants/saved-names.ts';
import { readClockTimes } from '../clocktimes.ts';
import { missablesDueOnDays, unprocessedDays } from '../miss-candidates.ts';
import { itemsRead, memoryStorage } from './helpers.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';

const NAME = (key: SavedKey) => SAVED[key].name;
const NOW = new Date(2026, 11, 13, 9, 0).getTime();
const LIST = NAME('reminderList');

const pills: ReminderItem = { id: 'pills', kind: 'daily', label: 'Pills', hour: 8, minute: 0 };
const walk: ReminderItem = { id: 'walk', kind: 'bucketlist', label: 'Walk the canal' };
const onPhone: ReminderItem = { id: 'phone', kind: 'bucketlist', label: 'On the phone' };

function backupOf(data: BackupData = {}, items: ReminderItem[] = [pills, walk]): CheckedBackup {
    const text = backupFileText({ [LIST]: JSON.stringify(items), ...data }, new Date(NOW));
    const backup = readBackup(text, NOW);
    if (typeof backup === 'string') throw new Error(`the backup was refused: ${backup}`);
    return backup;
}

/** A phone whose saves can be made to fail. */
function phoneWith(initial: Record<string, string | null>) {
    const { storage, store } = memoryStorage(initial);
    const fails = new Set<string>();
    const app: KeyValueStorage = {
        ...storage,
        async setItem(key, value) {
            if (fails.has(key)) throw new Error(`no room for ${key}`);
            await storage.setItem(key, value);
        },
    };
    return { store, fails, app };
}

/** Replace as the app runs it, noting what the alerts were set from. */
async function replaceOn(app: KeyValueStorage, backup: CheckedBackup) {
    const list = createSavedReminderListStore(app);
    const steps: string[] = [];
    const allIn = await replaceWith(backup, NOW, {
        rollDay: async () => { steps.push('day'); },
        inListTurn: list.takeTurn,
        storage: app,
        putHolidayDates: async (text) => { steps.push(`holidays ${text}`); },
        setAlerts: async () => {
            const times = await readClockTimes(app);
            const items = itemsRead(await list.read());
            steps.push(`alerts ${times.morning.hour}:${times.morning.minute} for ${items.map((one) => one.id).join(' ')}`);
        },
    });
    return { allIn, steps };
}

export async function runBackupRestoreTests(): Promise<void> {
    test('A file that cannot be used says which kind of trouble it is', () => {
        const ours = JSON.parse(backupFileText({ [LIST]: '[]' }, new Date(NOW)));
        assertSame(
            [
                readBackup('{not json', NOW),
                readBackup('null', NOW),
                readBackup('{"type":"something-else","data":{}}', NOW),
                readBackup(JSON.stringify({ ...ours, version: ours.version + 1 }), NOW),
                readBackup(JSON.stringify({ ...ours, data: { [LIST]: '[{"id":' } }), NOW),
                readBackup(JSON.stringify({ ...ours, data: { [NAME('userName')]: 'Pat' } }), NOW),
            ],
            ['unreadable', 'notOurs', 'notOurs', 'otherVersion', 'unreadableReminders', 'unreadableReminders'],
            'each refused file is told apart, one with no list among them',
        );
        assertSame(backupOf({ [LIST]: null }).reminderItems, [], 'a list never saved comes back as an empty one');
    });

    test('A reminder the app does not know is left out and named, and the rest are kept', () => {
        const ours = JSON.parse(backupFileText({ [LIST]: '[]' }, new Date(NOW)));
        const list = [
            { id: 'a', kind: 'martian', label: ' Mars trip ' },
            { id: 'd1', kind: 'daily', label: 'Pill', hour: 8, minute: 0 },
            { id: 'b', kind: 'martian' },
        ];
        const backup = readBackup(JSON.stringify({ ...ours, data: { [LIST]: JSON.stringify(list) } }), NOW);
        assert(typeof backup !== 'string', 'the file is taken');
        if (typeof backup === 'string') return;
        assertSame(backup.reminderItems.map((one) => one.id), ['d1'], 'the Daily is kept');
        assertSame(backup.leftOutNames, ['Mars trip', null], 'each left out by its name, one with none');
        assertSame(backupOf({}).leftOutNames, [], 'a backup of known reminders leaves nothing out');
    });

    await asyncTest('Replace puts everything in, then sets the alerts once, from the new times', async () => {
        const { store, app } = phoneWith({
            [LIST]: JSON.stringify([onPhone]),
            [NAME('morningTime')]: '08:00',
            [NAME('userName')]: 'Pat',
            [NAME('misses')]: '[{}]',
            [NAME('dailyLog')]: 'the log',
        });
        const dates = '[{"holidayIdText":"diwali","year":2027,"month":9,"day":29}]';
        const { allIn, steps } = await replaceOn(app, backupOf({ [NAME('morningTime')]: '06:30', [NAME('holidayDates')]: dates }));
        assertSame(allIn, true, 'it says it is done');
        assertSame(steps, ['day', `holidays ${dates}`, 'alerts 6:30 for pills walk'], 'in this order, the dates by their own door, the alerts once');
        assertSame(
            (await replaceOn(app, backupOf({ [NAME('holidayDates')]: null }))).steps[1],
            'holidays null',
            'a file that carries no typed dates takes them off',
        );
        assertSame(
            (await replaceOn(app, backupOf({}))).steps,
            ['day', 'alerts 6:30 for pills walk'],
            'a file from before the typed dates leaves the phone\'s as they are',
        );
        assertSame(JSON.parse(store[LIST] ?? '').length, 2, 'the list is the backup\'s');
        assertSame(store[NAME('userName')], 'Pat', 'a Setting the file does not have stays');
        assertSame(store[NAME('dailyLog')], 'the log', 'the logs stay');
        assert(!(NAME('misses') in store), 'the notes about missed reminders are off');
    });

    await asyncTest('Replace mends a damaged list', async () => {
        const { store, app } = phoneWith({ [LIST]: '[{"id":"pho' });
        const { allIn } = await replaceOn(app, backupOf());
        assertSame(allIn, true, 'the damaged list does not stop it');
        assertSame(JSON.parse(store[LIST] ?? '').map((one: ReminderItem) => one.id), ['pills', 'walk'], 'the list is whole again');
    });

    await asyncTest('An older backup starts from the day of the restore, with no day before it called missed', async () => {
        const old = dayKeyOf(new Date(2026, 10, 3).getTime());
        const { store, app } = phoneWith({});
        await replaceOn(app, backupOf({ [NAME('lastRolledDay')]: old }));
        const started = store[NAME('lastRolledDay')] ?? '';
        assertSame(started, dayKeyOf(NOW), 'the backup\'s own day is not taken');
        const missedOn = (from: string, day: Date) =>
            missablesDueOnDays([pills], unprocessedDays(from, day)).flatMap((one) => one.missedDays).length;
        const tomorrow = new Date(2026, 11, 14, 9, 0);
        assertSame(missedOn(old, new Date(NOW)), 40, 'from the backup\'s day there would have been forty');
        assertSame(missedOn(started, new Date(NOW)), 0, 'from today there are none');
        assertSame(missedOn(started, tomorrow), 1, 'and a miss after the restore is still told');
    });

    await asyncTest('When something cannot be saved it says so, the alerts match what is there, and Replace again mends it', async () => {
        const { store, fails, app } = phoneWith({ [LIST]: JSON.stringify([onPhone]), [NAME('morningTime')]: '08:00' });
        const backup = backupOf({ [NAME('morningTime')]: '06:30' });

        fails.add(LIST);
        assertSame((await replaceOn(app, backup)).allIn, false, 'with no room for the list, it says it did not go in');
        assertSame([JSON.parse(store[LIST] ?? '')[0].id, store[NAME('morningTime')]], ['phone', '08:00'], 'and nothing was changed');

        fails.clear();
        fails.add(NAME('morningTime'));
        const { allIn, steps } = await replaceOn(app, backup);
        assertSame(allIn, false, 'with no room for a time, it says so too');
        assertSame(steps, ['day', 'alerts 8:0 for pills walk'], 'the alerts are set from what is there');

        fails.clear();
        assertSame((await replaceOn(app, backup)).allIn, true, 'done again, it goes in');
        assertSame(store[NAME('morningTime')], '06:30', 'the whole of it');
    });

    await asyncTest('Replace waits for a change to the list, and lands on top of it', async () => {
        const { store, app } = phoneWith({ [LIST]: JSON.stringify([onPhone]) });
        const list = createSavedReminderListStore(app);
        let letGo!: () => void;
        const held = new Promise<void>((done) => { letGo = done; });
        const change = list.change(async (items) => { await held; return items; });
        const replaced = replaceWith(backupOf(), NOW, {
            rollDay: async () => {},
            inListTurn: list.takeTurn,
            storage: app,
            putHolidayDates: async () => {},
            setAlerts: async () => {},
        });
        await new Promise((done) => setTimeout(done, 5));
        assert(JSON.parse(store[LIST] ?? '')[0].id === 'phone', 'it has not begun');
        letGo();
        await Promise.all([change, replaced]);
        assertSame(JSON.parse(store[LIST] ?? '').map((one: ReminderItem) => one.id), ['pills', 'walk'], 'the backup is what stays');
    });

    await asyncTest('Merge keeps what is here, adds what is missing, and says why when it cannot', async () => {
        const mine = { ...walk, label: 'My own words' };
        const { store, fails, app } = phoneWith({ [LIST]: JSON.stringify([onPhone, mine]), [NAME('lastRolledDay')]: '2026-12-13' });
        const list = createSavedReminderListStore(app);
        fails.add(LIST);
        assertSame(await mergeWith(backupOf(), list.change), 'notSaved', 'a list that cannot be saved');
        fails.clear();
        assertSame(await mergeWith(backupOf({ [NAME('lastRolledDay')]: '2026-11-03', [NAME('theme')]: 'dark' }), list.change), 'merged', 'done');
        assertSame(
            JSON.parse(store[LIST] ?? '').map((one: ReminderItem) => [one.id, one.label]),
            [['phone', 'On the phone'], ['walk', 'My own words'], ['pills', 'Pills']],
            'the phone\'s own first and unchanged',
        );
        assertSame([store[NAME('lastRolledDay')], store[NAME('theme')]], ['2026-12-13', undefined], 'nothing else is touched');
        store[LIST] = '[{"id":';
        assertSame(await mergeWith(backupOf(), list.change), 'unread', 'a list that cannot be read');
        assertSame(store[LIST], '[{"id":', 'and it is left as it was');
    });
}
