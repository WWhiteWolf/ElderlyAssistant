// Tests for which time Done, Skip and the alert work on (piece 5b, first half).
//
// Done marks the one it was tapped on (Patrick, #151-new): a row the time it
// shows, an alert its own time, whatever time it is tapped. A late Done is
// taken, not missed. Nothing asks which time is nearer.

import {
    alertFireOfItem,
    doneOnDate,
    liveMissedDay,
    rowFireOfItem,
    missedDaysShowing,
    skippedOnDate,
    tickShowsNow,
    withSkip,
} from '../shown-on-date.ts';
import { doneLogDays } from '../done-log.ts';
import { belongsToThisSchedule } from '../inputshape.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { fireIsLive, tapTakenOn } from './helpers.ts';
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

    test('A Weekly tick with no marked time covers no day', () => {
        const item = weekly({ completed: true, doneAt: dec(8, 9) });
        assert(!doneOnDate(item, new Date(dec(7))), 'December 7 is not worked out from when Done was tapped');
        assert(!doneOnDate(item, new Date(dec(14))), 'nor is December 14');
    });

    test('A Daily alert from last night still marks last night after midnight', () => {
        assertSame(alertFireOfItem(daily(), dec(7, 23)), dec(7, 23), 'December 7 at 11 PM');
        assert(tapTakenOn(daily(), 'done', dec(7, 23), dec(8, 0, 30), 'alert') !== null, 'the late Done is taken');
    });

    test('A Daily\'s late Done covers the alert\'s day, not today', () => {
        const item = daily({ completed: true, doneAt: dec(8, 0, 30), doneFor: dec(7, 23) });
        assert(doneOnDate(item, new Date(dec(7))), 'December 7 is taken');
        assert(!doneOnDate(item, new Date(dec(8))), 'December 8 is not');
        assert(!tickShowsNow(item, dec(8, 0, 31)), 'no tick on today\'s row');
    });

    test('A 29 February birthday\'s Done on the 28th, in a year without the 29th, is taken', () => {
        const lee: ReminderItem = {
            id: 'b2', label: 'Lee', kind: 'birthdays', year: 2027, month: 1, day: 29, hour: 9, minute: 0,
        };
        const feb28 = new Date(2027, 1, 28, 9, 0, 0, 0).getTime();
        assertSame(alertFireOfItem(lee, feb28), feb28, 'the 28th is this year\'s birthday');
        assert(tapTakenOn(lee, 'done', feb28, feb28 + 5 * 60 * 1000, 'alert') !== null, 'the Done is taken');
    });

    test('An alert for a time already done or skipped changes nothing', () => {
        const done = daily({ completed: true, doneAt: dec(7, 23, 5), doneFor: dec(7, 23) });
        assert(tapTakenOn(done, 'done', dec(7, 23), dec(8, 0, 30), 'alert') === null, 'a second Done does nothing');
        assert(tapTakenOn(done, 'skip', dec(7, 23), dec(8, 0, 30), 'alert') === null, 'nor does a Skip');
        const skipped = weekly({ skippedCycleStamp: dec(7, 17), skippedAt: dec(7, 17, 5) });
        assert(tapTakenOn(skipped, 'done', dec(7, 17), dec(7, 18), 'alert') === null, 'a skipped time is dealt with');
    });

    test('Last night\'s time is still live after midnight; one two weeks back is not', () => {
        assert(fireIsLive(daily(), dec(7, 23), dec(8, 0, 30)), 'tonight\'s has not come due');
        assert(!fireIsLive(weekly(), dec(30, 17, 0, 10), dec(8, 9)), 'December 7 has come due since');
    });

    test('A flexible Weekly\'s alert belongs to its own calendar, not the picked weekday', () => {
        // Picked Monday, last done Wednesday December 2: it now comes on Wednesdays.
        const item = weekly({ flexible: true, flexibleFrom: dec(2, 10) });
        assertSame(alertFireOfItem(item, dec(9, 17)), dec(9, 17), 'Wednesday December 9 at 5 PM');
    });

    // A reminder restored from an older backup may carry no "time set" mark.
    // Patrick's ruling: such reminders are usable — everything they carry
    // still counts (finding 124's leftover, settled 247-new).
    test('A reminder with no "time set" mark keeps everything it carries', () => {
        assert(
            belongsToThisSchedule(dec(1, 0, 0, 0), undefined),
            'with no mark there is one schedule, and every stamp belongs to it',
        );
        const restored = weekly({
            timeSetAt: undefined,
            completed: true,
            doneAt: dec(14, 17, 30),
            doneFor: dec(14, 17),
        });
        assert(doneOnDate(restored, new Date(dec(14))), 'its carried Done still counts');
        assert(tickShowsNow(restored, dec(14, 18)), 'and its tick still shows');
    });
}

