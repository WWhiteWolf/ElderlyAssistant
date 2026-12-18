// Tests for a snooze judged once: the tree says when a saved snooze is over,
// on every kind alike, and one clean-up takes it off then. A new day or time
// saved while a snooze waits takes the snooze away, and so does taking the
// time off. A snooze that would already have given way when it is tapped is
// not saved. A Snooze, by minutes, ends at midnight; a Delay, by days, stands
// (Patrick).

import { BANNER_ACTION_DEFINITIONS } from '../banneractions.ts';
import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { clearSpentSnoozes } from '../dailyreset.ts';
import { missablesGivenWay } from '../miss-candidates.ts';
import { remindersFor } from '../remindersfor.ts';
import { alertInFront, missedDaysShowing, pushBackChoicesNow, snoozedLineShows, withMissedDays } from '../shown-on-date.ts';
import { assembleFormItem, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { withWait } from './helpers.ts';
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
            const snoozed = withWait(item, at(16, 8, 35), 'snooze', at(16, 8, 5), 'list');
            assertSame(snoozed.snoozedUntil, at(16, 8, 35), `${item.kind}: the snooze is saved`);
            assertSame(clearSpentSnoozes([snoozed], next - 60_000)[0], snoozed, `${item.kind}: kept until the next one comes due`);
            const cleared = clearSpentSnoozes([snoozed], next)[0];
            assert(cleared.snoozedUntil === undefined, `${item.kind}: taken off when it does`);
            assertSame(cleared.doneOrSnoozedAt, at(16, 8, 5), `${item.kind}: a snooze that spoke keeps its tap time`);
        }
    });

    test('An Appointment has no Snooze: no button, and a tap saves nothing (Patrick)', () => {
        const dentist = appointment();
        assert(!canSnooze(dentist, at(16, 8, 5)), 'no Snooze button once its alert has come');
        assert(withWait(dentist, at(16, 8, 35), 'snooze', at(16, 8, 5), 'alert') === dentist, 'a snooze from an old alert saves nothing');
    });

    test('The next one is the real next fire, a holiday move included', () => {
        // Christmas 2026 is a Friday. Moved to the day after, December's
        // comes on the 26th, so November's snooze stands until then.
        const item = dated('monthly', { month: 10, day: 25, holidayMove: 'after', holidayIds: ['federal-christmas'] });
        const snoozed = withWait(item, at(25, 8, 35, 10), 'snooze', at(25, 8, 5, 10), 'list');
        assertSame(clearSpentSnoozes([snoozed], at(25, 9, 0, 11))[0], snoozed, 'kept on Christmas Day');
        assert(clearSpentSnoozes([snoozed], at(26, 8, 0, 11))[0].snoozedUntil === undefined, 'taken off when December\'s comes');
    });

    test('Yesterday\'s Daily snooze brings no Snooze button before today\'s alert, with nothing taking it off', () => {
        const snoozed = withWait(daily(), at(16, 8, 20), 'snooze', at(16, 8, 5), 'list');
        assert(!canSnooze(snoozed, at(17, 7)), 'nothing to snooze before eight');
        assert(!snoozedLineShows(snoozed, at(17, 7)), 'and no snoozed line');
        assert(canSnooze(snoozed, at(17, 8)), 'today\'s alert has its own Snooze');
    });

    test('A new day or time saved while a snooze waits takes the snooze away', () => {
        const tapped = at(16, 8, 5);
        const saved = at(16, 8, 10);
        const ten = { hour: 10, minute: 0 };
        const cases: [ReminderItem, Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>][] = [
            [daily(), { editKind: 'daily', pendingTime: ten }],
            [weekly(), { editKind: 'weekly', pendingDay: 3, pendingTime: ten }],
            [dated('monthly'), { editKind: 'monthly', pendingTime: ten, pendingDate: new Date(at(16, 10)) }],
        ];
        for (const [item, change] of cases) {
            const next = save(withWait(item, at(16, 9, 5), 'snooze', tapped, 'list'), change, saved);
            assertSame(next.hour, 10, `${item.kind}: the new time is saved`);
            assert(!snoozedLineShows(next, saved), `${item.kind}: no snoozed line`);
            const armed = alerts(next, saved);
            assert(!armed.includes(at(16, 9, 5)) && armed.includes(at(16, 10)), `${item.kind}: only the new time sounds`);
            assertSame(missablesGivenWay([next], null, at(17, 9)), [], `${item.kind}: the next morning calls no earlier time missed`);
            assert(clearSpentSnoozes([next], saved)[0].snoozedUntil === undefined, `${item.kind}: and it is taken off`);
        }
    });

    test('Taking the time off a Daily takes a waiting snooze away too', () => {
        const snoozed = withWait(daily(), at(16, 9, 5), 'snooze', at(16, 8, 5), 'list');
        const next = save(snoozed, { editKind: 'daily', pendingTime: null }, at(16, 8, 10));
        assert(next.hour === undefined, 'the time is off');
        assert(!snoozedLineShows(next, at(16, 8, 10)), 'no snoozed line');
        assertSame(alerts(next, at(16, 8, 10)), [], 'nothing sounds');
        assert(clearSpentSnoozes([next], at(16, 8, 10))[0].snoozedUntil === undefined, 'and it is taken off');
    });

    test('A Save that leaves the day and time as they were keeps the snooze', () => {
        const snoozed = withWait(daily(), at(16, 9, 5), 'snooze', at(16, 8, 5), 'list');
        const next = save(snoozed, { editKind: 'daily', pendingTime: { hour: 8, minute: 0 }, name: 'Morning pill' }, at(16, 8, 10));
        assertSame(next.snoozedUntil, at(16, 9, 5), 'the snooze is still saved');
        assert(snoozedLineShows(next, at(16, 8, 10)), 'and still waits');
        assert(alerts(next, at(16, 8, 10)).includes(at(16, 9, 5)), 'and still sounds');
    });

    test('A Snooze tapped after midnight on last night\'s Daily saves nothing, and its held line stays', () => {
        const pill = withMissedDays(daily({ hour: 23, whenMissed: 'holdUntilNext' }), [at(16, 23)]);
        const now = at(17, 0, 5);
        assertSame(withWait(pill, at(17, 0, 20), 'snooze', now, 'alert'), pill, 'it would never sound, so nothing is saved');
        assertSame(missedDaysShowing(pill, now), [at(16, 12)], 'the missed line stays');
    });

    test('On any kind, a Delay on the old one after the new one\'s day has started saves nothing', () => {
        const bins = withMissedDays(weekly({ whenMissed: 'holdUntilDeleted' }), [at(16)]);
        assertSame(withWait(bins, at(23, 7, 30), 'delay', at(23, 7), 'list'), bins, 'it would never sound, so nothing is saved');
    });

    test('A delay that gave way is written as missed once, by the first roll after', () => {
        // A Weekly delayed a week gives way at the start of the new one's day.
        // A snooze by minutes never does: it ends at midnight (Patrick).
        const bins = withWait(weekly(), at(23, 8, 5), 'delay', at(16, 8, 5), 'list');
        assertSame(missablesGivenWay([bins], '2026-09-22', at(23, 7)).length, 1, 'the first roll after writes it');
        assertSame(missablesGivenWay([bins], '2026-09-23', at(24, 9)), [], 'the next roll does not write it again');
    });

    test('Each push-back is named by its word: Snooze by minutes, Delay by days (Patrick)', () => {
        const named = Object.values(BANNER_ACTION_DEFINITIONS)
            .filter((action) => action.effectCode === 'pushBack')
            .map((action) => [action.buttonTitle, action.pushBackWordCode]);
        assertSame(named, [
            ['Snooze 15 min', 'snooze'],
            ['Snooze 30 min', 'snooze'],
            ['Snooze 60 min', 'snooze'],
            ['Delay 1 Day', 'delay'],
            ['Delay 1 Week', 'delay'],
            ['Delay 1 Month', 'delay'],
        ], 'the alerts and the pop-up read the same names');
    });

    test('The pop-up offers each kind its Snoozes and Delays, today', () => {
        const labels = (item: ReminderItem, now: number) => pushBackChoicesNow(item, now).map((choice) => choice.label);
        assertSame(labels(daily(), at(16, 8, 5)),
            ['Snooze 1 min', 'Snooze 5 min', 'Snooze 10 min', 'Snooze 15 min', 'Snooze 30 min', 'Snooze 60 min'], 'Daily: Snoozes');
        assertSame(labels(weekly(), at(16, 8, 5)),
            ['Snooze 15 min', 'Snooze 30 min', 'Snooze 60 min', 'Delay 1 Day'], 'Weekly: Snoozes and its Delay');
        assertSame(labels(dated('monthly'), at(16, 8, 5)), ['Delay 1 Day', 'Delay 1 Week', 'Delay 1 Month'], 'Monthly: Delays');
        assertSame(labels(appointment(), at(16, 8, 5)), [], 'an Appointment: nothing (Patrick)');
    });

    test('The day after a miss, a Snooze is gone and a Delay stays (Patrick)', () => {
        // Each holds its missed line a short while, so the line is still there.
        const held = { whenMissed: 'holdAWhile' } as const;
        const labels = (item: ReminderItem, now: number) => pushBackChoicesNow(item, now).map((choice) => choice.label);
        assertSame(labels(weekly(held), at(17, 9)), ['Delay 1 Day'], 'Weekly: its Delay alone');
        assertSame(labels(dated('monthly', held), at(17, 9)), ['Delay 1 Day', 'Delay 1 Week', 'Delay 1 Month'], 'Monthly: its Delays');
        assertSame(labels(dated('birthdays', held), at(17, 9)), [], 'a Birthday: no button at all');
        assertSame(labels(daily(held), at(17, 7)), [], 'Daily: nothing before today\'s alert');
        const bins = weekly(held);
        assert(withWait(bins, at(17, 9, 15), 'snooze', at(17, 9), 'list') === bins, 'Weekly: a Snooze from yesterday\'s alert saves nothing');
        assertSame(withWait(bins, at(18, 9), 'delay', at(17, 9), 'alert').snoozedUntil, at(18, 9), 'and its Delay is saved');
    });

    test('Late in the day, only a Snooze that lands before midnight is offered or saved (Patrick)', () => {
        const late = daily({ hour: 23, minute: 50 });
        const now = at(16, 23, 55);
        assertSame(pushBackChoicesNow(late, now).map((choice) => choice.label), ['Snooze 1 min'], 'one minute is still today');
        assert(withWait(late, at(17, 0, 10), 'snooze', now, 'alert') === late, 'from the alert, past midnight saves nothing');
        const bins = weekly({ hour: 23, minute: 50 });
        assertSame(pushBackChoicesNow(bins, now).map((choice) => choice.label), ['Delay 1 Day'],
            'a Weekly late at night: its Snoozes would run past midnight; its Delay stands');
    });

}
