// The Monthly pair in their own folders (Options made plug-in, Step 3):
// Same Day Nth Week and Day of First Full Week. Each check is against the
// answer the code gave before the move, recorded from the old lines in the
// main options file, the translator, Save and the Edit page just before they
// came out: read, write, clear, keep valid, the summary line, changing the
// schedule, what goes to the engine, and the rule that both cannot be on.
// Two answers changed on purpose, at Patrick's go: both complete now shows
// neither on the quick list, and a saved number the page cannot pick is
// dropped rather than kept.

import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { chosenOptionLinesOfItem, offeringKindsOf } from '../../modules/chosen-options.ts';
import {
    clearDayPickers,
    dayPickedByOption,
    emptyOptionValues,
    optionCasesFor,
    type OptionValues,
    optionValuesFromItem,
    withOptionChange,
} from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

const THURSDAY = { weekdayOrdinal: 2, ordinalWeekday: 4 };
const WEDNESDAY = { afterWeekday: 3, afterDayCount: 6 };

function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'm', label: 'Pills', kind: 'monthly',
        year: 2026, month: 5, day: 10, hour: 8, minute: 30, timeSetAt: 1,
        ...changes,
    };
}

/** The pair's four saved fields, each or nothing. */
function pairFields(item: ReminderItem | null): unknown[] {
    return [item?.weekdayOrdinal, item?.ordinalWeekday, item?.afterWeekday, item?.afterDayCount];
}

/** Save a Monthly on the same day and time, with these values on the sheet. */
function saveMonthly(values: OptionValues, existing: ReminderItem | null = null): ReminderItem {
    return assembleFormItem({
        existing,
        id: existing?.id ?? 'n1',
        name: 'Pills',
        editKind: 'monthly',
        pendingDay: 2,
        pendingTime: new Date(2026, 5, 10, 8, 30, 0, 0),
        pendingDate: new Date(2026, 5, 10, 8, 30, 0, 0),
        timeSet: true,
        reminders: [],
        quarterlyStep: 'none',
        optionValues: values,
        note: '',
        nowMs: 777,
    });
}

function pairEngine(item: ReminderItem): unknown[] {
    const shaped = translateReminderItem(item);
    return [shaped.repeatUnitCode, shaped.repeatIntervalCount, shaped.repeatWeekdayList, shaped.repeatAfterDayCount];
}

