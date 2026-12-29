// The dates and times written once in constants/dates.ts, which every page
// and the engine read.

import {
    calendarDaysBetween,
    civilDayAhead,
    civilDayOf,
    dateText,
    dateTextIn,
    dayKeyOf,
    fileStampOf,
    daysLater,
    dayThatExists,
    dayThatExistsOn,
    fullDateText,
    fullDayNameOf,
    fullWeekdayDateText,
    halfOfDay,
    hoursLater,
    isRealDay,
    isSameDate,
    minutesLater,
    monthAhead,
    monthDayText,
    nearestDayOnWeekday,
    paddedTwelveHourTime,
    hourStepped,
    minuteStepped,
    halfOfDayToggled,
    hourTensStepped,
    hourOnesStepped,
    minuteTensStepped,
    minuteOnesStepped,
    typedDateOf,
    typedDateText,
    NO_TIME_HOUR,
    NO_TIME_MINUTE,
    noonOfDay,
    noonOfDayKey,
    noonOn,
    nthWeekdayInMonth,
    sameCalendarDay,
    startOfDay,
    startOfDayAhead,
    timeOn,
    twelveHourOf,
    twelveHourTime,
    twelveHourTimeOf,
    timeOfDayOf,
    timeOfDayOrder,
    timeOfDayOrNoonOf,
    timeOfDayText,
    twentyFourHourTime,
    weekdayDateText,
    weekdayOf,
    weekdaysInMonth,
} from '../../constants/dates.ts';
import { appFileName } from '../../constants/page-names.ts';
import { assertSame, test } from './runner.ts';

