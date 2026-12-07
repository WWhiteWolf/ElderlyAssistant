// Tests for the daily reset, and the clean-up of ticks whose time is up.

import { clearSpentMisses, clearSpentTicks, isNewDay, resetForNewDay } from '../dailyreset.ts';
import { missedDaysShowing, tickShowsNow, withMissedDays, withWait } from '../shown-on-date.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assert, assertSame, test } from './runner.ts';

// 16 September 2026 is a Wednesday. Months count from 0, so 8 is September.
function at(day: number, hour = 8, minute = 0, month = 8): number {
    return new Date(2026, month, day, hour, minute, 0, 0).getTime();
}

function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: '1', label: 'Breakfast', kind: 'daily', hour: 8, minute: 0, ...changes };
}

/** Done as the app saves it: the tick and the Done time. */
const DONE_WEDNESDAY = { completed: true, doneAt: at(16, 9) };

/** A Monthly due Wednesday the 16th, done that morning: moved to October, the old date kept. */
function monthlyDone(kind: 'monthly' | 'birthdays' = 'monthly'): ReminderItem {
    return {
        id: 'm', label: 'Rent', kind, year: 2026, month: 9, day: 16, hour: 8, minute: 0,
        priorYear: 2026, priorMonth: 8, priorDay: 16, ...DONE_WEDNESDAY, doneOnDaily: true,
    };
}

function noteFields(item: ReminderItem) {
    return {
        completed: item.completed,
        doneAt: item.doneAt,
        priorYear: item.priorYear,
        priorMonth: item.priorMonth,
        priorDay: item.priorDay,
        doneOnDaily: item.doneOnDaily,
    };
}

const CLEARED = {
    completed: undefined, doneAt: undefined, priorYear: undefined,
    priorMonth: undefined, priorDay: undefined, doneOnDaily: undefined,
};

