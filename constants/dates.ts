// The words for the days and months, how many days a month has, how the
// app writes a date ("Dec 5, 2026", "Mon Dec 9") and a time, the 12-hour way
// ("2:05 PM") and the 24-hour way ("09:05"), and the one fixed form the app
// saves a day in for itself (2026-12-10). Each is kept here once, and the app
// and the engine both read them from here. This file asks nothing of any other, so any file can use it
// without making a loop, and Node tests can read it.
//
// The days count from Sunday as 0 through Saturday as 6, and the months from
// January as 0 through December as 11, the same counting as the phone's dates.

/**
 * A reminder with no time set is treated as noon, 12:00. Every place that
 * needs a time for such a reminder reads these two.
 */
export const NO_TIME_HOUR = 12;
export const NO_TIME_MINUTE = 0;

/** The weekdays' short names, Sunday first. */
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The weekdays' full names, Sunday first. */
export const FULL_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The months' short names, January first. */
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The months' full names, January first. */
export const FULL_MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

/** Delay 1 Month moves a reminder this many days (Patrick). */
export const MONTH_DELAY_DAYS = 30;

/**
 * The free month runs this many days (Patrick). No month is longer, so
 * nobody gets less than the store page's "1 month".
 */
export const FREE_MONTH_DAYS = 31;

/**
 * This many calendar days after this moment, at the same time of day. It
 * counts calendar days, so a clock change in between does not move the time.
 */
export function daysLater(stamp: number, days: number): number {
    const later = new Date(stamp);
    later.setDate(later.getDate() + days);
    return later.getTime();
}

/** The start of the calendar day this moment falls on: its midnight. */
export function startOfDay(stamp: number): number {
    const day = new Date(stamp);
    day.setHours(0, 0, 0, 0);
    return day.getTime();
}

/**
 * The start of the calendar day this many days after the one this moment
 * falls on: 1 is the start of the next day. It counts calendar days, so a
 * clock change in between never moves it off midnight.
 */
export function startOfDayAhead(stamp: number, days: number): number {
    const day = new Date(stamp);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days).getTime();
}

/**
 * A day as the app saves it for itself: 2026-12-10, the day on the phone's
 * own calendar that `when` falls on. It is always this one fixed form, never
 * the phone's own way of writing a date, so a change of the phone's region
 * setting changes nothing, and it reads back with `noonOfDayKey`.
 */
export function dayKeyOf(when: Date): string {
    const month = String(when.getMonth() + 1).padStart(2, '0');
    const day = String(when.getDate()).padStart(2, '0');
    return `${when.getFullYear()}-${month}-${day}`;
}

/**
 * Noon on the day a saved day names, read back from its fixed form. Nothing
 * when the text is not that form or names no real day.
 */
export function noonOfDayKey(key: string): number | null {
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (parts === null) return null;
    const year = Number(parts[1]);
    const month = Number(parts[2]) - 1;
    const day = Number(parts[3]);
    return isRealDay(year, month, day) ? noonOn(year, month, day) : null;
}

/**
 * Noon on a calendar day, as a moment. When the engine points at a whole day
 * it uses that day's noon, so a clock change in the night can never move it
 * into the day before or after. Months count from 0.
 */
export function noonOn(year: number, month: number, day: number): number {
    return new Date(year, month, day, 12, 0, 0, 0).getTime();
}

/** Noon on the calendar day this moment falls on. */
export function noonOfDay(stamp: number): number {
    const when = new Date(stamp);
    return noonOn(when.getFullYear(), when.getMonth(), when.getDate());
}

/** True when this year, month and day are the calendar day `when` falls on. Months count from 0. */
export function isSameDate(year: number, month: number, day: number, when: Date): boolean {
    return year === when.getFullYear() && month === when.getMonth() && day === when.getDate();
}

/** A weekday number: a whole number that has a name above, Sunday 0 through Saturday 6. */
export function isWeekday(value: unknown): value is number {
    return Number.isInteger(value) && (value as number) >= 0 && (value as number) < DAY_NAMES.length;
}

/**
 * How many days a month has, months counted from 0. It counts in UTC, so a
 * clock change or the phone's time zone can never move it; the phone's own
 * time gives the same number. A month past December or before January rolls
 * into the next or the last year, as the phone's dates do.
 */
export function daysInMonth(year: number, month: number): number {
    return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * True when the year, month and day make a day that exists, months counted
 * from 0. The typed holiday dates, a person's own days and a saved day are
 * all checked here.
 */
export function isRealDay(year: number, month: number, day: number): boolean {
    return Number.isInteger(year)
        && Number.isInteger(month)
        && Number.isInteger(day)
        && month >= 0
        && month <= 11
        && day >= 1
        && day <= daysInMonth(year, month);
}

/**
 * The day itself, or the month's last day when the month is shorter: a
 * Monthly on the 31st comes on February 28, or the 29th in a leap year.
 * Every place that turns a saved day of the month into a date reads this.
 * Months count from 0.
 */
export function dayThatExists(year: number, month: number, day: number): number {
    return Math.min(day, daysInMonth(year, month));
}

/** "Dec 9": the month's short name and the day. Months count from 0. */
export function monthDayText(month: number, day: number): string {
    return `${MONTH_NAMES[month]} ${day}`;
}

/**
 * "Dec 5, 2026": a year, month and day as the pages write them. A day past
 * the end of its month, as a Monthly saved on the 31st in a shorter month, is
 * written as the month's last day, the day it comes on. Months count from 0.
 */
export function fullDateText(year: number, month: number, day: number): string {
    return `${monthDayText(month, dayThatExists(year, month, day))}, ${year}`;
}

/** "Dec 9" for a day in this year, and "Dec 9, 2027" for a day in another. */
export function dateText(when: Date, now: Date): string {
    return when.getFullYear() === now.getFullYear()
        ? monthDayText(when.getMonth(), when.getDate())
        : fullDateText(when.getFullYear(), when.getMonth(), when.getDate());
}

/** "Mon Dec 9", with the year when it is not this year's: "Mon Dec 9, 2027". */
export function weekdayDateText(when: Date, now: Date): string {
    return `${DAY_NAMES[when.getDay()]} ${dateText(when, now)}`;
}

/** The hour as the 12-hour clock shows it: 1 through 12, midnight and noon both 12. */
export function twelveHourOf(hour: number): number {
    const shown = hour % 12;
    return shown === 0 ? 12 : shown;
}

/** AM before noon, PM from noon on. */
export function halfOfDay(hour: number): 'AM' | 'PM' {
    return hour < 12 ? 'AM' : 'PM';
}

/**
 * A time as the app writes it: "2:05 PM", "12:00 AM". Every page that shows a
 * time this way reads it from here. It is built by hand rather than by the
 * phone's own formatter, so a test on the Mac gets the same words the phone
 * shows.
 */
export function twelveHourTime(hour: number, minute: number): string {
    return `${twelveHourOf(hour)}:${String(minute).padStart(2, '0')} ${halfOfDay(hour)}`;
}

/**
 * A time on the 24-hour clock, the hour and minute each two digits: "09:05",
 * "14:30". Every line on a reminder's log writes its time this way, Done,
 * Skip and Missed alike, and so do the picker's typed 24-hour box and the
 * three Settings times when they are saved.
 */
export function twentyFourHourTime(hour: number, minute: number): string {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
