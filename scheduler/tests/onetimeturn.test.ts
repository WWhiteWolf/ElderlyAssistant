// Tests that every saved One Time becomes an Appointment (#161-new), on
// opening and on Restore, with the warning lines and Save clearing them.

import {
    DATE_WARNING_TEXT,
    NOON_WARNING_TEXT,
    appointmentWarningLines,
    asAppointment,
    oneTimesAsAppointments,
    oneTimesAsAppointmentsIn,
} from '../../modules/one-time-to-appointment.ts';
import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import type { ReminderItem, StoredReminderItem } from '../../modules/reminder-types.ts';
import { sanitizeCurrentReminderItems, translateReminderItem } from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

// Sunday 6 December 2026, half past nine. Months count from 0.
const NOW = new Date(2026, 11, 6, 9, 30, 0, 0).getTime();

function oneTime(changes: Partial<ReminderItem> = {}): StoredReminderItem {
    return {
        id: 'o1', kind: 'oneTime', label: 'Call the bank', notes: 'Ask about the card',
        year: 2026, month: 11, day: 8, hour: 15, minute: 45,
        reminders: [
            { id: 'r1', amount: 30, unit: 'minutes', kind: 'offset' },
            { id: 'r0', amount: 0, unit: 'minutes', kind: 'offset' },
        ],
        ...changes,
    };
}

export function runOneTimeTurnTests(): void {
    test('A One Time becomes an Appointment, keeping what it had but its "Time of" reminder', () => {
        const turned = asAppointment(oneTime(), NOW);
        assertSame(
            [turned.kind, turned.id, turned.label, turned.notes, turned.year, turned.month, turned.day, turned.hour, turned.minute],
            ['appointments', 'o1', 'Call the bank', 'Ask about the card', 2026, 11, 8, 15, 45],
            'the same reminder, now on Appointments',
        );
        assertSame(turned.reminders?.map((one) => one.id), ['r1'], 'the "Time of" reminder is dropped');
        assertSame(appointmentWarningLines(turned), [], 'nothing was filled in, so no warning');
    });

    test('A One Time with no time gets 12 noon and the noon warning', () => {
        const { hour: _h, minute: _m, ...noTime } = oneTime();
        void _h; void _m;
        const turned = asAppointment(noTime, NOW);
        assertSame([turned.hour, turned.minute], [12, 0], 'set to 12 noon');
        assertSame(appointmentWarningLines(turned), [NOON_WARNING_TEXT], 'its row says so');
        assertSame(turned.timeSetAt, NOW, 'a noon it never had has no alert to snooze');
        // The sentence names the hour in its own words (Patrick: leave the
        // words, tie them to the fact). If the one no-time hour ever changes,
        // this line goes red and points at the sentence.
        assert(
            NOON_WARNING_TEXT.includes('12 noon') && turned.hour === 12,
            'the warning\'s "12 noon" and the filled-in hour are the same fact',
        );
    });

    test('A One Time with no date gets the day it came in and the date warning', () => {
        const { year: _y, month: _mo, day: _d, ...noDate } = oneTime();
        void _y; void _mo; void _d;
        const turned = asAppointment(noDate, NOW);
        assertSame([turned.year, turned.month, turned.day], [2026, 11, 6], 'the day it came in');
        assertSame(appointmentWarningLines(turned), [DATE_WARNING_TEXT], 'its row says so');
    });

    test('A One Time with neither gets both lines', () => {
        const turned = asAppointment({ id: 'o2', kind: 'oneTime', label: 'Post' }, NOW);
        assertSame(appointmentWarningLines(turned), [NOON_WARNING_TEXT, DATE_WARNING_TEXT], 'both, time first');
    });

    test('An Appointment with no time gets 12 noon and the warning; one with a time is left alone', () => {
        const noTime: ReminderItem = { id: 'a1', kind: 'appointments', label: 'Dentist', year: 2026, month: 11, day: 9 };
        const turned = asAppointment(noTime, NOW);
        assertSame([turned.hour, turned.minute, turned.dateSetToToday], [12, 0, undefined], 'noon, and its date kept');
        assertSame(appointmentWarningLines(turned), [NOON_WARNING_TEXT], 'its row says so');
        const timed: ReminderItem = { ...noTime, hour: 10, minute: 0 };
        assert(asAppointment(timed, NOW) === timed, 'an Appointment with a time is not touched');
    });

    test('A One Time marked Done comes in as a finished Appointment', () => {
        const doneAt = new Date(2026, 11, 6, 8, 0, 0, 0).getTime();
        const turned = asAppointment(oneTime({ completed: true, doneAt }), NOW);
        assertSame([turned.completed, turned.doneAt], [true, doneAt], 'its Done is kept');
        assert(translateReminderItem(turned).isDoneBit, 'and the Appointment reads it as finished');
    });

    test('Every other kind is left alone, and a second turn changes nothing', () => {
        const daily: ReminderItem = { id: 'd1', kind: 'daily', label: 'Pill', hour: 8, minute: 0 };
        const monthly: ReminderItem = { id: 'm1', kind: 'monthly', label: 'Rent', year: 2026, month: 11, day: 10, hour: 9, minute: 0 };
        const once = oneTimesAsAppointments([daily, oneTime(), monthly], NOW);
        assert(once[0] === daily && once[2] === monthly, 'Daily and Monthly are the same items');
        const twice = oneTimesAsAppointments(once, NOW + 60_000);
        assertSame(twice, once, 'nothing left to turn');
    });

    test('A backup holding One Times restores them as Appointments, warnings kept', () => {
        const backup = JSON.parse(JSON.stringify([
            oneTime(),
            { id: 'o3', kind: 'oneTime', label: 'Post', year: 2026, month: 11, day: 7 },
            { id: 'd1', kind: 'daily', label: 'Pill', hour: 8, minute: 0 },
        ]));
        const restored = sanitizeCurrentReminderItems(oneTimesAsAppointmentsIn(backup, NOW), NOW);
        assertSame(restored.leftOut, [], 'nothing is left out');
        assertSame(restored.kept.map((one) => one.kind), ['appointments', 'appointments', 'daily'], 'turned, not dropped');
        assertSame(appointmentWarningLines(restored.kept[1]), [NOON_WARNING_TEXT], 'the warning survives Restore');
    });

    test('Opening and saving an Appointment takes its warnings off', () => {
        const existing = asAppointment({ id: 'o2', kind: 'oneTime', label: 'Post' }, NOW);
        const saved = assembleFormItem({
            existing,
            editKind: 'appointments',
            id: 'o2',
            name: 'Post',
            pendingDay: 0,
            pendingTime: null,
            pendingDate: new Date(2026, 11, 6, 12, 0, 0, 0),
            timeSet: true,
            reminders: [],
            quarterlyStep: 'none',
            optionValues: emptyOptionValues(),
            note: '',
        });
        assertSame(appointmentWarningLines(saved), [], 'no lines once it is saved');
        assertSame([saved.timeSetToNoon, saved.dateSetToToday], [undefined, undefined], 'both fields are gone');
    });
}
