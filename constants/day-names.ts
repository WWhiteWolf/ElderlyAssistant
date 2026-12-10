// The weekdays' short names, Sunday first: Sunday is 0 through Saturday is 6,
// the same counting as the phone's day of the week. The app and the options
// both show them from here. This file asks nothing of any other, so any file
// can use it without making a loop.

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** A weekday number: a whole number that has a name above, Sunday 0 through Saturday 6. */
export function isWeekday(value: unknown): value is number {
    return Number.isInteger(value) && (value as number) >= 0 && (value as number) < DAY_NAMES.length;
}