// Piece 5b, second half: the live missed line, and the day a Done is logged.
export function runMissedLineButtonTests(): void {
    test('A missed Monday\'s line is about that Monday\'s time', () => {
        assertSame(tapTakenOn(weekly({ missedDays: [dec(7)] }), 'done', dec(7), dec(8, 9), 'list')?.fire, dec(7, 17), 'Monday December 7 at 5 PM');
    });

    test('The day after, the missed line holds the live time', () => {
        const item = weekly({ missedDays: [dec(7)] });
        assertSame(liveMissedDay(item, dec(8, 9)), dec(7), 'its line carries Done and Snooze');
        assertSame(alertFireOfItem(item, dec(8, 9)), dec(7, 17), 'Skip from its pop-up finishes that Monday');
    });

    test('Once the next one comes due, the missed line is not live', () => {
        const item = weekly({ missedDays: [dec(7)] });
        assertSame(liveMissedDay(item, dec(14, 18)), null, 'no buttons on it');
    });

    test('Of two missed Mondays, only the newest can be live', () => {
        const item = weekly({ missedDays: [dec(30, 12, 0, 10), dec(7)] });
        assertSame(liveMissedDay(item, dec(8, 9)), dec(7), 'December 7, not November 30');
    });

    test('A skipped missed time has no live line', () => {
        const item = weekly({ missedDays: [dec(7)], skippedCycleStamp: dec(7, 17), skippedAt: dec(8, 9) });
        assertSame(liveMissedDay(item, dec(8, 9)), null, 'Skip dealt with it');
    });

    test('A missed Daily\'s line never has buttons', () => {
        const item = daily({ missedDays: [dec(7)] });
        assertSame(liveMissedDay(item, dec(8, 9)), null, 'it is deleted, not taken late');
    });

    test('A missed Appointment\'s line has no buttons', () => {
        const item: ReminderItem = {
            id: 'a', label: 'Doctor', kind: 'appointments', year: 2026, month: 11, day: 7,
            hour: 10, minute: 0, missedDays: [dec(7)],
        };
        assertSame(liveMissedDay(item, dec(8, 9)), null, 'it stays, not active, until deleted');
    });

    test('A Done on time is logged that day with no due day', () => {
        const logged = doneLogDays(dec(7, 17), dec(7, 17, 20));
        assertSame(logged.on, dec(7, 17, 20), 'the day it was tapped');
        assertSame(logged.due, null, 'the same day, so no due day');
    });

    test('A late Done is logged on the day it was tapped, with its due day', () => {
        const logged = doneLogDays(dec(5, 17), dec(7, 9));
        assertSame(logged.on, dec(7, 9), 'Sunday December 7');
        assertSame(logged.due, dec(5, 17), 'due Friday December 5');
    });

    test('A Done after midnight on last night\'s Daily carries last night as its due day', () => {
        const logged = doneLogDays(dec(7, 23), dec(8, 0, 30));
        assertSame(logged.on, dec(8, 0, 30), 'the morning it was tapped');
        assertSame(logged.due, dec(7, 23), 'due the night before');
    });

    test('A Done ahead of time is logged today, with the day it is due', () => {
        const logged = doneLogDays(dec(14, 17), dec(9, 10));
        assertSame(logged.on, dec(9, 10), 'the day it was tapped');
        assertSame(logged.due, dec(14, 17), 'due Monday December 14');
    });

    test('Skip on a missed line takes back the miss and finishes that time', () => {
        const item = withSkip(weekly({ missedDays: [dec(7)] }), dec(7, 17), dec(7, 17), dec(8, 9));
        assertSame(item.missedDays, undefined, 'the missed day is off the record');
        assertSame(missedDaysShowing(item, dec(8, 9)).length, 0, 'no missed line');
        assert(skippedOnDate(item, new Date(dec(7))), 'Monday December 7 is skipped');
        assertSame(liveMissedDay(item, dec(8, 9)), null, 'nothing left to answer');
    });

    test('Skip takes off a waiting snooze and leaves other missed days', () => {
        const item = withSkip(
            weekly({ missedDays: [dec(30, 12, 0, 10), dec(7)], snoozedUntil: dec(8, 10), leftCycleStamp: dec(7, 17) }),
            dec(7, 17),
            dec(7, 17),
            dec(8, 9),
        );
        assertSame(item.snoozedUntil, undefined, 'no wait');
        assertSame(item.missedDays?.length, 1, 'November 30 stays');
    });

    test('A Skip after its day is logged that day, with its due day', () => {
        const logged = doneLogDays(dec(7, 17), dec(9, 8));
        assertSame(logged.on, dec(9, 8), 'the day it was tapped');
        assertSame(logged.due, dec(7, 17), 'due Monday December 7');
    });
}
