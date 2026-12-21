import {
    BACKUP_SETTING_NAMES,
    readBackupSettings,
    settingsFromBackup,
} from '../../modules/backup-settings.ts';
import { createTypedDateStore } from '../../modules/options/holidays/holiday-dates.ts';
import { enteredHolidayDates, setEnteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { memoryStorage } from './helpers.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';
import { SAVED, savedNamesWhereBackup, type SavedKey } from '../../constants/saved-names.ts';

const NAME = (key: SavedKey) => SAVED[key].name;

export async function runBackupSettingsTests(): Promise<void> {
    await asyncTest('A read returns every Settings key the backup carries', async () => {
        const { storage } = memoryStorage({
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

    test('Replace takes the Settings the file has and leaves the rest out', () => {
        assertSame(
            settingsFromBackup({ [NAME('userName')]: 'Pat', [NAME('theme')]: 'dark', [NAME('dailyLog')]: 'x' }),
            { [NAME('userName')]: 'Pat', [NAME('theme')]: 'dark' },
            'only what the file has, and only Settings',
        );
    });

    test('A Setting the file carries empty comes off the phone', () => {
        assertSame(
            settingsFromBackup({ [NAME('userName')]: '', [NAME('theme')]: null }),
            { [NAME('userName')]: null, [NAME('theme')]: null },
            'an empty name and a null theme are both taken off',
        );
    });

    await asyncTest('A typed date is saved to storage and the app\'s copy together, and a backup carries it', async () => {
        const kept = new Map<string, string>();
        const storage = {
            getItem: async (key: string) => kept.get(key) ?? null,
            setItem: async (key: string, value: string) => { kept.set(key, value); },
            removeItem: async (key: string) => { kept.delete(key); },
        };
        const typed = createTypedDateStore(storage);
        try {
            await typed.save({ holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 });
            await typed.save({ holidayIdText: 'diwali', year: 2027, month: 9, day: 29 });
            await typed.save({ holidayIdText: 'ramadan', year: 2027, month: 1, day: 9 });
            const want = [
                { holidayIdText: 'ramadan', year: 2027, month: 1, day: 9 },
                { holidayIdText: 'diwali', year: 2027, month: 9, day: 29 },
            ];
            assertSame(JSON.parse(kept.get(NAME('holidayDates')) ?? '[]'), want, 'in storage, the later date for a year wins');
            assertSame(enteredHolidayDates(), { knownBit: true, dates: want }, 'in the app\'s copy at once');
            await typed.clear('diwali', 2027);
            setEnteredHolidayDates([]);
            await typed.read();
            assertSame(enteredHolidayDates(), { knownBit: true, dates: [want[0]] }, 'read back at opening, the cleared one gone');
            assert(BACKUP_SETTING_NAMES.includes(NAME('holidayDates')), 'a backup carries the typed dates');
        } finally {
            setEnteredHolidayDates([]);
        }
    });

    test('No two things are saved under the same name', () => {
        const names = Object.values(SAVED).map((one) => one.name);
        assertSame(new Set(names).size, names.length, 'every saved name is its own');
    });

    test('What a backup does with each thing that is not a Setting', () => {
        assertSame(
            savedNamesWhereBackup('own'),
            [NAME('reminderList'), NAME('homeOrder'), NAME('appLog')],
            'carried its own way: the list, the Home order and the app\'s own log',
        );
        assertSame(
            savedNamesWhereBackup('today'),
            [NAME('lastRolledDay')],
            'not carried, and written as the day of the restore: the last-rolled day',
        );
        assertSame(
            savedNamesWhereBackup('cleared'),
            [NAME('health'), NAME('noticeSeen'), NAME('misses')],
            'taken off by Replace: the run record, what was said, and the misses',
        );
    });
}
