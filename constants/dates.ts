// The words for the days and months, how many days a month has, the calendar
// sums (a day so many days away, a month so many months away, how many days
// from one day to another, the weekday a day falls on, the nth weekday of a
// month), how the app writes a date ("Dec 5, 2026", "Mon Dec 9", "Friday,
// August 21") and a time, the 12-hour way ("2:05 PM") and
// the 24-hour way ("09:05"), whether something saved holds a time of day, and
// the one fixed form the app saves a day in for
// itself (2026-12-10). Each is kept here once, and the app, the engine and
// Holidays all read them from here. This file asks nothing of any other, so
// any file can use it without making a loop, and Node tests can read it.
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
 * This many minutes after this moment, as elapsed time: a clock change in
 * between does not stretch or shorten it. A negative count goes back. Every
 * snooze and early reminder counted in minutes reads this, and hours read
 * hoursLater, which counts through it.
 */
export function minutesLater(stamp: number, minutes: number): number {
    return stamp + minutes * 60_000;
}

/**
 * This many hours after this moment, as elapsed time, counted through
 * minutesLater. A negative count goes back. An early reminder counted in
 * hours reads this.
 */
export function hoursLater(stamp: number, hours: number): number {
    return minutesLater(stamp, hours * 60);
}

/**
 * This many calendar days after this moment, at the same time of day. It
 * counts calendar days, so a clock change in between does not move the time.
 */
export function daysLater(stamp: number, days: number): number {
    const on = civilDayAhead(civilDayOf(stamp), days);
    const later = new Date(stamp);
    later.setFullYear(on.year, on.month, on.day);
    return later.getTime();
}

/** The start of the calendar day this moment falls on: its midnight. */
export function startOfDay(stamp: number): number {
    return startOfDayAhead(stamp, 0);
}

/**
 * The start of the calendar day this many days after the one this moment
 * falls on: 1 is the start of the next day. It counts calendar days, so a
 * clock change in between never moves it off midnight.
 */
export function startOfDayAhead(stamp: number, days: number): number {
    return timeOn(civilDayAhead(civilDayOf(stamp), days), 0, 0);
}

/** One day on the calendar, with no time of day. Months count from 0. */
export interface CivilDay {
    year: number;
    month: number;
    day: number;
}

/** The calendar day this moment falls on, on the phone's own calendar. */
export function civilDayOf(stamp: number): CivilDay {
    const when = new Date(stamp);
    return { year: when.getFullYear(), month: when.getMonth(), day: when.getDate() };
}

/**
 * The calendar day a reminder has saved, or nothing when any of its year,
 * month and day is not there. Every place that asks whether a reminder has a
 * full date reads this one.
 */
export function savedDayOf(item: { year?: number; month?: number; day?: number }): CivilDay | null {
    const { year, month, day } = item;
    return typeof year === 'number' && typeof month === 'number' && typeof day === 'number'
        ? { year, month, day }
        : null;
}

/**
 * The moment this time of day comes on this calendar day, on the phone's own
 * clock. A time the spring clock change skips comes out an hour on, as the
 * phone gives it; the day after is at its own time again.
 */
export function timeOn(on: CivilDay, hour: number, minute: number): number {
    return new Date(on.year, on.month, on.day, hour, minute, 0, 0).getTime();
}

/**
 * The calendar day this many days after this one; a negative count goes back.
 * It counts from the day's noon, so no clock change can move it a day.
 */
export function civilDayAhead(on: CivilDay, days: number): CivilDay {
    return civilDayOf(noonOn(on.year, on.month, on.day + days));
}

/** A day's length in UTC, where every day has the same length. */
const UTC_DAY_LENGTH = 86_400_000;

/**
 * How many calendar days from the day `from` falls on to the day `to` falls
 * on: 1 for the next day, a negative count when `to` is the earlier. It counts
 * calendar days, so a clock change in between never makes a day longer or
 * shorter.
 */