export function runDailyResetTests(): void {
    test('A saved day that is not today is a new day', () => {
        assert(isNewDay('8/20/2026', '8/21/2026'), 'expected a new day');
    });

    test('A saved day that is today is not a new day', () => {
        assert(!isNewDay('8/21/2026', '8/21/2026'), 'expected the same day');
    });

    test('A day never written down at all counts as a new day', () => {
        assert(isNewDay(null, '8/21/2026'), 'expected a new day');
    });

    // ---- the new day ----

    test('A new day takes yesterday\'s snooze off with it', () => {
        const after = resetForNewDay([daily({ snoozedUntil: 1 })]);
        assert(after[0].snoozedUntil === undefined, 'expected the snooze gone');
    });

    test('A new day leaves the tick and its Done time alone', () => {
        const after = resetForNewDay([daily({ ...DONE_WEDNESDAY, snoozedUntil: 1 })]);
        assertSame(
            { completed: after[0].completed, doneAt: after[0].doneAt },
            DONE_WEDNESDAY,
            'nothing wipes the ticks; the tree says whether it shows',
        );
    });

    test('An item with no snooze is left exactly as it was', () => {
        const before = daily({ ...DONE_WEDNESDAY });
        assert(resetForNewDay([before])[0] === before, 'expected the same item back');
    });

    test('An empty list resets to an empty list', () => {
        assert(resetForNewDay([]).length === 0, 'expected nothing');
    });

    // ---- how long the tick shows, and the clean-up after it ----

    test('A Daily tick shows the day it was done and not the next', () => {
        const done = daily({ ...DONE_WEDNESDAY });
        assert(tickShowsNow(done, at(16, 23, 59)), 'expected the tick on Wednesday night');
        assert(!tickShowsNow(done, at(17, 0, 1)), 'expected no tick on Thursday');
    });

    test('A Daily tick is kept with its notes that day and cleared the next', () => {
        const done = daily({ ...DONE_WEDNESDAY, doneOnDaily: true });
        assert(clearSpentTicks([done], at(16, 22))[0] === done, 'expected it untouched on Wednesday');
        assertSame(noteFields(clearSpentTicks([done], at(17, 7))[0]), CLEARED, 'expected all its notes gone Thursday');
    });

    test('A Daily tick saved with no Done time does not show', () => {
        assert(!tickShowsNow(daily({ completed: true }), at(16, 9)), 'nothing says which day it covers');
    });

    test('A Weekly tick shows three days past its day, then is cleared', () => {
        const done: ReminderItem = {
            id: 'w', label: 'Bins', kind: 'weekly', day: 3, hour: 8, minute: 0, ...DONE_WEDNESDAY,
        };
        assert(tickShowsNow(done, at(19, 20)), 'expected the tick on Saturday, three days past');
        assert(clearSpentTicks([done], at(19, 20))[0] === done, 'expected it kept on Saturday');
        assertSame(noteFields(clearSpentTicks([done], at(20, 7))[0]), CLEARED, 'expected it cleared on Sunday');
    });

    test('A Weekly done two days late counts from its due day', () => {
        const done: ReminderItem = {
            id: 'w', label: 'Bins', kind: 'weekly', day: 3, hour: 8, minute: 0,
            completed: true, doneAt: at(18, 9),
        };
        assert(tickShowsNow(done, at(19, 20)), 'expected the tick on Saturday');
        assert(!tickShowsNow(done, at(20, 7)), 'expected no tick on Sunday, three days past Wednesday');
    });

    test('A Monthly tick shows a week past its due day, and Undo\'s date with it', () => {
        const done = monthlyDone();
        assert(tickShowsNow(done, at(23, 20)), 'expected the tick a week past');
        assert(clearSpentTicks([done], at(23, 20))[0] === done, 'expected the old date kept for Undo');
        assertSame(noteFields(clearSpentTicks([done], at(24, 7))[0]), CLEARED, 'expected the tick and the old date gone');
    });

    test('A Monthly done ahead of its day shows until a week past it', () => {
        const done = { ...monthlyDone(), doneAt: at(14, 9) };
        assert(tickShowsNow(done, at(14, 10)), 'expected the tick the day it was done');
        assert(tickShowsNow(done, at(23, 20)), 'expected the tick a week past its due day');
        assert(!tickShowsNow(done, at(24, 7)), 'expected no tick after that');
    });

    test('A Birthdays tick shows a week past its due day', () => {
        const done = monthlyDone('birthdays');
        assert(tickShowsNow(done, at(23, 20)), 'expected the tick a week past');
        assert(!tickShowsNow(done, at(24, 7)), 'expected no tick after that');
    });

    test('Appointments and Bucket List stay finished until deleted', () => {
        const appointment: ReminderItem = {
            id: 'a', label: 'Doctor', kind: 'appointments', year: 2026, month: 8, day: 16, hour: 8, minute: 0,
            ...DONE_WEDNESDAY,
        };
        const bucket: ReminderItem = { id: 'b', label: 'Paris', kind: 'bucketlist', ...DONE_WEDNESDAY };
        const later = at(16, 8, 0, 11);
        assert(clearSpentTicks([appointment], later)[0] === appointment, 'expected the appointment still done');
        assert(clearSpentTicks([bucket], later)[0] === bucket, 'expected the bucket list item still done');
    });

    test('An item never done is handed back exactly as it was', () => {
        const open = daily();
        assert(clearSpentTicks([open], at(20))[0] === open, 'expected no change');
    });

    test('Nothing else about a cleared item is touched', () => {
        const done = daily({ ...DONE_WEDNESDAY, label: 'Evening Feed', hour: 17, minute: 30 });
        const after = clearSpentTicks([done], at(17, 7))[0];
        assertSame(
            { id: after.id, label: after.label, kind: after.kind, hour: after.hour, minute: after.minute },
            { id: '1', label: 'Evening Feed', kind: 'daily', hour: 17, minute: 30 },
            'the item itself changed',
        );
    });

    // Piece 5a: the saved missed days.
    test('The roll writes each missed day once, at noon, oldest first', () => {
        const once = withMissedDays(daily(), [at(15, 8), at(14, 20)]);
        assertSame(once.missedDays, [at(14, 12), at(15, 12)], 'expected noon on each day, in order');
        const again = withMissedDays(once, [at(15, 9)]);
        assert(again === once, 'the same day again changes nothing');
    });

    test('Hold until deleted: a missed Daily line stays, whatever is done with the new one', () => {
        const held = daily({ whenMissed: 'holdUntilDeleted', missedDays: [at(14, 12), at(15, 12)], ...DONE_WEDNESDAY });
        assertSame(missedDaysShowing(held, at(20)), [at(14, 12), at(15, 12)], 'expected both lines days later');
        assert(clearSpentMisses([held], at(20))[0] === held, 'the clean-up leaves it as it was');
    });

    test('Hold until the next: the lines stay past the next one, and go when it is done', () => {
        const held = daily({ whenMissed: 'holdUntilNext', missedDays: [at(14, 12), at(15, 12)] });
        assertSame(missedDaysShowing(held, at(16, 10)), [at(14, 12), at(15, 12)], 'Wednesday, not yet done: both show');
        const done = { ...held, ...DONE_WEDNESDAY, doneOrSnoozedAt: at(16, 9) };
        assertSame(missedDaysShowing(done, at(16, 10)), [], 'Done on Wednesday takes both away');
        assert(clearSpentMisses([done], at(16, 10))[0].missedDays === undefined, 'and the record is cleared');
    });

    test('Hold until the next: a Snooze on the new one takes the lines away too', () => {
        const held = daily({ whenMissed: 'holdUntilNext', missedDays: [at(15, 12)] });
        const snoozed = withWait(held, at(16, 8, 30), at(16, 8, 5), 'alert');
        assert(snoozed.doneOrSnoozedAt === at(16, 8, 5), 'the Snooze keeps its tap time');
        assertSame(missedDaysShowing(snoozed, at(16, 8, 10)), [], 'expected the line gone');
    });

    test('Drop it on a Daily: the record is cleared at once, with no line', () => {
        const dropped = daily({ whenMissed: 'drop', missedDays: [at(15, 12)] });
        assert(clearSpentMisses([dropped], at(16, 0, 5))[0].missedDays === undefined, 'expected no line');
    });

    test('A missed day taken back by a late Done is cleared from the record', () => {
        const late = daily({ whenMissed: 'holdUntilDeleted', missedDays: [at(15, 12)], completed: true, doneAt: at(15, 23) });
        assertSame(missedDaysShowing(late, at(16, 0, 30)), [], 'Done covers that day');
    });
}
