import {
    BACKUP_SETTING_NAMES,
    readBackupSettings,
    writeReplacedBackupSettings,
    type KeyValueStorage,
} from '../../modules/backup-settings.ts';
import {
    clearEnteredHolidayDate,
    loadEnteredHolidayDates,
    saveEnteredHolidayDate,
} from '../../modules/options/holidays/holiday-dates.ts';
import { enteredHolidayDates, setEnteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';
import { SAVED, savedNamesWhereBackup, type SavedKey } from '../../constants/saved-names.ts';

const NAME = (key: SavedKey) => SAVED[key].name;

function memorySettings(
    initial: Record<string, string | null> = {},
): { storage: KeyValueStorage; store: Record<string, string | null> } {
    const store: Record<string, string | null> = { ...initial };
    return {
        store,
        storage: {
            async getItem(key) {
                return key in store ? store[key] : null;
            },
            async setItem(key, value) {
                store[key] = value;
            },
            async removeItem(key) {
                delete store[key];
            },
        },
    };
}

export async function runBackupSettingsTests(): Promise<void> {
    await asyncTest('A read returns every Settings key the backup carries', async () => {
        const { storage } = memorySettings({
            [NAME('userName')]: 'Pat',
            [NAME('theme')]: 'dark',
            [NAME('popupStyle')]: 'phone',
            [NAME('letteringLight')]: '1',
            [NAME('letteringDark')]: '2',
            [NAME('pageLight')]: '-1',
            [NAME('pageDark')]: '0',
            [NAME('morningTime')]: '07:30',
            [NAME('middayTime')]: '12:15',
            [NAME('eveningTime')]: '18:00',
        });
        const got = await readBackupSettings(storage);
        assertSame(Object.keys(got), [...BACKUP_SETTING_NAMES], 'the read uses the one Settings list');
        assertSame(got[NAME('userName')], 'Pat', 'the name is in the read');
        assertSame(got[NAME('theme')], 'dark', 'the theme is in the read');
        assertSame(got[NAME('letteringLight')], '1', 'Light Letters is in the read');
        assertSame(got[NAME('letteringDark')], '2', 'Dark Letters is in the read');
        assertSame(got[NAME('eveningTime')], '18:00', 'the evening time is in the read');
    });

    await asyncTest('A full restore writes keys the file has and leaves the rest', async () => {
        const { storage, store } = memorySettings({
            [NAME('userName')]: 'Old',
            [NAME('theme')]: 'light',
            [NAME('morningTime')]: '08:00',
        });
        await writeReplacedBackupSettings(storage, {
            [NAME('userName')]: 'Pat',
            [NAME('theme')]: 'dark',
        });
        assertSame(store[NAME('userName')], 'Pat', 'the name comes from the file');
        assertSame(store[NAME('theme')], 'dark', 'the theme comes from the file');
        assertSame(store[NAME('morningTime')], '08:00', 'a missing file key is left as it is');
    });

    await asyncTest('A full restore clears a Settings key the file carries empty', async () => {
        const { storage, store } = memorySettings({
            [NAME('userName')]: 'Pat',
            [NAME('theme')]: 'dark',
        });
        await writeReplacedBackupSettings(storage, {
            [NAME('userName')]: '',
            [NAME('theme')]: null,
        });
        assert(!(NAME('userName') in store), 'an empty name is removed');
        assert(!(NAME('theme') in store), 'a null theme is removed');
    });

    await asyncTest('A typed date is saved to storage and the app\'s copy together, and a backup carries it', async () => {
        const kept = new Map<string, string>();
        const storage = {
            getItem: async (key: string) => kept.get(key) ?? null,
            setItem: async (key: string, value: string) => { kept.set(key, value); },
        };
        try {
            await saveEnteredHolidayDate(storage, { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 });
            await saveEnteredHolidayDate(storage, { holidayIdText: 'diwali', year: 2027, month: 9, day: 29 });
            await saveEnteredHolidayDate(storage, { holidayIdText: 'ramadan', year: 2027, month: 1, day: 9 });
            const want = [
                { holidayIdText: 'ramadan', year: 2027, month: 1, day: 9 },
                { holidayIdText: 'diwali', year: 2027, month: 9, day: 29 },
            ];
            assertSame(JSON.parse(kept.get(NAME('holidayDates')) ?? '[]'), want, 'in storage, the later date for a year wins');
            assertSame(enteredHolidayDates(), want, 'in the app\'s copy at once');
            await clearEnteredHolidayDate(storage, 'diwali', 2027);
            setEnteredHolidayDates([]);
            await loadEnteredHolidayDates(storage);
            assertSame(enteredHolidayDates(), [want[0]], 'read back at opening, the cleared one gone');
            assert(BACKUP_SETTING_NAMES.includes(NAME('holidayDates')), 'a backup carries the typed dates');
        } finally {
            setEnteredHolidayDates([]);
        }
    });

    test('No two things are saved under the same name', () => {
        const names = Object.values(SAVED).map((one) => one.name);
        assertSame(new Set(names).size, names.length, 'every saved name is its own');
    });

    test('A backup carries three things its own way, and Replace clears the run notes', () => {
        assertSame(
            savedNamesWhereBackup('own'),
            [NAME('reminderList'), NAME('lastRolledDay'), NAME('homeOrder')],
            'the list, the last-rolled day and the Home order',
        );
        assertSame(
            savedNamesWhereBackup('cleared'),
            [NAME('health'), NAME('noticeSeen'), NAME('misses')],
            'the run record, what was said, and the misses',
        );
    });
}
