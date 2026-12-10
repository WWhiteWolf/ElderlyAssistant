// Tests for the Options sheet's choices (Options build sheet, Step 3):
// which cases a reminder sees, the answers to "If it is missed", and how a
// tap on the Holidays page turns Holidays on and off.

import {
    chosenOptionLines,
    emptyOptionSettings,
    optionCasesForCodes,
    tickedHolidayIds,
    withHolidayChange,
} from '../../modules/option-cases.ts';
import { chosenOptionLinesFor, chosenOptionLinesOfItem, sheetCasesOfReminder } from '../../modules/chosen-options.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import { WHEN_MISSED_ANSWERS, whenMissedWordsOf } from '../../modules/options/when-missed/meaning.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import type { WeeklyTimingCode, WhenMissedCode } from '../inputshape.ts';
import { FEDERAL_HOLIDAY_IDS } from '../holidays.ts';
import { assert, assertSame, test } from './runner.ts';

const ALL_ANSWERS = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'] as const;

/** The options the sheet shows for a reminder of this kind. */
function sheetIds(kind: ReminderKind, hasTime = true): string[] {
    return sheetCasesOfReminder({ kind, quarterlyStep: 'none', hasTime }).cases.map((one) => one.id);
}

/** The two answers as the sheet holds them, in the one value store. */
function answered(weeklyTiming?: WeeklyTimingCode, whenMissed?: WhenMissedCode) {
    return { ...emptyOptionValues(), flexible: weeklyTiming, whenMissed };
}

