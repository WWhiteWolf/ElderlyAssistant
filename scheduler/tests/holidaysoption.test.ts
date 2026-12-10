// Holidays in its own folder (Options made plug-in, Step 4 Part 1). Each
// check is against the answer the code gave before the move, recorded from
// the old lines in the main options file, the translator, Save and the Edit
// page just before they came out: read, write, clear, keep valid, the
// summary line, what goes to the engine, and what stops Save.
//
// Some answers changed, all for saved values of the wrong shape, which Save
// and Restore never write. The engine now reads them by the same rule as
// Restore, where it used to take them as they were; and Edit and the quick
// list now open a reminder whose own days are not a list, where they used to
// stop with an error. Both are checked below.

import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import { keepOptionsForCodes, optionCasesForCodes } from '../../modules/option-cases.ts';
import {
    emptyOptionValues,
    keepOptionValuesForCodes,
    optionValuesFromItem,
    saveStopOf,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import {
    MOST_OWN_DAYS,
    holidaysOption,
    tickedHolidayIds,
} from '../../modules/options/holidays/meaning.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { FEDERAL_HOLIDAY_IDS, setEnteredHolidayDates, tickedHolidaysWithoutDate } from '../../modules/options/holidays/holiday-lists.ts';
import { newYearNoticeHolidays } from '../../modules/options/holidays/new-year.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

const base: ReminderItem = {
    id: 'm', kind: 'monthly', label: 'L', year: 2026, month: 5, day: 10, hour: 8, minute: 30, intervalMonths: 1,
};

/** The saved shapes the old answers were recorded for. */
const SAVED: Record<string, ReminderItem> = {
    nothing: { ...base },
    beforeRedesign: { ...base, holidayMove: 'before' },
    full: {
        ...base, holidayMove: 'before', holidayState: 'TX',
        holidayIds: ['federal-christmas', 'easter', 'tx-san-jacinto-day'],
        customHolidays: [{ name: 'Anniversary', month: 5, day: 14 }],
    },
    afterEmptyList: {
        ...base, holidayMove: 'after', holidayIds: [],
        customHolidays: [{ name: 'Trip', month: 6, day: 2, year: 2026 }, { name: 'Leap', month: 1, day: 29 }],
    },
    damaged: {
        ...base, holidayMove: 'before', holidayState: '',
        holidayIds: ['federal-christmas', 'federal-christmas', 42, 'easter'],
        customHolidays: [
            { name: 'A', month: 0, day: 1 }, { name: 'Bad month', month: 12, day: 1 },
            { name: 'Feb 30', month: 1, day: 30 }, { month: 3, day: 3 },
            { name: 'B', month: 2, day: 2 }, { name: 'C', month: 3, day: 3, year: 2027 },
            { name: 'D', month: 4, day: 4 },
        ],
    } as unknown as ReminderItem,
    badMove: { ...base, holidayMove: 'sideways', holidayIds: ['federal-christmas'], holidayState: 'TX' } as unknown as ReminderItem,
    notLists: { ...base, holidayMove: 'before', holidayIds: 'federal-christmas', customHolidays: 'nope' } as unknown as ReminderItem,
};

function holidayFields(item: ReminderItem | null | undefined): unknown[] {
    return [item?.holidayMove, item?.holidayState, item?.holidayIds, item?.customHolidays];
}

/** What the engine is handed for Holidays. */
function engineFields(item: ReminderItem): unknown[] {
    const shaped = translateReminderItem(item);
    return [shaped.holidayMoveCode, shaped.chosenHolidayIdList, shaped.customHolidayDayList, shaped.enteredHolidayDateList];
}

export function runHolidaysOptionTests(): void {
    test('Holidays\' words are the ones the sheet showed', () => {
        const [one] = optionCasesForCodes(['holidays']);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['holidays', '🎉', 'Holidays', 'Moves this reminder off the holidays you tick: to the day before, or to the day after if you choose Day after.'],
            'the row and the page\'s short line',
        );
        assertSame(one.more.split('\n\n').length, 4, 'More about has its four paragraphs');
    });

    test('Holidays read and keep valid: one rule, as Restore kept it', () => {
        assertSame(holidaysOption.empty(), {}, 'a new reminder has nothing chosen');
        assertSame(holidayFields(keepOptionsForCodes(SAVED.full, ['holidays'])), holidayFields(SAVED.full), 'a whole saved choice is kept');
        assertSame(
            holidayFields(keepOptionsForCodes(SAVED.damaged, ['holidays'])),
            [
                'before', undefined, ['federal-christmas', 'easter'],
                [{ name: 'A', month: 0, day: 1 }, { name: 'B', month: 2, day: 2 }, { name: 'C', month: 3, day: 3, year: 2027 }],
            ],
            'an empty state, a repeat, a number, unreal days and a fourth day are dropped',
        );
        assertSame(
            holidayFields(keepOptionsForCodes(SAVED.badMove, ['holidays'])),
            [undefined, 'TX', ['federal-christmas'], undefined],
            'a move of the wrong shape is dropped, and with it Holidays is off',
        );
        assertSame(
            holidayFields(keepOptionsForCodes(SAVED.notLists, ['holidays'])),
            ['before', undefined, undefined, undefined],
            'a ticked list or own days that are not lists are dropped',
        );
        assertSame(MOST_OWN_DAYS, 3, 'three days of the person\'s own, said once');
    });

    test('Holidays clear: a kind without Holidays keeps none of it', () => {
        assertSame(holidayFields(keepOptionsForCodes(SAVED.full, [])), [undefined, undefined, undefined, undefined], 'all four go');
        const weekly = sanitizeCurrentReminderItem({ ...SAVED.full, kind: 'weekly', day: 2 });
        assertSame(holidayFields(weekly), [undefined, undefined, undefined, undefined], 'Restore on a Weekly');
    });

    test('Holidays write: the four that have a value, and none of the rest', () => {
        const values = keepOptionValuesForCodes(optionValuesFromItem(SAVED.full), ['holidays']);
        assertSame(holidayFields(writeOptionValues(base, values)), holidayFields(SAVED.full), 'read and written back');
        const emptied = writeOptionValues(SAVED.full, { ...values, holidays: { holidayIds: [] } });
        assertSame(holidayFields(emptied), [undefined, undefined, [], undefined], 'an empty ticked list is written as empty');
    });

    test('A reminder saved before the redesign moves for the 11 federal holidays, everywhere', () => {
        const values = keepOptionValuesForCodes(optionValuesFromItem(SAVED.beforeRedesign), ['holidays']);
        assertSame(tickedHolidayIds(values.holidays), [...FEDERAL_HOLIDAY_IDS], 'the page shows them ticked');
        assertSame(chosenOptionLinesOfItem(SAVED.beforeRedesign), ['Holidays: Day before · 11 days'], 'the quick list counts them');
        assertSame(engineFields(SAVED.beforeRedesign)[1], [...FEDERAL_HOLIDAY_IDS], 'the engine is handed them');
    });

    test('Holidays\' summary line, as the old quick list wrote it', () => {
        assertSame(chosenOptionLinesOfItem(SAVED.full), ['Holidays: Day before · 4 days'], 'three ticked and one own day');
        assertSame(chosenOptionLinesOfItem(SAVED.afterEmptyList), ['Holidays: Day after · 2 days'], 'Day after, own days only');
        assertSame(chosenOptionLinesOfItem(SAVED.damaged), ['Holidays: Day before · 5 days'], 'counted after keeping');
        assertSame(chosenOptionLinesOfItem(SAVED.badMove), [], 'off shows nothing');
        assertSame(chosenOptionLinesOfItem(SAVED.nothing), [], 'nothing chosen shows nothing');
        assertSame(
            holidaysOption.summary({ holidayMove: 'before', holidayIds: ['easter'] }, 'monthly'),
            'Holidays: Day before · 1 day',
            'one day',
        );
    });

    test('Holidays to the engine: the move, the ticked list, own days and the typed dates together', () => {
        setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }]);
        assertSame(
            engineFields(SAVED.full),
            [
                'before', ['federal-christmas', 'easter', 'tx-san-jacinto-day'],
                [{ nameText: 'Anniversary', month: 5, day: 14 }],
                [{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }],
            ],
            'on, with a typed date',
        );
        setEnteredHolidayDates([]);
        assertSame(
            engineFields(SAVED.afterEmptyList),
            ['after', [], [{ nameText: 'Trip', month: 6, day: 2, year: 2026 }, { nameText: 'Leap', month: 1, day: 29 }], undefined],
            'Day after with own days only, and no typed dates',
        );
        assertSame(engineFields(SAVED.nothing), [undefined, undefined, undefined, undefined], 'off hands nothing');
        assertSame(engineFields(SAVED.badMove), [undefined, undefined, undefined, undefined], 'a broken move hands nothing');
        assertSame(engineFields({ ...SAVED.full, kind: 'weekly', day: 2 }), [undefined, undefined, undefined, undefined], 'a Weekly has no Holidays');
    });

    test('The engine reads a damaged saved choice by the same rule as Restore', () => {
        const restored = sanitizeCurrentReminderItem(SAVED.damaged);
        assertSame(engineFields(SAVED.damaged), restored ? engineFields(restored) : null, 'as saved and as restored agree');
        assertSame(engineFields(SAVED.damaged)[1], ['federal-christmas', 'easter'], 'no repeat and no number');
        assertSame(
            engineFields(SAVED.notLists)[1],
            [...FEDERAL_HOLIDAY_IDS],
            'a ticked list that is not a list reads as none, so the 11 federal',
        );
    });

    test('A reminder whose own days are not a list opens on Edit and in the details', () => {
        assertSame(chosenOptionLinesOfItem(SAVED.notLists), ['Holidays: Day before · 11 days'], 'the details');
        const values = keepOptionValuesForCodes(optionValuesFromItem(SAVED.notLists), ['holidays']);
        assertSame(values.holidays, { holidayMove: 'before' }, 'Edit opens it as Restore keeps it');
    });

    test('A ticked holiday with no date this year stops Save, and its button opens Holidays', () => {
        const values = (holidayIds: string[]) =>
            ({ ...emptyOptionValues(), holidays: { holidayMove: 'before' as const, holidayIds } });
        const offered = ['holidays', 'timezone'] as const;
        assertSame(
            saveStopOf(values(['ramadan', 'diwali', 'federal-christmas']), offered, { year: 2026 }),
            {
                id: 'holidays',
                stop: {
                    title: 'Holiday Date Needed',
                    message: 'Start of Ramadan and Diwali have no dates for 2026 yet. Pick their dates on the Holidays page, or untick them, then save.',
                    fixLabel: 'Pick the Dates',
                },
            },
            'two without dates',
        );
        assertSame(
            saveStopOf(values(['ramadan']), offered, { year: 2026 })?.stop,
            {
                title: 'Holiday Date Needed',
                message: 'Start of Ramadan has no date for 2026 yet. Pick its date on the Holidays page, or untick it, then save.',
                fixLabel: 'Pick the Date',
            },
            'one without a date',
        );
        setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }]);
        assertSame(saveStopOf(values(['ramadan']), offered, { year: 2026 }), undefined, 'a typed date lets Save go');
        assertSame(saveStopOf(values(['ramadan']), offered, { year: 2027 })?.id, 'holidays', 'but only for its own year');
        setEnteredHolidayDates([]);
        assertSame(
            saveStopOf({ ...emptyOptionValues(), holidays: { holidayIds: ['ramadan'] } }, offered, { year: 2026 }),
            undefined,
            'Holidays off does not stop Save',
        );
        assertSame(saveStopOf(values(['ramadan']), ['timezone'], { year: 2026 }), undefined, 'only an offered option is asked');
        assertSame(saveStopOf(values(['federal-christmas', 'easter']), offered, { year: 2026 }), undefined, 'dates the app knows');
    });

    test('The 11 federal holidays always have a date, so the New Year notice never asks for one', () => {
        const missing: number[] = [];
        for (let year = 1990; year <= 2100; year++) {
            if (tickedHolidaysWithoutDate(FEDERAL_HOLIDAY_IDS, year).length > 0) missing.push(year);
        }
        assertSame(missing, [], 'no year without a federal date');
        assertSame(
            newYearNoticeHolidays({
                items: [SAVED.beforeRedesign], year: 2027, enteredList: [], todayKey: '2027-01-02', laterDayKey: null,
            }),
            [],
            'a reminder saved before the redesign gives the notice nothing to say',
        );
    });
}
