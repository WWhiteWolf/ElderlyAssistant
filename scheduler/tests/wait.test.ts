// Tests for a Snooze, from the tap to the day it shows and the alert it arms.
//
// Snooze waits for the alert. Each alert gets one, and where it is snoozed to
// is where it shows and fires, and nowhere else (Patrick, 2026-12-04).

import { pushBackStampOf } from '../banneractions.ts';
import type { PushBackCalculationCode } from '../banneractions.ts';
import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { clearSpentTicks } from '../dailyreset.ts';
import { missablesDueOnDays } from '../miss-candidates.ts';
import { remindersFor } from '../remindersfor.ts';
import { alertInFront, onDailyToday, shownOnDate, skippedThisTimeOf, snoozedLineShows, withDoneOnDaily, withWait } from '../shown-on-date.ts';
import type { SnoozeTap } from '../shown-on-date.ts';
import { advanceDatedItem } from '../../modules/advance-dated-item.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assert, assertSame, test } from './runner.ts';

const DAY: PushBackCalculationCode = 'after1CalendarDay';
const HALF_HOUR: PushBackCalculationCode = 'after30ElapsedMinutes';
const MONTH: PushBackCalculationCode = 'after30CalendarDays';
const TAPS: SnoozeTap[] = ['list', 'alert'];

// 16 September 2026 is a Wednesday. Months count from 0, so 8 is September.
function at(day: number, hour = 8, minute = 0, month = 8): number {
    return new Date(2026, month, day, hour, minute, 0, 0).getTime();
}

function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'p', label: 'Pill', kind: 'daily', hour: 8, minute: 0, ...changes };
}

function appointment(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'a', label: 'Dentist', kind: 'appointments', year: 2026, month: 8, day: 16, hour: 8, minute: 0,
        reminders: [{ id: 'r', amount: 30, unit: 'minutes', kind: 'offset' }],
        ...changes,
    };
}

// These tests are about Snooze. They were written when a reminder with no
// answer kept the short stretch, so their reminders carry that answer now
// (179-new): with nothing chosen, a reminder reads as Drop it.
function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Bins', kind: 'weekly', day: 3, hour: 8, minute: 0, whenMissed: 'holdAWhile', ...changes };
}

function dated(kind: 'monthly' | 'quarterly' | 'yearly', changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'd', label: 'Filter', kind, year: 2026, month: 8, day: 16, hour: 8, minute: 0,
        whenMissed: 'holdAWhile', ...changes,
    };
}

/** One of everything that can be snoozed, each due on Wednesday the 16th at eight. */
function everyKind(): ReminderItem[] {
    return [daily(), appointment({ reminders: [] }), ...movable()];
}

function movable(): ReminderItem[] {
    return [
        weekly(),
        dated('monthly'),
        dated('quarterly'),
        dated('quarterly', { intervalDays: 30 }),
        dated('quarterly', { intervalDays: 90 }),
        dated('yearly'),
    ];
}

function snooze(item: ReminderItem, now: number, code: PushBackCalculationCode, tap: SnoozeTap = 'list'): ReminderItem {
    return withWait(item, pushBackStampOf(code, now, item), now, tap);
}

function canSnooze(item: ReminderItem, now: number): boolean {
    return alertInFront(item, now, 'list') !== null;
}

/** The days from the 14th of September to the 30th that Daily shows it. */
function shownDays(item: ReminderItem): number[] {
    const days: number[] = [];
    for (let day = 14; day <= 30; day++) {
        if (shownOnDate(item, new Date(at(day, 12)))) days.push(day);
    }
    return days;
}

function alerts(item: ReminderItem, now: number): number[] {
    return remindersFor([item], now, DEFAULT_CLOCK_TIMES)
        .map((one) => (one.trigger as { at: number }).at)
        .sort((a, b) => a - b);
}

