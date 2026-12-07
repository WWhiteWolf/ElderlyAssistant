// Tests for which time Done, Skip and the alert work on (piece 5b, first half).
//
// Done marks the one it was tapped on (Patrick, #151-new): a row the time it
// shows, an alert its own time, whatever time it is tapped. A late Done is
// taken, not missed. Nothing asks which time is nearer.

import {
    alertActionApplies,
    alertFireOfItem,
    doneOnDate,
    fireIsLive,
    rowFireOfItem,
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
        weeklyTiming: 'fixed', whenMissed: 'holdUntilDeleted', timeSetAt: dec(1, 9, 0, 10),
        ...changes,
    };
}

/** A Daily at 11 PM, as in Patrick's medication example. */
function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'd', label: 'Pills', kind: 'daily', hour: 23, minute: 0, whenMissed: 'holdUntilDeleted', ...changes };
}

export function runDoneMarkTests(): void {
    test('A Weekly alert belongs to its own Monday, tapped days later', () => {
        assertSame(alertFireOfItem(weekly(), dec(7, 17)), dec(7, 17), 'Monday December 7 at 5 PM');
    });

    test('A snoozed Weekly alert belongs to the time it moved', () => {
        const item = weekly({ snoozedUntil: dec(8, 10), leftCycleStamp: dec(7, 17) });
        assertSame(alertFireOfItem(item, dec(8, 10)), dec(7, 17), 'the Monday it left');
    });

    test('On its day, a Weekly row marks today\'s time', () => {
        assertSame(rowFireOfItem(weekly(), dec(14, 9)), dec(14, 17), 'Monday December 14 at 5 PM');
    });

    test('The day after a missed Monday, the row waits for the next one', () => {
        const item = weekly({ missedDays: [dec(7)] });
        assertSame(rowFireOfItem(item, dec(8, 9)), dec(14, 17), 'the missed one has its own line');
    });

    test('Once today\'s is done, the row\'s Done is ahead of time', () => {
        const item = weekly({ completed: true, doneAt: dec(14, 17, 30), doneFor: dec(14, 17) });
        assertSame(rowFireOfItem(item, dec(14, 18)), dec(21, 17), 'the next Monday');
    });

    test('A fixed Weekly\'s Done covers the time it marked, not the nearest', () => {
        const item = weekly({ completed: true, doneAt: dec(8, 9), doneFor: dec(14, 17) });
        assert(doneOnDate(item, new Date(dec(14))), 'December 14 is the one marked');
        assert(!doneOnDate(item, new Date(dec(7))), 'December 7 was nearer, and is not marked');
    });

    test('A Weekly Done saved before this still reads as it did', () => {
        const item = weekly({ completed: true, doneAt: dec(8, 9) });
        assert(doneOnDate(item, new Date(dec(7))), 'the nearest, as before');
    });

    test('A Daily alert from last night still marks last night after midnight', () => {
        assertSame(alertFireOfItem(daily(), dec(7, 23)), dec(7, 23), 'December 7 at 11 PM');
        assert(alertActionApplies(daily(), 'done', dec(7, 23), dec(8, 0, 30)), 'the late Done is taken');
    });

    test('A Daily\'s late Done covers the alert\'s day, not today', () => {
        const item = daily({ completed: true, doneAt: dec(8, 0, 30), doneFor: dec(7, 23) });
        assert(doneOnDate(item, new Date(dec(7))), 'December 7 is taken');
        assert(!doneOnDate(item, new Date(dec(8))), 'December 8 is not');
        assert(!tickShowsNow(item, dec(8, 0, 31)), 'no tick on today\'s row');
    });

    test('An alert for a time already done or skipped changes nothing', () => {
        const done = daily({ completed: true, doneAt: dec(7, 23, 5), doneFor: dec(7, 23) });
        assert(!alertActionApplies(done, 'done', dec(7, 23), dec(8, 0, 30)), 'a second Done does nothing');
        assert(!alertActionApplies(done, 'skip', dec(7, 23), dec(8, 0, 30)), 'nor does a Skip');
        const skipped = weekly({ skippedCycleStamp: dec(7, 17) });
        assert(!alertActionApplies(skipped, 'done', dec(7, 17), dec(7, 18)), 'a skipped time is dealt with');
    });

    test('Last night\'s time is still live after midnight; one two weeks back is not', () => {
        assert(fireIsLive(daily(), dec(7, 23), dec(8, 0, 30)), 'tonight\'s has not come due');
        assert(!fireIsLive(weekly(), dec(30, 17, 0, 10), dec(8, 9)), 'December 7 has come due since');
    });

    test('A flexible Weekly\'s alert belongs to its own calendar, not the picked weekday', () => {
        // Picked Monday, last done Wednesday December 2: it now comes on Wednesdays.
        const item = weekly({ weeklyTiming: 'flexible', flexibleFrom: dec(2, 10) });
        assertSame(alertFireOfItem(item, dec(9, 17)), dec(9, 17), 'Wednesday December 9 at 5 PM');
    });
}
