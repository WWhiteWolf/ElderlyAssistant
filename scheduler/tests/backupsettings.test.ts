import {
    BACKUP_SETTING_KEYS,
    readBackupSettings,
    writeReplacedBackupSettings,
    type KeyValueStorage,
} from '../../modules/backup-settings.ts';
import {
    clearEnteredHolidayDate,
    HOLIDAY_DATES_KEY,
    loadEnteredHolidayDates,
    saveEnteredHolidayDate,
} from '../../modules/options/holidays/holiday-dates.ts';
import { enteredHolidayDates, setEnteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { assert, assertSame, asyncTest } from './runner.ts';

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
            user_name: 'Pat',
            app_theme: 'dark',
            popup_style: 'phone',
            look_lettering_light: '1',
            look_lettering_dark: '2',
            look_page_light: '-1',
            look_page_dark: '0',
            reminder_morning_time: '07:30',
            reminder_midday_time: '12:15',
            reminder_evening_time: '18:00',
        });
        const got = await readBackupSettings(storage);
        assertSame(Object.keys(got), [...BACKUP_SETTING_KEYS], 'the read uses the one Settings list');
        assertSame(got.user_name, 'Pat', 'the name is in the read');
        assertSame(got.app_theme, 'dark', 'the theme is in the read');
        assertSame(got.look_lettering_light, '1', 'Light Letters is in the read');
        assertSame(got.look_lettering_dark, '2', 'Dark Letters is in the read');
        assertSame(got.reminder_evening_time, '18:00', 'the evening time is in the read');
    });

    await asyncTest('A full restore writes keys the file has and leaves the rest', async () => {
        const { storage, store } = memorySettings({
            user_name: 'Old',
            app_theme: 'light',
            reminder_morning_time: '08:00',
        });
        await writeReplacedBackupSettings(storage, {
            user_name: 'Pat',
            app_theme: 'dark',
        });
        assertSame(store.user_name, 'Pat', 'the name comes from the file');
        assertSame(store.app_theme, 'dark', 'the theme comes from the file');
        assertSame(store.reminder_morning_time, '08:00', 'a missing file key is left as it is');
    });

    await asyncTest('A full restore clears a Settings key the file carries empty', async () => {
        const { storage, store } = memorySettings({
            user_name: 'Pat',
            app_theme: 'dark',
        });
        await writeReplacedBackupSettings(storage, {
            user_name: '',
            app_theme: null,
        });
        assert(!('user_name' in store), 'an empty name is removed');
        assert(!('app_theme' in store), 'a null theme is removed');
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
            assertSame(JSON.parse(kept.get(HOLIDAY_DATES_KEY) ?? '[]'), want, 'in storage, the later date for a year wins');
            assertSame(enteredHolidayDates(), want, 'in the app\'s copy at once');
            await clearEnteredHolidayDate(storage, 'diwali', 2027);
            setEnteredHolidayDates([]);
            await loadEnteredHolidayDates(storage);
            assertSame(enteredHolidayDates(), [want[0]], 'read back at opening, the cleared one gone');
            assert((BACKUP_SETTING_KEYS as readonly string[]).includes(HOLIDAY_DATES_KEY), 'a backup carries the typed dates');
        } finally {
            setEnteredHolidayDates([]);
        }
    });
}
