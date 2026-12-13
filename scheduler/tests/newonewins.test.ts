// Tests for piece 5c, the new one wins (Patrick, #155-new).
//
// At the start of the next due day, a snooze still waiting from the time
// before never goes off. The new one takes over at the start of its day and
// sounds at its usual time. The old one is missed, with no buttons, and its
// line lasts by the reminder's answer to "If it is missed".

import { pushBackStampOf } from '../banneractions.ts';
import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { clearSpentSnoozes } from '../dailyreset.ts';
import { joinMissables, missablesDueOnDays, missablesGivenWay } from '../miss-candidates.ts';
import { remindersFor } from '../remindersfor.ts';
import {
    alertInFront,
    liveMissedDay,
    missedDaysShowing,
    rowFireOfItem,
    snoozedLineShows,
    withMissedDays,
} from '../shown-on-date.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { withWait } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

// Months count from 0, so 8 is September and 9 is October.
function at(day: number, hour = 8, minute = 0, month = 8): number {
    return new Date(2026, month, day, hour, minute, 0, 0).getTime();
}

// These tests are about Snooze. They were written when a reminder with no
// answer kept the short stretch, so their reminders carry that answer now
// (179-new): with nothing chosen, a reminder reads as Drop it.
function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'm', label: 'Filter', kind: 'monthly', year: 2026, month: 8, day: 16, hour: 8, minute: 0,
        whenMissed: 'holdAWhile', ...changes,
    };
}

/** Due 16 September at eight, snoozed a month on the 18th, to 18 October. */
function snoozedAMonth(changes: Partial<ReminderItem> = {}): ReminderItem {
    const item = monthly(changes);
    const tapped = at(18, 9);
    return withWait(item, pushBackStampOf('after30CalendarDays', tapped, item), 'delay', tapped, 'list');
}

/** The item as the morning roll leaves it on the new one's day. */
function rolled(item: ReminderItem, now: number): ReminderItem {
    const missed = missablesGivenWay([item], null, now);
    return withMissedDays(item, missed.find((one) => one.id === item.id)?.missedDays ?? []);
}

function alerts(item: ReminderItem, now: number): number[] {
    return remindersFor([item], now, DEFAULT_CLOCK_TIMES)
        .map((one) => (one.trigger as { at: number }).at)
        .sort((a, b) => a - b);
}

