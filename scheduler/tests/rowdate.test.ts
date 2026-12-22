// Tests for the date a row writes (Patrick): with an earlier one left undone,
// the row keeps that one's date until the next one's due date, and then
// writes the next one's. Its Done marks the one it writes. From that day the
// old one is a missed line with no buttons, and it goes when the new one is
// marked Done, or is deleted where it is held until then.

import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import { doneTapped, unchecked } from '../../modules/taps.ts';
import { WHEN_MISSED_ANSWERS } from '../../modules/options/when-missed/meaning.ts';
import { civilDayAhead, civilDayOf, daysLater, startOfDay, timeOn, type CivilDay } from '../../constants/dates.ts';
import { clearSpentMisses } from '../dailyreset.ts';
import { fireAfter, savedDateAfter } from '../leadmoments.ts';
import { alertInFront, liveMissedDay, missedDaysShowing, pushBackChoicesNow, rowFireOfItem, tickShowsNow } from '../shown-on-date.ts';
import { translateReminderItem } from '../translators/translate.ts';
import { rowDateOf } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

function at(year: number, month: number, day: number, hour = 12): number {
    return new Date(year, month, day, hour, 0, 0, 0).getTime();
}

/** November 28's, at 9 in the morning. */
function dated(kind: ReminderKind, changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: kind, kind, label: kind, year: 2026, month: 10, day: 28, hour: 9, minute: 0,
        timeSetAt: at(2026, 9, 1), whenMissed: 'holdUntilNext', ...changes,
    };
}

function text(day: CivilDay | null): string {
    return day === null ? 'none' : `${day.year}-${day.month + 1}-${day.day}`;
}

const DATED: ReminderKind[] = ['monthly', 'quarterly', 'yearly', 'birthdays'];

