// The dates and times written once in constants/dates.ts, which every page
// and the engine read.

import {
    dateText,
    dayKeyOf,
    dayThatExists,
    fullDateText,
    halfOfDay,
    isRealDay,
    isSameDate,
    monthDayText,
    noonOfDay,
    noonOfDayKey,
    noonOn,
    startOfDay,
    startOfDayAhead,
    twelveHourOf,
    twelveHourTime,
    twentyFourHourTime,
    weekdayDateText,
} from '../../constants/dates.ts';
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
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 10, 0, 0)), true, 'expected the day at midnight');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 10, 23, 59)), true, 'expected the day late in the evening');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 11, 11, 0, 0)), false, 'expected not the next day');
        assertSame(isSameDate(2026, 11, 10, new Date(2025, 11, 10, 12, 0)), false, 'expected not the same day a year before');
        assertSame(isSameDate(2026, 11, 10, new Date(2026, 10, 10, 12, 0)), false, 'expected not the same day a month before');
    });

    // The one fixed form the app saves a day in for itself.

    test('A saved day is written in the one fixed form, the day the moment falls on', () => {
        assertSame(dayKeyOf(new Date(2026, 11, 10, 9, 0)), '2026-12-10', 'expected December 10');
        assertSame(dayKeyOf(new Date(2027, 0, 5, 23, 30)), '2027-01-05', 'late evening is still that day');
        assertSame(dayKeyOf(new Date(2027, 0, 5, 0, 0)), '2027-01-05', 'midnight starts that day');
    });

    test('A saved day reads back as noon on the day it names', () => {
        assertSame(noonOfDayKey('2026-12-10'), noonOn(2026, 11, 10), 'expected December 10 at noon');
        assertSame(noonOfDayKey('2028-02-29'), noonOn(2028, 1, 29), 'expected a leap day in a leap year');
        assertSame(noonOfDayKey(dayKeyOf(new Date(2026, 2, 8, 3, 0))), noonOn(2026, 2, 8), 'expected the clock-change day');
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
        const now = new Date(2026, 11, 10, 9, 0);
        assertSame(dateText(new Date(2026, 10, 30, 12), now), 'Nov 30', 'expected no year this year');
        assertSame(dateText(new Date(2027, 0, 2, 12), now), 'Jan 2, 2027', 'expected the year next year');
        assertSame(dateText(new Date(2025, 11, 31, 12), now), 'Dec 31, 2025', 'expected the year last year');
    });

    test('A day reads with its weekday, and with its year when not this year\'s', () => {
        const now = new Date(2026, 11, 10, 9, 0);
        assertSame(weekdayDateText(new Date(2026, 11, 7, 12), now), 'Mon Dec 7', 'expected Monday December 7');
        assertSame(weekdayDateText(new Date(2027, 0, 4, 12), now), 'Mon Jan 4, 2027', 'expected the year next year');
    });
}
