// Tests for piece 6: Birthday Snooze and the OK-only early reminder, and the
// "Coming up" line (Patrick, #149-new, #159-new; settled 167-new).
//
// A Birthday alert at the moment itself has Done, OK and the delays; an
// early reminder has OK alone. The row's Snooze waits for the alert at
// the moment itself. An early reminder on Appointments and Birthdays
// that has gone off without an OK shows "Coming up" until OK is tapped, the
// next one in line goes off, or the day itself arrives.

import { DEFAULT_CLOCK_TIMES, clockTimeSetTo } from '../clocktimes.ts';
import type { ClockTimes } from '../leadmoments.ts';
import { missablesDueOnDays } from '../miss-candidates.ts';
import { pageNameOfSource } from '../queueview.ts';
import { remindersFor } from '../remindersfor.ts';
import { comingUpWordsOf } from '../missed-lines.ts';
import { alertInFront, comingUpOf, liveMissedDay, withEarlyOk, withMissedDays } from '../shown-on-date.ts';
import { doneTapped } from '../../modules/taps.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { withWait } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

// December 2026; months count from 0.
function at(day: number, hour = 12, minute = 0): number {
    return new Date(2026, 11, day, hour, minute, 0, 0).getTime();
}

/** Pat's birthday, 12 December at two, reminded two days and two hours before. Saved on the 1st. */
// These tests are about Snooze. They were written when a reminder with no
// answer kept the short stretch, so their reminders carry that answer now
// (179-new): with nothing chosen, a reminder reads as Drop it.
function birthday(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'b1',
        kind: 'birthdays',
        whenMissed: 'holdAWhile',
        label: 'Pat',
        year: 2026,
        month: 11,
        day: 12,
        hour: 14,
        minute: 0,
        birthYear: 1948,
        reminders: [
            { id: 'r1', amount: 2, unit: 'days' },
            { id: 'r2', amount: 2, unit: 'hours' },
        ],
        timeSetAt: at(1),
        ...changes,
    };
}

/** The dentist, 12 December at two, reminded a day before. Saved on the 1st. */
function appointment(changes: Partial<ReminderItem> = {}): ReminderItem {
    return {
        id: 'a1',
        kind: 'appointments',
        label: 'Dentist',
        year: 2026,
        month: 11,
        day: 12,
        hour: 14,
        minute: 0,
        reminders: [{ id: 'r1', amount: 1, unit: 'days' }],
        timeSetAt: at(1),
        ...changes,
    };
}

function armed(item: ReminderItem, now: number, clockTimes = DEFAULT_CLOCK_TIMES) {
    return remindersFor([item], now, clockTimes);
}

/** The alert armed for this moment, as the banner hands it back when OK is tapped. */
function alertAt(item: ReminderItem, firedAt: number, clockTimes = DEFAULT_CLOCK_TIMES) {
    const alert = armed(item, firedAt - 1, clockTimes).find((one) => one.trigger.at === firedAt);
    assert(alert !== undefined, 'an alert is armed for that moment');
    return alert!;
}

/** The item after OK on the early reminder that went off at `firedAt`. */
function okOnEarly(item: ReminderItem, firedAt: number, clockTimes = DEFAULT_CLOCK_TIMES): ReminderItem {
    const alert = alertAt(item, firedAt, clockTimes);
    assert(alert.earlyReminderBit === true, 'the alert is marked early');
    return withEarlyOk(item, firedAt, alert.dueAt!);
}

function comingUp(item: ReminderItem, now: number, clockTimes = DEFAULT_CLOCK_TIMES): number | null {
    return comingUpOf(item, now, clockTimes);
}

/** These Settings times, with the evening changed to `hour` at `when`. */
function eveningChanged(before: ClockTimes, hour: number, when: number): ClockTimes {
    return { ...before, evening: clockTimeSetTo(before.evening, { hour, minute: 0 }, when) };
}

