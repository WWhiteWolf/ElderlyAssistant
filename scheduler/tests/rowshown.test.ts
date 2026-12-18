// Tests for the one answer per row (piece 5 of part four): rowShownAt works
// everything a list row shows out of one translation and one moment, and its
// answers are the same ones the single questions give.

import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { comingUpWordsOf, missedLinesOf } from '../missed-lines.ts';
import {
    alertFireOfItem,
    alertInFront,
    comingUpOf,
    doneOnDate,
    liveMissedDay,
    missedDaysShowing,
    rowFireOfItem,
    rowShownAt,
    tickShowsNow,
} from '../shown-on-date.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assert, assertSame, test } from './runner.ts';

// A moment in December 2026. Months count from 0, so 11 is December. Monday
// December 7 2026 is a Monday.
function dec(day: number, hour = 12, minute = 0, month = 11): number {
    return new Date(2026, month, day, hour, minute, 0, 0).getTime();
}

/** A fixed Weekly on Mondays at 5 PM, set long before. */
function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'w', label: 'Trash', kind: 'weekly', day: 1, hour: 17, minute: 0,
        whenMissed: 'holdUntilDeleted', timeSetAt: dec(1, 9, 0, 10),
        ...changes,
    };
}

/** A Daily at 11 PM. */
function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'd', label: 'Pills', kind: 'daily', hour: 23, minute: 0, whenMissed: 'holdUntilDeleted', ...changes };
}

/** A Birthday on December 12 at 2 PM, reminded two days before. Saved on the 1st. */
function birthday(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'b', kind: 'birthdays', whenMissed: 'holdAWhile', label: 'Pat',
        year: 2026, month: 11, day: 12, hour: 14, minute: 0, birthYear: 1948,
        reminders: [{ id: 'r1', amount: 2, unit: 'days' }],
        timeSetAt: dec(1),
        ...changes,
    };
}

function shownOf(item: ReminderItem, now: number) {
    return rowShownAt(item, now, DEFAULT_CLOCK_TIMES);
}

export function runRowShownTests(): void {
    test('Before its alert, a Weekly row is quiet: no Snooze, no lines, no tick', () => {
        const shown = shownOf(weekly(), dec(7, 9));
        assertSame(shown, {
            canSnooze: false,
            snoozeLine: null,
            ticked: false,
            doneTime: dec(7, 17),
            // The firing an alert speaking now would belong to: still the
            // Monday before, until today's alert comes. With no Snooze
            // button, nothing acts on it.
            snoozeTime: dec(30, 17, 0, 10),
            doneToday: false,
            missedLines: [],
            liveMissedDay: null,
            comingUpLine: null,
        }, 'a quiet Monday morning');
    });

    test('Once the alert has come, the row has Snooze, and its times agree with the single questions', () => {
        const item = weekly();
        const now = dec(7, 18);
        const shown = shownOf(item, now);
        assert(shown.canSnooze, 'the alert is there to snooze');
        assertSame(shown.canSnooze, alertInFront(item, now, 'list') !== null, 'the same answer as alertInFront');
        assertSame(shown.doneTime, rowFireOfItem(item, now), 'the time the row\'s Done marks');
        assertSame(shown.snoozeTime, alertFireOfItem(item, now), 'the time the Snooze pop-up acts on');
    });

    test('A snooze waiting today says "Snoozed till:" with the time', () => {
        const item = weekly({ snoozedUntil: dec(7, 19), doneOrSnoozedAt: dec(7, 17, 30) });
        assertSame(shownOf(item, dec(7, 18)).snoozeLine, 'Snoozed till: 7:00 PM', 'today\'s snooze');
    });

    test('A delay to another day says "Snoozed to" the day at the time', () => {
        const item = weekly({ snoozedUntil: dec(8, 17), leftCycleStamp: dec(7, 17), doneOrSnoozedAt: dec(7, 18) });
        assertSame(shownOf(item, dec(7, 19)).snoozeLine, 'Snoozed to Tue Dec 8 at 5:00 PM', 'the day it moved to');
    });

    test('A skipped time says Skipped, over any snooze words', () => {
        const item = weekly({ skippedCycleStamp: dec(7, 17), skippedAt: dec(7, 10) });
        assertSame(shownOf(item, dec(7, 12)).snoozeLine, 'Skipped', 'the one word');
    });

    test('A Done shows the tick, and covers today for the word Done on Daily', () => {
        const item = weekly({ completed: true, doneAt: dec(7, 17, 30), doneFor: dec(7, 17) });
        const now = dec(7, 18);
        const shown = shownOf(item, now);
        assert(shown.ticked, 'the tick shows');
        assertSame(shown.ticked, tickShowsNow(item, now), 'the same answer as tickShowsNow');
        assertSame(shown.doneToday, doneOnDate(item, new Date(now)), 'the same answer as doneOnDate');
        assert(shown.doneToday, 'Done covers today');
    });

    test('Missed days become the row\'s missed lines, and the live one is named', () => {
        const item = weekly({ missedDays: [dec(7)] });
        const now = dec(8, 9);
        const shown = shownOf(item, now);
        assertSame(shown.missedLines, missedLinesOf(missedDaysShowing(item, now), now), 'the same lines');
        assertSame(shown.missedLines[0].words, 'Missed Mon Dec 7', 'the missed Monday');
        assertSame(shown.liveMissedDay, liveMissedDay(item, now), 'the same live day');
        assertSame(shown.liveMissedDay, dec(7), 'still live until the next Monday');
    });

    test('A missed Daily keeps its line but never a live day: its lines have no buttons', () => {
        const item = daily({ missedDays: [dec(7)] });
        const shown = shownOf(item, dec(8, 9));
        assertSame(shown.missedLines.length, 1, 'the missed line is there');
        assertSame(shown.liveMissedDay, null, 'no buttons on a missed Daily\'s line');
    });

    test('An early reminder gone off without an OK puts up the "Coming up" line', () => {
        const item = birthday();
        const now = dec(10, 15);
        const shown = shownOf(item, now);
        const due = comingUpOf(item, now, DEFAULT_CLOCK_TIMES);
        assert(due !== null, 'the early reminder has gone off');
        assertSame(shown.comingUpLine, comingUpWordsOf(due as number, true, now), 'the same words');
        assertSame(shown.comingUpLine, 'Coming up Sat Dec 12, 2:00 PM', 'the day and time themselves');
    });

    test('Once the OK is written down, the "Coming up" line is gone', () => {
        const item = birthday({ okedEarlyAt: dec(10, 15), okedEarlyFor: dec(12, 14) });
        assertSame(shownOf(item, dec(10, 16)).comingUpLine, null, 'answered');
    });
}
