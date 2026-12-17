// Tests for the typed holiday dates' saving: kept as the reminders and the
// logs are, a read that failed is not known, and damaged dates are kept the
// log's way (Patrick): what can be read is kept, and a mark says so.

import {
    createTypedDateStore,
    savedTypedDatesIn,
} from '../../modules/options/holidays/holiday-dates.ts';
import { enteredHolidayDates, setEnteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { SAVED } from '../../constants/saved-names.ts';
import type { KeyValueStorage } from '../../modules/phone-storage.ts';
import { memoryStorage } from './helpers.ts';
import { assertSame, asyncTest, test } from './runner.ts';

const NAME = SAVED.holidayDates.name;
const RAMADAN = { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 };
const DIWALI = { holidayIdText: 'diwali', year: 2027, month: 9, day: 29 };
const UNSAID = { lostBit: true, saidBit: false };

/** A storage that will not hand anything over while `refuses` is on. */
function refusingStorage(initial: Record<string, string>) {
    const { storage, store } = memoryStorage(initial);
    const phone = { refuses: true };
    const refusing: KeyValueStorage = {
        ...storage,
        getItem: async (key) => {
            if (phone.refuses) throw new Error('not handed over');
            return storage.getItem(key);
        },
    };
    return { storage: refusing, store, phone };
}

export async function runTypedDateTests(): Promise<void> {
    test('Every date that can be read is kept, and a mark stands where the rest were', () => {
        assertSame(savedTypedDatesIn(JSON.stringify([RAMADAN, DIWALI])), [RAMADAN, DIWALI], 'nothing damaged, no mark');
        assertSame(savedTypedDatesIn('[{"holidayIdText":"ramadan"'), [UNSAID], 'text cut short: the mark alone');
        assertSame(savedTypedDatesIn('{"ramadan":1}'), [UNSAID], 'not a list: the mark alone');
        assertSame(
            savedTypedDatesIn(JSON.stringify([RAMADAN, { holidayIdText: 'diwali', year: '2027' }, 7])),
            [RAMADAN, UNSAID],
            'an entry that cannot be read: the rest kept, and the mark',
        );
        assertSame(
            savedTypedDatesIn(JSON.stringify([RAMADAN, { holidayIdText: 'no-such-day', year: 2027, month: 0, day: 1 }])),
            [RAMADAN],
            'one that can be read and no longer counts is passed over without a mark',
        );
        assertSame(
            savedTypedDatesIn(JSON.stringify([RAMADAN, { lostBit: true, saidBit: true }])),
            [RAMADAN, { lostBit: true, saidBit: true }],
            'a mark already said is kept as it is',
        );
    });

    await asyncTest('Damaged dates: the app has what can be read, and a new date keeps the mark', async () => {
        const { storage, store } = memoryStorage({ [NAME]: JSON.stringify([RAMADAN, 'damaged']) });
        const typed = createTypedDateStore(storage);
        try {
            await typed.read();
            assertSame(enteredHolidayDates(), { knownBit: true, dates: [RAMADAN] }, 'the date that could be read');
            await typed.save(DIWALI);
            assertSame(JSON.parse(store[NAME] ?? ''), [RAMADAN, DIWALI, UNSAID], 'saved with the mark, until the notice has said so');
            await typed.setLostDatesMark({ lostBit: true, saidBit: true });
            assertSame(JSON.parse(store[NAME] ?? ''), [RAMADAN, DIWALI, { lostBit: true, saidBit: true }], 'marked said');
            await typed.setLostDatesMark(null);
            assertSame(JSON.parse(store[NAME] ?? ''), [RAMADAN, DIWALI], 'the mark off, and the dates as they were');
        } finally {
            setEnteredHolidayDates([]);
        }
    });

    await asyncTest('Dates the phone will not hand over are not known, never empty, and are read again', async () => {
        const { storage, store, phone } = refusingStorage({ [NAME]: JSON.stringify([RAMADAN]) });
        const typed = createTypedDateStore(storage);
        try {
            await typed.read();
            assertSame(enteredHolidayDates(), { knownBit: false }, 'not known');
            await typed.readWhileUnread();
            assertSame(enteredHolidayDates(), { knownBit: false }, 'still not known while the phone refuses');
            phone.refuses = false;
            await typed.readWhileUnread();
            assertSame(enteredHolidayDates(), { knownBit: true, dates: [RAMADAN] }, 'known once the phone hands them over');
            assertSame(JSON.parse(store[NAME] ?? ''), [RAMADAN], 'and nothing was saved over them');
        } finally {
            setEnteredHolidayDates([]);
        }
    });

    await asyncTest('Read again only while not known', async () => {
        const { storage } = memoryStorage({ [NAME]: JSON.stringify([RAMADAN]) });
        const typed = createTypedDateStore(storage);
        try {
            setEnteredHolidayDates([DIWALI]);
            await typed.readWhileUnread();
            assertSame(enteredHolidayDates(), { knownBit: true, dates: [DIWALI] }, 'a known copy is not read again');
        } finally {
            setEnteredHolidayDates([]);
        }
    });
}
