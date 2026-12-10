// The words for the days and months, and how many days a month has. Each is
// kept here once, and the app and the engine both read them from here. This
// file asks nothing of any other, so any file can use it without making a
// loop, and Node tests can read it.
//
// The days count from Sunday as 0 through Saturday as 6, and the months from
// January as 0 through December as 11, the same counting as the phone's dates.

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
