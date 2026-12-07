// Tests for the missed lines a page draws, and for deleting one (piece 5a).

import { missedLinesOf } from '../missed-lines.ts';
import { missedDaysShowing, withoutMissedDays } from '../shown-on-date.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assert, assertSame, test } from './runner.ts';

// Noon on a day. Months count from 0, so 11 is December, 10 November.
function noon(day: number, month = 11, year = 2026): number {
    return new Date(year, month, day, 12, 0, 0, 0).getTime();
}

/** Noon on each of these December days, oldest first. */
function decemberNoons(first: number, last: number): number[] {
    const days: number[] = [];
    for (let day = first; day <= last; day++) days.push(noon(day));
    return days;
}

function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: '1', label: 'Pills', kind: 'daily', hour: 20, minute: 0, whenMissed: 'holdUntilDeleted', ...changes };
}

export function runMissedLineTests(): void {
    const now = new Date(2026, 11, 8, 9).getTime();

    test('No missed days, no lines', () => {
        assertSame(missedLinesOf([], now), [], 'expected nothing');
    });

    test('One missed day is one line, in the decided words', () => {
        assertSame(missedLinesOf([noon(7)], now), [{ days: [noon(7)], words: 'Missed Mon Dec 7' }], 'expected Missed Mon Dec 7');
    });

    test('Up to a week, each day keeps its own line, newest first', () => {
        const lines = missedLinesOf(decemberNoons(1, 7), now);
        assertSame(lines.length, 7, 'expected seven lines');
        assertSame(lines[0].words, 'Missed Mon Dec 7', 'the newest comes first');
        assertSame(lines[6].words, 'Missed Tue Dec 1', 'the oldest comes last');
    });

    test('Older days fold into one line, as in Patrick\'s example', () => {
        const days = [noon(30, 10), ...decemberNoons(1, 13)];
        const lines = missedLinesOf(days, now);
        assertSame(lines.length, 8, 'seven lines of their own and one folded');
        assertSame(lines[6].words, 'Missed Mon Dec 7', 'the seventh line is the oldest of its own');
        assertSame(lines[7].words, 'Missed 7 more days, Nov 30 to Dec 6', 'the folded line');
        assertSame(lines[7].days.length, 7, 'the folded line deletes every day in it');
    });

    test('One older day folds into a line that says one more day', () => {
        const lines = missedLinesOf(decemberNoons(1, 8), now);
        assertSame(lines[7].words, 'Missed 1 more day, Dec 1', 'singular words');
    });

    test('A day from another year carries its year', () => {
        const lines = missedLinesOf([noon(31, 11, 2025)], now);
        assertSame(lines[0].words, 'Missed Wed Dec 31, 2025', 'the year is named');
    });

    test('Deleting a missed line takes its day off the record and nothing else', () => {
        const item = daily({ missedDays: [noon(5), noon(6), noon(7)] });
        const after = withoutMissedDays(item, [noon(6)]);
        assertSame(after.missedDays, [noon(5), noon(7)], 'only that day goes');
        assertSame(after.label, 'Pills', 'the reminder stays');
        assertSame(missedDaysShowing(after, now), [noon(5), noon(7)], 'and its line no longer shows');
    });

    test('Deleting the folded line takes every day in it', () => {
        const item = daily({ missedDays: decemberNoons(1, 3) });
        const after = withoutMissedDays(item, decemberNoons(1, 3));
        assert(after.missedDays === undefined, 'the record is cleared');
    });

    test('Deleting a day not on the record changes nothing', () => {
        const item = daily({ missedDays: [noon(5)] });
        assert(withoutMissedDays(item, [noon(6)]) === item, 'the same item comes back');
    });
}