export function runWaitTests(): void {
    test('Snooze is not there before the alert, and is there once it comes', () => {
        // Saved on the Monday, so last week's Wednesday is not a firing that
        // hangs (#153-new: the button follows the live firing, not the
        // nearer test).
        for (const item of everyKind().map((one) => ({ ...one, timeSetAt: at(14, 9) }))) {
            assert(!canSnooze(item, at(16, 7, 59)), `${item.kind}: nothing to snooze a minute before`);
            assert(canSnooze(item, at(16, 8)), `${item.kind}: there at the moment it comes`);
            assert(canSnooze(item, at(16, 21)), `${item.kind}: still there that evening`);
            assertSame(snooze(item, at(16, 7), HALF_HOUR), item, `${item.kind}: an early tap changes nothing`);
        }
    });

    test('Snooze is not there two days ahead', () => {
        for (const item of movable().map((one) => ({ ...one, timeSetAt: at(13, 9) }))) {
            assert(!canSnooze(item, at(14, 9)), `${item.kind}: Monday is ahead of Wednesday`);
        }
        // An undone one hangs on as long as its missed line would: a Weekly
        // with no answer to "If it is missed", three days (Patrick, 169-new).
        assert(canSnooze(weekly(), at(11, 9)), 'weekly: last Wednesday, two days on, keeps its button');
        assert(!canSnooze(weekly(), at(14, 9)), 'weekly: five days on, its button has gone');
    });

    test('A half hour snooze comes up once, half an hour from the tap', () => {
        const now = at(16, 8, 5);
        for (const item of everyKind()) {
            const later = snooze(item, now, HALF_HOUR);
            assertSame(
                alerts(later, now).filter((one) => one < at(17, 0)),
                [at(16, 8, 35)],
                `${item.kind}: that is the only alert left today`,
            );
            assert(shownOnDate(later, new Date(now)), `${item.kind}: it is still today's`);
        }
    });

    test('Snoozed to tomorrow, today lets it go and tomorrow has it', () => {
        const now = at(16, 9);
        for (const item of movable()) {
            for (const tap of TAPS) {
                const moved = snooze(item, now, DAY, tap);
                assertSame(moved.snoozedUntil, at(17, 9), `${item.kind} ${tap}: a day from the tap`);
                assertSame(
                    shownDays(moved),
                    item.kind === 'weekly' ? [17, 23, 30] : [17],
                    `${item.kind} ${tap}: tomorrow, then only its usual day`,
                );
                assertSame(alerts(moved, now)[0], at(17, 9), `${item.kind} ${tap}: tomorrow is the next alert`);
                assertSame(missablesDueOnDays([moved], [new Date(at(16))]).length, 0, `${item.kind} ${tap}: not missed`);
            }
        }
    });

    test('A reminder snoozed a day late comes back the next day', () => {
        for (const item of movable()) {
            const moved = snooze(item, at(17, 9), DAY);
            assertSame(moved.snoozedUntil, at(18, 9), `${item.kind}: Friday, not a day after the next one`);
            assertSame(shownDays(moved), item.kind === 'weekly' ? [18, 23, 30] : [18], `${item.kind}: shows there`);
        }
    });

    test('Each alert gets one Snooze, and the one that fires again gets its own', () => {
        for (const item of everyKind()) {
            const once = snooze(item, at(16, 8, 5), HALF_HOUR);
            assert(!canSnooze(once, at(16, 8, 10)), `${item.kind}: none while it waits`);
            for (const tap of TAPS) {
                assertSame(snooze(once, at(16, 8, 10), HALF_HOUR, tap), once, `${item.kind} ${tap}: not pushed further`);
            }
            assert(canSnooze(once, at(16, 8, 35)), `${item.kind}: there again when it fires`);
            const again = snooze(once, at(16, 8, 40), HALF_HOUR);
            assertSame(again.snoozedUntil, at(16, 9, 10), `${item.kind}: half an hour from the second tap`);
        }
    });

    test('A reminder moved to tomorrow can be moved again when it comes up', () => {
        for (const item of movable()) {
            const moved = snooze(item, at(16, 9), DAY);
            assert(!canSnooze(moved, at(17, 8, 59)), `${item.kind}: not before it comes up`);
            const again = snooze(moved, at(17, 9, 5), DAY);
            assertSame(shownDays(again), item.kind === 'weekly' ? [18, 23, 30] : [18], `${item.kind}: only the new day`);
        }
    });

    test('A moved reminder that fires near its next usual day is still the moved one', () => {
        const moved = dated('monthly', { snoozedUntil: at(7, 8, 0, 9), leftCycleStamp: at(16) });
        const again = snooze(moved, at(7, 9, 0, 9), DAY);
        assertSame(again.snoozedUntil, at(8, 9, 0, 9), 'the day after it came up');
        assert(shownOnDate(again, new Date(at(16, 8, 0, 9))), '16 October is still its usual day');
    });

    test('A usual alert that comes while a month delay waits has its own Snooze', () => {
        const late = snooze(dated('monthly'), at(18, 9), MONTH);
        assertSame(late.snoozedUntil, at(18, 9, 0, 9), 'waiting until 18 October');
        assert(!canSnooze(late, at(1, 9, 0, 9)), 'nothing has come yet');
        assert(canSnooze(late, at(16, 9, 0, 9)), '16 October came up on its usual day');
    });

    test('The snoozed line shows while a snooze waits, and goes when it fires', () => {
        const now = at(16, 9);
        for (const item of everyKind()) {
            assert(!snoozedLineShows(item, now), `${item.kind}: no line before a snooze`);
            const later = snooze(item, now, HALF_HOUR);
            assert(snoozedLineShows(later, at(16, 9, 29)), `${item.kind}: the line while it waits`);
            assert(!snoozedLineShows(later, at(16, 9, 30)), `${item.kind}: gone once it fires`);
        }
        for (const item of movable()) {
            const moved = snooze(item, now, DAY);
            assert(snoozedLineShows(moved, at(16, 21)), `${item.kind}: the line the rest of the day it left`);
        }
    });

    test('Under a long delay, the snoozed line goes when its usual day comes round', () => {
        const late = snooze(dated('monthly'), at(18, 9), MONTH);
        assert(snoozedLineShows(late, at(1, 9, 0, 9)), 'the line while the month delay waits');
        assert(!snoozedLineShows(late, at(16, 9, 0, 9)), '16 October: the new alert takes over');
    });

    test('Once it is done, Snooze does nothing to it', () => {
        const now = at(16, 9);
        const finished = [
            daily({ completed: true, doneAt: now }),
            appointment({ completed: true, doneAt: now }),
            weekly({ completed: true, doneAt: now }),
            weekly({ doneAt: now }),
            { ...advanceDatedItem(dated('monthly'), now), completed: true, doneAt: now },
            advanceDatedItem(dated('monthly'), now),
        ];
        for (const item of finished) {
            for (const tap of TAPS) {
                assertSame(snooze(item, at(16, 10), HALF_HOUR, tap), item, `${item.kind} ${tap} stays done`);
            }
        }
    });

    test('Once it is skipped, there is nothing to snooze until it comes up again', () => {
        const skippedDaily = daily({ skippedCycleStamp: at(16) });
        const skippedWeekly = weekly({ skippedCycleStamp: at(16) });
        for (const item of [skippedDaily, skippedWeekly]) {
            assert(!canSnooze(item, at(16, 9)), `${item.kind}: no button after Skip`);
            for (const tap of TAPS) {
                assertSame(snooze(item, at(16, 9), HALF_HOUR, tap), item, `${item.kind} ${tap}: stays skipped`);
            }
        }
        assert(!canSnooze(skippedWeekly, at(17, 9)), 'Weekly: still skipped the next day');
        assert(canSnooze(skippedDaily, at(17, 8)), 'Daily: back when tomorrow comes up');
        assert(canSnooze(skippedWeekly, at(23, 8)), 'Weekly: back when next Wednesday comes up');
        const changed = weekly({ day: 4, skippedCycleStamp: at(16), timeSetAt: at(16, 10) });
        assert(canSnooze(changed, at(17, 8)), 'a new day saved after the Skip comes up as its own');
    });

    test('A skipped reminder is not called missed, and a day it was not skipped still is', () => {
        const wednesday = [new Date(at(16, 12))];
        for (const item of [daily(), weekly(), dated('monthly')]) {
            const skipped = { ...item, skippedCycleStamp: at(16) };
            assertSame(missablesDueOnDays([item], wednesday).length, 1, `${item.kind}: not skipped, missed`);
            assertSame(missablesDueOnDays([skipped], wednesday).length, 0, `${item.kind}: skipped, not missed`);
        }
        const skippedDaily = daily({ skippedCycleStamp: at(16) });
        const twoDays = [new Date(at(17, 12)), new Date(at(16, 12))];
        assertSame(missablesDueOnDays([skippedDaily], twoDays).length, 1, 'Daily: Thursday was not skipped');
        const changed = weekly({ skippedCycleStamp: at(16), timeSetAt: at(16, 10) });
        assertSame(missablesDueOnDays([changed], wednesday).length, 1, 'a Skip before the time was changed does not count');
    });

    test('A skipped row says Skipped until Done takes its place', () => {
        for (const item of [daily(), weekly(), dated('monthly')]) {
            const skipped = { ...item, skippedCycleStamp: at(16) };
            assert(!skippedThisTimeOf(item, at(16, 9)), `${item.kind}: no Skipped without a Skip`);
            assert(skippedThisTimeOf(skipped, at(16, 9)), `${item.kind}: Skipped after the Skip`);
            // Done as the app saves it: the time, and a dated kind moved on.
            const done = item.kind === 'monthly'
                ? { ...advanceDatedItem({ ...skipped, priorYear: 2026, priorMonth: 8, priorDay: 16 }, at(16, 9)), completed: true, doneAt: at(16, 9) }
                : { ...skipped, completed: true, doneAt: at(16, 9) };
            assert(!skippedThisTimeOf(done, at(16, 9)), `${item.kind}: Done takes its place`);
        }
        for (const item of [daily(), weekly(), dated('monthly')]) {
            const skipped = { ...item, skippedCycleStamp: at(16) };
            assert(!skippedThisTimeOf(skipped, at(17, 9)), `${item.kind}: gone the next day`);
        }
    });

    test('A visitor done today stays on Daily that day and is gone the next', () => {
        const appointment: ReminderItem = {
            id: 'a', label: 'Doctor', kind: 'appointments', year: 2026, month: 8, day: 16, hour: 8, minute: 0,
        };
        const monthly = dated('monthly');
        const pairs: [ReminderItem, ReminderItem][] = [
            [weekly(), weekly({ completed: true, doneAt: at(16, 9) })],
            [monthly, { ...advanceDatedItem({ ...monthly, priorYear: 2026, priorMonth: 8, priorDay: 16 }, at(16, 9)), completed: true, doneAt: at(16, 9) }],
            [appointment, { ...appointment, completed: true, doneAt: at(16, 9) }],
        ];
        for (const [before, after] of pairs) {
            const item = withDoneOnDaily(before, after, at(16, 9));
            assert(onDailyToday(item, at(16, 10)), `${item.kind}: stays on Daily the day it was done`);
            assert(!shownOnDate(item, new Date(at(16, 10))), `${item.kind}: the missed notice still lets it go`);
            const nextMorning = clearSpentTicks([item], at(17, 9))[0];
            assert(!onDailyToday(nextMorning, at(17, 9)), `${item.kind}: gone the next day`);
        }
    });

    test('A saved Daily with no time is on Daily every day, done or not', () => {
        const noTime = daily({ hour: undefined, minute: undefined });
        assert(onDailyToday(noTime, at(16, 10)), 'on Daily today');
        assert(onDailyToday(noTime, at(17, 10)), 'on Daily the next day');
        assert(onDailyToday({ ...noTime, completed: true }, at(16, 10)), 'still on Daily after Done');
        assertSame(alerts(noTime, at(16, 10)).length, 0, 'it sets no alert');
    });

    test('A visitor done ahead of its day does not come onto Daily', () => {
        const appointment: ReminderItem = {
            id: 'a', label: 'Doctor', kind: 'appointments', year: 2026, month: 8, day: 16, hour: 8, minute: 0,
        };
        const doneAppointment = withDoneOnDaily(
            appointment, { ...appointment, completed: true, doneAt: at(15, 9) }, at(15, 9),
        );
        assert(!onDailyToday(doneAppointment, at(15, 10)), 'appointments: not on Daily the day it was done');
        assert(!onDailyToday(doneAppointment, at(16, 10)), 'appointments: not on Daily its own day');
        const doneWeekly = withDoneOnDaily(weekly(), weekly({ completed: true, doneAt: at(14, 9) }), at(14, 9));
        assert(!onDailyToday(doneWeekly, at(14, 10)), 'weekly: not on Daily the Monday it was done');
        const nextMorning = clearSpentTicks([doneWeekly], at(15, 9))[0];
        assert(!onDailyToday(nextMorning, at(16, 10)), 'weekly: not on Daily its own Wednesday');
    });

    test('A visitor snoozed to another day and done there stays on Daily that day', () => {
        const moved = snooze(weekly(), at(16, 9), DAY, 'alert');
        const { snoozedUntil: _until, leftCycleStamp: _left, ...rest } = moved;
        void _until;
        void _left;
        const done = withDoneOnDaily(moved, { ...rest, completed: true, doneAt: at(17, 9) }, at(17, 9));
        assert(onDailyToday(done, at(17, 10)), 'stays on Daily the day it was moved to');
        assert(!onDailyToday(clearSpentTicks([done], at(18, 9))[0], at(18, 9)), 'gone the next day');
    });

    test('A visitor snoozed to another day stays on Daily that day and shows on the new day', () => {
        for (const item of [weekly(), dated('monthly')]) {
            const moved = snooze(item, at(16, 9), DAY, 'alert');
            assert(!shownOnDate(moved, new Date(at(16, 10))), `${item.kind}: the day it left is not called missed`);
            assert(onDailyToday(moved, at(16, 10)), `${item.kind}: stays on Daily the day it left`);
            assert(onDailyToday(moved, at(17, 12)), `${item.kind}: on Daily the day it was moved to`);
            assert(!onDailyToday(moved, at(18, 12)), `${item.kind}: not the day after that`);
        }
    });

    test('A Weekly done ahead of its day stays quiet, off Daily, and is not missed', () => {
        const done = weekly({ completed: true, doneAt: at(14, 9) });
        const nextMorning = clearSpentTicks([done], at(15, 9))[0];
        assertSame(alerts(nextMorning, at(15, 9)), [at(23)], 'this Wednesday does not alert');
        assertSame(shownDays(nextMorning), [23, 30], 'this Wednesday is not on Daily');
        assertSame(missablesDueOnDays([nextMorning], [new Date(at(16))]).length, 0, 'and is not called missed');
        assert(!canSnooze(nextMorning, at(16, 9)), 'and has nothing to snooze');
    });

    test('A reminder saved after its time has gone by has no alert to snooze', () => {
        const saved = at(16, 10);
        for (const item of everyKind()) {
            assert(!canSnooze({ ...item, timeSetAt: saved }, at(16, 11)), `${item.kind}: it has not come up yet`);
        }
        assert(canSnooze(weekly({ timeSetAt: saved }), at(23, 8, 5)), 'the first one that comes up can be snoozed');
    });

    test('A new date saved after a snooze has fired waits for its own alert', () => {
        const moved = snooze(dated('monthly'), at(16, 9), DAY);
        const fired = { ...moved, day: 25, timeSetAt: at(17, 10) };
        assert(!canSnooze(fired, at(17, 11)), 'the 25th has not come');
        assert(canSnooze(fired, at(25, 8)), 'and then it has');
    });

    test('A delay on an alert answered days late belongs to the day that alerted', () => {
        const moved = snooze(weekly(), at(18, 9), DAY, 'alert');
        assertSame(shownDays(moved), [19, 23, 30], 'the coming Wednesday is not the one delayed');
        // Past the three days a Weekly's missed line lasts, the delay does
        // nothing, as the row's Snooze is gone (Patrick, 169-new).
        const late = snooze(weekly(), at(20, 9), DAY, 'alert');
        assertSame(late.snoozedUntil, undefined, 'four days on, nothing is delayed');
    });

    test('A Weekly does not move for a holiday, even with an old holiday move saved', () => {
        // Labor Day is Monday 7 September 2026. Weekly has no Holidays
        // (Patrick, #157-new), so the Monday alert comes on the holiday itself.
        const monday = weekly({ day: 1, holidayMove: 'after', timeSetAt: at(1) });
        assert(canSnooze(monday, at(7, 23)), 'the holiday itself alerts');
        const moved = snooze(monday, at(8, 9), DAY);
        assertSame(moved.leftCycleStamp, at(7), 'the Monday is the one it left');
    });

    test('An Appointment row has Snooze once the alert at its time comes, not before (#161-new)', () => {
        const item = appointment();
        assert(!canSnooze(item, at(16, 7, 45)), 'the early alert has OK alone, so nothing to snooze');
        assert(canSnooze(item, at(16, 8)), 'there at the Appointment\'s own time');
        const later = snooze(item, at(16, 8, 5), HALF_HOUR);
        assertSame(later.snoozedUntil, at(16, 8, 35), 'snoozed half an hour from the tap');
        assert(!canSnooze(later, at(16, 8, 20)), 'no Snooze while it waits');
        assert(alerts(later, at(16, 8, 5)).includes(at(16, 8, 35)), 'the snooze alert is armed');
        assert(canSnooze(later, at(16, 8, 35)), 'and it comes back when the snooze fires');
        const done = { ...later, completed: true, doneAt: at(16, 8, 40) };
        assert(!canSnooze(done, at(16, 8, 45)), 'once it is done, nothing to snooze');
    });
}
