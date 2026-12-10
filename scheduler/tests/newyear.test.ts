// Tests for when the New Year notice speaks, and what it names.

import type { ReminderItem } from '../../modules/reminder-types.ts';
import { dayKeyOf, newYearNoticeHolidays, newYearNoticeText } from '../../modules/options/holidays/new-year.ts';
import { assertSame, test } from './runner.ts';

function reminder(id: string, parts: Partial<ReminderItem>): ReminderItem {
    return { id, kind: 'yearly', label: id, ...parts } as ReminderItem;
}

const TODAY = '2027-01-01';
const typed2026 = [{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }];

function named(items: ReminderItem[], extra: Partial<Parameters<typeof newYearNoticeHolidays>[0]> = {}): string[] {
    return newYearNoticeHolidays({
        items,
        year: 2027,
        enteredList: typed2026,
        todayKey: TODAY,
        laterDayKey: null,
        ...extra,
    }).map((one) => one.holidayIdText);
}

export function runNewYearTests(): void {
    test('Nothing ticked, nothing to say', () => {
        assertSame(named([reminder('a', {})]), [], 'a reminder without Holidays');
        assertSame(
            named([reminder('a', { holidayMove: 'before' })]),
            [],
            'one saved before the redesign moves for the federal days, whose dates are set',
        );
    });

    test('A ticked holiday without this year\'s date is named once', () => {
        const items = [
            reminder('a', { holidayMove: 'before', holidayIds: ['ramadan', 'federal-christmas'] }),
            reminder('b', { kind: 'monthly', holidayMove: 'after', holidayIds: ['ramadan', 'la-lundi-gras'] }),
        ];
        assertSame(named(items), ['la-lundi-gras', 'ramadan'], 'in the lists\' order, each once, last year\'s date not carried');
    });

    test('A ticked holiday with this year\'s date is not named', () => {
        const items = [reminder('a', { holidayMove: 'before', holidayIds: ['ramadan'] })];
        const typed = [...typed2026, { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }];
        assertSame(named(items, { enteredList: typed }), [], 'this year\'s date is in');
    });

    test('Holidays switched off, or on a kind without Holidays, asks nothing', () => {
        assertSame(named([reminder('a', { holidayIds: ['ramadan'] })]), [], 'the list kept but Holidays off');
        assertSame(
            named([reminder('a', { kind: 'birthdays', holidayMove: 'before', holidayIds: ['ramadan'] })]),
            [],
            'Birthdays has no Holidays',
        );
    });

    test('Later waits until the first opening on a later day', () => {
        const items = [reminder('a', { holidayMove: 'before', holidayIds: ['ramadan'] })];
        assertSame(named(items, { laterDayKey: TODAY }), [], 'Later tapped today');
        assertSame(named(items, { laterDayKey: TODAY, todayKey: '2027-01-02' }), ['ramadan'], 'the next day it comes back');
    });

    test('The day is the phone\'s own, and the words name each one', () => {
        assertSame(dayKeyOf(new Date(2027, 0, 5, 23, 30)), '2027-01-05', 'late evening is still that day');
        assertSame(
            newYearNoticeText(['Start of Ramadan', 'Lundi Gras']),
            'It\'s a new year. Please enter this year\'s dates for: Start of Ramadan, Lundi Gras.',
            'the notice\'s words',
        );
    });
}