export function calendarDaysBetween(from: number, to: number): number {
    const start = civilDayOf(from);
    const end = civilDayOf(to);
    return (Date.UTC(end.year, end.month, end.day) - Date.UTC(start.year, start.month, start.day)) / UTC_DAY_LENGTH;
}

/** The month this many months after this one, and its year; a negative count goes back. Months count from 0. */
export function monthAhead(year: number, month: number, months: number): { year: number; month: number } {
    const total = year * 12 + month + months;
    return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

/**
 * The weekday a calendar day falls on, Sunday 0 through Saturday 6. It counts
 * in UTC, so the phone's time zone can never move it.
 */
export function weekdayOf(on: CivilDay): number {
    return new Date(Date.UTC(on.year, on.month, on.day)).getUTCDay();
}

/**
 * The nearest calendar day that falls on one of these weekdays, counting this
 * one: going forward with 1, back with -1. Nothing when none of them is a
 * weekday.
 */
export function nearestDayOnWeekday(on: CivilDay, weekdays: readonly number[], direction: 1 | -1): CivilDay | null {
    for (let count = 0; count < DAY_NAMES.length; count++) {
        const day = civilDayAhead(on, direction * count);
        if (weekdays.includes(weekdayOf(day))) {
            return day;
        }
    }
    return null;
}

/** Every day of a month that falls on this weekday, in order. Months count from 0. */
export function weekdaysInMonth(year: number, month: number, weekdayNumber: number): number[] {
    const days: number[] = [];
    const last = daysInMonth(year, month);
    for (let day = 1; day <= last; day++) {
        if (weekdayOf({ year, month, day }) === weekdayNumber) {
            days.push(day);
        }
    }
    return days;
}

/**
 * The nth day of a month that falls on this weekday: 1 is the first, and -1
 * the last. Nothing when the month has no such day, as a fifth Monday most
 * months. Months count from 0.
 */
export function nthWeekdayInMonth(year: number, month: number, weekdayNumber: number, nth: number): number | null {
    const days = weekdaysInMonth(year, month, weekdayNumber);
    const found = nth === -1 ? days[days.length - 1] : nth >= 1 ? days[nth - 1] : undefined;
    return found === undefined ? null : found;
}

/**
 * A day as the app saves it for itself: 2026-12-10, the day on the phone's
 * own calendar that this moment falls on. It is always this one fixed form,
 * never the phone's own way of writing a date, so a change of the phone's
 * region setting changes nothing, and it reads back with `noonOfDayKey`.
 */
export function dayKeyOf(stamp: number): string {
    const on = civilDayOf(stamp);
    const month = String(on.month + 1).padStart(2, '0');
    const day = String(on.day).padStart(2, '0');
    return `${on.year}-${month}-${day}`;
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
 * into the day before or after. Months count from 0. A day past the month's
 * end, or before its first, rolls into the next or the last month, as the
 * phone's dates do; the day counter above leans on that.
 */
export function noonOn(year: number, month: number, day: number): number {
    return timeOn({ year, month, day }, 12, 0);
}

/** Noon on the calendar day this moment falls on. */
export function noonOfDay(stamp: number): number {
    const on = civilDayOf(stamp);
    return noonOn(on.year, on.month, on.day);
}

/** True when two calendar days are the same day. Every same-day check in the app reads this one. */
export function sameCivilDay(a: CivilDay, b: CivilDay): boolean {
    return a.year === b.year && a.month === b.month && a.day === b.day;
}

/** True when this year, month and day are the calendar day this moment falls on. Months count from 0. */
export function isSameDate(year: number, month: number, day: number, stamp: number): boolean {
    return sameCivilDay({ year, month, day }, civilDayOf(stamp));
}

/** True when two moments fall on the same calendar day. */
export function sameCalendarDay(a: number, b: number): boolean {
    return sameCivilDay(civilDayOf(a), civilDayOf(b));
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
 * Months count from 0.
 */
export function dayThatExists(year: number, month: number, day: number): number {
    return Math.min(day, daysInMonth(year, month));
}

/**
 * The calendar day a year, month and day name: that day, or the month's last
 * when the month is shorter. Every place that turns a day of the month into
 * the calendar day it comes on reads this.
 */
export function dayThatExistsOn(on: CivilDay): CivilDay {
    return { ...on, day: dayThatExists(on.year, on.month, on.day) };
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

/** "Dec 9" for a day in the given year, and "Dec 9, 2027" for a day in another. */
export function dateTextIn(on: CivilDay, year: number): string {
    return on.year === year ? monthDayText(on.month, on.day) : fullDateText(on.year, on.month, on.day);
}

/** "Dec 9" for a day in this year, and "Dec 9, 2027" for a day in another. */
export function dateText(stamp: number, now: number): string {
    return dateTextIn(civilDayOf(stamp), civilDayOf(now).year);
}

/** "Mon Dec 9", with the year when it is not this year's: "Mon Dec 9, 2027". */
export function weekdayDateText(stamp: number, now: number): string {
    return `${DAY_NAMES[weekdayOf(civilDayOf(stamp))]} ${dateText(stamp, now)}`;
}

/** "Friday": the full name of the weekday this moment falls on. */
export function fullDayNameOf(stamp: number): string {
    return FULL_DAY_NAMES[weekdayOf(civilDayOf(stamp))];
}

/** "Friday, August 21": the day this moment falls on, with its weekday and month written out. */
export function fullWeekdayDateText(stamp: number): string {
    const on = civilDayOf(stamp);
    return `${fullDayNameOf(stamp)}, ${FULL_MONTH_NAMES[on.month]} ${on.day}`;
}

/** A time of day: the hour, 0 through 23, and the minute. */
export interface TimeOfDay {
    hour: number;
    minute: number;
}

/**
 * The time of day something saved holds, or none. It holds one only with
 * both its hour and its minute. Every place that asks whether a reminder, or
 * a log line, has a time asks here.
 */
export function timeOfDayOf(saved: { hour?: number | null; minute?: number | null }): TimeOfDay | null {
    if (typeof saved.hour === 'number' && typeof saved.minute === 'number') {
        return { hour: saved.hour, minute: saved.minute };
    }
    return null;
}

/** The time of day something saved holds, the 12-hour way ("2:05 PM"), or nothing when it holds none. */
export function timeOfDayText(saved: { hour?: number | null; minute?: number | null }): string {
    const time = timeOfDayOf(saved);
    return time === null ? '' : twelveHourTime(time.hour, time.minute);
}

/** Two times of day in order: below 0 when the first is earlier, 0 when they are the same. */
export function timeOfDayOrder(a: TimeOfDay, b: TimeOfDay): number {
    return a.hour - b.hour || a.minute - b.minute;
}

/** The time of day something saved holds, or noon when it holds none. */
export function timeOfDayOrNoonOf(saved: { hour?: number | null; minute?: number | null }): TimeOfDay {
    return timeOfDayOf(saved) ?? { hour: NO_TIME_HOUR, minute: NO_TIME_MINUTE };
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

/** A moment's clock time, as the time wheels hold one. */
export function timeOfDayAt(stamp: number): TimeOfDay {
    const when = new Date(stamp);
    return { hour: when.getHours(), minute: when.getMinutes() };
}

/** A moment's time of day as the app writes it: "2:05 PM". */
export function twelveHourTimeOf(stamp: number): string {
    const at = timeOfDayAt(stamp);
    return twelveHourTime(at.hour, at.minute);
}

/**
 * A time on the 24-hour clock, the hour and minute each two digits: "09:05",
 * "14:30". The picker's 24-hour box and the three Settings times, when
 * they are saved, are written this way. A time the person reads is
 * `twelveHourTime`.
 */
export function twentyFourHourTime(hour: number, minute: number): string {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * The day and the time as a file's name carries them: "2026-12-10-0905", the
 * day in its fixed form and the 24-hour time without its colon, which a
 * file's name cannot hold. `appFileName` in `constants/page-names.ts` names
 * every file the app makes with it.
 */
export function fileStampOf(stamp: number): string {
    const at = timeOfDayAt(stamp);
    return `${dayKeyOf(stamp)}-${twentyFourHourTime(at.hour, at.minute).replace(':', '')}`;
}

/** A time as the picker's 12-hour wheels write it, the hour padded: "02:05 PM". */
export function paddedTwelveHourTime(hour: number, minute: number): string {
    return `${String(twelveHourOf(hour)).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${halfOfDay(hour)}`;
}

/**
 * The picker's hour arrow: one hour up or down, on the 24-hour clock, where
 * the true hour lives. Reading AM or PM first and spinning only the 1-to-12
 * digit went wrong exactly between 11 and 12, the moment AM and PM must
 * swap, so stepping down from 12:00 PM gave 11:00 PM. The display turns the
 * answer into 12-hour time on its own. Adding 23 is stepping back one
 * without going negative.
 */
export function hourStepped(hour: number, dir: 1 | -1): number {
    return (hour + (dir === 1 ? 1 : 23)) % 24;
}

/** The picker's minute arrow: one minute up or down, wrapping within the hour. */
export function minuteStepped(minute: number, dir: 1 | -1): number {
    return (minute + dir + 60) % 60;
}

/** The picker's AM/PM arrow: the same clock time in the other half of the day. */
export function halfOfDayToggled(hour: number): number {
    return (hour + 12) % 24;
}

/**
 * The digit spinner's four wheels, two digits of the hour and two of the
 * minute. Each steps its own digit and keeps the whole a real 24-hour time:
 * the hour's tens wheel runs 0 to 2, and at 2 the ones wheel runs 0 to 3,
 * clamped when the tens arrive at 2 with a larger ones digit showing.
 */
export function hourTensStepped(hour: number, dir: 1 | -1): number {
    const ones = hour % 10;
    const tens = (Math.floor(hour / 10) + dir + 3) % 3;
    return tens * 10 + (tens === 2 && ones > 3 ? 3 : ones);
}

export function hourOnesStepped(hour: number, dir: 1 | -1): number {
    const tens = Math.floor(hour / 10);
    const most = tens === 2 ? 3 : 9;
    return tens * 10 + ((hour % 10) + dir + most + 1) % (most + 1);
}

export function minuteTensStepped(minute: number, dir: 1 | -1): number {
    return ((Math.floor(minute / 10) + dir + 6) % 6) * 10 + (minute % 10);
}

export function minuteOnesStepped(minute: number, dir: 1 | -1): number {
    return Math.floor(minute / 10) * 10 + ((minute % 10) + dir + 10) % 10;
}

/**
 * A typed date, MM/DD/YY or MM/DD/YYYY, as the date box reads it: single
 * digits are taken ("7/4/26"), a two-digit year means 2000 and up, and only
 * a real calendar day is a date. With fullYear, the year must be typed in
 * four digits: on a kind that keeps a year of birth, 45 could be 1945 or
 * 2045, and nothing is guessed. Months count from 0 in the answer.
 */
export function typedDateOf(text: string, fullYear: boolean): CivilDay | null {
    const m = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
    if (!m) return null;
    if (fullYear && m[3].length === 2) return null;
    const month = parseInt(m[1], 10) - 1;
    const day = parseInt(m[2], 10);
    const year = m[3].length === 2 ? parseInt(m[3], 10) + 2000 : parseInt(m[3], 10);
    return isRealDay(year, month, day) ? { year, month, day } : null;
}

/**
 * A date as the date box writes it: "07/04/26", or with fullYear
 * "07/04/1945", as a year of birth is shown whole. Months count from 0.
 */
export function typedDateText(year: number, month: number, day: number, fullYear: boolean): string {
    const shownYear = fullYear ? String(year) : String(year % 100).padStart(2, '0');
    return `${String(month + 1).padStart(2, '0')}/${String(day).padStart(2, '0')}/${shownYear}`;
}
