// Tests for the holiday lists and how each date is found.
//
// The worked-out dates are checked against published calendars for five
// years. Months count from 0, so April is 3.

import {
    FEDERAL_HOLIDAY_IDS,
    HOLIDAYS,
    chosenDaysOn,
    holidayById,
    holidayDateIn,
    holidayDateIsEditableBit,
    holidayIsHeldIn,
    keptDaysIn,
    sanitizeEnteredHolidayDates,
    tickedHolidaysWithoutDate,
} from '../../modules/options/holidays/holiday-lists.ts';
import type { CivilDay } from '../../modules/options/holidays/holiday-lists.ts';
import { assert, assertSame, test } from './runner.ts';

function day(year: number, month: number, dayNumber: number): CivilDay {
    return { year, month, day: dayNumber };
}

function dateOf(id: string, year: number): CivilDay | null {
    const holiday = holidayById(id);
    assert(holiday !== undefined, `expected a holiday with id ${id}`);
    return holidayDateIn(holiday!, year);
}

/** Published first days, 2024 through 2028. */
const PUBLISHED: Record<string, CivilDay[]> = {
    easter: [day(2024, 2, 31), day(2025, 3, 20), day(2026, 3, 5), day(2027, 2, 28), day(2028, 3, 16)],
    'orthodox-easter': [day(2024, 4, 5), day(2025, 3, 20), day(2026, 3, 12), day(2027, 4, 2), day(2028, 3, 16)],
    'rosh-hashanah': [day(2024, 9, 3), day(2025, 8, 23), day(2026, 8, 12), day(2027, 9, 2), day(2028, 8, 21)],
    'yom-kippur': [day(2024, 9, 12), day(2025, 9, 2), day(2026, 8, 21), day(2027, 9, 11), day(2028, 8, 30)],
    passover: [day(2024, 3, 23), day(2025, 3, 13), day(2026, 3, 2), day(2027, 3, 22), day(2028, 3, 11)],
    hanukkah: [day(2024, 11, 26), day(2025, 11, 15), day(2026, 11, 5), day(2027, 11, 25), day(2028, 11, 13)],
};

