// The birthday lines, and the year of birth. The row name shows the
// birthdate; the app does not work out an age, and the person works it out
// from the birthdate. The next fire date is derived from the birthdate.
// Done must not move the year of birth.

import { civilDayOf, fullDateText } from '../constants/dates.ts';
import type { ShapedItem } from '../scheduler/inputshape.ts';
import { savedDateAfter } from '../scheduler/leadmoments.ts';
import type { ReminderItem } from './reminder-types.ts';

export function firstNameOf(label: string): string {
    const t = label.trim();
    const space = t.indexOf(' ');
    return space === -1 ? t : t.slice(0, space);
}

/** The year they were born. Recovers it from a stored date that was never split. */
export function birthYearOf(item: ReminderItem, nowYear: number): number | undefined {
    if (typeof item.birthYear === 'number') return item.birthYear;
    if (typeof item.year === 'number' && item.year < nowYear) return item.year;
    return undefined;
}

/**
 * True for a reminder saved before the year of birth was split off, whose
 * year of birth is still in its saved year. The opening writes it once with
 * `withDerivedBirthdaySetting`, as Restore does, before anything translates
 * the list. The caller asks only of a kind that keeps a year of birth.
 */
export function needsBirthYearSplit(item: ReminderItem, nowMs: number): boolean {
    return typeof item.birthYear !== 'number'
        && birthYearOf(item, new Date(nowMs).getFullYear()) !== undefined;
}

/** The birthdate as a line, or nothing when the year of birth is not saved. */
export function birthDateText(item: ReminderItem): string | null {
    if (typeof item.month !== 'number' || typeof item.day !== 'number') return null;
    const year = item.birthYear;
    if (typeof year !== 'number') return null;
    return fullDateText(year, item.month, item.day);
}

/** The row name is the person's name and their birthdate. */
export function birthdayRowName(item: ReminderItem): string {
    const when = birthDateText(item);
    return when ? `${item.label} · ${when}` : item.label;
}

/**
 * The translator, `translateReminderItem`, handed in. The translator reads this
 * file for a Birthday's words, so this file does not read the translator.
 */
type Translate = (item: ReminderItem) => ShapedItem;

/**
 * The year of the next birthday, from the birth month and day: the first one
 * after now, and after the one Done has marked while its tick is on. How often
 * it comes is the kinds' table's, and the calendar code finds it, by the walk
 * the alerts and Done are found by.
 */
export function nextBirthdayYear(item: ReminderItem, nowMs: number, translate: Translate): number {
    const after = Math.max(nowMs, item.completed ? item.doneFor ?? nowMs : nowMs);
    const { year } = civilDayOf(after);
    return savedDateAfter(translate({ ...item, year }), after)?.year ?? year;
}

/**
 * Write the year of birth when it was never split off, and derive the next
 * fire date from that birthdate. Restore uses this so an older backup still
 * keeps the birthdate.
 */
export function withDerivedBirthdaySetting(item: ReminderItem, nowMs: number, translate: Translate): ReminderItem {
    const nowYear = new Date(nowMs).getFullYear();
    const born = birthYearOf(item, nowYear);
    if (typeof born !== 'number' || typeof item.month !== 'number' || typeof item.day !== 'number') {
        return item;
    }
    const yearIsNextFire =
        typeof item.year === 'number' && item.year > born && item.year >= nowYear;
    const year = yearIsNextFire
        ? item.year
        : nextBirthdayYear(item, nowMs, translate);
    if (item.birthYear === born && item.year === year) return item;
    return { ...item, birthYear: born, year };
}

/** Month cell: B-day and the first name. */
export function monthCellLine(item: ReminderItem): string {
    if (typeof item.birthYear !== 'number') return item.label;
    return `B-day ${firstNameOf(item.label)}`;
}

/** Day list and Daily: Birthday and the first name. Without a year of birth,
 *  the saved name, as for any other reminder. */
export function dayListLine(item: ReminderItem): string {
    if (typeof item.birthYear !== 'number') return item.label;
    return birthdayReminderLine(item);
}

/** The reminder: Birthday and the first name. A Birthdays reminder is a
 *  birthday whether or not its year of birth is known. */
export function birthdayReminderLine(item: ReminderItem): string {
    return `Birthday ${firstNameOf(item.label)}`;
}
