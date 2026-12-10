// The words for the days and months, how many days a month has, and how the
// app writes a time: the 12-hour way ("2:05 PM") and the 24-hour way
// ("09:05"). Each is kept here once, and the app and the engine both read
// them from here. This file asks nothing of any other, so any file can use it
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
 * Yesterday, written the way the phone writes a date: 8/25/2026 here,
 * 25/08/2026 elsewhere. It counts back from the clock rather than reading a
 * saved date, because a date in the phone's own form cannot be safely read
 * back into a day.
 */
export function yesterdaysPhoneDate(now: number = Date.now()): string {
    return new Date(startOfDayAhead(now, -1)).toLocaleDateString();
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