export function runMonthlyPairOptionTests(): void {
    test('The pair\'s words are the ones the sheet showed', () => {
        const [nth, first] = optionCasesFor(['sameDayNthWeek', 'dayOfFirstFullWeek'], offeringKindsOf);
        assertSame(
            [nth.id, nth.icon, nth.name, nth.body],
            ['sameDayNthWeek', '📆', 'Same Day Nth Week', 'The same day of one particular week of each month. You pick the weekday and which week: 1st, 2nd, 3rd, 4th, or Last.'],
            'Same Day Nth Week',
        );
        assertSame(
            [first.id, first.icon, first.name, first.body],
            ['dayOfFirstFullWeek', '📅', 'Day of First Full Week', 'A particular day in the first full week of each month. You pick the weekday and the day.'],
            'Day of First Full Week',
        );
    });

    test('The pair read: the saved numbers, with the day after reading as the 6th when it is not a number', () => {
        const values = optionValuesFromItem(monthly({ ...THURSDAY, afterWeekday: 3, afterDayCount: 'x' as unknown as number }));
        assertSame(values.sameDayNthWeek, { weekdayOrdinal: 2, ordinalWeekday: 4 }, 'the week and the weekday');
        assertSame(values.dayOfFirstFullWeek, { afterWeekday: 3, afterDayCount: 6 }, 'the weekday, after the 6th');
        assertSame(optionValuesFromItem(monthly()).dayOfFirstFullWeek.afterDayCount, 6, 'nothing saved is the 6th');
    });

    test('The pair write: only a complete one is written, and the day after only with its weekday', () => {
        assertSame(
            pairFields(saveMonthly({ ...emptyOptionValues(), sameDayNthWeek: { weekdayOrdinal: 2 } })),
            [undefined, undefined, undefined, undefined],
            'a week with no weekday is left off',
        );
        assertSame(
            pairFields(saveMonthly({ ...emptyOptionValues(), dayOfFirstFullWeek: { afterDayCount: 9 } })),
            [undefined, undefined, undefined, undefined],
            'a day after with no weekday is left off',
        );
        assertSame(
            pairFields(saveMonthly({ ...emptyOptionValues(), dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 10 } })),
            [undefined, undefined, 3, 10],
            'the Wednesday after the 10th',
        );
    });

    test('The pair clear: a kind that does not offer them keeps neither', () => {
        for (const kind of ['quarterly', 'yearly', 'daily', 'birthdays'] as const) {
            assertSame(
                pairFields(sanitizeCurrentReminderItem(monthly({ kind, ...THURSDAY }), 0)),
                [undefined, undefined, undefined, undefined],
                `${kind} has no second Thursday`,
            );
            assertSame(
                pairFields(sanitizeCurrentReminderItem(monthly({ kind, ...WEDNESDAY }), 0)),
                [undefined, undefined, undefined, undefined],
                `${kind} has no Wednesday after`,
            );
        }
    });

    test('The pair keep valid: a half one, or a number the page cannot pick, is dropped', () => {
        const restored = (changes: Partial<ReminderItem>) => pairFields(sanitizeCurrentReminderItem(monthly(changes), 0));
        assertSame(restored({ weekdayOrdinal: 2 }), [undefined, undefined, undefined, undefined], 'a week alone');
        assertSame(restored({ ordinalWeekday: 4 }), [undefined, undefined, undefined, undefined], 'a weekday alone');
        assertSame(restored({ afterDayCount: 9 }), [undefined, undefined, undefined, undefined], 'a day after alone');
        assertSame(restored({ ...THURSDAY, afterDayCount: 9 }), [2, 4, undefined, undefined], 'the stray day after goes');
        assertSame(restored({ weekdayOrdinal: 5, ordinalWeekday: 1 }), [undefined, undefined, undefined, undefined], 'a fifth week');
        assertSame(restored({ weekdayOrdinal: 2, ordinalWeekday: 9 }), [undefined, undefined, undefined, undefined], 'a ninth weekday');
        assertSame(restored({ afterWeekday: 7, afterDayCount: 6 }), [undefined, undefined, undefined, undefined], 'a weekday past Saturday');
        assertSame(
            restored({ afterWeekday: 3, afterDayCount: 'x' as unknown as number }),
            [undefined, undefined, 3, undefined],
            'a day after that is not a number goes, and the 6th applies',
        );
        assertSame(restored({ afterWeekday: 3, afterDayCount: 40 }), [undefined, undefined, 3, undefined], 'past the 28th goes too');
        assertSame(restored({ afterWeekday: 3, afterDayCount: 28 }), [undefined, undefined, 3, 28], 'the 28th is kept');
    });

    test('The pair\'s summary lines, and none when not complete', () => {
        assertSame(chosenOptionLinesOfItem(monthly(THURSDAY)), ['Same Day Nth Week: 2nd Thu'], 'second Thursday');
        assertSame(
            chosenOptionLinesOfItem(monthly({ weekdayOrdinal: -1, ordinalWeekday: 5 })),
            ['Same Day Nth Week: Last Fri'],
            'last Friday',
        );
        assertSame(
            chosenOptionLinesOfItem(monthly({ weekdayOrdinal: 5, ordinalWeekday: 1 })),
            [],
            'a week the page cannot pick shows nothing',
        );
        assertSame(
            chosenOptionLinesOfItem(monthly({ afterWeekday: 3, afterDayCount: 10 })),
            ['Day of First Full Week: Wed after 10'],
            'Wednesday after the 10th',
        );
        assertSame(chosenOptionLinesOfItem(monthly({ weekdayOrdinal: 2 })), [], 'half a pair shows nothing');
    });

    test('A change to either of the pair starts the schedule again; the same one does not', () => {
        const existing = monthly(THURSDAY);
        const values = (thursday: object, wednesday: object = { afterDayCount: 6 }) =>
            ({ ...emptyOptionValues(), sameDayNthWeek: thursday, dayOfFirstFullWeek: wednesday }) as OptionValues;
        assertSame(saveMonthly(values(THURSDAY), existing).timeSetAt, 1, 'the same second Thursday');
        assertSame(saveMonthly(values({ weekdayOrdinal: 3, ordinalWeekday: 4 }), existing).timeSetAt, 777, 'a third Thursday');
        assertSame(saveMonthly(values({}, WEDNESDAY), existing).timeSetAt, 777, 'Wednesday after instead');
        const wednesday = monthly(WEDNESDAY);
        assertSame(saveMonthly(values({}, WEDNESDAY), wednesday).timeSetAt, 1, 'the same Wednesday after');
        assertSame(
            saveMonthly(values({}, { afterWeekday: 3, afterDayCount: 7 }), wednesday).timeSetAt,
            777,
            'after the 7th instead of the 6th',
        );
    });

    test('A reminder saved unchanged is no new schedule, read as the engine reads it', () => {
        // Each is opened as Edit opens it and saved with nothing touched.
        const unchanged = (existing: ReminderItem) => saveMonthly(optionValuesFromItem(existing), existing).timeSetAt;
        assertSame(unchanged(monthly({ afterWeekday: 3 })), 1, 'a day after left off is the 6th, as Save writes it');
        assertSame(unchanged(monthly({ afterWeekday: 3, afterDayCount: 40 })), 1, 'a day after past the 28th is the 6th too');
        assertSame(unchanged(monthly({ weekdayOrdinal: 2 })), 1, 'half a pair was never on, so taking it off is no change');
        assertSame(unchanged(monthly({ weekdayOrdinal: 9, ordinalWeekday: 4 })), 1, 'nor a week the page cannot pick');
        assertSame(unchanged(monthly({ ...THURSDAY, ...WEDNESDAY })), 1, 'both complete is neither, before and after');
        assertSame(
            saveMonthly(
                { ...emptyOptionValues(), dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 7 } },
                monthly({ afterWeekday: 3 }),
            ).timeSetAt,
            777,
            'a real change from the 6th left off still starts it again',
        );
    });

    test('The pair to the engine: the weekday entry on the month repeat', () => {
        assertSame(
            pairEngine(monthly(THURSDAY)),
            ['month', 1, [{ weekdayNumber: 4, weekdayOrdinalCount: 2 }], undefined],
            'second Thursday',
        );
        assertSame(
            pairEngine(monthly({ afterWeekday: 3, afterDayCount: 10 })),
            ['month', 1, [{ weekdayNumber: 3 }], 10],
            'Wednesday after the 10th',
        );
        assertSame(
            pairEngine(monthly({ afterWeekday: 3 })),
            ['month', 1, [{ weekdayNumber: 3 }], 6],
            'no day saved is after the 6th',
        );
        assertSame(pairEngine(monthly({ weekdayOrdinal: 2 })), ['month', 1, undefined, undefined], 'half a pair is a dated Monthly');
        assertSame(
            pairEngine(monthly({ kind: 'yearly', ...THURSDAY })),
            ['year', 1, undefined, undefined],
            'a Yearly does not offer it',
        );
    });

    test('The pair\'s rule on the sheet: each side, completed in turn, turns the other off', () => {
        let values = emptyOptionValues();
        values = withOptionChange(values, 'sameDayNthWeek', THURSDAY);
        values = withOptionChange(values, 'dayOfFirstFullWeek', { afterDayCount: 8 });
        assertSame(
            [values.sameDayNthWeek, values.dayOfFirstFullWeek],
            [THURSDAY, { afterDayCount: 8 }],
            'a Wednesday after with no weekday yet leaves the second Thursday on',
        );
        values = withOptionChange(values, 'dayOfFirstFullWeek', { afterWeekday: 3, afterDayCount: 8 });
        assertSame(
            [values.sameDayNthWeek, values.dayOfFirstFullWeek],
            [{}, { afterWeekday: 3, afterDayCount: 8 }],
            'completing the Wednesday after turns the second Thursday off',
        );
        values = withOptionChange(values, 'sameDayNthWeek', { weekdayOrdinal: 1 });
        assertSame(
            values.dayOfFirstFullWeek,
            { afterWeekday: 3, afterDayCount: 8 },
            'half a second Thursday leaves the Wednesday after on',
        );
        values = withOptionChange(values, 'sameDayNthWeek', { weekdayOrdinal: 1, ordinalWeekday: 2 });
        assertSame(
            [values.sameDayNthWeek, values.dayOfFirstFullWeek],
            [{ weekdayOrdinal: 1, ordinalWeekday: 2 }, { afterDayCount: 6 }],
            'completing the second Thursday turns the Wednesday after off, back to the 6th',
        );
    });

    test('Both complete writes neither: on Save, on Restore, to the engine, and on the quick list', () => {
        const both = { ...emptyOptionValues(), sameDayNthWeek: THURSDAY, dayOfFirstFullWeek: WEDNESDAY };
        assertSame(pairFields(saveMonthly(both)), [undefined, undefined, undefined, undefined], 'Save');
        assertSame(
            pairFields(sanitizeCurrentReminderItem(monthly({ ...THURSDAY, ...WEDNESDAY }), 0)),
            [undefined, undefined, undefined, undefined],
            'Restore',
        );
        assertSame(
            pairEngine(monthly({ ...THURSDAY, ...WEDNESDAY })),
            ['month', 1, undefined, undefined],
            'the engine gets a dated Monthly',
        );
        assertSame(chosenOptionLinesOfItem(monthly({ ...THURSDAY, ...WEDNESDAY })), [], 'the quick list shows neither');
        const saved = saveMonthly(both);
        assertSame([saved.year, saved.month, saved.day], [2026, 5, 10], 'the date stays');
    });

    test('The date picker asks only the time once either is complete, and a new date clears both', () => {
        const held = { ...emptyOptionValues(), whenMissed: 'holdUntilDeleted' as const };
        assertSame(dayPickedByOption(held), false, 'nothing picks the day');
        assertSame(dayPickedByOption({ ...held, sameDayNthWeek: { weekdayOrdinal: 2 } }), false, 'half a second Thursday');
        assertSame(dayPickedByOption({ ...held, sameDayNthWeek: THURSDAY }), true, 'a second Thursday');
        assertSame(dayPickedByOption({ ...held, dayOfFirstFullWeek: WEDNESDAY }), true, 'a Wednesday after');
        const moved = clearDayPickers({ ...held, sameDayNthWeek: { weekdayOrdinal: 2 }, dayOfFirstFullWeek: { afterDayCount: 9 } });
        assertSame(
            [moved.sameDayNthWeek, moved.dayOfFirstFullWeek, moved.whenMissed],
            [{}, { afterDayCount: 6 }, 'holdUntilDeleted'],
            'the pair goes back to nothing chosen, and other options stay',
        );
    });
}