export function runDatesTests(): void {
    test('A time reads the way the app writes it', () => {
        assertSame(twelveHourTime(14, 5), '2:05 PM', 'expected an afternoon time');
        assertSame(twelveHourTime(9, 30), '9:30 AM', 'expected a morning time, the hour not padded');
    });

    test('Midnight and noon both read as twelve', () => {
        assertSame(twelveHourTime(0, 0), '12:00 AM', 'expected midnight');
        assertSame(twelveHourTime(12, 0), '12:00 PM', 'expected noon');
    });

    test('The last minute of the day is in the evening', () => {
        assertSame(twelveHourTime(23, 59), '11:59 PM', 'expected one minute to midnight');
    });

    test('Every hour of the day has its 12-hour face and its half', () => {
        const faces = Array.from({ length: 24 }, (_, hour) => `${twelveHourOf(hour)} ${halfOfDay(hour)}`);
        assertSame(faces, [
            '12 AM', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM',
            '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM', '9 PM', '10 PM', '11 PM',
        ], 'expected each hour on the clock face');
    });

    test('A log line writes its time on the 24-hour clock, two digits each', () => {
        assertSame(twentyFourHourTime(9, 5), '09:05', 'expected a morning time with the zero in front');
        assertSame(twentyFourHourTime(14, 30), '14:30', 'expected an afternoon time');
        assertSame(twentyFourHourTime(0, 0), '00:00', 'expected midnight');
    });

    test('A file\'s name carries the day and the 24-hour time, with no colon', () => {
        assertSame(fileStampOf(new Date(2026, 11, 10, 9, 5).getTime()), '2026-12-10-0905', 'expected the morning, zeros in front');
        assertSame(fileStampOf(new Date(2027, 0, 5, 23, 30).getTime()), '2027-01-05-2330', 'expected the late evening');
        assertSame(
            appFileName('Backup', new Date(2026, 11, 10, 9, 5).getTime()),
            'Daily-Reminders-Backup-2026-12-10-0905.json',
            'a file the app makes is named with the app\'s name, what it is, and the stamp',
        );
    });

    test('A saved time of day counts only with both its hour and its minute', () => {
        assertSame(timeOfDayOf({ hour: 0, minute: 0 }), { hour: 0, minute: 0 }, 'midnight is a time');
        assertSame(timeOfDayOf({ hour: 9 }), null, 'an hour alone is not');
        assertSame(timeOfDayOf({ minute: 30 }), null, 'a minute alone is not');
        assertSame(timeOfDayOf({ hour: null, minute: null }), null, 'no time is none');
    });

    test('A saved time of day, or noon when there is none', () => {
        assertSame(timeOfDayOrNoonOf({ hour: 7, minute: 45 }), { hour: 7, minute: 45 }, 'its own time');
        assertSame(timeOfDayOrNoonOf({}), { hour: NO_TIME_HOUR, minute: NO_TIME_MINUTE }, 'none is noon');
        assertSame(timeOfDayOrNoonOf({ hour: 9 }), { hour: NO_TIME_HOUR, minute: NO_TIME_MINUTE }, 'an hour alone is noon, as no time');
    });

    test('A saved time of day is written the 12-hour way, or not at all', () => {
        assertSame(timeOfDayText({ hour: 14, minute: 5 }), '2:05 PM', 'an afternoon time');
        assertSame(timeOfDayText({ hour: 14 }), '', 'an hour alone is no time');
        assertSame(timeOfDayText({}), '', 'no time is nothing');
    });

    test('Two times of day are put in order by the hour, then the minute', () => {
        assertSame(Math.sign(timeOfDayOrder({ hour: 8, minute: 59 }, { hour: 9, minute: 0 })), -1, 'the earlier hour first');
        assertSame(Math.sign(timeOfDayOrder({ hour: 9, minute: 30 }, { hour: 9, minute: 5 })), 1, 'the same hour, by the minute');
        assertSame(timeOfDayOrder({ hour: 0, minute: 0 }, { hour: 0, minute: 0 }), 0, 'the same time');
    });

    test('Noon on a day is twelve o\'clock on that day', () => {
        const noon = new Date(noonOn(2026, 11, 10));
        assertSame(
            [noon.getFullYear(), noon.getMonth(), noon.getDate(), noon.getHours(), noon.getMinutes()],
            [2026, 11, 10, 12, 0],
            'expected December 10 at noon',
        );
    });

    test('Any moment of a day gives that same day\'s noon', () => {
        const noon = noonOn(2026, 11, 10);
        assertSame(noonOfDay(new Date(2026, 11, 10, 0, 1).getTime()), noon, 'expected noon from just after midnight');
        assertSame(noonOfDay(new Date(2026, 11, 10, 23, 59).getTime()), noon, 'expected noon from just before midnight');
    });

    test('Noon stays on its own day across a clock change', () => {
        // March 8, 2026 and November 1, 2026 are the clock-change days where the clocks move.
        for (const [month, day] of [[2, 8], [10, 1]]) {
            const noon = new Date(noonOn(2026, month, day));
            assertSame([noon.getMonth(), noon.getDate(), noon.getHours()], [month, day, 12], 'expected noon on the change day');
        }
    });

    test('A day starts at its midnight, from any moment in it', () => {
        const midnight = new Date(2026, 11, 10).getTime();
        assertSame(startOfDay(new Date(2026, 11, 10, 0, 0).getTime()), midnight, 'expected midnight from midnight');
        assertSame(startOfDay(new Date(2026, 11, 10, 23, 59).getTime()), midnight, 'expected midnight from late evening');
    });

    test('The next day starts at its own midnight, across a month and a year', () => {
        assertSame(startOfDayAhead(new Date(2026, 11, 10, 15, 0).getTime(), 1), new Date(2026, 11, 11).getTime(), 'expected December 11');
        assertSame(startOfDayAhead(new Date(2026, 11, 31, 23, 0).getTime(), 1), new Date(2027, 0, 1).getTime(), 'expected New Year\'s Day');
        assertSame(startOfDayAhead(new Date(2026, 11, 10, 9, 0).getTime(), 7), new Date(2026, 11, 17).getTime(), 'expected a week on');
    });

    test('The next day starts at midnight across a clock change', () => {
        // March 8 and November 1, 2026 are the days the clocks move.
        for (const [month, day] of [[2, 7], [2, 8], [10, 1], [10, 2]]) {
            const next = new Date(startOfDayAhead(new Date(2026, month, day, 12).getTime(), 1));
            assertSame([next.getDate(), next.getHours(), next.getMinutes()], [day + 1, 0, 0], 'expected the next midnight');
        }
    });

    test('A saved date is the day it names, at any hour, and no other day', () => {
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 10, 0, 0).getTime()), true, 'expected the day at midnight');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 10, 23, 59).getTime()), true, 'expected the day late in the evening');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 11, 0, 0).getTime()), false, 'expected not the next day');
        assertSame(isSameDate(2026, 11, 10, new Date(2025, 11, 10, 12, 0).getTime()), false, 'expected not the same day a year before');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 10, 10, 12, 0).getTime()), false, 'expected not the same day a month before');
    });

    // The one fixed form the app saves a day in for itself.

    test('A saved day is written in the one fixed form, the day the moment falls on', () => {
        assertSame(dayKeyOf(new Date(2026, 11, 10, 9, 0).getTime()), '2026-12-10', 'expected December 10');
        assertSame(dayKeyOf(new Date(2027, 0, 5, 23, 30).getTime()), '2027-01-05', 'late evening is still that day');
        assertSame(dayKeyOf(new Date(2027, 0, 5, 0, 0).getTime()), '2027-01-05', 'midnight starts that day');
    });

    test('A saved day reads back as noon on the day it names', () => {
        assertSame(noonOfDayKey('2026-12-10'), noonOn(2026, 11, 10), 'expected December 10 at noon');
        assertSame(noonOfDayKey('2028-02-29'), noonOn(2028, 1, 29), 'expected a leap day in a leap year');
        assertSame(noonOfDayKey(dayKeyOf(new Date(2026, 2, 8, 3, 0).getTime())), noonOn(2026, 2, 8), 'expected the clock-change day');
    });

    test('A saved day that is not the fixed form reads back as nothing', () => {
        assertSame(noonOfDayKey('12/10/2026'), null, 'expected nothing from a date written another way');
        assertSame(noonOfDayKey('2027-02-29'), null, 'expected nothing from a leap day outside a leap year');
        assertSame(noonOfDayKey('2026-13-01'), null, 'expected nothing from a month that does not exist');
        assertSame(noonOfDayKey(''), null, 'expected nothing from nothing');
    });

    test('A real day is one the calendar has', () => {
        assertSame(isRealDay(2026, 11, 31), true, 'expected December 31');
        assertSame(isRealDay(2028, 1, 29), true, 'expected February 29 in a leap year');
        assertSame(isRealDay(2027, 1, 29), false, 'expected no February 29 outside a leap year');
        assertSame(isRealDay(2026, 3, 31), false, 'expected no April 31');
        assertSame(isRealDay(2026, 12, 1), false, 'expected no thirteenth month');
        assertSame(isRealDay(2026, 0, 0), false, 'expected no day 0');
        assertSame(isRealDay(2026, 0, 1.5), false, 'expected no part of a day');
    });

    test('A day past its month\'s end is the month\'s last day', () => {
        assertSame(dayThatExists(2027, 1, 31), 28, 'expected February 28');
        assertSame(dayThatExists(2028, 1, 31), 29, 'expected February 29 in a leap year');
        assertSame(dayThatExists(2026, 3, 31), 30, 'expected April 30');
        assertSame(dayThatExists(2026, 0, 31), 31, 'expected January 31 to stay');
        assertSame(dayThatExists(2026, 1, 15), 15, 'expected a day inside the month to stay');
        assertSame(dayThatExistsOn({ year: 2027, month: 1, day: 31 }), { year: 2027, month: 1, day: 28 }, 'as a calendar day, February 28');
        assertSame(dayThatExistsOn({ year: 2026, month: 1, day: 15 }), { year: 2026, month: 1, day: 15 }, 'as a calendar day, a day inside the month stays');
    });

    // The dates the pages write.

    test('A month and day read the way the pages write them', () => {
        assertSame(monthDayText(11, 9), 'Dec 9', 'expected December 9');
        assertSame(monthDayText(0, 31), 'Jan 31', 'expected January 31');
    });

    test('A full date reads the way the pages write it', () => {
        assertSame(fullDateText(2026, 11, 5), 'Dec 5, 2026', 'expected December 5, 2026');
    });

    test('A full date past its month\'s end is written as the month\'s last day', () => {
        assertSame(fullDateText(2027, 1, 31), 'Feb 28, 2027', 'expected February 28');
        assertSame(fullDateText(2028, 1, 31), 'Feb 29, 2028', 'expected February 29 in a leap year');
        assertSame(fullDateText(2026, 3, 31), 'Apr 30, 2026', 'expected April 30');
    });

    test('A date this year leaves the year off, and one in another year keeps it', () => {
        const now = new Date(2026, 11, 10, 9, 0).getTime();
        assertSame(dateText(new Date(2026, 10, 30, 12).getTime(), now), 'Nov 30', 'expected no year this year');
        assertSame(dateText(new Date(2027, 0, 2, 12).getTime(), now), 'Jan 2, 2027', 'expected the year next year');
        assertSame(dateText(new Date(2025, 11, 31, 12).getTime(), now), 'Dec 31, 2025', 'expected the year last year');
    });

    test('A day in the year a page shows leaves the year off, and one in another keeps it', () => {
        assertSame(dateTextIn({ year: 2026, month: 2, day: 3 }, 2026), 'Mar 3', 'expected no year in the page\'s year');
        assertSame(dateTextIn({ year: 2027, month: 2, day: 3 }, 2026), 'Mar 3, 2027', 'expected the year in another');
    });

    test('A moment\'s time reads the way the app writes it, midnight and noon as twelve', () => {
        assertSame(twelveHourTimeOf(new Date(2026, 7, 21, 8, 5).getTime()), '8:05 AM', 'expected a morning time');
        assertSame(twelveHourTimeOf(new Date(2026, 7, 21, 0, 0).getTime()), '12:00 AM', 'expected midnight');
        assertSame(twelveHourTimeOf(new Date(2026, 7, 21, 12, 0).getTime()), '12:00 PM', 'expected noon');
        assertSame(twelveHourTimeOf(new Date(2026, 7, 21, 16, 15).getTime()), '4:15 PM', 'expected an afternoon time');
    });

    test('A day reads with its weekday and month written out', () => {
        assertSame(fullWeekdayDateText(new Date(2026, 7, 21, 10, 0).getTime()), 'Friday, August 21', 'expected Friday, August 21');
        assertSame(fullWeekdayDateText(new Date(2026, 11, 13, 23, 59).getTime()), 'Sunday, December 13', 'expected late on a Sunday');
        assertSame(fullDayNameOf(new Date(2026, 10, 26, 0, 0).getTime()), 'Thursday', 'expected Thanksgiving at midnight a Thursday');
    });

    test('A day reads with its weekday, and with its year when not this year\'s', () => {
        const now = new Date(2026, 11, 10, 9, 0).getTime();
        assertSame(weekdayDateText(new Date(2026, 11, 7, 12).getTime(), now), 'Mon Dec 7', 'expected Monday December 7');
        assertSame(weekdayDateText(new Date(2027, 0, 4, 12).getTime(), now), 'Mon Jan 4, 2027', 'expected the year next year');
    });

    // ---- the calendar sums ----

    test('A moment\'s calendar day is the day the phone shows, at any hour', () => {
        assertSame(civilDayOf(new Date(2026, 11, 10, 0, 0).getTime()), { year: 2026, month: 11, day: 10 }, 'expected the day at midnight');
        assertSame(civilDayOf(new Date(2026, 11, 10, 23, 59).getTime()), { year: 2026, month: 11, day: 10 }, 'expected the day late in the evening');
    });

    test('A time of day on a calendar day is that moment, and a time the spring change skips comes an hour on', () => {
        assertSame(timeOn({ year: 2026, month: 11, day: 10 }, 9, 15), new Date(2026, 11, 10, 9, 15).getTime(), 'expected 9:15 that day');
        const skipped = new Date(timeOn({ year: 2026, month: 2, day: 8 }, 2, 30));
        assertSame([skipped.getDate(), skipped.getHours(), skipped.getMinutes()], [8, 3, 30], 'expected 3:30 on the change day');
    });

    test('A day so many days away crosses a month, a year and a clock change, forward and back', () => {
        assertSame(civilDayAhead({ year: 2026, month: 11, day: 31 }, 1), { year: 2027, month: 0, day: 1 }, 'expected New Year\'s Day');
        assertSame(civilDayAhead({ year: 2026, month: 2, day: 1 }, -1), { year: 2026, month: 1, day: 28 }, 'expected the last of February');
        assertSame(civilDayAhead({ year: 2026, month: 2, day: 7 }, 2), { year: 2026, month: 2, day: 9 }, 'expected two days across the spring change');
        assertSame(civilDayAhead({ year: 2026, month: 10, day: 2 }, -2), { year: 2026, month: 9, day: 31 }, 'expected two days back across the autumn change');
        assertSame(civilDayAhead({ year: 2026, month: 11, day: 10 }, 0), { year: 2026, month: 11, day: 10 }, 'expected the day itself');
    });

    test('The days from one day to another count calendar days, across a clock change, forward and back', () => {
        assertSame(calendarDaysBetween(new Date(2026, 11, 10, 23, 59).getTime(), new Date(2026, 11, 11, 0, 0).getTime()), 1, 'expected one day for a minute across midnight');
        assertSame(calendarDaysBetween(new Date(2026, 11, 10, 0, 0).getTime(), new Date(2026, 11, 10, 23, 59).getTime()), 0, 'expected the same day');
        assertSame(calendarDaysBetween(new Date(2026, 2, 7, 0, 0).getTime(), new Date(2026, 2, 10, 0, 0).getTime()), 3, 'expected three days across the spring change');
        assertSame(calendarDaysBetween(new Date(2026, 9, 31, 0, 0).getTime(), new Date(2026, 10, 3, 0, 0).getTime()), 3, 'expected three days across the autumn change');
        assertSame(calendarDaysBetween(new Date(2027, 0, 1, 12, 0).getTime(), new Date(2026, 11, 31, 12, 0).getTime()), -1, 'expected one day back across the year');
    });

    test('A month so many months away carries the year, forward and back', () => {
        assertSame(monthAhead(2026, 10, 3), { year: 2027, month: 1 }, 'expected February 2027');
        assertSame(monthAhead(2026, 1, -3), { year: 2025, month: 10 }, 'expected November 2025');
        assertSame(monthAhead(2026, 0, -24), { year: 2024, month: 0 }, 'expected two years back');
    });

    test('A day\'s weekday counts from Sunday', () => {
        assertSame(weekdayOf({ year: 2026, month: 11, day: 13 }), 0, 'expected December 13, 2026 a Sunday');
        assertSame(weekdayOf({ year: 2026, month: 10, day: 26 }), 4, 'expected Thanksgiving 2026 a Thursday');
    });

    test('A month\'s days on a weekday, and the nth or the last of them', () => {
        assertSame(weekdaysInMonth(2026, 10, 4), [5, 12, 19, 26], 'expected the Thursdays of November 2026');
        assertSame(nthWeekdayInMonth(2026, 10, 4, 4), 26, 'expected the fourth Thursday');
        assertSame(nthWeekdayInMonth(2026, 4, 1, -1), 25, 'expected the last Monday in May 2026');
        assertSame(nthWeekdayInMonth(2026, 10, 4, 5), null, 'expected no fifth Thursday');
        assertSame(nthWeekdayInMonth(2026, 10, 4, 0), null, 'expected nothing for a count of nought');
    });

    test('So many minutes later is elapsed time, so the clock reads an hour more across the spring change', () => {
        const from = new Date(2026, 11, 10, 9, 15).getTime();
        assertSame(minutesLater(from, 90), new Date(2026, 11, 10, 10, 45).getTime(), 'expected an hour and a half on');
        assertSame(minutesLater(from, -15), new Date(2026, 11, 10, 9, 0).getTime(), 'expected a quarter of an hour back');
        const beforeChange = new Date(2026, 2, 8, 1, 30).getTime();
        const after = new Date(minutesLater(beforeChange, 60));
        assertSame([after.getHours(), after.getMinutes()], [3, 30], 'expected 3:30, an hour of elapsed time across the skipped hour');
    });

    test('So many hours later is elapsed time, counted through the minutes', () => {
        const from = new Date(2026, 11, 10, 9, 15).getTime();
        assertSame(hoursLater(from, 2), new Date(2026, 11, 10, 11, 15).getTime(), 'expected two hours on');
        assertSame(hoursLater(from, -1), new Date(2026, 11, 10, 8, 15).getTime(), 'expected an hour back');
        const beforeChange = new Date(2026, 2, 8, 1, 30).getTime();
        const after = new Date(hoursLater(beforeChange, 1));
        assertSame([after.getHours(), after.getMinutes()], [3, 30], 'expected 3:30, an hour of elapsed time across the skipped hour');
    });

    test('So many days later keeps the time of day, to the second, across a clock change', () => {
        const from = new Date(2026, 2, 7, 9, 15, 42, 500).getTime();
        assertSame(daysLater(from, 2), new Date(2026, 2, 9, 9, 15, 42, 500).getTime(), 'expected Monday at the same time');
        assertSame(daysLater(from, -7), new Date(2026, 1, 28, 9, 15, 42, 500).getTime(), 'expected a week back, across the month');
    });

    test('Two moments are the same day only when the phone shows the same date', () => {
        assertSame(sameCalendarDay(new Date(2026, 11, 10, 0, 0).getTime(), new Date(2026, 11, 10, 23, 59).getTime()), true, 'expected one day');
        assertSame(sameCalendarDay(new Date(2026, 11, 10, 23, 59).getTime(), new Date(2026, 11, 11, 0, 0).getTime()), false, 'expected two days');
    });

    test('The picker writes the padded 12-hour time', () => {
        assertSame(paddedTwelveHourTime(14, 5), '02:05 PM', 'expected the hour padded');
        assertSame(paddedTwelveHourTime(0, 0), '12:00 AM', 'expected midnight as 12 AM');
        assertSame(paddedTwelveHourTime(12, 30), '12:30 PM', 'expected noon as 12 PM');
    });

    test('The hour arrow crosses noon and midnight, swapping AM and PM where it must', () => {
        assertSame(hourStepped(12, -1), 11, 'expected 12:00 PM down to be 11:00 AM, not 11:00 PM');
        assertSame(hourStepped(11, 1), 12, 'expected 11 AM up to be noon');
        assertSame(hourStepped(23, 1), 0, 'expected 11 PM up to be midnight');
        assertSame(hourStepped(0, -1), 23, 'expected midnight down to be 11 PM');
    });

    test('The minute arrow wraps within the hour', () => {
        assertSame(minuteStepped(59, 1), 0, 'expected 59 up to wrap to 0');
        assertSame(minuteStepped(0, -1), 59, 'expected 0 down to wrap to 59');
    });

    test('The AM/PM arrow is the same clock time in the other half of the day', () => {
        assertSame(halfOfDayToggled(9), 21, 'expected 9 AM to 9 PM');
        assertSame(halfOfDayToggled(21), 9, 'expected 9 PM to 9 AM');
        assertSame(halfOfDayToggled(12), 0, 'expected noon to midnight');
    });

    test('The digit wheels keep the hour a real 24-hour time', () => {
        assertSame(hourTensStepped(9, 1), 19, 'expected the tens up from 09 to 19');
        assertSame(hourTensStepped(19, 1), 23, 'expected 19 up to clamp the ones: 23, not 29');
        assertSame(hourTensStepped(23, 1), 3, 'expected 23 up to wrap to 03');
        assertSame(hourTensStepped(3, -1), 23, 'expected 03 down to wrap to 23');
        assertSame(hourOnesStepped(23, 1), 20, 'expected the ones at 23 to wrap within 0 to 3');
        assertSame(hourOnesStepped(20, -1), 23, 'expected the ones at 20 down to be 23');
        assertSame(hourOnesStepped(19, 1), 10, 'expected the ones at 19 to wrap to 10');
        assertSame(minuteTensStepped(55, 1), 5, 'expected the tens at 55 to wrap to 05');
        assertSame(minuteOnesStepped(59, 1), 50, 'expected the ones at 59 to wrap to 50');
    });

    test('A typed date is read as the box reads it, and only a real day counts', () => {
        assertSame(typedDateOf('7/4/26', false), { year: 2026, month: 6, day: 4 }, 'expected single digits taken');
        assertSame(typedDateOf('07/04/1945', false), { year: 1945, month: 6, day: 4 }, 'expected a four-digit year taken');
        assertSame(typedDateOf('07/04/45', false), { year: 2045, month: 6, day: 4 }, 'expected a two-digit year to mean 2000 and up');
        assertSame(typedDateOf('02/30/26', false), null, 'expected no February 30');
        assertSame(typedDateOf('13/01/26', false), null, 'expected no month 13');
        assertSame(typedDateOf('pills', false), null, 'expected words to be no date');
    });

    test('On a kind that keeps a year of birth, a two-digit year is not guessed at', () => {
        assertSame(typedDateOf('07/04/45', true), null, 'expected 45 refused: 1945 or 2045 is not guessed');
        assertSame(typedDateOf('07/04/1945', true), { year: 1945, month: 6, day: 4 }, 'expected the full year taken');
    });

    test('The date box writes two-digit years, and whole years for a year of birth', () => {
        assertSame(typedDateText(2026, 6, 4, false), '07/04/26', 'expected the short year');
        assertSame(typedDateText(1945, 6, 4, true), '07/04/1945', 'expected the year of birth whole');
    });

    test('The nearest day on a weekday counts the day itself, forward or back, and none for no weekday', () => {
        const thursday = { year: 2026, month: 10, day: 26 };
        assertSame(nearestDayOnWeekday(thursday, [4], 1), thursday, 'expected the Thursday itself');
        assertSame(nearestDayOnWeekday(thursday, [1], 1), { year: 2026, month: 10, day: 30 }, 'expected the Monday after');
        assertSame(nearestDayOnWeekday(thursday, [1], -1), { year: 2026, month: 10, day: 23 }, 'expected the Monday before');
        assertSame(nearestDayOnWeekday(thursday, [6, 0], 1), { year: 2026, month: 10, day: 28 }, 'expected the nearer of Saturday and Sunday');
        assertSame(nearestDayOnWeekday(thursday, [9], 1), null, 'expected none for a number that is no weekday');
    });
}
