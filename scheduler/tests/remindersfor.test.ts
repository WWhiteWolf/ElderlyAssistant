// Tests for the join that turns shaped items into wanted reminders.
//
// Fixtures from the one saved reminder list go through the live translator and
// then the join. They ask what the phone would be told to hold.

import { alertButtonsOf, remindersFor } from '../remindersfor.ts';
import { controlWordOn } from '../tree.ts';
import { translateReminderItem } from '../translators/translate.ts';
import type { PushBackWordCode } from '../inputshape.ts';
import type { LeadReminder, ReminderItem } from '../../modules/reminder-types.ts';
import { CLOCK, withWait } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

/** This item waited to one exact moment, from the alert. */
function waitedTo(item: ReminderItem, destination: number, wordCode: PushBackWordCode, now: number): ReminderItem {
    return withWait(item, destination, wordCode, now, 'alert');
}

const NOW = new Date(2026, 7, 25, 6, 0, 0, 0).getTime();
/** The Daily's time today, the one a Done tapped at NOW marks. */
const TODAY_AT_EIGHT = new Date(2026, 7, 25, 8, 0, 0, 0).getTime();
const MINUTE = 60 * 1000;

function reminderItem(
    changes: Partial<ReminderItem> & Pick<ReminderItem, 'kind'>,
): ReminderItem {
    return {
        id: 'a1',
        label: 'Breakfast',
        ...changes,
    };
}

function daily(changes: Partial<ReminderItem> = {}): ReminderItem {
    return reminderItem({
        kind: 'daily',
        id: 'a1',
        label: 'Breakfast',
        hour: 8,
        minute: 0,
        completed: false,
        ...changes,
    });
}

function wantedOf(saved: ReminderItem | ReminderItem[], now: number = NOW) {
    const list = Array.isArray(saved) ? saved : [saved];
    return remindersFor(list, now, CLOCK);
}

function dailyOccurrences(saved: ReminderItem, now: number = NOW) {
    return wantedOf(saved, now)
        .filter((r) => r.source === 'daily')
        .sort((a, b) => (a.trigger as { at: number }).at - (b.trigger as { at: number }).at);
}

function readable(at: number): string {
    const when = new Date(at);
    return `${when.getFullYear()}-${when.getMonth() + 1}-${when.getDate()} ${when.getHours()}:${String(when.getMinutes()).padStart(2, '0')}`;
}