export function runRowDateTests(): void {
    for (const kind of DATED) {
        test(`A ${kind} row left undone keeps its date until the next one's due date`, () => {
            const item = dated(kind);
            const next = savedDateAfter(translateReminderItem(item), at(2026, 10, 28, 9))!;
            const dayBefore = civilDayAhead(next, -1);
            assertSame(text(rowDateOf(item, at(2026, 10, 1))), '2026-11-28', 'before it is due');
            assertSame(text(rowDateOf(item, at(2026, 10, 28, 8))), '2026-11-28', 'on its day');
            assertSame(text(rowDateOf(item, at(2026, 10, 29))), '2026-11-28', 'the day after, undone');
            assertSame(text(rowDateOf(item, timeOn(dayBefore, 23, 59))), '2026-11-28', 'the night before the next');
            assertSame(text(rowDateOf(item, timeOn(next, 0, 0))), text(next), 'from the start of the next due date');
            assertSame(text(rowDateOf(item, timeOn(civilDayAhead(next, 5), 12, 0))), text(next), 'and after it');
        });

        test(`A ${kind} row writes the date of the one its Done marks`, () => {
            for (let days = 0; days < 800; days += 1) {
                const now = timeOn(civilDayAhead({ year: 2026, month: 10, day: 1 }, days), 8, 0);
                const item = dated(kind);
                assertSame(text(rowDateOf(item, now)), text(civilDayOf(rowFireOfItem(item, now)!)), new Date(now).toDateString());
            }
        });
    }

    test('With nothing left undone, every row writes its saved date as before', () => {
        for (const kind of DATED) {
            for (let days = 0; days < 366; days += 1) {
                const saved = civilDayAhead({ year: 2028, month: 0, day: 1 }, days);
                const item = dated(kind, saved);
                const now = timeOn(saved, 8, 0);
                assertSame(text(rowDateOf(item, now)), text(saved), `${kind} ${text(saved)}`);
                assertSame(text(rowDateOf(item, timeOn(civilDayAhead(saved, -20), 8, 0))), text(saved), `${kind} ahead`);
            }
        }
    });

    test('A Monthly on the 31st writes the last day a shorter month has, and stays the 31st', () => {
        const item = dated('monthly', { month: 9, day: 31 });
        assertSame(text(rowDateOf(item, at(2026, 10, 30, 8))), '2026-11-30', 'November 30');
        const done = doneTapped(item, rowFireOfItem(item, at(2026, 10, 30, 10)), at(2026, 10, 30, 10), 'list')!.item;
        assertSame(text(rowDateOf(done, at(2026, 11, 1, 8))), '2026-12-31', 'and December 31 after it');
    });

    test('A holiday move: the row writes the day it moved to for that one time, then the next one\'s own day', () => {
        // December 25 moves to the 24th (Patrick).
        const item = dated('monthly', { day: 25, holidayMove: 'before', holidayIds: ['federal-christmas'] });
        const now = at(2026, 11, 24, 8);
        assertSame(text(rowDateOf(item, at(2026, 11, 23))), '2026-11-25', 'November\'s until then');
        assertSame(text(rowDateOf(item, now)), '2026-12-24', 'the day it moved to');
        const done = doneTapped(item, rowFireOfItem(item, now), now, 'list')!.item;
        assertSame(text(rowDateOf(done, at(2026, 11, 26))), '2027-1-25', 'then January\'s own day');

        // And with Day after, to the 26th.
        const after: ReminderItem = { ...item, holidayMove: 'after' };
        assertSame(text(rowDateOf(after, at(2026, 11, 25, 10))), '2026-11-25', 'still November\'s on the 25th');
        assertSame(text(rowDateOf(after, at(2026, 11, 26, 8))), '2026-12-26', 'the 26th, the day it moved to');
    });

    test('An Appointment writes its own day, and the day a holiday moved it to', () => {
        assertSame(text(rowDateOf(dated('appointments', { month: 11, day: 28 }), at(2026, 11, 5))), '2026-12-28', 'its own day');
        const moved = dated('appointments', { month: 11, day: 25, holidayMove: 'before', holidayIds: ['federal-christmas'] });
        assertSame(text(rowDateOf(moved, at(2026, 11, 5))), '2026-12-24', 'the day it moved to');
        assertSame(text(rowDateOf(moved, at(2026, 11, 26))), '2026-12-24', 'and it stays that day');
    });

    test('A kind with no saved date has no such answer', () => {
        for (const kind of ['daily', 'weekly'] as ReminderKind[]) {
            assertSame(rowDateOf(dated(kind, kind === 'weekly' ? { day: 1 } : {}), at(2026, 11, 5)), null, kind);
        }
        // Save writes no date on a Bucket List line.
        assertSame(rowDateOf({ id: 'k', kind: 'bucketlist', label: 'Paris' }, at(2026, 11, 5)), null, 'bucketlist');
    });

    // Each kind's own next one after a time left undone, from the start of its
    // due date and after its time.
    const left: [ReminderItem, number][] = [
        ...DATED.map((kind): [ReminderItem, number] => [dated(kind, { missedDays: [at(2026, 10, 28)] }), at(2026, 10, 28, 9)]),
        [{ id: 'w', kind: 'weekly', label: 'w', day: 1, hour: 9, minute: 0, timeSetAt: at(2026, 9, 1), missedDays: [at(2026, 11, 7)] }, at(2026, 11, 7, 9)],
        [{ id: 'wf', kind: 'weekly', label: 'wf', day: 1, hour: 9, minute: 0, flexible: true, timeSetAt: at(2026, 9, 1), missedDays: [at(2026, 11, 7)] }, at(2026, 11, 7, 9)],
    ];
    for (const [plain, missed] of left) {
        const next = fireAfter(translateReminderItem(plain), missed)!;
        const starts = startOfDay(next);

        test(`The old one gives way at the start of the next one's due date: ${plain.id}`, () => {
            const item: ReminderItem = { ...plain, whenMissed: 'holdUntilNext' };
            assertSame(liveMissedDay(item, starts - 60_000), item.missedDays![0], 'the night before, its line has its buttons');
            for (const now of [starts, next - 60_000]) {
                assertSame(missedDaysShowing(item, now).length, 1, 'its line still shows');
                assertSame(liveMissedDay(item, now), null, 'with no buttons');
                assertSame(rowFireOfItem(item, now), next, 'the row and its Done are the new one\'s');
                assertSame(alertInFront(item, now, 'list'), null, 'no Snooze before the new alert');
                assertSame(pushBackChoicesNow(item, now), [], 'and no choices');
            }
            assertSame(alertInFront(item, next, 'list')?.fire, next, 'Snooze comes with the new alert, and is for it');
        });

        test(`A Delay that has spoken gives way with it: ${plain.id}`, () => {
            const item: ReminderItem = { ...plain, snoozedUntil: daysLater(missed, 2), leftCycleStamp: missed, doneOrSnoozedAt: missed + 60_000 };
            assertSame(alertInFront(item, starts, 'list'), null, 'no Snooze for the old one');
            assertSame(rowFireOfItem(item, starts), next, 'the row is the new one\'s');
            const done = doneTapped(item, next, starts, 'list')!.item;
            assert(tickShowsNow(done, starts), 'and its Done ticks');
        });

        for (const now of [starts + 60_000, next + 60_000]) {
            const when = now < next ? 'before its time' : 'after its time';
            test(`Done on the new one ${when} takes the old line away, unless it is held until deleted: ${plain.id}`, () => {
                for (const whenMissed of WHEN_MISSED_ANSWERS) {
                    const item: ReminderItem = { ...plain, whenMissed };
                    const done = doneTapped(item, rowFireOfItem(item, now), now, 'list')!.item;
                    const held = whenMissed === 'holdUntilDeleted';
                    assert(tickShowsNow(done, now), `${whenMissed}: the tick shows`);
                    assertSame(missedDaysShowing(done, now).length, held ? 1 : 0, whenMissed);
                    assertSame(liveMissedDay(done, now), null, `${whenMissed}: no buttons`);
                    const kept = clearSpentMisses([done], daysLater(now, 20))[0];
                    assertSame(kept.missedDays?.length ?? 0, held ? 1 : 0, `${whenMissed}: the same three weeks on`);
                    const undone = unchecked(done, now + 1000);
                    assertSame(missedDaysShowing(undone, now + 1000).length, held ? 1 : 0, `${whenMissed}: and after Un-check`);
                    assertSame(undone.missedDays?.length ?? 0, held ? 1 : 0, `${whenMissed}: the line Done let go is off the record`);
                }
            });
        }

        test(`Done on the old one's alert on that day takes its line away and leaves the new one: ${plain.id}`, () => {
            const item: ReminderItem = { ...plain, whenMissed: 'holdUntilDeleted' };
            const done = doneTapped(item, missed, starts + 60_000, 'alert')!.item;
            assertSame(missedDaysShowing(done, starts + 60_000).length, 0, 'it was done, late');
            assert(!tickShowsNow(done, starts + 60_000), 'the new one has no tick');
            assertSame(rowFireOfItem(done, starts + 60_000), next, 'and is still the row\'s');
        });
    }

    test('Last night\'s Daily can still be ticked after midnight', () => {
        const item: ReminderItem = { id: 'd', kind: 'daily', label: 'Pills', hour: 23, minute: 0 };
        const lastNight = at(2026, 11, 7, 23);
        const done = doneTapped(item, lastNight, at(2026, 11, 8, 0) + 60_000, 'alert')!.item;
        assertSame(done.doneFor, lastNight, 'it marks last night\'s');
    });
}
