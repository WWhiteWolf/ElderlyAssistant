// Tests that Save writes from the table.

import { assembleFormItem, formChangedSinceOpened, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import { NO_TIME_HOUR, NO_TIME_MINUTE, timeOfDayOf } from '../../constants/dates.ts';
import { QUARTERLY_STEP_CHIPS } from '../../scheduler/inputshape.ts';
import { assert, assertSame, test } from './runner.ts';

function parts(changes: Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>): AssembleFormParts {
    const pendingDate = changes.pendingDate ?? new Date(2026, 5, 10, 9, 30, 0, 0);
    return {
        existing: null,
        id: 'i1',
        name: 'Take the tablets',
        pendingDay: 2,
        pendingTime: { hour: 8, minute: 15 },
        pendingDate,
        timeSet: true,
        reminders: [{ id: 'r1', amount: 30, unit: 'minutes', kind: 'offset' }],
        quarterlyStep: 'none',
        optionValues: emptyOptionValues(),
        note: '',
        ...changes,
    };
}

export function runAssembleFormTests(): void {
    test('Daily with a time keeps hour and minute and has no date and no reminders', () => {
        const next = assembleFormItem(parts({
            editKind: 'daily',
            pendingTime: { hour: 8, minute: 15 },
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

    test('Save writes a time on every kind but a Daily with none picked and a Birthday with none set', () => {
        // Edit's AM or PM check asks this of the reminder Save would write.
        const kinds = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays'] as const;
        const withNone = kinds.filter((editKind) =>
            timeOfDayOf(assembleFormItem(parts({ editKind, pendingTime: null, timeSet: false }))) === null);
        assertSame(withNone, ['daily', 'birthdays'], 'with no time picked or set');
        const withOne = kinds.filter((editKind) =>
            timeOfDayOf(assembleFormItem(parts({ editKind }))) !== null);
        assertSame(withOne, ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays'], 'with a time picked and set');
    });

    test('Weekly with no time picked is saved at the time of a reminder with no time', () => {
        const next = assembleFormItem(parts({ editKind: 'weekly', pendingTime: null }));
        assertSame([next.hour, next.minute], [NO_TIME_HOUR, NO_TIME_MINUTE], 'noon, from the dates file');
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

    test('A short month\'s last day picked on purpose means that day', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            existing: {
                id: 'i1',
                kind: 'monthly',
                label: 'The 31st',
                year: 2026,
                month: 2,
                day: 31,
                hour: 12,
                minute: 0,
            },
            pendingDate: new Date(2026, 3, 30, 12, 0, 0, 0),
            datePicked: true,
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 3, 30],
            'April 30 picked means the 30th, not the hidden 31st',
        );
    });

    test('A date left alone keeps the series day the picker could not show', () => {
        const next = assembleFormItem(parts({
            editKind: 'monthly',
            existing: {
                id: 'i1',
                kind: 'monthly',
                label: 'The 31st',
                year: 2026,
                month: 3,
                day: 31,
                hour: 12,
                minute: 0,
            },
            pendingDate: new Date(2026, 3, 30, 12, 0, 0, 0),
            datePicked: false,
        }));
        assertSame(
            [next.year, next.month, next.day],
            [2026, 3, 31],
            'left alone, the 31st stays the series day behind the shown April 30',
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
            optionValues: { ...emptyOptionValues(), sameDayNthWeek: { weekdayOrdinal: 2, ordinalWeekday: 4 } },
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
            optionValues: { ...emptyOptionValues(), dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 6 } },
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
                sameDayNthWeek: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 6 },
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

    test('Quarterly none takes the day step off, so the table\'s three months stand', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'none',
            existing: {
                id: 'i1', kind: 'quarterly', label: 'Take the tablets',
                year: 2026, month: 5, day: 10, hour: 9, minute: 30, intervalDays: 90,
            },
        }));
        assertSame(
            next.intervalDays,
            undefined,
            'no chip is every three months, from the kinds\' table',
        );
    });

    test('Quarterly 90 writes intervalDays 90', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'days90',
        }));
        assertSame(
            next.intervalDays,
            90,
            'a day chip is the only step',
        );
    });

    test('Quarterly 90 Save drops both weekday patterns', () => {
        const next = assembleFormItem(parts({
            editKind: 'quarterly',
            quarterlyStep: 'days90',
            optionValues: {
                ...emptyOptionValues(),
                holidays: { holidayMove: 'after' },
                sameDayNthWeek: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 6 },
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
            pendingTime: null,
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
            optionValues: {
                ...emptyOptionValues(),
                holidays: { holidayMove: 'after' },
                sameDayNthWeek: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 6 },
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

    test('An early reminder carries when it was put on, and a later Save leaves it', () => {
        const r1 = { id: 'r1', amount: 2, unit: 'hours' as const, kind: 'offset' as const };
        const r2 = { id: 'r2', amount: 1, unit: 'hours' as const, kind: 'offset' as const };
        const first = assembleFormItem(parts({ editKind: 'appointments', reminders: [r1], nowMs: 1000 }));
        assertSame(first.reminders, [{ ...r1, setAt: 1000 }], 'put on at the first Save');
        // The page still holds r1 as it was picked, with no time on it.
        const second = assembleFormItem(parts({ editKind: 'appointments', existing: first, reminders: [r1, r2], nowMs: 2000 }));
        assertSame(second.reminders, [{ ...r1, setAt: 1000 }, { ...r2, setAt: 2000 }], 'only the new one is new');
        assertSame(second.timeSetAt, 1000, 'and the time itself is as it was');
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

    test('Daily Save keeps its allowed If it is missed and strips other Options', () => {
        const next = assembleFormItem(parts({
            editKind: 'daily',
            optionValues: {
                ...emptyOptionValues(),
                holidays: { holidayMove: 'before' },
                whenMissed: 'holdUntilDeleted',
                sameDayNthWeek: { weekdayOrdinal: 2, ordinalWeekday: 4 },
                dayOfFirstFullWeek: { afterWeekday: 3, afterDayCount: 6 },
            },
        }));
        assertSame(
            [
                next.holidayMove,
                next.whenMissed,
                next.weekdayOrdinal,
                next.ordinalWeekday,
                next.afterWeekday,
                next.afterDayCount,
            ],
            [undefined, 'holdUntilDeleted', undefined, undefined, undefined, undefined],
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
        const holidays = {
            holidayMove: 'after' as const,
            holidayState: 'NY',
            holidayIds: ['christmas', 'ny-lincolns-birthday'],
            customHolidays: [{ name: 'Mum', month: 4, day: 9 }],
        };
        const withHolidays = (value: typeof holidays) => ({ ...emptyOptionValues(), holidays: value });
        const monthly = assembleFormItem(parts({ editKind: 'monthly', optionValues: withHolidays(holidays) }));
        assertSame(
            [monthly.holidayMove, monthly.holidayState, monthly.holidayIds, monthly.customHolidays],
            ['after', 'NY', ['christmas', 'ny-lincolns-birthday'], [{ name: 'Mum', month: 4, day: 9 }]],
            'Monthly keeps them',
        );
        const empty = assembleFormItem(parts({ editKind: 'yearly', optionValues: withHolidays({ ...holidays, holidayIds: [] }) }));
        assertSame(empty.holidayIds, [], 'an empty ticked list is saved as empty');
        const weekly = assembleFormItem(parts({ editKind: 'weekly', optionValues: withHolidays(holidays) }));
        assertSame(
            [weekly.holidayMove, weekly.holidayState, weekly.holidayIds, weekly.customHolidays],
            [undefined, undefined, undefined, undefined],
            'Weekly has no Holidays',
        );
    });

    // Leaving New or Edit asks before a change is dropped. These hold what
    // counts as a change: what Save would write differently.
    const ALL_KINDS = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays'] as const;
    const A_MOMENT = new Date(2026, 8, 13, 18, 0, 0, 0).getTime();
    const A_LATER_MOMENT = new Date(2026, 8, 20, 9, 0, 0, 0).getTime();

    /** The form of a saved reminder as the page opens it: the values it was saved from. */
    function openedOnSaved(changes: Partial<AssembleFormParts> & Pick<AssembleFormParts, 'editKind'>): AssembleFormParts {
        const first = parts(changes);
        return { ...first, existing: assembleFormItem({ ...first, nowMs: A_MOMENT }) };
    }

    test('A form left as the page opened it holds no change, on every kind, new or saved', () => {
        const readAsChanged = ALL_KINDS.filter((editKind) => {
            const fresh = parts({ editKind });
            const saved = openedOnSaved({ editKind });
            return formChangedSinceOpened(fresh, { ...fresh }, A_LATER_MOMENT)
                || formChangedSinceOpened(saved, { ...saved }, A_LATER_MOMENT);
        });
        assertSame(readAsChanged, [], 'the kinds that read as changed with nothing touched');
    });

    test('Each thing Save keeps is a change once it differs: on an Appointment', () => {
        const opened = openedOnSaved({ editKind: 'appointments' });
        const changes: Record<string, Partial<AssembleFormParts>> = {
            'the name': { name: 'Take the capsules' },
            'the date': { pendingDate: new Date(2026, 5, 11, 9, 30, 0, 0), datePicked: true },
            'the time': { pendingTime: { hour: 9, minute: 15 } },
            'an early reminder taken off': { reminders: [] },
            'an early reminder put on': {
                reminders: [...opened.reminders, { id: 'r2', amount: 1, unit: 'hours', kind: 'offset' }],
            },
            'the note': { note: 'With food' },
            'an option': {
                optionValues: {
                    ...emptyOptionValues(),
                    holidays: { holidayMove: 'after', holidayState: 'NY', holidayIds: ['christmas'], customHolidays: [] },
                },
            },
        };
        const notSeen = Object.keys(changes).filter((what) =>
            !formChangedSinceOpened(opened, { ...opened, ...changes[what] }, A_LATER_MOMENT));
        assertSame(notSeen, [], 'the changes that were not seen');
    });

    test('On a Birthday and a Daily, the time taken off is a change, and so is If it is missed', () => {
        const birthday = openedOnSaved({ editKind: 'birthdays', pendingDate: new Date(1948, 5, 10, 12, 0, 0, 0) });
        assert(
            formChangedSinceOpened(birthday, { ...birthday, timeSet: false }, A_LATER_MOMENT),
            'a Birthday with its time taken off',
        );
        assert(
            formChangedSinceOpened(
                birthday,
                { ...birthday, optionValues: { ...emptyOptionValues(), whenMissed: 'holdUntilDeleted' } },
                A_LATER_MOMENT,
            ),
            'a Birthday with If it is missed chosen',
        );
        const daily = openedOnSaved({ editKind: 'daily' });
        assert(
            formChangedSinceOpened(daily, { ...daily, pendingTime: null }, A_LATER_MOMENT),
            'a Daily with its time taken off',
        );
    });

    test('What Save does not keep is no change', () => {
        // An Appointment always has a time and is not offered If it is missed,
        // so Save writes the same reminder whatever the form holds for them.
        const opened = openedOnSaved({ editKind: 'appointments' });
        assert(
            !formChangedSinceOpened(opened, { ...opened, timeSet: false }, A_LATER_MOMENT),
            'the time cannot be taken off an Appointment',
        );
        assert(
            !formChangedSinceOpened(
                opened,
                { ...opened, optionValues: { ...emptyOptionValues(), whenMissed: 'holdUntilDeleted' } },
                A_LATER_MOMENT,
            ),
            'an option the kind is not offered is not kept',
        );
    });

    test('On a Weekly, a new day and Flexible turned on are each a change', () => {
        const opened = openedOnSaved({ editKind: 'weekly', pendingDay: 2 });
        assert(
            formChangedSinceOpened(opened, { ...opened, pendingDay: 5 }, A_LATER_MOMENT),
            'a new weekday is a change',
        );
        assert(
            formChangedSinceOpened(
                opened,
                { ...opened, optionValues: { ...emptyOptionValues(), flexible: true } },
                A_LATER_MOMENT,
            ),
            'Flexible turned on in Options is a change, before Save is tapped',
        );
    });

    test('On a Quarterly, a new step is a change', () => {
        const opened = openedOnSaved({ editKind: 'quarterly' });
        const notSeen = QUARTERLY_STEP_CHIPS.filter((quarterlyStep) =>
            !formChangedSinceOpened(opened, { ...opened, quarterlyStep }, A_LATER_MOMENT));
        assertSame(notSeen, [], 'the steps that, picked where there was none, were not seen as a change');
    });

    test('On a new reminder, a name typed is a change', () => {
        const opened = parts({ editKind: 'daily', name: '' });
        assert(!formChangedSinceOpened(opened, { ...opened }, A_LATER_MOMENT), 'opened and left alone is no change');
        assert(
            formChangedSinceOpened(opened, { ...opened, name: 'Take the tablets' }, A_LATER_MOMENT),
            'a name typed is a change',
        );
    });

    test('A choice made and put back, and spaces around the note, are no change', () => {
        const opened = openedOnSaved({ editKind: 'weekly', pendingDay: 2, note: 'With food' });
        const putBack = { ...opened, pendingDay: 2, optionValues: { ...emptyOptionValues(), flexible: false } };
        assert(!formChangedSinceOpened(opened, putBack, A_LATER_MOMENT), 'the day and Flexible as they were');
        assert(
            !formChangedSinceOpened(opened, { ...opened, note: '  With food ' }, A_LATER_MOMENT),
            'Save writes the note without the spaces around it',
        );
    });

    test('The same saved reminder with its fields in another order is no change', () => {
        const opened = openedOnSaved({ editKind: 'appointments' });
        const saved = opened.existing;
        assert(saved !== null, 'the saved reminder is there');
        if (saved === null) return;
        const reordered = Object.fromEntries(Object.entries(saved).reverse()) as typeof saved;
        assert(
            Object.keys(reordered).join() !== Object.keys(saved).join(),
            'the fields do stand in another order',
        );
        assert(
            !formChangedSinceOpened(opened, { ...opened, existing: reordered }, A_LATER_MOMENT),
            'the order of the fields is not a change',
        );
    });
}