export function runComingUpTests(): void {
    test('A Birthday\'s early reminder has OK alone; the alert at the birthday has Done, OK and the delays', () => {
        const early = armed(birthday(), at(8));
        assertSame(
            [early[0].trigger, early[0].categoryIdentifier],
            [{ kind: 'date', at: at(10, 14) }, 'okonly'],
            'two days before: OK alone',
        );
        const itself = armed(birthday(), at(12, 13));
        assertSame(
            [itself[0].trigger, itself[0].categoryIdentifier],
            [{ kind: 'date', at: at(12, 14) }, 'birthdayactions'],
            'at two o\'clock: Done, OK and the delays',
        );
    });

    test('A Birthday\'s Snooze waits for the alert at the birthday itself', () => {
        assert(alertInFront(birthday(), at(10, 15), 'list') === null, 'after the early reminder: no Snooze');
        assert(alertInFront(birthday(), at(12, 13), 'list') === null, 'an hour before: no Snooze');
        assert(alertInFront(birthday(), at(12, 14, 5), 'list') !== null, 'once it has spoken: Snooze');
    });

    test('Last year\'s unanswered Birthday or Yearly does not keep a Snooze all year', () => {
        const old = birthday({ year: 2025, timeSetAt: new Date(2025, 0, 5).getTime() });
        const threeDaysOn = new Date(2025, 11, 15, 9).getTime();
        assert(alertInFront(old, threeDaysOn, 'list') === null, 'a Birthday, three days on: gone, its snoozes ending at midnight (Patrick)');
        assert(alertInFront(old, at(1), 'list') === null, 'a year on: gone');
        const yearly: ReminderItem = { ...old, kind: 'yearly' };
        assert(alertInFront(yearly, threeDaysOn, 'list') !== null, 'a Yearly, three days on: its Delay stays while the missed line does');
        assert(alertInFront(yearly, at(1), 'list') === null, 'and a year on it is gone too');
    });

    test('A snoozed Birthday reaches the phone under its own source', () => {
        const now = at(12, 14, 5);
        const snoozed = withWait(birthday(), at(12, 14, 20), 'snooze', now, 'alert');
        assertSame(snoozed.snoozedUntil, at(12, 14, 20), 'the snooze is saved');
        const wanted = armed(snoozed, now).find((one) => one.source === 'birthdayssnooze');
        assert(wanted !== undefined, 'the snooze is armed');
        assertSame(
            [wanted!.key, wanted!.trigger, wanted!.categoryIdentifier],
            ['birthdayssnooze:b1:base', { kind: 'date', at: at(12, 14, 20) }, 'birthdayactions'],
            'a quarter past two, with Done, OK and the snoozes',
        );
        assertSame(pageNameOfSource('birthdayssnooze'), 'Birthdays — snoozed', 'its name in Scheduled Reminders');
    });

    test('A Birthday snooze later the same day is saved and sounds', () => {
        const late = birthday({ hour: 23, minute: 30 });
        const snoozed = withWait(late, at(12, 23, 50), 'snooze', at(12, 23, 35), 'alert');
        assertSame(snoozed.snoozedUntil, at(12, 23, 50), 'ten to midnight is the same day');
        assert(armed(snoozed, at(12, 23, 40)).some((one) => one.source === 'birthdayssnooze'), 'it is armed');
    });

    test('A Birthday snooze over midnight is not saved, and the birthday is missed (Patrick)', () => {
        const late = birthday({ hour: 23, minute: 30 });
        const tapped = withWait(late, at(13, 0, 35), 'snooze', at(12, 23, 35), 'alert');
        assert(tapped === late, 'half past midnight is the next day: nothing is saved');
        assert(!armed(tapped, at(12, 23, 40)).some((one) => one.source === 'birthdayssnooze'), 'it never sounds');
        const missed = missablesDueOnDays([tapped], [new Date(2026, 11, 12)]);
        assertSame(missed.map((one) => one.missedDays.length), [1], 'the morning roll calls the 12th missed');
        const rolled = withMissedDays(tapped, missed[0].missedDays);
        assert(liveMissedDay(rolled, at(13, 9)) !== null, 'the 13th: the missed line stays, with Done');
        assert(alertInFront(rolled, at(13, 9), 'list') === null, 'but no Snooze: a snooze ends at midnight');
        assert(withWait(rolled, at(13, 9, 15), 'snooze', at(13, 9), 'list') === rolled, 'a snooze from the missed line saves nothing');
        assertSame(liveMissedDay(rolled, at(20, 9)), null, 'a week on: the line has gone');
    });

    test('No Coming up line before an early reminder has gone off', () => {
        assertSame(comingUp(birthday(), at(9)), null, 'the 9th: nothing has gone off');
        assertSame(comingUp(appointment(), at(10)), null, 'the 10th: nothing has gone off');
    });

    test('An early reminder gone off without OK shows Coming up with the day itself', () => {
        assertSame(comingUp(birthday(), at(10, 15)), at(12, 14), 'Birthday: coming up the 12th at two');
        assertSame(comingUp(appointment(), at(11, 15)), at(12, 14), 'Appointment: coming up the 12th at two');
    });

    test('OK on that early reminder clears the line', () => {
        const oked = okOnEarly(birthday(), at(10, 14));
        assertSame([oked.okedEarlyAt, oked.okedEarlyFor], [at(10, 14), at(12, 14)], 'the OK is recorded, with what it was about');
        assertSame(comingUp(oked, at(10, 15)), null, 'no line once OK is tapped');
        const okedAppointment = okOnEarly(appointment(), at(11, 14));
        assertSame(comingUp(okedAppointment, at(11, 15)), null, 'the same rule on an Appointment');
    });

    test('The next early reminder in line takes its place; its own OK clears it', () => {
        const oked = okOnEarly(birthday(), at(10, 14));
        assertSame(comingUp(oked, at(12, 12, 30)), at(12, 14), 'two hours before: the line is back');
        const okedAgain = okOnEarly(oked, at(12, 12));
        assertSame(comingUp(okedAgain, at(12, 12, 30)), null, 'its OK clears it');
    });

    test('OK on an older early reminder, tapped after the newer one\'s, does not bring the line back', () => {
        // Two hours and one hour before, both still on the phone.
        const item = appointment({ reminders: [{ id: 'r1', amount: 2, unit: 'hours' }, { id: 'r2', amount: 1, unit: 'hours' }] });
        const newer = okOnEarly(item, at(12, 13));
        assertSame(comingUp(newer, at(12, 13, 10)), null, 'OK on the newer one clears it');
        const both = okOnEarly(newer, at(12, 12));
        assertSame(comingUp(both, at(12, 13, 10)), null, 'and OK on the older one leaves it clear');
        const inOrder = okOnEarly(okOnEarly(item, at(12, 12)), at(12, 13));
        assertSame(both, inOrder, 'the two OKs come to the same in either order');
    });

    test('OK on an early reminder from before the time was changed does not count for the new time', () => {
        // At two, reminded an hour before. At five past one it is moved to four.
        const before = appointment({ reminders: [{ id: 'r1', amount: 1, unit: 'hours' }] });
        const moved: ReminderItem = { ...before, hour: 16, timeSetAt: at(12, 13, 5) };
        for (const [name, item] of [
            ['OK after the change', withEarlyOk(moved, at(12, 13), at(12, 14))],
            ['OK before the change', { ...okOnEarly(before, at(12, 13)), hour: 16, timeSetAt: at(12, 13, 5) }],
        ] as const) {
            assertSame(comingUp(item, at(12, 14)), null, `${name}: the new one has not gone off yet`);
            assertSame(comingUp(item, at(12, 15, 5)), at(12, 16), `${name}: the new one went off with no OK`);
            assertSame(comingUp(okOnEarly(item, at(12, 15)), at(12, 15, 5)), null, `${name}: its own OK clears it`);
        }
    });

    test('OK on an early reminder taken off does not count for the one put on in its place', () => {
        // At two, reminded two hours before. After its OK that one is taken off,
        // and one hour before is put on at half past twelve.
        const before = appointment({ reminders: [{ id: 'r1', amount: 2, unit: 'hours' }] });
        const swapped = (item: ReminderItem): ReminderItem =>
            ({ ...item, reminders: [{ id: 'r2', amount: 1, unit: 'hours', setAt: at(12, 12, 30) }] });
        for (const [name, item] of [
            ['OK before the swap', swapped(okOnEarly(before, at(12, 12)))],
            ['OK after the swap', withEarlyOk(swapped(before), at(12, 12), at(12, 14))],
        ] as const) {
            assertSame(comingUp(item, at(12, 12, 45)), null, `${name}: the new one has not gone off yet`);
            assertSame(comingUp(item, at(12, 13, 5)), at(12, 14), `${name}: the new one went off with no OK`);
            assertSame(comingUp(okOnEarly(item, at(12, 13)), at(12, 13, 5)), null, `${name}: its own OK clears it`);
        }
    });

    test('An early reminder put on after its moment shows Coming up, though it never sounded', () => {
        // One hour before two, put on at half past one: it never sounds, and the line is its only warning.
        const oneHour = { id: 'r2', amount: 1, unit: 'hours' as const, setAt: at(12, 13, 30) };
        assertSame(comingUp(appointment({ reminders: [oneHour] }), at(12, 13, 40)), at(12, 14), 'alone: the line');
        const both = okOnEarly(appointment({ reminders: [{ id: 'r1', amount: 2, unit: 'hours' }] }), at(12, 12));
        assertSame(comingUp({ ...both, reminders: [...both.reminders!, oneHour] }, at(12, 13, 40)), at(12, 14), 'beside one with its OK: the other\'s OK does not answer it');
        const unanswered = appointment({ reminders: [{ id: 'r1', amount: 2, unit: 'hours' }, oneHour] });
        assertSame(comingUp(unanswered, at(12, 13, 40)), at(12, 14), 'beside one with no OK: the line');
        assertSame(comingUp(appointment({ reminders: [oneHour] }), at(12, 14, 1)), null, 'it ends when the appointment itself arrives');
    });

    test('One put on late at the same moment as one that sounded is not answered by the other\'s OK, in either order', () => {
        // Noon on the 12th. A day before sounds at noon on the 11th and has its OK;
        // midday the day before, the same moment, is put on at half past twelve.
        const dayBefore = { id: 'r1', amount: 1, unit: 'days' as const };
        const middayLate = { id: 'r2', kind: 'clock' as const, amount: 1, unit: 'days' as const, daysBefore: 1, timeOfDay: 'midday' as const, setAt: at(11, 12, 30) };
        const oked = okOnEarly(appointment({ hour: 12, reminders: [dayBefore] }), at(11, 12));
        for (const [name, reminders] of [
            ['the late one second', [dayBefore, middayLate]],
            ['the late one first', [middayLate, dayBefore]],
        ] as const) {
            assertSame(comingUp({ ...oked, reminders: [...reminders] }, at(11, 13)), at(12, 12), `${name}: the line`);
        }
    });

    test('OK counts when two early reminders come at the same moment', () => {
        // A day before noon and midday the day before are both noon on the 11th.
        const item = appointment({ hour: 12, reminders: [
            { id: 'r1', amount: 1, unit: 'days' },
            { id: 'r2', kind: 'clock', amount: 1, unit: 'days', daysBefore: 1, timeOfDay: 'midday' },
        ] });
        assertSame(comingUp(item, at(11, 13)), at(12, 12), 'no OK: the line');
        assertSame(comingUp(okOnEarly(item, at(11, 12)), at(11, 13)), null, 'OK clears it');
    });

    test('A Settings time changed to one already gone by shows Coming up, though nothing sounded', () => {
        // The evening before the 12th, with the evening at eight. At seven it is changed to six.
        const item = appointment({ reminders: [{ id: 'r1', kind: 'clock', amount: 1, unit: 'days', daysBefore: 1, timeOfDay: 'evening' }] });
        const eight = eveningChanged(DEFAULT_CLOCK_TIMES, 20, at(1));
        const six = eveningChanged(eight, 18, at(11, 19));
        assertSame(comingUp(item, at(11, 19, 5), six), at(12, 14), 'six had gone by, so nothing sounded: the line is the only warning');
        assertSame(comingUp(item, at(11, 20, 5), six), at(12, 14), 'it stays, since eight is no longer the evening');
        const nine = eveningChanged(six, 21, at(11, 19, 10));
        assertSame(comingUp(item, at(11, 20, 5), nine), null, 'changed again to nine: not yet, since nine will sound');
        assertSame(comingUp(item, at(11, 21, 5), nine), at(12, 14), 'nine sounds with no OK: the line');
        assertSame(comingUp(okOnEarly(item, at(11, 21), nine), at(11, 21, 5), nine), null, 'its own OK clears it');
    });

    test('An early reminder that has sounded does not show again for a Settings time it never sounded at', () => {
        // It sounds at five, the evening as Settings has it. At seven the evening is changed to six.
        const item = appointment({ reminders: [{ id: 'r1', kind: 'clock', amount: 1, unit: 'days', daysBefore: 1, timeOfDay: 'evening' }] });
        const six = eveningChanged(DEFAULT_CLOCK_TIMES, 18, at(11, 19));
        assertSame(comingUp(okOnEarly(item, at(11, 17)), at(11, 19, 5), six), null, 'with its OK at five: no line');
        assertSame(comingUp(item, at(11, 19, 5), six), at(12, 14), 'with no OK: the line, for five');
    });

    test('An early reminder that sounded before its Settings time was changed still counts', () => {
        const item = appointment({ reminders: [{ id: 'r1', kind: 'clock', amount: 1, unit: 'days', daysBefore: 1, timeOfDay: 'evening' }] });
        // It sounds at five. The evening is changed the next morning, and changed again.
        const changed = eveningChanged(eveningChanged(DEFAULT_CLOCK_TIMES, 18, at(12, 9)), 19, at(12, 9, 1));
        assertSame(comingUp(item, at(12, 10), changed), at(12, 14), 'with no OK: the line stays');
        const oked = okOnEarly(item, at(11, 17));
        assertSame(comingUp(oked, at(12, 10), changed), null, 'with its OK: no line');
        // Changed at half past five the same evening, it sounds a second time, at six.
        const again = eveningChanged(DEFAULT_CLOCK_TIMES, 18, at(11, 17, 30));
        assertSame(comingUp(oked, at(11, 17, 35), again), null, 'before the second: its OK still counts');
        assertSame(comingUp(oked, at(11, 18, 5), again), at(12, 14), 'after the second: that one has no OK');
        assertSame(comingUp(okOnEarly(oked, at(11, 18), again), at(11, 18, 5), again), null, 'its own OK clears it');
    });

    test('OK on this year\'s Birthday reminder does not count for next year\'s', () => {
        const nextYear = (day: number, hour: number) => new Date(2027, 11, day, hour).getTime();
        const oked = okOnEarly(birthday({ reminders: [{ id: 'r1', amount: 2, unit: 'days' }] }), at(10, 14));
        const done = doneTapped(oked, at(12, 14), at(12, 14, 5), 'alert')!.item;
        for (const [name, item] of [['done', done], ['left undone', oked]] as const) {
            assertSame(comingUp(item, nextYear(10, 15)), nextYear(12, 14), `${name}: next year\'s went off with no OK`);
            assertSame(comingUp(okOnEarly(item, nextYear(10, 14)), nextYear(10, 15)), null, `${name}: its own OK clears it`);
        }
    });

    test('The line ends when the day itself arrives', () => {
        assertSame(comingUp(birthday(), at(12, 14)), null, 'Birthday at two: its own alert takes over');
        assertSame(comingUp(appointment(), at(12, 14, 1)), null, 'Appointment just after two');
    });

    test('An early reminder that would have gone off before the save never spoke', () => {
        const savedLate = birthday({ timeSetAt: at(11) });
        assertSame(comingUp(savedLate, at(11, 9)), null, 'saved on the 11th: the 10th never spoke');
    });

    test('Done ahead takes the line away', () => {
        const done = appointment({ completed: true, doneAt: at(11, 16) });
        assertSame(comingUp(done, at(11, 17)), null, 'a done Appointment has no line');
    });

    test('Any other alert is not marked early, so its OK is not written down', () => {
        const item = birthday();
        assert(!alertAt(item, at(12, 14)).earlyReminderBit, 'OK at the birthday itself');
        const monthly: ReminderItem = { id: 'm1', kind: 'monthly', label: 'Filter', year: 2026, month: 11, day: 12, hour: 8, minute: 0 };
        assert(!alertAt(monthly, at(12, 8)).earlyReminderBit, 'a kind with no early reminders');
        assertSame(comingUp(monthly, at(12, 7)), null, 'and it never shows Coming up');
    });

    test('The words of the Coming up line (6b)', () => {
        assertSame(comingUpWordsOf(at(12, 14), true, at(10, 15)), 'Coming up Sat Dec 12, 2:00 PM', 'with a time');
        assertSame(comingUpWordsOf(at(12, 8), false, at(10, 15)), 'Coming up Sat Dec 12', 'with no time');
        assertSame(comingUpWordsOf(at(12, 0, 5), true, at(10, 15)), 'Coming up Sat Dec 12, 12:05 AM', 'just after midnight');
        assertSame(comingUpWordsOf(at(12, 12), true, at(10, 15)), 'Coming up Sat Dec 12, 12:00 PM', 'noon');
        const january = new Date(2027, 0, 2, 9).getTime();
        assertSame(comingUpWordsOf(january, true, at(30, 15)), 'Coming up Sat Jan 2, 2027, 9:00 AM', 'next year names its year');
    });

    test('The line names the day itself, from the engine (6b)', () => {
        const due = comingUpOf(birthday(), at(10, 15), DEFAULT_CLOCK_TIMES);
        assert(due !== null, 'the early reminder went off without an OK');
        assertSame(comingUpWordsOf(due as number, true, at(10, 15)), 'Coming up Sat Dec 12, 2:00 PM', 'the birthday itself');
    });
}
