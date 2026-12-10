// Tests that Save writes from the table.

import { assembleFormItem, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionSettings } from '../../modules/option-cases.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import { assert, assertSame, test } from './runner.ts';

function parts(changes: Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>): AssembleFormParts {
    const pendingDate = changes.pendingDate ?? new Date(2026, 5, 10, 9, 30, 0, 0);
    return {
        existing: null,
        id: 'i1',
        name: 'Take the tablets',
        pendingDay: 2,
        pendingTime: new Date(2026, 5, 10, 8, 15, 0, 0),
        pendingDate,
        timeSet: true,
        reminders: [{ id: 'r1', amount: 30, unit: 'minutes', kind: 'offset' }],
        intervalMonths: 6,
        quarterlyStep: 'none',
        optionSettings: emptyOptionSettings(),
        optionValues: emptyOptionValues(),
        note: '',
        ...changes,
    };
}

export function runAssembleFormTests(): void {
    test('Daily with a time keeps hour and minute and has no date and no reminders', () => {
        const next = assembleFormItem(parts({
            editKind: 'daily',
            pendingTime: new Date(2026, 5, 10, 8, 15, 0, 0),
        }));
        assertSame(
            [next.hour, next.minute, next.year, next.month, next.day, next.reminders],
            [8, 15, undefined, undefined, undefined, undefined],
            'Daily keeps the time and drops date and chips',
        );
    });

    test('Weekly writes the weekday in day and has no year', () => {
        const next = assembleFormItem(parts({ editKind: 'weekly', pendingDay: 2 }));
        assertSame(
            [next.day, next.year, next.month],
            [2, undefined, undefined],
            'Weekly’s day is the weekday, not a calendar date',
        );
    });

    test('Monthly with no weekday pattern writes the calendar date', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            pendingDate: new Date(2026, 5, 10, 9, 30, 0, 0),
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 5, 10],
            'a dated Monthly keeps the date',
        );
    });

    test('Monthly Save in February keeps a 31st as the 31st', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            existing: {
                id: 'i1',
                kind: 'monthly',
                label: 'The 31st',
                year: 2026,
                month: 1,
                day: 31,
                hour: 12,
                minute: 0,
            },
            pendingDate: new Date(2026, 1, 28, 12, 0, 0, 0),
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 1, 31],
            'the picker can only show the 28th; Save must not turn the series into a 28th',
        );
    });

    test('Monthly Save writes a day that was actually changed', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            existing: {
                id: 'i1',
                kind: 'monthly',
                label: 'The 31st',
                year: 2026,
                month: 1,
                day: 31,
                hour: 12,
                minute: 0,
            },
            pendingDate: new Date(2026, 1, 15, 12, 0, 0, 0),
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 1, 15],
            'picking a real other day is a new series day',
        );
    });

    test('Dated cadence Save keeps its calendar anchor under a second Thursday', () => {
        const kinds = ['monthly', 'quarterly', 'yearly'] as const;
        const saved = kinds.map((editKind) => assembleFormItem(parts({
            editKind,
            pendingDate: new Date(2026, 5, 10, 9, 30, 0, 0),
            optionValues: { ...emptyOptionValues(), secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 } },
        })));
        assertSame(
            saved.map((next) => [
                next.year,
                next.month,
                next.day,
                next.weekdayOrdinal ?? null,
                next.ordinalWeekday ?? null,
            ]),
            [
                [2026, 5, 10, 2, 4],
                [2026, 5, 10, null, null],
                [2026, 5, 10, null, null],
            ],
            'Monthly keeps the numbered weekday; Quarterly and Yearly keep the date only',
        );
    });

    test('Dated cadence Save keeps its calendar anchor under a Wednesday after', () => {
        const kinds = ['monthly', 'quarterly', 'yearly'] as const;
        const saved = kinds.map((editKind) => assembleFormItem(parts({
            editKind,
            pendingDate: new Date(2026, 5, 10, 9, 30, 0, 0),
            optionValues: { ...emptyOptionValues(), wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 } },
        })));
        assertSame(
            saved.map((next) => [
                next.year,
                next.month,
                next.day,
                next.afterWeekday ?? null,
                next.afterDayCount ?? null,
            ]),
            [
                [2026, 5, 10, 3, 6],
                [2026, 5, 10, null, null],
                [2026, 5, 10, null, null],
            ],
            'Monthly keeps Wednesday after the 6th; Quarterly and Yearly keep the date only',
        );
    });

    test('Monthly Save never writes both exclusive weekday patterns', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            optionValues: {
                ...emptyOptionValues(),
                secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [
                next.year,
                next.month,
                next.day,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
            ],
            [2026, 5, 10, undefined, undefined, undefined, undefined],
            'both complete is not an allowed saved case; the calendar anchor remains',
        );
    });

    test('Quarterly none writes intervalMonths 3 and no intervalDays', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'none',
            intervalMonths: 6,
        }));
        assertSame(
            [next.intervalMonths, next.intervalDays],
            [3, undefined],
            'no chip is every three months',
        );
    });

    test('Quarterly 90 writes intervalDays 90 and no intervalMonths', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'days90',
        }));
        assertSame(
            [next.intervalDays, next.intervalMonths],
            [90, undefined],
            'a day chip is the only step',
        );
    });

    test('Quarterly 90 Save drops both weekday patterns', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'days90',
            optionSettings: { ...emptyOptionSettings(), holidayMove: 'after' },
            optionValues: {
                ...emptyOptionValues(),
                secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [
                next.intervalDays,
                next.holidayMove,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
            ],
            [90, 'after', undefined, undefined, undefined, undefined],
            'a day chip keeps Holidays and does not save a weekday pattern',
        );
    });

    test('Appointments always write a date', () => {
        const next = assembleFormItem(parts({
            editKind: 'appointments',
            pendingDate: new Date(2026, 5, 10, 12, 0, 0, 0),
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 5, 10],
            'Appointments require a date',
        );
    });

    test('Appointments always write a time', () => {
        const next = assembleFormItem(parts({
            editKind: 'appointments',
            pendingDate: new Date(2026, 5, 10, 12, 0, 0, 0),
            timeSet: false,
        }));
        assertSame(
            [next.hour, next.minute, next.reminders?.length],
            [12, 0, 1],
            'an Appointment must have a time, and keeps its before chips (#161-new)',
        );
    });

    test('Birthdays always write a date', () => {
        const next = assembleFormItem(parts({
            editKind: 'birthdays',
            pendingDate: new Date(1948, 5, 10, 12, 0, 0, 0),
            nowMs: new Date(2026, 4, 1, 9, 0, 0, 0).getTime(),
        }));
        assertSame(
            [next.year, next.month, next.day, next.birthYear],
            [2026, 5, 10, 1948],
            'Birthdays write the birthdate and derive the next fire',
        );
    });

    test('Birthdays Save keeps no Holidays and stays outside the monthly weekday group', () => {
        const next = assembleFormItem(parts({
            editKind: 'birthdays',
            optionSettings: { ...emptyOptionSettings(), holidayMove: 'after' },
            optionValues: {
                ...emptyOptionValues(),
                secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [
                next.holidayMove,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
            ],
            [undefined, undefined, undefined, undefined, undefined],
            'Holidays came off Birthdays (174-new), and they do not enter the dated cadence exclusive group',
        );
    });

    test('ifTimeSet with no time keeps clock chips and drops offset chips', () => {
        const next = assembleFormItem(parts({
            editKind: 'birthdays',
            timeSet: false,
            reminders: [
                { id: 'r1', amount: 30, unit: 'minutes', kind: 'offset' },
                { id: 'r2', amount: 0, unit: 'days', kind: 'clock', daysBefore: 0, timeOfDay: 'morning' },
            ],
        }));
        assertSame(
            next.reminders?.map((one) => one.id),
            ['r2'],
            'offset chips need a time; clock chips use the date',
        );
    });

    test('A new Birthday writes the year of birth from the date', () => {
        const next = assembleFormItem(parts({
            editKind: 'birthdays',
            existing: null,
            pendingDate: new Date(1948, 5, 10, 12, 0, 0, 0),
            nowMs: new Date(2026, 8, 13, 18, 0, 0, 0).getTime(),
        }));
        assertSame(next.birthYear, 1948, 'New keeps the year they were born');
        assertSame(next.year, 2027, 'the next fire is derived from the birthdate');
        assertSame([next.month, next.day], [5, 10], 'month and day stay the birthdate');
    });

    test('Save on an existing Birthday does not move the year of birth', () => {
        const next = assembleFormItem(parts({
            editKind: 'birthdays',
            existing: {
                id: 'i1',
                kind: 'birthdays',
                label: 'Pat Smith',
                year: 2026,
                month: 5,
                day: 10,
                birthYear: 1948,
            },
            pendingDate: new Date(1948, 5, 10, 12, 0, 0, 0),
            nowMs: new Date(2026, 8, 13, 18, 0, 0, 0).getTime(),
        }));
        assertSame(next.birthYear, 1948, 'the year of birth stays the birthdate');
        assertSame(next.year, 2027, 'Save derives the next fire; it does not write the birth year as the setting');
    });

    test('Appointments do not keep a year of birth', () => {
        const next = assembleFormItem(parts({
            editKind: 'appointments',
            pendingDate: new Date(1948, 5, 10, 12, 0, 0, 0),
        }));
        assert(!('birthYear' in next), 'Appointments have no birth year');
    });

    test('Bucket List has no date, no time, and no reminders', () => {
        const next = assembleFormItem(parts({
            editKind: 'bucketlist',
            existing: {
                id: 'i1',
                kind: 'bucketlist',
                label: 'Call Pat',
                shadeCalendar: true,
            },
            optionSettings: { ...emptyOptionSettings(), holidayMove: 'before' },
            optionValues: {
                ...emptyOptionValues(),
                timezone: { heldZone: 'America/New_York' },
                secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [next.year, next.month, next.day, next.hour, next.minute, next.reminders],
            [undefined, undefined, undefined, undefined, undefined, undefined],
            'Bucket List keeps name and Done only',
        );
        assertSame(
            [
                next.holidayMove,
                next.floatsWithPhone,
                next.dueTimeZoneText,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
                next.shadeCalendar,
            ],
            [undefined, undefined, undefined, undefined, undefined, undefined, undefined, true],
            'Save strips every disallowed Options field and leaves inert shade history alone',
        );
        assert(!('hour' in next) && !('reminders' in next), 'dropped fields are gone, not left empty');
    });

    test('Daily Save keeps its allowed time zone and strips other Options', () => {
        const next = assembleFormItem(parts({
            editKind: 'daily',
            optionSettings: { ...emptyOptionSettings(), holidayMove: 'before' },
            optionValues: {
                ...emptyOptionValues(),
                timezone: { heldZone: 'America/New_York' },
                secondThursday: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                wednesdayAfter: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [
                next.holidayMove,
                next.floatsWithPhone,
                next.dueTimeZoneText,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
            ],
            [undefined, false, 'America/New_York', undefined, undefined, undefined, undefined],
            'Save reads Daily’s allowed-code list from the table',
        );
    });

    test('Save writes when the day and time were set, and a new name leaves that alone', () => {
        const first = assembleFormItem(parts({ editKind: 'weekly', nowMs: 1000 }));
        assertSame(first.timeSetAt, 1000, 'a new reminder is stamped');
        const renamed = assembleFormItem(parts({ editKind: 'weekly', existing: first, name: 'Tablets', nowMs: 2000 }));
        assertSame(renamed.timeSetAt, 1000, 'its alert has still come');
        const moved = assembleFormItem(parts({ editKind: 'weekly', existing: first, pendingDay: 5, nowMs: 3000 }));
        assertSame(moved.timeSetAt, 3000, 'a new day has to come up first');
    });

    test('Save writes the Holidays choices from Options, and a kind without Holidays keeps none (179-new)', () => {
        const settings = {
            ...emptyOptionSettings(),
            holidayMove: 'after' as const,
            holidayState: 'NY',
            holidayIds: ['christmas', 'ny-lincolns-birthday'],
            customHolidays: [{ name: 'Mum', month: 4, day: 9 }],
        };
        const monthly = assembleFormItem(parts({ editKind: 'monthly', optionSettings: settings }));
        assertSame(
            [monthly.holidayMove, monthly.holidayState, monthly.holidayIds, monthly.customHolidays],
            ['after', 'NY', ['christmas', 'ny-lincolns-birthday'], [{ name: 'Mum', month: 4, day: 9 }]],
            'Monthly keeps them',
        );
        const empty = assembleFormItem(parts({ editKind: 'yearly', optionSettings: { ...settings, holidayIds: [] } }));
        assertSame(empty.holidayIds, [], 'an empty ticked list is saved as empty');
        const weekly = assembleFormItem(parts({ editKind: 'weekly', optionSettings: settings }));
        assertSame(
            [weekly.holidayMove, weekly.holidayState, weekly.holidayIds, weekly.customHolidays],
            [undefined, undefined, undefined, undefined],
            'Weekly has no Holidays',
        );
    });
}
