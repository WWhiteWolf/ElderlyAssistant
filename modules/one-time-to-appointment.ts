// One Time comes out of Daily: something that happens once is an
// Appointment (Patrick, #161-new). Every One Time already saved becomes an
// Appointment, on opening and on Restore, before anything translates it.
//
// Each keeps its id, name, notes, date, time and before reminders, except
// the "Time of" reminder, which is dropped: the Appointment's own alert at
// that time already does the job. One with no time gets 12 noon; one with
// no date gets the day it came in. An Appointment already saved with no
// time gets 12 noon too. Each filled-in time or date leaves a warning line
// on the row on the Appointments page, which comes off once it is opened and
// saved. A One Time marked Done keeps its Done and comes in finished.
//
// Once nothing is left to turn, it changes nothing, so it runs on every
// opening and does its work once. Nothing here touches storage or the phone.

import type { LeadReminder, ReminderItem, ReminderKind } from './reminder-types.ts';

/** A saved item as it may still be stored: One Time is no longer a kind. */
export type StoredReminderItem = Omit<ReminderItem, 'kind'> & { kind: ReminderKind | 'oneTime' };

export const NOON_WARNING_TEXT = 'Time set to 12 noon — change if needed';
export const DATE_WARNING_TEXT = 'Date set to the day it came in — change if needed';

/** The "Time of" reminder: an offset of nothing before. */
function isTimeOfReminder(one: LeadReminder): boolean {
    return (one.kind ?? 'offset') === 'offset' && one.amount === 0;
}

function hasTime(item: StoredReminderItem): boolean {
    return typeof item.hour === 'number' && typeof item.minute === 'number';
}

function hasDate(item: StoredReminderItem): boolean {
    return typeof item.year === 'number'
        && typeof item.month === 'number'
        && typeof item.day === 'number';
}

/** True when this saved item still has to become an Appointment, or needs its noon. */
export function needsAppointmentTurn(item: StoredReminderItem): boolean {
    if (item.kind === 'oneTime') return true;
    return item.kind === 'appointments' && !hasTime(item);
}

/**
 * The item as an Appointment, or the item as it was when there is nothing to
 * turn. `now` is the day it came in.
 */
export function asAppointment(item: StoredReminderItem, now: number): ReminderItem {
    if (!needsAppointmentTurn(item)) return item as ReminderItem;
    const next: ReminderItem = { ...item, kind: 'appointments' };
    if (item.kind === 'oneTime' && Array.isArray(item.reminders)) {
        next.reminders = item.reminders.filter((one) => !isTimeOfReminder(one));
    }
    // A filled-in time or date never spoke, so it is written as saved now:
    // there is no alert there to snooze.
    if (!hasTime(item)) {
        next.hour = 12;
        next.minute = 0;
        next.timeSetToNoon = true;
        next.timeSetAt = now;
    }
    if (item.kind === 'oneTime' && !hasDate(item)) {
        const today = new Date(now);
        next.year = today.getFullYear();
        next.month = today.getMonth();
        next.day = today.getDate();
        next.dateSetToToday = true;
        next.timeSetAt = now;
    }
    return next;
}

/** The saved list with every One Time turned into an Appointment. */
export function oneTimesAsAppointments(items: StoredReminderItem[], now: number): ReminderItem[] {
    return items.map((one) => asAppointment(one, now));
}

/**
 * The same turn on a backup file's list, before Restore checks it, so a
 * backup's One Times are turned rather than refused. Anything that is not a
 * saved item is passed on as it was, for Restore's check to judge.
 */
export function oneTimesAsAppointmentsIn(value: unknown, now: number): unknown {
    if (!Array.isArray(value)) return value;
    return value.map((one) => {
        if (!one || typeof one !== 'object') return one;
        const kind = (one as { kind?: unknown }).kind;
        if (kind !== 'oneTime' && kind !== 'appointments') return one;
        return asAppointment(one as StoredReminderItem, now);
    });
}

/** The warning lines under an Appointment's row: one per filled-in time or date. */
export function appointmentWarningLines(item: ReminderItem): string[] {
    const lines: string[] = [];
    if (item.timeSetToNoon === true) lines.push(NOON_WARNING_TEXT);
    if (item.dateSetToToday === true) lines.push(DATE_WARNING_TEXT);
    return lines;
}
