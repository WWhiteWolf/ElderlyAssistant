// The dates and times written once in constants/dates.ts, which every page
// and the engine read.

import { halfOfDay, isSameDate, noonOfDay, noonOn, startOfDay, startOfDayAhead, twelveHourOf, twelveHourTime, twentyFourHourTime, yesterdaysPhoneDate } from '../../constants/dates.ts';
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

    test('Yesterday is the day before, written as the phone writes a date', () => {
        const now = new Date(2026, 11, 10, 0, 30).getTime();
        assertSame(yesterdaysPhoneDate(now), new Date(2026, 11, 9, 12).toLocaleDateString(), 'expected December 9');
        const newYear = new Date(2027, 0, 1, 23, 30).getTime();
        assertSame(yesterdaysPhoneDate(newYear), new Date(2026, 11, 31, 12).toLocaleDateString(), 'expected New Year\'s Eve');
    });
}
