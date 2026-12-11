// Tests for a snooze judged once: the tree says when a saved snooze is over,
// on every kind alike, and one clean-up takes it off then. A new day or time
// saved while a snooze waits takes the snooze away, and so does taking the
// time off. A snooze that would already have given way when it is tapped is
// not saved.

import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { clearSpentSnoozes } from '../dailyreset.ts';
import { missablesGivenWay } from '../miss-candidates.ts';
import { remindersFor } from '../remindersfor.ts';
import { alertInFront, missedDaysShowing, snoozedLineShows, withMissedDays, withWait } from '../shown-on-date.ts';
import { assembleFormItem, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assert, assertSame, test } from './runner.ts';

// 16 September 2026 is a Wednesday. Months count from 0, so 8 is September.
function at(day: number, hour = 8, minute = 0, month = 8, year = 2026): number {
    return new Date(year, month, day, hour, minute, 0, 0).getTime();
}

function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'p', label: 'Pill', kind: 'daily', hour: 8, minute: 0, ...changes };
}

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Bins', kind: 'weekly', day: 3, hour: 8, minute: 0, ...changes };
}

function dated(kind: 'monthly' | 'quarterly' | 'yearly' | 'birthdays', changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: kind, label: 'Filter', kind, year: 2026, month: 8, day: 16, hour: 8, minute: 0, ...changes };
}

function appointment(): ReminderItem {
    return { id: 'a', label: 'Dentist', kind: 'appointments', year: 2026, month: 8, day: 16, hour: 8, minute: 0, reminders: [] };
}

function alerts(item: ReminderItem, now: number): number[] {
    return remindersFor([item], now, DEFAULT_CLOCK_TIMES)
        .map((one) => (one.trigger as { at: number }).at)
        .sort((a, b) => a - b);
}

function canSnooze(item: ReminderItem, now: number): boolean {
    return alertInFront(item, now, 'list') !== null;
}

/** The reminder opened and saved on the Edit page at `nowMs`, with these changes. */
function save(
    existing: ReminderItem,
    change: Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>,
    nowMs: number,
): ReminderItem {
    return assembleFormItem({
        existing,
        id: existing.id,
        name: existing.label,
        pendingDay: existing.day ?? 0,
        pendingTime: null,
        pendingDate: new Date(nowMs),
        timeSet: true,
        reminders: existing.reminders ?? [],
        intervalMonths: 3,
        quarterlyStep: 'none',
        optionValues: emptyOptionValues(),
        note: '',
        nowMs,
        ...change,
    });
}

