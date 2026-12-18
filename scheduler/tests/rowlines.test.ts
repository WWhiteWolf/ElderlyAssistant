// The lines a row shows that are made from the reminder itself
// (`modules/row-lines.ts`): the line under its name, its name with its time
// in front, and a visitor's from-line on Daily. Each asks the kinds' table
// and the options, never the kind's name.

import { dailyRowLabel, dayListNameWithTime, formatItemWhen } from '../../modules/row-lines.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import { tableOrderOf } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

/** A moment in September 2026: the 1st is a Tuesday. */
const T = (day: number, hour = 12) => new Date(2026, 8, day, hour, 0, 0, 0).getTime();

function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, ...changes };
}

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Laundry', kind: 'weekly', day: 3, hour: 8, minute: 0, timeSetAt: T(1, 7), ...changes };
}

export function runRowLineTests(): void {
    test('The line under the name: the day an option picks, in the option\'s own words', () => {
        assertSame(formatItemWhen(monthly({ weekdayOrdinal: 2, ordinalWeekday: 4 }), T(2)), '2nd Thu · 9:00 AM', 'Same Day Nth Week');
        assertSame(formatItemWhen(monthly({ weekdayOrdinal: -1, ordinalWeekday: 5 }), T(2)), 'Last Fri · 9:00 AM', 'the last week');
        assertSame(formatItemWhen(monthly({ afterWeekday: 3, afterDayCount: 6 }), T(2)), 'Wed after 6 · 9:00 AM', 'Day of First Full Week');
        assertSame(
            formatItemWhen(monthly({ weekdayOrdinal: 2, ordinalWeekday: 4, afterWeekday: 3, afterDayCount: 6 }), T(2)),
            'Sep 10, 2026 · 9:00 AM',
            'two that shut each other out act as neither, so the date shows',
        );
    });

    test('The line under the name: a Weekly\'s weekday, the day it now comes on', () => {
        assertSame(formatItemWhen(weekly(), T(2)), 'Wed 8:00 AM', 'fixed, on its weekday');
        assertSame(formatItemWhen(weekly({ flexible: true }), T(2)), 'Wed 8:00 AM', 'flexible, not yet done');
        // Done on Friday the 4th: it now comes on Fridays (Patrick).
        assertSame(formatItemWhen(weekly({ flexible: true, flexibleFrom: T(4, 10) }), T(5)), 'Fri 8:00 AM', 'flexible, done on a Friday');
        assertSame(formatItemWhen(weekly({ flexibleFrom: T(4, 10) }), T(5)), 'Wed 8:00 AM', 'fixed keeps its weekday');
    });

    test('The line under the name: a date, or the time alone', () => {
        assertSame(formatItemWhen(monthly(), T(2)), 'Sep 10, 2026 · 9:00 AM', 'a Monthly\'s date');
        const appointment: ReminderItem = { id: 'a', label: 'Dentist', kind: 'appointments', year: 2026, month: 8, day: 20, hour: 14, minute: 5 };
        assertSame(formatItemWhen(appointment, T(2)), 'Sep 20, 2026 · 2:05 PM', 'an Appointment\'s date');
        const daily: ReminderItem = { id: 'd', label: 'Walk', kind: 'daily', hour: 7, minute: 30 };
        assertSame(formatItemWhen(daily, T(2)), '7:30 AM', 'a Daily, the time alone');
        assertSame(formatItemWhen({ ...daily, hour: undefined, minute: undefined }, T(2)), '', 'a Daily with no time, nothing');
    });

    test('Daily and the calendar\'s day list put the time in front of the name', () => {
        assertSame(dayListNameWithTime({ id: 'd', label: 'Walk', kind: 'daily', hour: 7, minute: 30 }), '7:30 AM Walk', 'with a time');
        assertSame(dayListNameWithTime({ id: 'd', label: 'Walk', kind: 'daily' }), 'Walk', 'with none');
        assertSame(
            dayListNameWithTime({ id: 'b', label: 'Pat Smith', kind: 'birthdays', year: 2026, month: 8, day: 10, birthYear: 1948 }),
            'Birthday Pat',
            'a Birthday by the table\'s name',
        );
    });

    test('A row on Daily: a visitor\'s from-line names its page; Daily and Birthdays carry none', () => {
        assertSame(dailyRowLabel(weekly()), '8:00 AM Laundry from Weekly', 'a Weekly');
        assertSame(dailyRowLabel(monthly()), '9:00 AM Rent from Monthly', 'a Monthly');
        assertSame(dailyRowLabel({ id: 'd', label: 'Walk', kind: 'daily', hour: 7, minute: 30 }), '7:30 AM Walk', 'Daily is no visitor');
        assertSame(dailyRowLabel({ id: 'd', label: 'Walk', kind: 'daily' }), 'Walk', 'a Daily with no time');
        assertSame(
            dailyRowLabel({ id: 'b', label: 'Pat Smith', kind: 'birthdays', year: 2026, month: 8, day: 10, birthYear: 1948 }),
            'Birthday Pat',
            'a Birthday adds none',
        );
    });

    test('Daily\'s list goes by the kinds\' table\'s order', () => {
        const kinds: ReminderKind[] = ['bucketlist', 'birthdays', 'appointments', 'yearly', 'quarterly', 'monthly', 'weekly', 'daily'];
        assertSame(
            [...kinds].sort((a, b) => tableOrderOf(a) - tableOrderOf(b)),
            ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays', 'bucketlist'],
            'Daily first, then each page in turn, as before',
        );
    });
}
