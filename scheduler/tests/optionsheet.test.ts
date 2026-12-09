// Tests for the Options sheet's choices (Options build sheet, Step 3):
// which cases a reminder sees, the answers to "If it is missed", and how a
// tap on the Holidays page turns Holidays on and off.

import {
    chosenOptionLines,
    emptyOptionSettings,
    sheetCasesFor,
    tickedHolidayIds,
    whenMissedAnswersOf,
    withHolidayChange,
} from '../../modules/option-cases.ts';
import { FEDERAL_HOLIDAY_IDS } from '../holidays.ts';
import { assert, assertSame, test } from './runner.ts';

const ALL_ANSWERS = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'] as const;

export function runOptionSheetTests(): void {
    test('The sheet shows the kind\'s cases, then Flexible and If it is missed where asked', () => {
        assertSame(sheetCasesFor(['timezone'], true, true).map((one) => one.id), ['timezone', 'flexible', 'whenMissed'], 'Weekly');
        assertSame(sheetCasesFor(['holidays', 'timezone'], false, false).map((one) => one.id), ['holidays', 'timezone'], 'Appointments');
        assertSame(sheetCasesFor([], false, false).length, 0, 'Bucket List has none');
    });

    test('If it is missed offers four answers, longest first, and no short while on Daily', () => {
        assertSame(whenMissedAnswersOf('weekly', ALL_ANSWERS), [...ALL_ANSWERS], 'Weekly has all four');
        assertSame(whenMissedAnswersOf('daily', ALL_ANSWERS), ['holdUntilDeleted', 'holdUntilNext', 'drop'], 'Daily');
        assertSame(whenMissedAnswersOf('appointments', []), [], 'not asked');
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
        const cases = sheetCasesFor(['timezone'], true, true);
        assertSame(chosenOptionLines({ settings: emptyOptionSettings(), cases, kind: 'weekly' }), [], 'nothing chosen');
        assertSame(
            chosenOptionLines({ settings: emptyOptionSettings(), cases, kind: 'weekly', weeklyTiming: 'fixed', whenMissed: 'drop' }),
            [],
            'Fixed and Drop it are what nothing chosen reads as',
        );
        assertSame(
            chosenOptionLines({ settings: emptyOptionSettings(), cases, kind: 'weekly', weeklyTiming: 'flexible', whenMissed: 'holdAWhile' }),
            ['Flexible', 'If it is missed: The missed line stays a short while: 3 days'],
            'Flexible and the short while',
        );
        const holidays = withHolidayChange(emptyOptionSettings(), { holidayIds: ['federal-christmas', 'easter'] });
        assertSame(
            chosenOptionLines({ settings: holidays, cases: sheetCasesFor(['holidays', 'timezone'], false, false), kind: 'appointments' }),
            ['Holidays: Day before · 2 days'],
            'Holidays with its count',
        );
    });
}