export function runRemindersForTests(): void {
    test('A Daily item with a time is armed for one occurrence', () => {
        const armed = dailyOccurrences(daily({ hour: 8, minute: 30 }));
        assertSame(armed.length, 1, 'depth is one; opening the app arms the next');
        assertSame(
            readable((armed[0].trigger as { at: number }).at),
            '2026-8-25 8:30',
            'today, at the item\'s own time',
        );
    });

    test('Every occurrence is a single moment, never a repeat', () => {
        assert(
            dailyOccurrences(daily()).every((r) => r.trigger.kind === 'date'),
            'a repeating alarm cannot be told to skip a day',
        );
    });

    test('An item with no time set gets no reminder at all', () => {
        assert(wantedOf(daily({ hour: undefined, minute: undefined })).length === 0, 'expected none');
    });

    test('A time already gone by today starts at tomorrow', () => {
        const nineAm = new Date(2026, 7, 25, 9, 0, 0, 0).getTime();
        const armed = dailyOccurrences(daily({ hour: 8, minute: 0 }), nineAm);
        assertSame(
            armed.map((r) => readable((r.trigger as { at: number }).at)),
            ['2026-8-26 8:00'],
            'a moment already past cannot be armed',
        );
    });

    test('A Bucket List item gives no reminder, whatever is saved on it', () => {
        const paris = reminderItem({
            kind: 'bucketlist', label: 'Paris', year: 2026, month: 7, day: 26, hour: 9, minute: 0, completed: false,
        });
        assertSame(wantedOf(paris), [], 'Bucket List has no day, so nothing is armed');
    });

    test('A one-off early reminder says so; the alert at its own time does not', () => {
        const dentist = reminderItem({
            kind: 'appointments', label: 'Dentist', year: 2026, month: 7, day: 25, hour: 10, minute: 0,
            reminders: [{ id: 'r1', amount: 30, unit: 'minutes' }],
        });
        const early = wantedOf(dentist);
        assertSame(
            early.map((one) => [one.key, one.earlyReminderBit, one.categoryIdentifier]),
            [['appointments:a1:r1', true, 'okonly']],
            'half past nine: the chip, named by its own id, with OK alone',
        );
        const own = wantedOf(dentist, new Date(2026, 7, 25, 9, 45, 0, 0).getTime());
        assertSame(
            own.map((one) => [one.key, one.earlyReminderBit, one.categoryIdentifier]),
            [['appointments:a1:base', undefined, 'okonly']],
            'ten o\'clock: the moment itself, named base, with OK alone (Patrick)',
        );
    });

    test('A repeating early reminder says so, through the same road', () => {
        const pat = reminderItem({
            kind: 'birthdays', id: 'b1', label: 'Pat', year: 2026, month: 7, day: 27, hour: 9, minute: 0,
            reminders: [{ id: 'r1', amount: 1, unit: 'days' }],
        });
        assertSame(
            wantedOf(pat).map((one) => [one.key, one.earlyReminderBit, one.categoryIdentifier]),
            [['birthdays:b1:20260826', true, 'okonly']],
            'the day before: named by its day, with OK alone',
        );
    });

    test('An early reminder has OK alone, even on a day moved for a missing day', () => {
        // A kind with its own set and a missing-day set, as Monthly has, so the
        // order is what decides.
        const sets = { bannerButtonsCode: 'cadenceactions', shiftedBannerButtonsCode: 'shifteddayactions' } as const;
        assertSame(
            [
                alertButtonsOf(sets, true, true),
                alertButtonsOf(sets, true, false),
                alertButtonsOf(sets, false, true),
                alertButtonsOf(sets, false, false),
                alertButtonsOf({ bannerButtonsCode: 'birthdayactions' }, false, true),
            ],
            ['okonly', 'okonly', 'shifteddayactions', 'cadenceactions', 'birthdayactions'],
            'early first; then a moved day, where the kind names a set for it; then the kind\'s own',
        );
    });

    // A 29 February birthday in a year without one sounds on the 28th, and
    // its early reminder counts back from the 28th (Patrick).
    function leapDay(): ReminderItem {
        return reminderItem({
            kind: 'birthdays', id: 'b2', label: 'Lee', year: 2027, month: 1, day: 29, hour: 9, minute: 0,
            reminders: [{ id: 'r1', amount: 1, unit: 'days' }],
        });
    }

    test('A 29 February birthday\'s early reminder in a year without one has OK alone', () => {
        assertSame(
            wantedOf(leapDay(), new Date(2027, 1, 20, 9, 0, 0, 0).getTime())
                .map((one) => [readable((one.trigger as { at: number }).at), one.earlyReminderBit, one.shiftedForMissingDayBit, one.categoryIdentifier]),
            [['2027-2-27 9:00', true, true, 'okonly']],
            'the day before the 28th: still the moved birthday, and still OK alone',
        );
    });

    test('A 29 February birthday on the 28th has the same buttons as any year', () => {
        assertSame(
            wantedOf(leapDay(), new Date(2027, 1, 27, 12, 0, 0, 0).getTime())
                .map((one) => [readable((one.trigger as { at: number }).at), one.earlyReminderBit, one.shiftedForMissingDayBit, one.categoryIdentifier]),
            [['2027-2-28 9:00', undefined, true, 'birthdayactions']],
            'Done, OK and the snoozes, not Then and Next Day',
        );
    });

    test('An empty list gives nothing', () => {
        assert(wantedOf([]).length === 0, 'expected no reminders');
    });

    test('An item ticked off gets no reminder for today', () => {
        const armed = dailyOccurrences(daily({ completed: true, doneAt: NOW, doneFor: TODAY_AT_EIGHT }));
        assert(
            armed.every((r) => readable((r.trigger as { at: number }).at) !== '2026-8-25 8:00'),
            'an item already done must not call out again today',
        );
    });

    test('An item ticked off arms tomorrow, and only tomorrow', () => {
        const armed = dailyOccurrences(daily({ completed: true, doneAt: NOW, doneFor: TODAY_AT_EIGHT }));
        assertSame(
            armed.map((r) => readable((r.trigger as { at: number }).at)),
            ['2026-8-26 8:00'],
            'Done covers today; tomorrow still owes a notice',
        );
    });

    test('A tick left from yesterday does not quiet today', () => {
        // Nothing wipes the ticks (#156-new): the time Done marked says which day it covers.
        const yesterday = new Date(2026, 7, 24, 9, 0, 0, 0).getTime();
        const yesterdayAtEight = new Date(2026, 7, 24, 8, 0, 0, 0).getTime();
        const armed = dailyOccurrences(daily({ completed: true, doneAt: yesterday, doneFor: yesterdayAtEight }));
        assertSame(
            readable((armed[0].trigger as { at: number }).at),
            '2026-8-25 8:00',
            'today still owes its notice',
        );
    });

    test('A saved Daily skip stamp arms tomorrow, not today', () => {
        const todayDue = new Date(2026, 7, 25, 8, 0, 0, 0).getTime();
        const now = new Date(2026, 7, 25, 8, 1, 0, 0).getTime();
        const armed = dailyOccurrences(daily({
            hour: 8,
            minute: 0,
            skippedCycleStamp: todayDue,
            skippedAt: now,
        }), now);
        assertSame(
            armed.map((r) => readable((r.trigger as { at: number }).at)),
            ['2026-8-26 8:00'],
            'Skip drops this cycle and arms the next',
        );
    });

    test('An occurrence is named for the day it falls on', () => {
        assertSame(
            dailyOccurrences(daily({ hour: 8, minute: 0 })).map((r) => r.key),
            ['daily:a1:20260825'],
            'the name stays the same from one run to the next',
        );
    });

    test('The Daily banner keeps the existing words and source', () => {
        const armed = dailyOccurrences(daily({ label: 'Breakfast' }));
        assertSame(
            {
                title: armed[0].title,
                body: armed[0].body,
                categoryIdentifier: armed[0].categoryIdentifier,
                source: armed[0].source,
            },
            {
                title: 'Daily Routine',
                body: 'Time for Breakfast!',
                categoryIdentifier: 'routineactions',
                source: 'daily',
            },
            'the one-list path must preserve the live banner',
        );
    });

    test('A snoozed item gets a reminder at the moment it was snoozed to', () => {
        const at = NOW + 30 * MINUTE;
        const snooze = wantedOf(daily({ snoozedUntil: at })).find((r) => r.source === 'dailysnooze');
        assert(snooze != null, 'expected a snooze reminder');
        assertSame(snooze!.trigger, { kind: 'date', at }, 'the snooze must fire at its own moment');
    });

    test('A snooze leaves the base occurrence standing', () => {
        const withSnooze = dailyOccurrences(daily({ snoozedUntil: NOW + 15 * MINUTE }));
        const without = dailyOccurrences(daily());
        assertSame(
            withSnooze.map((r) => r.key),
            without.map((r) => r.key),
            'a snooze adds a reminder; it does not take the base away',
        );
    });

    test('A snooze whose moment has gone is wanted no more', () => {
        const wanted = wantedOf(daily({ snoozedUntil: NOW - MINUTE }));
        assert(
            wanted.every((r) => r.source !== 'dailysnooze'),
            'a snooze already past cannot be acted on and must not be armed',
        );
    });

    test('A snoozed item with no time of day still gets its snooze', () => {
        const at = NOW + 20 * MINUTE;
        const wanted = wantedOf(daily({
            hour: undefined,
            minute: undefined,
            snoozedUntil: at,
        }));
        assertSame(wanted.length, 1, 'expected the snooze and nothing else');
        assertSame(wanted[0].source, 'dailysnooze', 'expected the snooze');
        assertSame(wanted[0].key, 'dailysnooze:a1:base', 'one name, so snoozing twice moves it');
    });

    test('The snooze banner says what the item says', () => {
        const snooze = wantedOf(daily({ label: 'Pills', snoozedUntil: NOW + MINUTE }))
            .find((r) => r.source === 'dailysnooze')!;
        assertSame(
            {
                key: snooze.key,
                title: snooze.title,
                body: snooze.body,
                categoryIdentifier: snooze.categoryIdentifier,
            },
            {
                key: 'dailysnooze:a1:base',
                title: 'Daily Routine',
                body: 'Time for Pills!',
                categoryIdentifier: 'routineactions',
            },
            'a snoozed reminder must read exactly like the one it stands in for',
        );
    });

    // ---- Weekly, and the tick can skip this week ----

    function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
        return reminderItem({
            kind: 'weekly',
            id: 'c1',
            label: 'Take the bins out',
            day: 2,
            hour: 18,
            minute: 0,
            completed: false,
            ...changes,
        });
    }

    function weekWanted(saved: ReminderItem, now: number = NOW) {
        return wantedOf(saved, now);
    }

    test('A Weekly item is armed as one moment on its next day', () => {
        // NOW is Tuesday the 25th, at six in the morning. The item is Tuesday
        // at six in the evening, which has not come yet.
        const base = weekWanted(weekly()).find((r) => r.source === 'weekly')!;
        assertSame(base.trigger.kind, 'date', 'a repeating alarm cannot skip a ticked week');
        assertSame(
            readable((base.trigger as { at: number }).at),
            '2026-8-25 18:00',
            'today, at the item\'s own time',
        );
        assertSame(base.key, 'weekly:c1:20260825', 'named for the day it falls on');
    });

    test('A Weekly item whose day has gone by comes back next week', () => {
        const ninePm = new Date(2026, 7, 25, 21, 0, 0, 0).getTime();
        const base = weekWanted(weekly({ day: 2, hour: 18, minute: 0 }), ninePm)
            .find((r) => r.source === 'weekly')!;
        assertSame(
            readable((base.trigger as { at: number }).at),
            '2026-9-1 18:00',
            'the next Tuesday, not tomorrow',
        );
    });

    test('A completed Weekly item is not armed for this week', () => {
        // Tuesday morning, before Tuesday evening. This evening is the one
        // marked. The phone holds the Tuesday after.
        const wanted = weekWanted(weekly({
            completed: true, doneAt: NOW, doneFor: new Date(2026, 7, 25, 18, 0, 0, 0).getTime(),
        }));
        const base = wanted.filter((r) => r.source === 'weekly');
        assertSame(base.length, 1, 'the following fire is put on the phone');
        assertSame(
            readable((base[0].trigger as { at: number }).at),
            '2026-9-1 18:00',
            'this Tuesday evening stays marked, so the next Tuesday is the one armed',
        );
    });

    test('A completed Weekly item later in the week is not armed for that day either', () => {
        // Thursday is 4. The tick is Tuesday morning, before Thursday speaks.
        const wanted = weekWanted(weekly({
            day: 4, completed: true, doneAt: NOW, doneFor: new Date(2026, 7, 27, 18, 0, 0, 0).getTime(),
        }));
        const base = wanted.filter((r) => r.source === 'weekly');
        assertSame(base.length, 1, 'the following Thursday is put on the phone');
        assertSame(
            readable((base[0].trigger as { at: number }).at),
            '2026-9-3 18:00',
            'this Thursday is the one marked, not merely today',
        );
    });

    test('A Weekly banner keeps the existing words and source', () => {
        const base = weekWanted(weekly()).find((r) => r.source === 'weekly')!;
        assertSame(
            [base.title, base.body, base.categoryIdentifier],
            ['Weekly Chore', 'Time for Take the bins out!', 'weeklyactions'],
            'the one-list path must preserve the live banner',
        );
    });

    test('A postponed Weekly item keeps its home moment and adds the postpone', () => {
        const at = NOW + 60 * MINUTE;
        const wanted = weekWanted(weekly({ snoozedUntil: at }));
        assert(wanted.some((r) => r.source === 'weekly'), 'a postpone must not take the home reminder away');
        const moved = wanted.find((r) => r.source === 'weeklysnooze')!;
        assertSame(moved.key, 'weeklysnooze:c1:base', 'one name, so postponing twice moves it');
        assertSame(moved.trigger, { kind: 'date', at }, 'the postpone fires at its own moment');
    });

    // Tuesday the 25th at seven in the evening. The alert came at six.
    const AFTER_ALERT = new Date(2026, 7, 25, 19, 0, 0, 0).getTime();

    test('A Weekly wait onto the next day fires there, then on the usual day', () => {
        const at = new Date(2026, 7, 26, 19, 0, 0, 0).getTime();
        const wanted = weekWanted(waitedTo(weekly(), at, 'delay', AFTER_ALERT), AFTER_ALERT);
        const usual = wanted.filter((reminder) => reminder.source === 'weekly');
        assertSame(
            usual.map((one) => readable((one.trigger as { at: number }).at)),
            ['2026-9-1 18:00'],
            'the usual Tuesday stands for the next time around',
        );
        const moved = wanted.find((reminder) => reminder.source === 'weeklysnooze')!;
        assertSame(moved.trigger, { kind: 'date', at }, 'the postpone fires on the day it was moved to');
    });

    test('A wait that lands on the next usual day never sounds; that day sounds as usual', () => {
        const at = new Date(2026, 8, 1, 19, 0, 0, 0).getTime();
        const wanted = weekWanted(waitedTo(weekly(), at, 'delay', AFTER_ALERT), AFTER_ALERT);
        // The new one wins (Patrick, #155-new; piece 5c): the snooze gives way
        // at the start of next Tuesday, and next Tuesday speaks at six.
        assertSame(
            wanted.filter((reminder) => reminder.source === 'weekly')
                .map((one) => readable((one.trigger as { at: number }).at)),
            ['2026-9-1 18:00'],
            'next Tuesday sounds at its usual time',
        );
        assert(!wanted.some((reminder) => reminder.source === 'weeklysnooze'), 'the snooze is never put on the phone');
    });

    // ---- Monthly, Quarterly and Yearly dated cadences ----

    type DatedKind = 'monthly' | 'quarterly' | 'yearly';

    function dated(kind: DatedKind, changes: Partial<ReminderItem> = {}): ReminderItem {
        return reminderItem({
            kind,
            id: 'd1',
            label: 'Renew the passport',
            year: 2026,
            month: 7,
            day: 14,
            hour: 10,
            minute: 45,
            ...changes,
        });
    }

    function datedWanted(
        kind: DatedKind,
        changes: Partial<ReminderItem> = {},
        now: number = NOW,
    ) {
        return wantedOf(dated(kind, changes), now);
    }

    test('A Monthly item arms the next monthly occurrence', () => {
        const base = datedWanted('monthly').find((r) => r.source === 'monthly')!;
        assertSame(base.key, 'monthly:d1:20260914', 'the current source and dated key stay in use');
        assertSame(
            [base.trigger, base.title, base.body, base.categoryIdentifier],
            [
                { kind: 'date', at: new Date(2026, 8, 14, 10, 45, 0, 0).getTime() },
                'Monthly',
                'Time for Renew the passport!',
                'cadenceactions',
            ],
            'the one-list path reaches the next month with its live banner',
        );
    });

    test('A Quarterly item more than two months away is not armed yet', () => {
        const wanted = datedWanted('quarterly').filter((r) => r.source === 'quarterly');
        assertSame(wanted.length, 0, 'November is more than sixty days from 25 August');
    });

    test('A Quarterly item arms when the next date is inside two months', () => {
        const near = new Date(2026, 8, 20, 9, 0, 0, 0).getTime();
        const base = datedWanted('quarterly', {}, near).find((r) => r.source === 'quarterly')!;
        assertSame(
            [base.key, base.trigger, base.title],
            [
                'quarterly:d1:20261114',
                { kind: 'date', at: new Date(2026, 10, 14, 10, 45, 0, 0).getTime() },
                'Quarterly',
            ],
            'from 20 September the 14 November fire is inside two months',
        );
    });

    test('A Quarterly 90-day item more than two months away is not armed yet', () => {
        const wanted = datedWanted('quarterly', { intervalDays: 90 }).filter((r) => r.source === 'quarterly');
        assertSame(wanted.length, 0, '12 November is more than sixty days from 25 August');
    });

    test('A Quarterly item keeps the saved month when that is not this month', () => {
        const fromMarch = new Date(2026, 2, 20, 9, 0, 0, 0).getTime();
        const base = datedWanted(
            'quarterly',
            { year: 2026, month: 0, day: 15 },
            fromMarch,
        ).find((r) => r.source === 'quarterly')!;
        assertSame(
            [base.key, base.trigger],
            [
                'quarterly:d1:20260415',
                { kind: 'date', at: new Date(2026, 3, 15, 10, 45, 0, 0).getTime() },
            ],
            'from 20 March a January quarterly arms April, not February or May',
        );
    });

    test('A Yearly item more than two months away is not armed yet', () => {
        const wanted = datedWanted('yearly').filter((r) => r.source === 'yearly');
        assertSame(wanted.length, 0, 'next August is more than sixty days from this August');
    });

    test('A Yearly item arms when the next date is inside two months', () => {
        const near = new Date(2027, 5, 20, 9, 0, 0, 0).getTime();
        const base = datedWanted('yearly', {}, near).find((r) => r.source === 'yearly')!;
        assertSame(
            [base.key, base.trigger, base.title],
            [
                'yearly:d1:20270814',
                { kind: 'date', at: new Date(2027, 7, 14, 10, 45, 0, 0).getTime() },
                'Yearly',
            ],
            'from 20 June the 14 August fire is inside two months',
        );
    });

    test('A Birthday more than two months away is not armed yet', () => {
        const wanted = wantedOf(reminderItem({
            kind: 'birthdays',
            id: 'b1',
            label: 'Clara',
            year: 2026,
            month: 10,
            day: 2,
            hour: 10,
            minute: 0,
        }));
        assertSame(wanted.length, 0, '2 November is more than sixty days from 25 August');
    });

    test('A Birthday arms when the next date is inside two months', () => {
        const near = new Date(2026, 8, 10, 9, 0, 0, 0).getTime();
        const wanted = wantedOf(reminderItem({
            kind: 'birthdays',
            id: 'b1',
            label: 'Clara',
            year: 2026,
            month: 10,
            day: 2,
            hour: 10,
            minute: 0,
        }), near);
        assertSame(wanted.length, 1, 'from 10 September the 2 November birthday is inside two months');
        assertSame(wanted[0].source, 'birthdays', 'the birthday source stays in use');
    });

    test('A Birthday ticked Done before its time does not still fire today', () => {
        const now = new Date(2026, 5, 10, 12, 0, 0, 0).getTime();
        const wanted = wantedOf(reminderItem({
            kind: 'birthdays',
            id: 'b1',
            label: 'Clara',
            year: 2027,
            month: 5,
            day: 10,
            hour: 14,
            minute: 0,
            completed: true,
        }), now);
        assertSame(wanted.length, 0, 'the date has moved a year, so today must not be armed again');
    });

    test('A Birthday Month-before is armed when the date is inside two months', () => {
        const wanted = wantedOf(reminderItem({
            kind: 'birthdays',
            id: 'b1',
            label: 'Clara',
            year: 2026,
            month: 9,
            day: 14,
            hour: 10,
            minute: 0,
            reminders: [{
                id: 'month',
                amount: 30,
                unit: 'days',
                kind: 'clock',
                daysBefore: 30,
                timeOfDay: 'evening',
            }],
        }));
        assertSame(wanted.length, 1, '14 October is fifty days from 25 August, inside two months');
        assertSame(
            wanted[0].trigger,
            { kind: 'date', at: new Date(2026, 8, 14, 19, 30, 0, 0).getTime() },
            'the Month chip is the soonest lead, thirty days before the birthday',
        );
    });

    test('A delayed dated item keeps its cadence and adds the delay', () => {
        const at = NOW + 60 * MINUTE;
        const wanted = datedWanted('monthly', { snoozedUntil: at });
        assert(wanted.some((r) => r.source === 'monthly'), 'the cadence remains armed');
        const delay = wanted.find((r) => r.source === 'monthlydelay')!;
        assertSame(delay.key, 'monthlydelay:d1:base', 'one name, so delaying twice moves it');
        assertSame(delay.trigger, { kind: 'date', at }, 'the delay fires at its own moment');
    });

    test('A delay on a far Yearly item still stands', () => {
        const at = NOW + 60 * MINUTE;
        const wanted = datedWanted('yearly', { snoozedUntil: at });
        assertSame(
            wanted.filter((r) => r.source === 'yearly').length,
            0,
            'the far yearly date does not take a slot',
        );
        const delay = wanted.find((r) => r.source === 'yearlydelay')!;
        assertSame(delay.trigger, { kind: 'date', at }, 'the promised delay still fires');
    });

    // ---- Appointments, with several leads on one due moment ----

    const APPOINTMENT_NOW = new Date(2026, 5, 1, 9, 0, 0, 0).getTime();

    function appointmentReminder(changes: Partial<LeadReminder> = {}): LeadReminder {
        return { id: 'r1', amount: 30, unit: 'minutes', kind: 'offset', ...changes };
    }

    function appointment(changes: Partial<ReminderItem> = {}): ReminderItem {
        return reminderItem({
            kind: 'appointments',
            id: 't1',
            label: 'Dentist',
            year: 2026,
            month: 5,
            day: 10,
            hour: 14,
            minute: 0,
            reminders: [appointmentReminder()],
            completed: false,
            ...changes,
        });
    }

    function appointmentWanted(
        saved: ReminderItem | ReminderItem[],
        now: number = APPOINTMENT_NOW,
    ) {
        return wantedOf(saved, now);
    }

    test('An appointment reminder fires that far before the due moment', () => {
        const wanted = appointmentWanted(appointment());
        const before = wanted.find((r) => r.key === 'appointments:t1:r1');
        assertSame(wanted.length, 1, 'only the soonest lead is armed');
        assert(before != null, 'the before-chip is sooner than the set time, so it is the one');
        assertSame(
            before!.trigger,
            { kind: 'date', at: new Date(2026, 5, 10, 13, 30, 0, 0).getTime() },
            'thirty minutes before two is half past one',
        );
    });

    test('Only the soonest lead on an appointment is armed', () => {
        const wanted = appointmentWanted(appointment({
            reminders: [
                appointmentReminder({ id: 'r1', amount: 30, unit: 'minutes' }),
                appointmentReminder({ id: 'r2', amount: 1, unit: 'days' }),
            ],
        }));
        assertSame(
            wanted.map((r) => r.key),
            ['appointments:t1:r2'],
            'one day before is sooner than thirty minutes before, so it is the one',
        );
    });

    test('After the soonest lead has gone, the next one arms', () => {
        const afterDayBefore = new Date(2026, 5, 9, 15, 0, 0, 0).getTime();
        const wanted = appointmentWanted(appointment({
            reminders: [
                appointmentReminder({ id: 'r1', amount: 30, unit: 'minutes' }),
                appointmentReminder({ id: 'r2', amount: 1, unit: 'days' }),
            ],
        }), afterDayBefore);
        assertSame(
            wanted.map((r) => r.key),
            ['appointments:t1:r1'],
            'the day-before has fired, so thirty minutes before is next',
        );
    });

    test('An appointment with no before chips still speaks at the set time', () => {
        const wanted = appointmentWanted(appointment({ reminders: [] }));
        assertSame(wanted.length, 1, 'the set time is enough');
        assertSame(wanted[0].key, 'appointments:t1:base', 'named as the appointment itself');
        assertSame(
            wanted[0].trigger,
            { kind: 'date', at: new Date(2026, 5, 10, 14, 0, 0, 0).getTime() },
            'two o\'clock on the appointment day',
        );
    });

    test('An appointment more than a month away still arms', () => {
        const wanted = appointmentWanted(appointment({
            year: 2026,
            month: 7,
            day: 10,
            reminders: [],
        }));
        assertSame(wanted.length, 1, 'appointments do not wait for the month window');
        assertSame(
            wanted[0].trigger,
            { kind: 'date', at: new Date(2026, 7, 10, 14, 0, 0, 0).getTime() },
            '10 August from 1 June is still armed',
        );
    });

    test('A finished appointment gets nothing', () => {
        assertSame(appointmentWanted(appointment({ completed: true })).length, 0, 'done ends the item');
    });

    test('An appointment banner says when it is due in the pages\' own words', () => {
        const wanted = appointmentWanted(appointment({ label: 'Dentist' }));
        assertSame(
            [wanted[0].source, wanted[0].title, wanted[0].body, wanted[0].categoryIdentifier],
            ['appointments', '📋 Reminder: Dentist', 'Due: Jun 10, 2026 at 2:00 PM', 'okonly'],
            'the date as the lists write it, and the 12-hour time',
        );
    });

    test('Every Appointment alert has OK alone, before and at its time (Patrick)', () => {
        const early = appointmentWanted(appointment());
        assertSame(
            [early[0].key, early[0].categoryIdentifier],
            ['appointments:t1:r1', 'okonly'],
            'thirty minutes before: OK alone (#161-new)',
        );
        const atItsTime = appointmentWanted(appointment(), new Date(2026, 5, 10, 13, 45, 0, 0).getTime());
        assertSame(
            [atItsTime[0].key, atItsTime[0].categoryIdentifier],
            ['appointments:t1:base', 'okonly'],
            'at two o\'clock: OK alone',
        );
    });

    // ---- the repeat group ----

    // Saved items now, since the alert loop asks the tree, and the tree reads
    // the saved item (#153-new). The expected moments are unchanged.
    const the31st: ReminderItem = {
        id: 'm1', kind: 'monthly', label: 'The 31st', year: 2026, month: 0, day: 31, hour: 12, minute: 0,
    };

    function bins(changes: Partial<ReminderItem> = {}): ReminderItem {
        return { id: 'c1', kind: 'weekly', label: 'Take the bins out', day: 2, hour: 18, minute: 0, ...changes };
    }

    test('The 31st of every month from 15 January arms 31 January, unshifted', () => {
        const wanted = remindersFor([the31st], new Date(2026, 0, 15, 9, 0, 0, 0).getTime(), CLOCK);
        assertSame(wanted.length, 1, 'one occurrence');
        assertSame(
            wanted[0].trigger,
            { kind: 'date', at: new Date(2026, 0, 31, 12, 0, 0, 0).getTime() },
            'January has a 31st',
        );
        assertSame(wanted[0].shiftedForMissingDayBit, undefined, 'that day exists, so the bit is left off');
        assert(wanted[0].categoryIdentifier !== 'shifteddayactions', 'an unshifted day does not get the extra tap');
    });

    test('The 31st of every month from 1 February arms 28 February, shifted', () => {
        const wanted = remindersFor([the31st], new Date(2026, 1, 1, 9, 0, 0, 0).getTime(), CLOCK);
        assertSame(
            wanted[0].trigger,
            { kind: 'date', at: new Date(2026, 1, 28, 12, 0, 0, 0).getTime() },
            'February 2026 has no 31st, so the last day that exists is used',
        );
        assertSame(wanted[0].shiftedForMissingDayBit, true, 'the rest of the engine must see that the day moved');
        assertSame(wanted[0].categoryIdentifier, 'shifteddayactions', 'the extra tap is Then or Next Day on that banner');
    });

    test('A weekly Tuesday chore, skipped this Tuesday, from Monday arms the following Tuesday', () => {
        const tuesday = new Date(2026, 5, 2, 18, 0, 0, 0).getTime();
        const monday = new Date(2026, 5, 1, 9, 0, 0, 0).getTime();
        const wanted = remindersFor([bins({ skippedCycleStamp: tuesday, skippedAt: monday })], monday, CLOCK);
        const base = wanted.filter((r) => r.source === 'weekly');
        assertSame(base.length, 1, 'skip arms the next event; the item is not treated as done');
        assertSame(
            readable((base[0].trigger as { at: number }).at),
            '2026-6-9 18:00',
            'the following Tuesday, not this one',
        );
    });

    test('The same chore, from the Wednesday after the skipped Tuesday, uses the ordinary next', () => {
        const tuesday = new Date(2026, 5, 2, 18, 0, 0, 0).getTime();
        const wednesday = new Date(2026, 5, 3, 9, 0, 0, 0).getTime();
        const wanted = remindersFor([bins({ skippedCycleStamp: tuesday, skippedAt: tuesday })], wednesday, CLOCK);
        const base = wanted.filter((r) => r.source === 'weekly');
        assertSame(
            readable((base[0].trigger as { at: number }).at),
            '2026-6-9 18:00',
            'the stamp is spent, and the next Tuesday is the ordinary next',
        );
    });

    test('A one-off with a skip stamp still arms the one-off', () => {
        const now = new Date(2026, 5, 1, 9, 0, 0, 0).getTime();
        const due = new Date(2026, 5, 10, 14, 0, 0, 0).getTime();
        const wanted = remindersFor(
            [{
                id: 'l1', kind: 'appointments', label: 'Call', year: 2026, month: 5, day: 10, hour: 14, minute: 0,
                skippedCycleStamp: new Date(2026, 5, 1, 18, 0, 0, 0).getTime(),
                skippedAt: new Date(2026, 5, 1, 18, 5, 0, 0).getTime(),
            }],
            now,
            CLOCK,
        );
        assertSame(wanted.length, 1, 'skip does not apply to a one-off');
        assertSame(wanted[0].trigger, { kind: 'date', at: due }, 'the one-off still stands');
        assertSame(wanted[0].key, 'appointments:l1:base', 'named as a one-off, not as a skipped cycle');
    });

    test('Done still wins over a skip stamp, and arms the fire after the one it covers', () => {
        // Skip and Done on the same Tuesday: Done takes Skip's place. A Skip
        // comes from its own alert, so a stamp a week ahead of Done cannot
        // be saved (#153-new).
        const afterTuesday = new Date(2026, 5, 2, 19, 0, 0, 0).getTime();
        const wanted = remindersFor(
            [bins({
                completed: true,
                doneAt: afterTuesday,
                skippedCycleStamp: new Date(2026, 5, 2, 18, 0, 0, 0).getTime(),
                skippedAt: new Date(2026, 5, 2, 18, 5, 0, 0).getTime(),
            })],
            afterTuesday,
            CLOCK,
        );
        const base = wanted.filter((r) => r.source === 'weekly');
        assertSame(base.length, 1, 'the next fire stays on the phone while the mark is on');
        assertSame(
            readable((base[0].trigger as { at: number }).at),
            '2026-6-9 18:00',
            'the Tuesday after the one marked',
        );
    });

    test('A Weekly tick left on past its next fire still arms the one after', () => {
        // Done covers the fire it was for, not every day (#153-new). Before the
        // loop, a tick the morning roll had not taken off armed nothing.
        const wanted = remindersFor(
            [bins({ completed: true, doneAt: new Date(2026, 5, 2, 19, 0, 0, 0).getTime() })],
            new Date(2026, 5, 10, 9, 0, 0, 0).getTime(),
            CLOCK,
        );
        assertSame(
            wanted.filter((r) => r.source === 'weekly').map((one) => readable((one.trigger as { at: number }).at)),
            ['2026-6-16 18:00'],
            'the 9th has gone by, so the 16th',
        );
    });

    test('A Monthly ticked Done arms its new date, which Done does not cover', () => {
        // Done moved the saved date to 14 July; the tick is still on.
        const wanted = remindersFor(
            [{ id: 'd2', kind: 'monthly', label: 'Filter', year: 2026, month: 6, day: 14, hour: 10, minute: 45, completed: true }],
            new Date(2026, 5, 14, 11, 0, 0, 0).getTime(),
            CLOCK,
        );
        assertSame(
            wanted.map((one) => readable((one.trigger as { at: number }).at)),
            ['2026-7-14 10:45'],
            'the new date',
        );
    });

    test('Changing Skip’s explanation cannot change what Skip does', () => {
        // The alert loop reads the tree's Skip fact, a yes or no in the word,
        // not a sentence (#153-new; isStillWanted's bit before).
        const tuesday = new Date(2026, 5, 2, 18, 0, 0, 0).getTime();
        const monday = new Date(2026, 5, 1, 9, 0, 0, 0).getTime();
        const skipped = bins({ skippedCycleStamp: tuesday, skippedAt: monday });
        const wanted = remindersFor([skipped], monday, CLOCK);
        const word = controlWordOn(translateReminderItem(skipped), new Date(tuesday), monday);
        assert(word.day.skipCoversThisDay, 'the fact is what the loop reads');
        assertSame(
            readable((wanted.filter((r) => r.source === 'weekly')[0].trigger as { at: number }).at),
            '2026-6-9 18:00',
            'the next event is armed from the fact, not from the sentence',
        );
    });
}
