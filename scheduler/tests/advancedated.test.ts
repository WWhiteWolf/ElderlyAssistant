// Tests for rolling a dated item to its next month without losing the 31st.

import type { ReminderItem } from '../../modules/reminder-types.ts';
import { advanceDatedItem } from './helpers.ts';
import { assertSame, test } from './runner.ts';

function monthly31(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'i1',
        kind: 'monthly',
        label: 'The 31st',
        year: 2026,
        month: 0,
        day: 31,
        hour: 12,
        minute: 0,
        ...changes,
    };
}

export function runAdvanceDatedTests(): void {
    test('Done on 31 January leaves the reminder as the 31st in February', () => {
        const next = advanceDatedItem(monthly31(), new Date(2026, 0, 31, 20, 0, 0, 0).getTime());
        assertSame(
            [next.year, next.month, next.day],
            [2026, 1, 31],
            'February still uses the 28th that month; the day saved is 31',
        );
    });

    test('Done on 28 February brings the 31st back in March', () => {
        const next = advanceDatedItem(
            monthly31({ month: 1, day: 31 }),
            new Date(2026, 1, 28, 20, 0, 0, 0).getTime(),
        );
        assertSame(
            [next.year, next.month, next.day],
            [2026, 2, 31],
            'March has a 31st, so that is the next date',
        );
    });

    test('Done on a birthday moves the date a year', () => {
        const next = advanceDatedItem(
            {
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat',
                year: 2026,
                month: 5,
                day: 10,
                hour: 12,
                minute: 0,
                birthYear: 1948,
            },
            new Date(2026, 5, 10, 20, 0, 0, 0).getTime(),
        );
        assertSame(
            [next.year, next.month, next.day],
            [2027, 5, 10],
            'Birthdays write year on the table, so Done steps a year',
        );
        assertSame(
            next.birthYear,
            1948,
            'the year of birth stays put',
        );
    });

    test('Done on 28 February on a 29 February birthday moves it a year, to the 29th', () => {
        const next = advanceDatedItem(
            {
                id: 'b2',
                kind: 'birthdays',
                label: 'Lee',
                year: 2027,
                month: 1,
                day: 29,
                hour: 9,
                minute: 0,
                birthYear: 1948,
            },
            new Date(2027, 1, 28, 9, 5, 0, 0).getTime(),
        );
        assertSame(
            [next.year, next.month, next.day],
            [2028, 1, 29],
            'the 28th was this year\'s birthday; next year is a leap year',
        );
    });

    test('Done on a birthday with no year of birth yet keeps that year', () => {
        const next = advanceDatedItem(
            {
                id: 'b1',
                kind: 'birthdays',
                label: 'Pat',
                year: 1948,
                month: 5,
                day: 10,
                hour: 12,
                minute: 0,
            },
            new Date(2026, 8, 13, 18, 0, 0, 0).getTime(),
        );
        assertSame(next.birthYear, 1948, 'the stored date was the birthdate; Done keeps it');
        assertSame(
            [next.year, next.month, next.day],
            [2027, 5, 10],
            'the next fire is derived; month and day stay',
        );
    });

    test('Done moves a weekday cadence to the day it picks next, and the others by their own step', () => {
        const now = new Date(2026, 5, 11, 20, 0, 0, 0).getTime();
        const items: ReminderItem[] = [
            monthly31({
                month: 5,
                day: 10,
                weekdayOrdinal: 2,
                ordinalWeekday: 4,
            }),
            monthly31({
                kind: 'quarterly',
                month: 5,
                day: 10,
                afterWeekday: 3,
                afterDayCount: 6,
            }),
            monthly31({
                kind: 'yearly',
                month: 5,
                day: 10,
                weekdayOrdinal: 2,
                ordinalWeekday: 4,
            }),
        ];
        const next = items.map((item) => advanceDatedItem(item, now));
        assertSame(
            next.map((item) => [item.year, item.month, item.day]),
            [
                [2026, 6, 9],
                [2026, 8, 10],
                [2027, 5, 10],
            ],
            'the Monthly to July\'s second Thursday; the pair is Monthly only, so the other two keep the 10th',
        );
        assertSame(
            [
                [next[0].weekdayOrdinal, next[0].ordinalWeekday],
                [next[1].afterWeekday, next[1].afterDayCount],
                [next[2].weekdayOrdinal, next[2].ordinalWeekday],
            ],
            [[2, 4], [3, 6], [2, 4]],
            'Done keeps the weekday pattern while moving the date',
        );
    });

    test('A reminder with no date has none to move', () => {
        const item: ReminderItem = { id: 'n', kind: 'monthly', label: 'No date', hour: 12, minute: 0 };
        assertSame(advanceDatedItem(item, new Date(2026, 0, 31, 20, 0, 0, 0).getTime()), item, 'it is handed back as it was');
    });
}
