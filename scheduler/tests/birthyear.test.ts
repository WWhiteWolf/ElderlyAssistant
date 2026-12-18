// Lines that need a year of birth.

import { firstNameOf, birthdayRowName, birthdayReminderLine, needsBirthYearSplit, nextBirthdayYear, withDerivedBirthdaySetting } from '../../modules/birth-year.ts';
import { dayListNameOf, monthCellNameOf, translateReminderItem } from '../translators/translate.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { advanceDatedItem } from './helpers.ts';
import { assertSame, test } from './runner.ts';

export function runBirthYearTests(): void {
    test('The first name is the first word of Name', () => {
        assertSame(firstNameOf('Pat Smith'), 'Pat', 'Mary Smith is Mary');
        assertSame(firstNameOf('Pat'), 'Pat', 'one word stays');
    });

    test('A Birthday\'s month cell says B-day and the first name', () => {
        assertSame(
            monthCellNameOf({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                birthYear: 1948,
            }),
            'B-day Pat',
            'short on the month',
        );
    });

    test('A Birthday on the day list says Birthday and the first name, no age', () => {
        assertSame(
            dayListNameOf({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                birthYear: 1948,
            }),
            'Birthday Pat',
            'long on the day',
        );
    });

    test('Every other kind keeps the saved name on the calendar and Daily', () => {
        const item = { id: 'a1', kind: 'appointments' as const, label: 'Dentist' };
        assertSame(monthCellNameOf(item), 'Dentist', 'month');
        assertSame(dayListNameOf(item), 'Dentist', 'day');
    });

    test('A Birthday is told by its kind, not by its year of birth', () => {
        const item = { id: 'b2', kind: 'birthdays' as const, label: 'Pat Smith' };
        assertSame(monthCellNameOf(item), 'B-day Pat', 'month');
        assertSame(dayListNameOf(item), 'Birthday Pat', 'day');
    });

    test('The Birthdays row name is the person and the birthdate', () => {
        assertSame(
            birthdayRowName({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                year: 2027,
                month: 5,
                day: 10,
                birthYear: 1948,
            }),
            'Pat Smith · Jun 10, 1948',
            'the next fire year is not on the row',
        );
    });

    test('The reminder says Birthday and the first name, no age', () => {
        assertSame(
            birthdayReminderLine({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                year: 2026,
                month: 5,
                day: 10,
                birthYear: 1948,
            }),
            'Birthday Pat',
            'the app does not work out an age',
        );
    });

    const nextYearOf = (changes: Partial<ReminderItem>, now: number) =>
        nextBirthdayYear({ id: 'b1', kind: 'birthdays', label: 'Pat', ...changes }, now, translateReminderItem);

    // A September evening.
    const SEPTEMBER = new Date(2026, 8, 13, 18, 0, 0, 0).getTime();

    test('The next fire year is derived from the birth month and day', () => {
        assertSame(
            nextYearOf({ month: 5, day: 10 }, SEPTEMBER),
            2027,
            'a June birthday in September is next year',
        );
        assertSame(
            nextYearOf({ month: 11, day: 25 }, SEPTEMBER),
            2026,
            'a December birthday in September is still this year',
        );
        assertSame(
            nextYearOf({ month: 11, day: 25, completed: true, doneFor: new Date(2026, 11, 25, 12).getTime() }, SEPTEMBER),
            2027,
            'Done skips this cycle even when the day is still ahead',
        );
        assertSame(
            nextYearOf(
                { month: 0, day: 5, completed: true, doneFor: new Date(2027, 0, 5, 12).getTime() },
                new Date(2026, 11, 30, 9).getTime(),
            ),
            2028,
            'a January birthday done ahead in December stays done',
        );
    });

    test('An older save with the year of birth in its saved year is split once', () => {
        const older = {
            id: 'b1', kind: 'birthdays' as const, label: 'Pat Smith',
            year: 1948, month: 5, day: 10, hour: 12, minute: 0,
        };
        assertSame(needsBirthYearSplit(older, SEPTEMBER), true, 'its year of birth is still in the saved year');
        const split = withDerivedBirthdaySetting(older, SEPTEMBER, translateReminderItem);
        assertSame([split.birthYear, split.year], [1948, 2027], 'the year of birth is written, and the saved year is the next birthday');
        assertSame(birthdayRowName(split), 'Pat Smith · Jun 10, 1948', 'the row shows the birthdate');
        assertSame(needsBirthYearSplit(split, SEPTEMBER), false, 'once split, never again');
    });

    test('A save that already has its year of birth is left alone', () => {
        const saved = {
            id: 'b1', kind: 'birthdays' as const, label: 'Pat Smith',
            year: 2025, month: 5, day: 10, birthYear: 1948,
        };
        assertSame(needsBirthYearSplit(saved, SEPTEMBER), false, 'a missed birthday keeps its saved year');
    });

    test('A saved year that is not past cannot be a year of birth', () => {
        const thisYear = { id: 'b1', kind: 'birthdays' as const, label: 'Pat Smith', year: 2026, month: 11, day: 25 };
        assertSame(needsBirthYearSplit(thisYear, SEPTEMBER), false, 'nothing to split');
        assertSame(birthdayRowName(thisYear), 'Pat Smith', 'the row shows the name alone');
    });

    // February 29 in a year that is not a leap year goes to February 28 (Patrick).
    const leapDay = (year: number) => ({
        id: 'b29', kind: 'birthdays' as const, label: 'Lee Day',
        birthYear: 2024, year, month: 1, day: 29, hour: 9, minute: 0,
    });

    test('A February 29 birthday comes on February 28 in a year without one', () => {
        const due = new Date(translateReminderItem(leapDay(2027)).dueMoment ?? 0);
        assertSame([due.getFullYear(), due.getMonth(), due.getDate(), due.getHours()], [2027, 1, 28, 9], 'expected 28 February 2027 at nine');
    });

    test('A February 29 birthday comes on February 29 in a leap year', () => {
        const due = new Date(translateReminderItem(leapDay(2028)).dueMoment ?? 0);
        assertSame([due.getFullYear(), due.getMonth(), due.getDate(), due.getHours()], [2028, 1, 29, 9], 'expected 29 February 2028 at nine');
    });

    test('Done on a February 28 stand-in moves the birthday on and keeps the 29th', () => {
        const moved = advanceDatedItem(leapDay(2027), new Date(2027, 1, 28, 10, 0).getTime());
        assertSame([moved.year, moved.month, moved.day], [2028, 1, 29], 'expected the 29th kept for 2028');
        assertSame(nextYearOf(leapDay(2027), new Date(2027, 2, 1, 12).getTime()), 2028, 'expected 2028 once 28 February 2027 has passed');
    });
}