export function runHolidayTests(): void {
    for (const [id, dates] of Object.entries(PUBLISHED)) {
        test(`${id} matches the published dates, 2024 through 2028`, () => {
            for (const expected of dates) {
                assertSame(dateOf(id, expected.year), expected, `${id} in ${expected.year}`);
            }
        });
    }

    test('The days that hang on Easter fall where calendars put them in 2026', () => {
        assertSame(dateOf('la-mardi-gras', 2026), day(2026, 1, 17), 'Mardi Gras');
        assertSame(dateOf('ash-wednesday', 2026), day(2026, 1, 18), 'Ash Wednesday');
        assertSame(dateOf('pr-holy-thursday', 2026), day(2026, 3, 2), 'Holy Thursday');
        assertSame(dateOf('good-friday', 2026), day(2026, 3, 3), 'Good Friday');
        assertSame(dateOf('vi-easter-monday', 2026), day(2026, 3, 6), 'Easter Monday');
    });

    test('The set weekdays fall where calendars put them in 2026', () => {
        assertSame(dateOf('federal-thanksgiving', 2026), day(2026, 10, 26), 'Thanksgiving');
        assertSame(dateOf('day-after-thanksgiving', 2026), day(2026, 10, 27), 'the Friday after');
        assertSame(dateOf('federal-memorial-day', 2026), day(2026, 4, 25), 'Memorial Day, the last Monday');
        assertSame(dateOf('mothers-day', 2026), day(2026, 4, 10), "Mother's Day");
    });

    test('North Carolina keeps a Saturday December 26 on the Monday when the Friday is Christmas', () => {
        const nc = holidayById('nc-day-after-christmas')!;
        assertSame(keptDaysIn(nc, 2026), [day(2026, 11, 26), day(2026, 11, 28)], 'kept Monday the 28th in 2026');
    });

    test('South Carolina\'s Confederate Memorial Day shows question marks from 2028', () => {
        const sc = holidayById('sc-confederate-memorial-day')!;
        assertSame(keptDaysIn(sc, 2026), [day(2026, 4, 10), day(2026, 4, 11)], 'a Sunday, kept Monday the 11th');
        assertSame(holidayDateIn(sc, 2027), day(2027, 4, 10), 'May 10 and the second Monday agree in 2027');
        assertSame(holidayDateIn(sc, 2028), null, 'they part in 2028: question marks');
        const typed = [{ holidayIdText: sc.holidayIdText, year: 2028, month: 4, day: 8 }];
        assertSame(holidayDateIn(sc, 2028, typed), day(2028, 4, 8), 'the person\'s typed date is used');
    });

    test('Election Day is the federal date in even years and question marks in odd ones', () => {
        assertSame(dateOf('election-day', 2026), day(2026, 10, 3), 'the Tuesday after the first Monday');
        assertSame(dateOf('election-day', 2027), null, 'odd year: question marks');
    });

    test('The days the sources cannot pin down show question marks', () => {
        for (const id of [
            'in-primary-election-day',
            'wv-primary-election-day',
            'la-lundi-gras',
            'va-half-day-before-thanksgiving',
            'ramadan',
            'diwali',
        ]) {
            assertSame(dateOf(id, 2027), null, `${id} has no date of its own`);
        }
    });

    test('Arizona\'s set days keep their date on a weekday and show question marks on a weekend', () => {
        // June 2: a Tuesday in 2026, a Saturday in 2029, a Sunday in 2030.
        assertSame(dateOf('az-native-american-day', 2026), day(2026, 5, 2), 'a weekday: its own date');
        assertSame(dateOf('az-native-american-day', 2029), null, 'a Saturday: question marks');
        assertSame(dateOf('az-native-american-day', 2030), null, 'a Sunday: question marks');
        // August 14 is a Friday in 2026 and a Saturday in 2027.
        assertSame(dateOf('az-navajo-code-talkers-day', 2026), day(2026, 7, 14), 'a weekday: its own date');
        assertSame(dateOf('az-navajo-code-talkers-day', 2027), null, 'a Saturday: question marks');
        // September 17 is a Thursday in 2026 and a Sunday in 2028.
        assertSame(dateOf('az-constitution-commemoration-day', 2026), day(2026, 8, 17), 'a weekday: its own date');
        assertSame(dateOf('az-constitution-commemoration-day', 2028), null, 'a Sunday: question marks');
        const code = holidayById('az-navajo-code-talkers-day')!;
        assertSame(keptDaysIn(code, 2026), [day(2026, 7, 14)], 'a weekday date is not moved');
        const typed = [{ holidayIdText: code.holidayIdText, year: 2027, month: 7, day: 16 }];
        assertSame(holidayDateIn(code, 2027, typed), day(2027, 7, 16), 'the person\'s typed day in a weekend year');
        assertSame(dateOf('az-american-family-day', 2026), day(2026, 7, 2), 'American Family Day, the first Sunday in August');
    });

    test('Delaware\'s Return Day shows question marks in even years and does not come up in odd ones', () => {
        const returnDay = holidayById('de-return-day')!;
        assert(holidayIsHeldIn(returnDay, 2026), 'held in an even year');
        assertSame(holidayDateIn(returnDay, 2026), null, 'an even year: question marks');
        const typed = [
            { holidayIdText: returnDay.holidayIdText, year: 2026, month: 10, day: 5 },
            { holidayIdText: returnDay.holidayIdText, year: 2027, month: 10, day: 4 },
        ];
        assertSame(holidayDateIn(returnDay, 2026, typed), day(2026, 10, 5), 'the person\'s typed day in an even year');
        assert(!holidayIsHeldIn(returnDay, 2027), 'not held in an odd year');
        assertSame(keptDaysIn(returnDay, 2027, typed), [], 'an odd year counts on no day');
        assertSame(sanitizeEnteredHolidayDates(typed).length, 1, 'a typed odd-year date is not kept');
        assert(holidayIsHeldIn(holidayById('federal-christmas')!, 2027), 'every other day is held every year');
    });

    test('A typed date wins over a worked-out date, but never over a set one', () => {
        const easter = holidayById('easter')!;
        const christmas = holidayById('federal-christmas')!;
        const typed = [
            { holidayIdText: 'easter', year: 2027, month: 3, day: 4 },
            { holidayIdText: 'federal-christmas', year: 2027, month: 11, day: 20 },
        ];
        assert(holidayDateIsEditableBit(easter), 'Easter is the person\'s to edit');
        assert(!holidayDateIsEditableBit(christmas), 'Christmas is set');
        assertSame(holidayDateIn(easter, 2027, typed), day(2027, 3, 4), 'the typed Easter');
        assertSame(holidayDateIn(christmas, 2027, typed), day(2027, 11, 25), 'Christmas stays the 25th');
    });

    test('A Saturday New Year\'s Day is kept on the Friday of the year before', () => {
        // 1 January 2022 was a Saturday; the federal day was Friday 31 December 2021.
        assertSame(
            chosenDaysOn(day(2021, 11, 31), { chosenHolidayIdList: ['federal-new-years-day'] }),
            ['federal-new-years-day'],
            'the kept Friday crosses into the year before',
        );
    });

    test('A ticked holiday with question marks is the one that stops a Save', () => {
        const idsOf = (list: readonly { holidayIdText: string }[]) => list.map((one) => one.holidayIdText);
        assertSame(idsOf(tickedHolidaysWithoutDate([], 2026)), [], 'nothing ticked, nothing missing');
        assertSame(
            idsOf(tickedHolidaysWithoutDate(['federal-christmas', 'easter'], 2026)),
            [],
            'a set date and a worked-out date are never missing',
        );
        assertSame(
            idsOf(tickedHolidaysWithoutDate(['ramadan', 'la-lundi-gras', 'federal-christmas'], 2026)),
            ['ramadan', 'la-lundi-gras'],
            'a moon holiday and a day the sources cannot pin down are missing until typed',
        );
        const typed = [{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }];
        assertSame(idsOf(tickedHolidaysWithoutDate(['ramadan'], 2026, typed)), [], 'this year\'s typed date fills it');
        assertSame(
            idsOf(tickedHolidaysWithoutDate(['ramadan'], 2027, typed)),
            ['ramadan'],
            'last year\'s typed date does not carry into the new year',
        );
        assertSame(idsOf(tickedHolidaysWithoutDate(['de-return-day'], 2027)), [], 'Return Day is not held in an odd year');
        assertSame(idsOf(tickedHolidaysWithoutDate(['de-return-day'], 2026)), ['de-return-day'], 'Return Day needs its date in an even year');
    });

    test('The lists hold 11 federal days, and every id is used once', () => {
        assertSame(FEDERAL_HOLIDAY_IDS.length, 11, 'eleven federal holidays');
        const ids = HOLIDAYS.map((holiday) => holiday.holidayIdText);
        assertSame(new Set(ids).size, ids.length, 'no id repeated');
    });
}