export function runNewOneWinsTests(): void {
    test('Before the new one\'s day, the row says snoozed and the new one is armed, not the snooze', () => {
        const item = snoozedAMonth();
        assertSame(item.snoozedUntil, at(18, 9, 0, 9), 'snoozed to 18 October');
        assert(snoozedLineShows(item, at(15, 12, 0, 9)), '15 October: the snoozed line shows');
        const armed = alerts(item, at(15, 12, 0, 9));
        assert(armed.includes(at(16, 8, 0, 9)), '16 October at eight is armed');
        assert(!armed.includes(at(18, 9, 0, 9)), 'the snooze is never put on the phone');
        assertSame(missablesGivenWay([item], null, at(15, 12, 0, 9)), [], 'nothing is missed yet');
    });

    test('From the start of the new one\'s day, the old one is missed and has no buttons', () => {
        const now = at(16, 0, 30, 9);
        const item = snoozedAMonth();
        assert(!snoozedLineShows(item, now), 'no snoozed line');
        assert(alertInFront(item, now, 'list') === null, 'no Snooze until the new one speaks');
        const missed = missablesGivenWay([item], null, now);
        assertSame(missed.map((one) => one.missedDays), [[at(16)]], 'September\'s time is missed');
        const after = rolled(item, now);
        assertSame(liveMissedDay(after, now), null, 'the missed line has no buttons');
        assert(alerts(after, now).includes(at(16, 8, 0, 9)), 'October\'s sounds at eight');
        assert(!alerts(after, now).includes(at(18, 9, 0, 9)), 'the snooze never sounds');
    });

    test('A Weekly snoozed onto its next Wednesday: that Wednesday is the row\'s, and sounds at eight', () => {
        // Snoozed a day late, so it needs a missed line to snooze from.
        const item: ReminderItem = { id: 'w', label: 'Bins', kind: 'weekly', day: 3, hour: 8, minute: 0, whenMissed: 'holdAWhile' };
        const snoozed = withWait(item, at(23, 9), 'delay', at(17, 9), 'list');
        assert(alertInFront(snoozed, at(22, 12), 'list') === null, 'Tuesday: the snooze still waits');
        const now = at(23, 0, 30);
        assertSame(missablesGivenWay([snoozed], null, now).map((one) => one.missedDays), [[at(16)]], 'last Wednesday is missed');
        assertSame(rowFireOfItem(snoozed, now), at(23), 'the row is about this Wednesday');
        assertSame(alerts(snoozed, now), [at(23)], 'only this Wednesday at eight sounds');
    });

    test('Once the new one has come due, the snooze is taken off, with its tap time', () => {
        const item = rolled(snoozedAMonth(), at(16, 0, 30, 9));
        assertSame(clearSpentSnoozes([item], at(16, 7, 59, 9))[0], item, 'kept until eight, so the old one has no buttons');
        const cleared = clearSpentSnoozes([item], at(16, 8, 0, 9))[0];
        assert(cleared.snoozedUntil === undefined && cleared.leftCycleStamp === undefined, 'the snooze is gone');
        assert(cleared.doneOrSnoozedAt === undefined, 'its tap was the old one\'s');
        assertSame(cleared.missedDays, [at(16, 12)], 'the missed day stays on the record');
        const plain = monthly();
        assertSame(clearSpentSnoozes([plain], at(16, 9, 0, 9))[0], plain, 'an item with no snooze is untouched');
    });

    test('How long the old one\'s line lasts is its answer to "If it is missed"', () => {
        const dayOne = at(16, 0, 30, 9);
        const later = at(16, 9, 0, 9);
        const held = (answer: ReminderItem['whenMissed']) => rolled(snoozedAMonth({ whenMissed: answer }), dayOne);

        const deleted = held('holdUntilDeleted');
        assertSame(missedDaysShowing(deleted, dayOne).length, 1, 'held until deleted: the line shows');
        assertSame(missedDaysShowing(clearSpentSnoozes([deleted], later)[0], later).length, 1, 'and stays');

        const untilNext = held('holdUntilNext');
        assertSame(missedDaysShowing(untilNext, dayOne).length, 1, 'held until the next: the old snooze does not take it away');
        const stillThere = clearSpentSnoozes([untilNext], later)[0];
        assertSame(missedDaysShowing(stillThere, later).length, 1, 'still there beside the new one');
        const newOneActed = { ...stillThere, doneOrSnoozedAt: later };
        assertSame(missedDaysShowing(newOneActed, later).length, 0, 'gone once the new one is done or snoozed');

        assertSame(missedDaysShowing(held('drop'), dayOne).length, 0, 'drop it: no line');
    });

    test('A snooze that speaks before the new one\'s day stands', () => {
        const item = monthly();
        const tapped = at(18, 9);
        const shortly = withWait(item, at(25, 9), 'delay', tapped, 'list');
        assert(alerts(shortly, tapped).includes(at(25, 9)), 'the snooze is armed');
        assertSame(missablesGivenWay([shortly], null, at(16, 0, 30, 9)), [], 'nothing gives way');
        assertSame(clearSpentSnoozes([shortly], at(26, 9))[0], shortly, 'nothing is taken off');
    });

    test('A Daily snooze past midnight is not saved, and that day is missed (Patrick)', () => {
        const item: ReminderItem = { id: 'p', label: 'Pill', kind: 'daily', hour: 23, minute: 0 };
        const tapped = at(16, 23, 50);
        const pastMidnight = withWait(item, at(17, 0, 20), 'snooze', tapped, 'alert');
        assert(pastMidnight === item, 'a snooze ends at midnight, so nothing is saved');
        assert(!alerts(pastMidnight, tapped).includes(at(17, 0, 20)), 'twenty past midnight is not armed');
        const missed = missablesDueOnDays([pastMidnight], [new Date(at(16, 12))]);
        assertSame(missed.map((one) => one.missedDays.length), [1], 'the morning roll calls the 16th missed');
        const sameNight = withWait(item, at(16, 23, 55), 'snooze', tapped, 'alert');
        assert(alerts(sameNight, tapped).includes(at(16, 23, 55)), 'a snooze before midnight still sounds');
    });

    test('A miss found both ways is written once', () => {
        const day = at(16, 23);
        const joined = joinMissables(
            [{ id: 'p', label: 'Pill', missedDays: [day] }],
            [{ id: 'p', label: 'Pill', missedDays: [at(16, 12)] }, { id: 'm', label: 'Filter', missedDays: [at(16)] }],
        );
        assertSame(joined.map((one) => [one.id, one.missedDays.length]), [['p', 1], ['m', 1]], 'one each');
    });
}