export function runSnoozeOverTests(): void {
    test('A snooze is over once its next one has come due, on every kind that repeats, and is taken off then', () => {
        const cases: [ReminderItem, number][] = [
            [daily(), at(17)],
            [weekly(), at(23)],
            [dated('monthly'), at(16, 8, 0, 9)],
            [dated('quarterly'), at(16, 8, 0, 11)],
            [dated('yearly'), at(16, 8, 0, 8, 2027)],
            [dated('birthdays'), at(16, 8, 0, 8, 2027)],
        ];
        for (const [item, next] of cases) {
            const snoozed = withWait(item, at(16, 8, 35), at(16, 8, 5), 'list');
            assertSame(snoozed.snoozedUntil, at(16, 8, 35), `${item.kind}: the snooze is saved`);
            assertSame(clearSpentSnoozes([snoozed], next - 60_000)[0], snoozed, `${item.kind}: kept until the next one comes due`);
            const cleared = clearSpentSnoozes([snoozed], next)[0];
            assert(cleared.snoozedUntil === undefined, `${item.kind}: taken off when it does`);
            assertSame(cleared.doneOrSnoozedAt, at(16, 8, 5), `${item.kind}: a snooze that spoke keeps its tap time`);
        }
    });

    test('An Appointment\'s snooze is never over by time: Done takes it off', () => {
        const snoozed = withWait(appointment(), at(16, 8, 35), at(16, 8, 5), 'list');
        assertSame(snoozed.snoozedUntil, at(16, 8, 35), 'the snooze is saved');
        assertSame(clearSpentSnoozes([snoozed], at(16, 8, 0, 8, 2027))[0], snoozed, 'still there a year later');
    });

    test('The next one is the real next fire, a holiday move included', () => {
        // Christmas 2026 is a Friday. Moved to the day after, December's
        // comes on the 26th, so November's snooze stands until then.
        const item = dated('monthly', { month: 10, day: 25, holidayMove: 'after', holidayIds: ['federal-christmas'] });
        const snoozed = withWait(item, at(25, 8, 35, 10), at(25, 8, 5, 10), 'list');
        assertSame(clearSpentSnoozes([snoozed], at(25, 9, 0, 11))[0], snoozed, 'kept on Christmas Day');
        assert(clearSpentSnoozes([snoozed], at(26, 8, 0, 11))[0].snoozedUntil === undefined, 'taken off when December\'s comes');
    });

    test('Yesterday\'s Daily snooze brings no Snooze button before today\'s alert, with nothing taking it off', () => {
        const snoozed = withWait(daily(), at(16, 8, 20), at(16, 8, 5), 'list');
        assert(!canSnooze(snoozed, at(17, 7)), 'nothing to snooze before eight');
        assert(!snoozedLineShows(snoozed, at(17, 7)), 'and no snoozed line');
        assert(canSnooze(snoozed, at(17, 8)), 'today\'s alert has its own Snooze');
    });

    test('A new day or time saved while a snooze waits takes the snooze away', () => {
        const tapped = at(16, 8, 5);
        const saved = at(16, 8, 10);
        const ten = new Date(at(16, 10));
        const cases: [ReminderItem, Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>][] = [
            [daily(), { editKind: 'daily', pendingTime: ten }],
            [weekly(), { editKind: 'weekly', pendingDay: 3, pendingTime: ten }],
            [dated('monthly'), { editKind: 'monthly', pendingDate: ten }],
            [appointment(), { editKind: 'appointments', pendingDate: ten }],
        ];
        for (const [item, change] of cases) {
            const next = save(withWait(item, at(16, 9, 5), tapped, 'list'), change, saved);
            assertSame(next.hour, 10, `${item.kind}: the new time is saved`);
            assert(!snoozedLineShows(next, saved), `${item.kind}: no snoozed line`);
            const armed = alerts(next, saved);
            assert(!armed.includes(at(16, 9, 5)) && armed.includes(at(16, 10)), `${item.kind}: only the new time sounds`);
            assertSame(missablesGivenWay([next], null, at(17, 9)), [], `${item.kind}: the next morning calls no earlier time missed`);
            assert(clearSpentSnoozes([next], saved)[0].snoozedUntil === undefined, `${item.kind}: and it is taken off`);
        }
    });

    test('Taking the time off a Daily takes a waiting snooze away too', () => {
        const snoozed = withWait(daily(), at(16, 9, 5), at(16, 8, 5), 'list');
        const next = save(snoozed, { editKind: 'daily', pendingTime: null }, at(16, 8, 10));
        assert(next.hour === undefined, 'the time is off');
        assert(!snoozedLineShows(next, at(16, 8, 10)), 'no snoozed line');
        assertSame(alerts(next, at(16, 8, 10)), [], 'nothing sounds');
        assert(clearSpentSnoozes([next], at(16, 8, 10))[0].snoozedUntil === undefined, 'and it is taken off');
    });

    test('A Save that leaves the day and time as they were keeps the snooze', () => {
        const snoozed = withWait(daily(), at(16, 9, 5), at(16, 8, 5), 'list');
        const next = save(snoozed, { editKind: 'daily', pendingTime: new Date(at(16)), name: 'Morning pill' }, at(16, 8, 10));
        assertSame(next.snoozedUntil, at(16, 9, 5), 'the snooze is still saved');
        assert(snoozedLineShows(next, at(16, 8, 10)), 'and still waits');
        assert(alerts(next, at(16, 8, 10)).includes(at(16, 9, 5)), 'and still sounds');
    });

    test('A Delay tapped after midnight on last night\'s Daily saves nothing, and its held line stays', () => {
        const pill = withMissedDays(daily({ hour: 23, whenMissed: 'holdUntilNext' }), [at(16, 23)]);
        const now = at(17, 0, 5);
        assertSame(withWait(pill, at(17, 0, 20), now, 'alert'), pill, 'it would never sound, so nothing is saved');
        assertSame(missedDaysShowing(pill, now), [at(16, 12)], 'the missed line stays');
    });

    test('On any kind, a snooze on the old one after the new one\'s day has started saves nothing', () => {
        const bins = withMissedDays(weekly({ whenMissed: 'holdUntilDeleted' }), [at(16)]);
        assertSame(withWait(bins, at(23, 7, 30), at(23, 7), 'list'), bins, 'it would never sound, so nothing is saved');
    });

    test('A snooze that gave way is written as missed once, by the first roll after', () => {
        // An 11 PM Daily snoozed past midnight, and a Weekly snoozed a week:
        // each gives way at the start of the new one's day.
        const late = withWait(daily({ hour: 23 }), at(17, 0, 5), at(16, 23, 50), 'list');
        const bins = withWait(weekly(), at(23, 8, 5), at(16, 8, 5), 'list');
        for (const [item, firstRoll, lastRolled, nextRoll] of [
            [late, at(17, 7), '2026-09-16', at(18, 7)],
            [bins, at(23, 7), '2026-09-22', at(24, 9)],
        ] as const) {
            assertSame(missablesGivenWay([item], lastRolled, firstRoll).length, 1, `${item.kind}: the first roll after writes it`);
            const written = firstRoll === at(17, 7) ? '2026-09-17' : '2026-09-23';
            assertSame(missablesGivenWay([item], written, nextRoll), [], `${item.kind}: the next roll does not write it again`);
        }
    });
}
