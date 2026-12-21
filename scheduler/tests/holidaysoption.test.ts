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

import { chosenOptionLinesOfItem, offeringKindsOf, optionValuesOfSaved } from '../../modules/chosen-options.ts';
import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import {
    emptyOptionValues,
    keepOfferedOptions,
    optionCasesFor,
    optionValuesFromItem,
    saveStopOf,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import {
    MOST_OWN_DAYS,
    holidaysOption,
    ownDayOn,
    tickedHolidayIds,
    tickedHolidayIdsOfSaved,
    withHolidayChange,
    type HolidayChange,
} from '../../modules/options/holidays/meaning.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import type { OfferingKind } from '../../modules/options/option-shape.ts';
import {
    FEDERAL_HOLIDAY_IDS,
    holidayById,
    setEnteredHolidayDates,
    setEnteredHolidayDatesUnknown,
    tickedHolidaysWithoutDate,
    undoTypedDateWords,
    watchEnteredHolidayDates,
} from '../../modules/options/holidays/holiday-lists.ts';
import { newYearNoticeHolidays, tickedHolidaysOf } from '../../modules/options/holidays/new-year.ts';
import {
    kindFactsOf,
    sanitizeCurrentReminderItem,
    translateReminderItem,
} from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

const base: ReminderItem = {
    id: 'm', kind: 'monthly', label: 'L', year: 2026, month: 5, day: 10, hour: 8, minute: 30,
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

/** Save this reminder on Edit, its day and time as they were, with one change made on the Holidays page. */
function savedWithChange(existing: ReminderItem, change: HolidayChange | null): ReminderItem {
    const values = optionValuesFromItem(existing);
    return assembleFormItem({
        existing,
        id: existing.id,
        name: existing.label,
        editKind: existing.kind,
        pendingDay: 0,
        pendingTime: { hour: existing.hour!, minute: existing.minute! },
        pendingDate: new Date(existing.year!, existing.month!, existing.day!, existing.hour!, existing.minute!),
        timeSet: true,
        reminders: [],
        quarterlyStep: 'none',
        optionValues: change === null ? values : { ...values, holidays: withHolidayChange(values.holidays, change) },
        note: '',
        nowMs: 777,
    });
}

export function runHolidaysOptionTests(): void {
    test('A change on Edit to what moves the reminder starts its schedule again; the rest does not (Patrick)', () => {
        const full: ReminderItem = { ...SAVED.full, timeSetAt: 1 };
        const startsAgain = (existing: ReminderItem, change: HolidayChange | null) =>
            savedWithChange(existing, change).timeSetAt === 777;
        assert(!startsAgain(full, null), 'saved unchanged');
        assert(startsAgain(full, { dayAfter: true }), 'Day after in place of Day before');
        assert(startsAgain(full, { holidayIds: ['federal-christmas', 'easter'] }), 'a holiday unticked');
        assert(startsAgain(full, { holidayIds: [], customHolidays: [] }), 'Holidays turned off');
        assert(!startsAgain(full, { holidayIds: ['tx-san-jacinto-day', 'easter', 'federal-christmas'] }), 'the same holidays in another order');
        assert(!startsAgain(full, { customHolidays: [{ name: 'Our day', month: 5, day: 14 }] }), 'a day of its own renamed');
        assert(startsAgain(full, { customHolidays: [{ name: 'Anniversary', month: 5, day: 15 }] }), 'a day of its own on another date');
        assert(startsAgain(full, { holidayState: 'CA' }), 'a new state, which unticks the old state\'s day');
        const noStateDays: ReminderItem = { ...SAVED.afterEmptyList, timeSetAt: 1 };
        assert(!startsAgain(noStateDays, { holidayState: 'CA' }), 'a new state with none of its days ticked');
        assert(startsAgain({ ...base, timeSetAt: 1 }, { holidayIds: ['easter'] }), 'Holidays turned on');
    });

    test('Holidays\' words are the ones the sheet showed', () => {
        const [one] = optionCasesFor(['holidays'], offeringKindsOf);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['holidays', '🎉', 'Holidays', 'Moves this reminder off the holidays you tick: to the day before, or to the day after if you choose Day after.'],
            'the row and the page\'s short line',
        );
        assertSame(one.more.split('\n\n').length, 4, 'More about has its four paragraphs');
    });

    test('Holidays read and keep valid: one rule, as Restore kept it', () => {
        assertSame(holidaysOption.empty(), {}, 'a new reminder has nothing chosen');
        assertSame(holidayFields(keepOfferedOptions(SAVED.full, ['holidays'])), holidayFields(SAVED.full), 'a whole saved choice is kept');
        assertSame(
            holidayFields(keepOfferedOptions(SAVED.damaged, ['holidays'])),
            [
                'before', undefined, ['federal-christmas', 'easter'],
                [{ name: 'A', month: 0, day: 1 }, { name: 'B', month: 2, day: 2 }, { name: 'C', month: 3, day: 3, year: 2027 }],
            ],
            'an empty state, a repeat, a number, unreal days and a fourth day are dropped',
        );
        assertSame(
            holidayFields(keepOfferedOptions(SAVED.badMove, ['holidays'])),
            [undefined, 'TX', ['federal-christmas'], undefined],
            'a move of the wrong shape is dropped, and with it Holidays is off',
        );
        assertSame(
            holidayFields(keepOfferedOptions(SAVED.notLists, ['holidays'])),
            ['before', undefined, undefined, undefined],
            'a ticked list or own days that are not lists are dropped',
        );
        assertSame(MOST_OWN_DAYS, 3, 'three days of the person\'s own, said once');
    });

    test('Holidays clear: a kind without Holidays keeps none of it', () => {
        assertSame(holidayFields(keepOfferedOptions(SAVED.full, [])), [undefined, undefined, undefined, undefined], 'all four go');
        const weekly = sanitizeCurrentReminderItem({ ...SAVED.full, kind: 'weekly', day: 2 });
        assertSame(holidayFields(weekly), [undefined, undefined, undefined, undefined], 'Restore on a Weekly');
    });

    test('Holidays write: the four that have a value, and none of the rest', () => {
        const values = optionValuesOfSaved(SAVED.full);
        assertSame(holidayFields(writeOptionValues(base, values)), holidayFields(SAVED.full), 'read and written back');
        const emptied = writeOptionValues(SAVED.full, { ...values, holidays: { holidayIds: [] } });
        assertSame(holidayFields(emptied), [undefined, undefined, [], undefined], 'an empty ticked list is written as empty');
    });

    test('A reminder saved before the redesign moves for the 11 federal holidays, everywhere', () => {
        const values = optionValuesOfSaved(SAVED.beforeRedesign);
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
            holidaysOption.summary({ holidayMove: 'before', holidayIds: ['easter'] }, kindFactsOf('monthly')),
            'Holidays: Day before · 1 day',
            'one day',
        );
    });

    test('While the typed dates cannot be read, Save does not stop for one and none goes to the engine', () => {
        const ramadan = { holidayMove: 'before' as const, holidayIds: ['ramadan'] };
        const stop = (year: number) => holidaysOption.stopsSave?.(ramadan, { year })?.title;
        try {
            setEnteredHolidayDates([]);
            assertSame(stop(2027), 'Holiday Date Needed', 'known, and no date typed: Save stops');
            setEnteredHolidayDatesUnknown();
            assertSame(stop(2027), undefined, 'not known: Save does not stop');
            assertSame(engineFields(SAVED.full)[3], undefined, 'not known: no typed dates go to the engine');
        } finally {
            setEnteredHolidayDates([]);
        }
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

    test('A day of your own keeps its year only on a reminder that comes once', () => {
        const on = new Date(2026, 6, 4, 12);
        assertSame(ownDayOn('Picnic', on, true), { name: 'Picnic', month: 6, day: 4, year: 2026 }, 'once, as on an Appointment');
        assertSame(ownDayOn('Picnic', on, false), { name: 'Picnic', month: 6, day: 4 }, 'every year, as on a Monthly');
    });

    test('A reminder whose own days are not a list opens on Edit and in the details', () => {
        assertSame(chosenOptionLinesOfItem(SAVED.notLists), ['Holidays: Day before · 11 days'], 'the details');
        const values = optionValuesOfSaved(SAVED.notLists);
        assertSame(values.holidays, { holidayMove: 'before' }, 'Edit opens it as Restore keeps it');
    });

    test('A ticked holiday with no date this year stops Save, and its button opens Holidays', () => {
        const values = (holidayIds: string[]) =>
            ({ ...emptyOptionValues(), holidays: { holidayMove: 'before' as const, holidayIds } });
        const offered = ['holidays', 'whenMissed'] as const;
        // Known, with none typed: the app's copy is not known until it is set.
        setEnteredHolidayDates([]);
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
        assertSame(
            saveStopOf(values(['ramadan', 'diwali', 'holi']), offered, { year: 2026 })?.stop.message,
            'Start of Ramadan, Diwali, and Holi have no dates for 2026 yet. Pick their dates on the Holidays page, or untick them, then save.',
            'three without dates, named the way the app joins names',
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
        assertSame(saveStopOf(values(['ramadan']), ['whenMissed'], { year: 2026 }), undefined, 'only an offered option is asked');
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
                items: [SAVED.beforeRedesign], year: 2027, enteredList: [],
            }),
            [],
            'a reminder saved before the redesign gives the notice nothing to say',
        );
    });

    test('A saved reminder is read by Holidays before its ticked holidays are counted', () => {
        const restored = sanitizeCurrentReminderItem(SAVED.damaged);
        assertSame(tickedHolidayIdsOfSaved(SAVED.damaged), ['federal-christmas', 'easter'], 'no repeat and no number');
        assertSame(tickedHolidayIdsOfSaved(SAVED.damaged), restored ? tickedHolidayIds(holidaysOption.read(restored)) : null, 'as Restore keeps it');
        assertSame(tickedHolidayIdsOfSaved(SAVED.notLists), [...FEDERAL_HOLIDAY_IDS], 'a ticked list that is not a list reads as none');
        assertSame(tickedHolidayIdsOfSaved(SAVED.badMove), [], 'off counts nothing, whatever is ticked');
        assertSame(tickedHolidaysOf(SAVED.damaged), ['federal-christmas', 'easter'], 'the New Year notice reads it the same way');
        assertSame(tickedHolidaysOf({ ...SAVED.full, kind: 'weekly', day: 2 }), [], 'a kind without Holidays has none');
    });

    test('Holidays\' More about names the kinds from the kinds\' table, in the words Patrick approved', () => {
        const [one] = optionCasesFor(['holidays'], offeringKindsOf);
        assert(
            one.more.split('\n\n')[2].startsWith('These holidays follow the moon: Start of Ramadan, Eid al-Fitr, Eid al-Adha, Diwali, Holi, and Lunar New Year. '),
            'the moon holidays are named from the list, as the Holidays page shows them',
        );
        assertSame(
            one.more.split('\n\n').pop(),
            'You can also add up to 3 days of your own, each with a name and a date. On Monthly, Quarterly, and Yearly reminders they come every year; on Appointments, once.',
            'the last paragraph',
        );
        const lastParagraph = (offering: OfferingKind[]) => holidaysOption.words.more(offering).split('\n\n').pop();
        assertSame(
            lastParagraph([{ name: 'Weekly', comesOnce: false, missedLineLasts: 'threeDays' }, { name: 'Monthly', comesOnce: false, missedLineLasts: 'aWeek' }]),
            'You can also add up to 3 days of your own, each with a name and a date. On Weekly and Monthly reminders they come every year.',
            'a table that changed: the words follow it',
        );
        assertSame(
            lastParagraph([{ name: 'Appointments', comesOnce: true, missedLineLasts: 'untilDealtWith' }]),
            'You can also add up to 3 days of your own, each with a name and a date. On Appointments, once.',
            'only kinds that come once',
        );
        assertSame(
            lastParagraph([]),
            'You can also add up to 3 days of your own, each with a name and a date.',
            'no kinds, no sentence',
        );
    });

    test('A typed date is taken away in words that say what comes back (Patrick, 188-new reopened)', () => {
        const easter = holidayById('easter');
        const ramadan = holidayById('ramadan');
        if (easter === undefined || ramadan === undefined) throw new Error('Easter and Ramadan are on the lists');
        const typed = [
            { holidayIdText: 'easter', year: 2027, month: 2, day: 30 },
            { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 },
        ];
        assertSame(undoTypedDateWords(easter, 2027, typed), "Use the app's date", 'the app has its own date for Easter');
        assertSame(undoTypedDateWords(ramadan, 2027, typed), 'Clear this date', 'the app has none for Ramadan');
        assertSame(undoTypedDateWords(ramadan, 2028, typed), undefined, 'nothing typed for that year, no button');
        assertSame(undoTypedDateWords(easter, 2027, []), undefined, 'nothing typed at all, no button');
    });

    test('Whoever watches the typed dates is told each time they are replaced, until it stops', () => {
        let told = 0;
        const stop = watchEnteredHolidayDates(() => {
            told += 1;
        });
        try {
            setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }]);
            assertSame(told, 1, 'told of a saved date');
            setEnteredHolidayDates([]);
            assertSame(told, 2, 'told of a cleared one');
        } finally {
            stop();
        }
        setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }]);
        setEnteredHolidayDates([]);
        assertSame(told, 2, 'not told once it has stopped');
    });
}
