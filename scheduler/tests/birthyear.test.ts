// Lines that need a year of birth.

import { dayListLine, firstNameOf, monthCellLine, birthdayRowName, birthdayReminderLine, needsBirthYearSplit, nextBirthdayYear, withDerivedBirthdaySetting } from '../../modules/birth-year.ts';
import { assertSame, test } from './runner.ts';

export function runBirthYearTests(): void {
    test('The first name is the first word of Name', () => {
        assertSame(firstNameOf('Pat Smith'), 'Pat', 'Mary Smith is Mary');
        assertSame(firstNameOf('Pat'), 'Pat', 'one word stays');
    });

    test('A month cell with a birth year says B-day and the first name', () => {
        assertSame(
            monthCellLine({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                birthYear: 1948,
            }),
            'B-day Pat',
            'short on the month',
        );
    });

    test('The day list with a birth year says Birthday and the first name, no age', () => {
        assertSame(
            dayListLine({
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat Smith',
                birthYear: 1948,
            }),
            'Birthday Pat',
            'long on the day',
        );
    });

    test('Without a birth year the lines stay the saved name', () => {
        const item = { id: 'a1', kind: 'appointments' as const, label: 'Dentist' };
        assertSame(monthCellLine(item), 'Dentist', 'month');
        assertSame(dayListLine(item), 'Dentist', 'day');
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

    test('The next fire year is derived from the birth month and day', () => {
        assertSame(
            nextBirthdayYear(5, 10, 12, 0, new Date(2026, 8, 13, 18, 0, 0, 0).getTime(), false),
            2027,
            'a June birthday in September is next year',
        );
        assertSame(
            nextBirthdayYear(11, 25, 12, 0, new Date(2026, 8, 13, 18, 0, 0, 0).getTime(), false),
            2026,
            'a December birthday in September is still this year',
        );
        assertSame(
            nextBirthdayYear(11, 25, 12, 0, new Date(2026, 8, 13, 18, 0, 0, 0).getTime(), true),
            2027,
            'Done skips this cycle even when the day is still ahead',
        );
    });

    // A September evening, for the split of an older save.
    const SEPTEMBER = new Date(2026, 8, 13, 18, 0, 0, 0).getTime();

    test('An older save with the year of birth in its saved year is split once', () => {
        const older = {
            id: 'b1', kind: 'birthdays' as const, label: 'Pat Smith',
            year: 1948, month: 5, day: 10, hour: 12, minute: 0,
        };
        assertSame(needsBirthYearSplit(older, SEPTEMBER), true, 'its year of birth is still in the saved year');
        const split = withDerivedBirthdaySetting(older, SEPTEMBER);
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
}