export function runOptionSheetTests(): void {
    test('The sheet shows the kind\'s cases, then Flexible and If it is missed where asked', () => {
        assertSame(sheetIds('weekly'), ['timezone', 'flexible', 'whenMissed'], 'Weekly');
        assertSame(sheetIds('appointments'), ['holidays', 'timezone'], 'Appointments');
        assertSame(sheetIds('bucketlist').length, 0, 'Bucket List has none');
        assertSame(sheetIds('daily', false), ['timezone'], 'a Daily with no time is not asked if it is missed');
    });

    test('If it is missed offers four answers, longest first, on Daily too (Patrick, 181-new)', () => {
        assertSame([...WHEN_MISSED_ANSWERS], [...ALL_ANSWERS], 'all four, longest first');
        assert(sheetIds('daily').includes('whenMissed'), 'Daily with a time is asked');
        assertSame(whenMissedWordsOf('holdAWhile', 'daily'), 'The missed line stays a short while: 3 days.', 'Daily\'s short while');
        assert(!sheetIds('appointments').includes('whenMissed'), 'not asked');
    });

    test('Holidays is off until something is ticked, and saves its list once used', () => {
        const start = emptyOptionSettings();
        assertSame(tickedHolidayIds(start), [], 'nothing ticked at the start');
        const on = withHolidayChange(start, { holidayIds: ['federal-christmas'] });
        assertSame(on.holidayMove, 'before', 'a tick turns it on, Day before');
        const off = withHolidayChange(on, { holidayIds: [] });
        assertSame(off.holidayMove, undefined, 'unticking the last one turns it off');
        assertSame(off.holidayIds, [], 'the empty list is saved');
    });

    test('Day after is the side a person opts into', () => {
        const after = withHolidayChange(emptyOptionSettings(), { holidayIds: ['federal-christmas'], dayAfter: true });
        assertSame(after.holidayMove, 'after', 'Day after');
        assertSame(withHolidayChange(after, { dayAfter: false }).holidayMove, 'before', 'back to Day before');
    });

    test('A day of the person\'s own turns Holidays on by itself', () => {
        const own = withHolidayChange(emptyOptionSettings(), { customHolidays: [{ name: 'Anniversary', month: 5, day: 14 }] });
        assertSame(own.holidayMove, 'before', 'on with no holiday ticked');
    });

    test('A reminder saved before the redesign shows the 11 federal days ticked', () => {
        const old = { ...emptyOptionSettings(), holidayMove: 'before' as const };
        assertSame(tickedHolidayIds(old), [...FEDERAL_HOLIDAY_IDS], 'federal carry-over');
        const changed = withHolidayChange(old, { dayAfter: true });
        assertSame(changed.holidayIds, [...FEDERAL_HOLIDAY_IDS], 'the carried list is saved as its own');
    });

    test('A new state unticks the old state\'s own days and keeps the rest', () => {
        const texas = withHolidayChange(emptyOptionSettings(), {
            holidayState: 'TX',
        });
        const ticked = withHolidayChange(texas, { holidayIds: ['tx-san-jacinto-day', 'federal-christmas', 'easter'] });
        const moved = withHolidayChange(ticked, { holidayState: 'AZ' });
        assertSame(moved.holidayState, 'AZ', 'the new state');
        assertSame(moved.holidayIds, ['federal-christmas', 'easter'], 'Texas\'s day comes unticked');
        assert(moved.holidayMove === 'before', 'still on');
    });

    test('Edit\'s quick list names only what was opted into', () => {
        const cases = optionCasesForCodes(['timezone', 'flexible', 'whenMissed']);
        assertSame(chosenOptionLines({ settings: emptyOptionSettings(), values: emptyOptionValues(), cases, kind: 'weekly' }), [], 'nothing chosen');
        assertSame(
            chosenOptionLines({ settings: emptyOptionSettings(), values: answered('fixed', 'drop'), cases, kind: 'weekly' }),
            [],
            'Fixed and Drop it are what nothing chosen reads as',
        );
        assertSame(
            chosenOptionLines({ settings: emptyOptionSettings(), values: answered('flexible', 'holdAWhile'), cases, kind: 'weekly' }),
            ['Flexible', 'If it is missed: The missed line stays a short while: 3 days'],
            'Flexible and the short while',
        );
        const holidays = withHolidayChange(emptyOptionSettings(), { holidayIds: ['federal-christmas', 'easter'] });
        assertSame(
            chosenOptionLines({ settings: holidays, values: emptyOptionValues(), cases: optionCasesForCodes(['holidays', 'timezone']), kind: 'appointments' }),
            ['Holidays: Day before · 2 days'],
            'Holidays with its count',
        );
    });

    test('Scheduled Reminders\' details show the same quick list as Edit', () => {
        const weekly: ReminderItem = {
            id: 'w', kind: 'weekly', label: 'Trash', hour: 7, minute: 0, day: 2,
            weeklyTiming: 'flexible', whenMissed: 'holdAWhile', floatsWithPhone: false, dueTimeZoneText: 'America/New_York',
        } as ReminderItem;
        const fromItem = chosenOptionLinesOfItem(weekly);
        assertSame(
            fromItem,
            chosenOptionLinesFor({
                kind: 'weekly', quarterlyStep: 'none', hasTime: true,
                settings: emptyOptionSettings(),
                values: { ...answered('flexible', 'holdAWhile'), timezone: { heldZone: 'America/New_York' } },
            }),
            'the details and Edit agree',
        );
        assertSame(
            fromItem,
            ['Time zone: Keep this zone · America/New_York', 'Flexible', 'If it is missed: The missed line stays a short while: 3 days'],
            'a Weekly with three chosen',
        );
        const plain: ReminderItem = { id: 'p', kind: 'weekly', label: 'Laundry', hour: 9, minute: 0, day: 1 } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(plain), [], 'nothing chosen shows nothing');
        const noTime: ReminderItem = { id: 'd', kind: 'daily', label: 'Walk', whenMissed: 'holdUntilDeleted' } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(noTime), [], 'a Daily with no time is not asked if it is missed');
        const daily: ReminderItem = { ...noTime, hour: 8, minute: 0 } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(daily), ['If it is missed: Hold it until I delete it'], 'a Daily with a time');
    });
}
