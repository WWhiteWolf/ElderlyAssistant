// Tests for piece 6: Birthday Snooze and the OK-only early reminder, and the
// "Coming up" line (Patrick, #149-new, #159-new; settled 167-new).
//
// A Birthday alert at the moment itself has Done, OK and the delays; an
// early reminder has OK alone. The row's Snooze waits for the alert at
// the moment itself. An early reminder on Appointments and Birthdays
// that has gone off without an OK shows "Coming up" until OK is tapped, the
// next one in line goes off, or the day itself arrives.

import { DEFAULT_CLOCK_TIMES } from '../clocktimes.ts';
import { missablesDueOnDays } from '../miss-candidates.ts';
import { pageNameOfSource } from '../queueview.ts';
import { remindersFor } from '../remindersfor.ts';
import { comingUpWordsOf } from '../missed-lines.ts';
import { alertInFront, comingUpOf, liveMissedDay, withEarlyOk, withMissedDays } from '../shown-on-date.ts';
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

function armed(item: ReminderItem, now: number) {
    return remindersFor([item], now, DEFAULT_CLOCK_TIMES);
}

/**
 * The early-reminder mark on the alert armed for this moment, as the banner
 * hands it back when OK is tapped.
 */
function earlyMarkOf(item: ReminderItem, firedAt: number): boolean {
    const alert = armed(item, firedAt - 1).find((one) => one.trigger.at === firedAt);
    assert(alert !== undefined, 'an alert is armed for that moment');
    return alert!.earlyReminderBit === true;
}

/** The item after OK on the early reminder that went off at `firedAt`. */
function okOnEarly(item: ReminderItem, firedAt: number): ReminderItem {
    assert(earlyMarkOf(item, firedAt), 'the alert is marked early');
    return withEarlyOk(item, firedAt);
}

function comingUp(item: ReminderItem, now: number): number | null {
    return comingUpOf(item, now, DEFAULT_CLOCK_TIMES);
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
        assertSame(oked.okedEarlyAt, at(10, 14), 'the OK is recorded');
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
            ['OK after the change', withEarlyOk(moved, at(12, 13))],
            ['OK before the change', { ...okOnEarly(before, at(12, 13)), hour: 16, timeSetAt: at(12, 13, 5) }],
        ] as const) {
            assertSame(comingUp(item, at(12, 14)), null, `${name}: the new one has not gone off yet`);
            assertSame(comingUp(item, at(12, 15, 5)), at(12, 16), `${name}: the new one went off with no OK`);
            assertSame(comingUp(okOnEarly(item, at(12, 15)), at(12, 15, 5)), null, `${name}: its own OK clears it`);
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
        assert(!earlyMarkOf(item, at(12, 14)), 'OK at the birthday itself');
        const monthly: ReminderItem = { id: 'm1', kind: 'monthly', label: 'Filter', year: 2026, month: 11, day: 12, hour: 8, minute: 0 };
        assert(!earlyMarkOf(monthly, at(12, 8)), 'a kind with no early reminders');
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
