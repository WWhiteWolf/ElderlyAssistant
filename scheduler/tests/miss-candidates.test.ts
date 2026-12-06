// Tests for which items were due on the days that rolled over, and so which
// misses the day-roll should write.

import type { ReminderItem } from '../../modules/reminder-types.ts';
import { advanceDatedItem } from '../../modules/advance-dated-item.ts';
import { missesForRollover } from '../health.ts';
import {
    clearStartingOccurrenceTicks,
    missablesDueOnDays,
    unprocessedDays,
} from '../miss-candidates.ts';
import { shownOnDate, withWait } from '../shown-on-date.ts';
import { assert, assertSame, test } from './runner.ts';

/** This item waited to one exact moment, from the alert. */
function waitedTo(item: ReminderItem, destination: number, now: number): ReminderItem {
    return withWait(item, destination, now, 'alert');
}

const WEDNESDAY = new Date(2026, 8, 2, 9, 0, 0, 0);
const THURSDAY = new Date(2026, 8, 3, 9, 0, 0, 0);
const YESTERDAY = WEDNESDAY.toLocaleDateString();

function item(changes: Partial<ReminderItem> & Pick<ReminderItem, 'kind'>): ReminderItem {
    return {
        id: '1',
        label: 'Sit',
        hour: 8,
        minute: 0,
        ...changes,
    };
}

function missesOn(items: ReminderItem[], days: Date[], hadGap: boolean) {
    return missesForRollover(missablesDueOnDays(items, days), 'reminder_items', YESTERDAY, hadGap);
}

export function runMissCandidateTests(): void {
    test('A Daily item is due every day', () => {
        assert(shownOnDate(item({ kind: 'daily' }), WEDNESDAY), 'expected Daily on Wednesday');
        assert(shownOnDate(item({ kind: 'daily' }), THURSDAY), 'expected Daily on Thursday');
    });

    test('A Weekly item is due on its weekday and not the day beside it', () => {
        const weekly = item({ kind: 'weekly', day: WEDNESDAY.getDay() });
        assert(shownOnDate(weekly, WEDNESDAY), 'expected Weekly on Wednesday');
        assert(!shownOnDate(weekly, THURSDAY), 'expected Weekly off on Thursday');
    });

    test('A Weekly wait onto the next day leaves Wednesday and shows Thursday', () => {
        const weekly = waitedTo(
            item({ kind: 'weekly', day: WEDNESDAY.getDay() }),
            new Date(2026, 8, 3, 8, 0, 0, 0).getTime(),
            WEDNESDAY.getTime(),
        );
        assert(!shownOnDate(weekly, WEDNESDAY), 'expected the usual Wednesday quiet');
        assert(shownOnDate(weekly, THURSDAY), 'expected Thursday, the day it was moved to');
    });

    test('A Weekly wait on its own day still shows that day', () => {
        const weekly = waitedTo(
            item({ kind: 'weekly', day: WEDNESDAY.getDay() }),
            new Date(2026, 8, 2, 9, 0, 0, 0).getTime(),
            new Date(2026, 8, 2, 8, 30, 0, 0).getTime(),
        );
        assert(weekly.leftCycleStamp === undefined, 'a same-day wait leaves no fire');
        assert(shownOnDate(weekly, WEDNESDAY), 'expected Wednesday to stay');
        assert(!shownOnDate(weekly, THURSDAY), 'expected a same-day wait off Thursday');
    });

    test('A week delay leaves the day it was on', () => {
        const nextWednesday = new Date(2026, 8, 9, 19, 0, 0, 0);
        const weekAfter = new Date(2026, 8, 16, 12, 0, 0, 0);
        const weekly = waitedTo(
            item({ kind: 'weekly', day: WEDNESDAY.getDay(), hour: 18, minute: 0 }),
            nextWednesday.getTime(),
            new Date(2026, 8, 2, 19, 0, 0, 0).getTime(),
        );
        assert(!shownOnDate(weekly, WEDNESDAY), 'expected this Wednesday quiet');
        assert(shownOnDate(weekly, nextWednesday), 'expected the chosen Wednesday');
        assert(shownOnDate(weekly, weekAfter), 'expected the usual Wednesday the time after');
    });

    test('A Weekly wait does not change the usual day the next time around', () => {
        const nextWednesday = new Date(2026, 8, 9, 9, 0, 0, 0);
        const weekly = waitedTo(
            item({ kind: 'weekly', day: WEDNESDAY.getDay() }),
            new Date(2026, 8, 3, 8, 0, 0, 0).getTime(),
            WEDNESDAY.getTime(),
        );
        assert(shownOnDate(weekly, nextWednesday), 'expected the next Wednesday on its usual day');
    });

    test('A Weekly item marked done leaves Daily', () => {
        const weekly = item({
            kind: 'weekly',
            day: WEDNESDAY.getDay(),
            completed: true,
        });
        assert(!shownOnDate(weekly, WEDNESDAY), 'expected a done Weekly off Daily');
    });

    test('An Appointment marked done leaves Daily', () => {
        const appointments = item({
            kind: 'appointments',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
            completed: true,
        });
        assert(!shownOnDate(appointments, WEDNESDAY), 'expected a done Appointment off Daily');
    });

    test('A Weekly holiday move follows the moved day on Daily', () => {
        const friday = new Date(2026, 6, 3, 9, 0, 0, 0);
        const saturday = new Date(2026, 6, 4, 9, 0, 0, 0);
        const weekly = item({
            kind: 'weekly',
            day: saturday.getDay(),
            hour: 10,
            minute: 0,
            holidayMove: 'before',
        });
        assert(shownOnDate(weekly, friday), 'expected Weekly on the Friday it moved to');
        assert(!shownOnDate(weekly, saturday), 'expected Weekly off its saved Saturday');
    });

    test('A Daily one-shot is due on its saved date and not the next day', () => {
        const oneTime = item({
            kind: 'oneTime',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
        });
        assert(shownOnDate(oneTime, WEDNESDAY), 'expected Daily one-shot on its date');
        assert(!shownOnDate(oneTime, THURSDAY), 'expected Daily one-shot off the next day');
    });

    test('An Appointments item is due on its saved date and not the next day', () => {
        const appointments = item({
            kind: 'appointments',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
        });
        assert(shownOnDate(appointments, WEDNESDAY), 'expected Appointments on its date');
        assert(!shownOnDate(appointments, THURSDAY), 'expected Appointments off the next day');
    });

    test('A Birthdays item is due on its saved date', () => {
        const birthdays = item({
            kind: 'birthdays',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
            hour: 12,
            minute: 0,
        });
        assert(shownOnDate(birthdays, WEDNESDAY), 'expected Birthdays on its date');
        assert(!shownOnDate(birthdays, THURSDAY), 'expected Birthdays off the next day');
    });

    // One source translates (#154-new): the item is translated once, at the
    // real time, and a past day is asked about that one translation. The
    // calendar code walks from the saved year, so a past birthday is not
    // pointed at next year's.
    test('A Birthday on a past day is called missed the morning after', () => {
        const birthdays = item({ kind: 'birthdays', year: 2026, month: 8, day: 2, hour: 9, minute: 0 });
        assertSame(missablesDueOnDays([birthdays], [WEDNESDAY]).length, 1, 'missed on its day');
        assertSame(missablesDueOnDays([birthdays], [THURSDAY]).length, 0, 'not on the day after');
        const done = { ...advanceDatedItem(birthdays, new Date(2026, 8, 2, 10, 0).getTime()), completed: true };
        assertSame(done.year, 2027, 'Done moved it to next year');
        assertSame(missablesDueOnDays([done], [WEDNESDAY]).length, 0, 'done is not missed');
    });

    test('A Birthday on the last day of the year is missed on the first', () => {
        const eve = item({ kind: 'birthdays', year: 2026, month: 11, day: 31, hour: 9, minute: 0 });
        const days = unprocessedDays(new Date(2026, 11, 31, 12).toLocaleDateString(), new Date(2027, 0, 1, 8));
        assertSame(missablesDueOnDays([eve], days).length, 1, 'missed across the new year');
    });

    test('A Birthday whose saved year has gone by still finds its day', () => {
        const old = item({ kind: 'birthdays', year: 2019, month: 8, day: 2, hour: 9, minute: 0 });
        assert(shownOnDate(old, WEDNESDAY), 'on its day this year');
        assert(!shownOnDate(old, THURSDAY), 'off the next day');
        assertSame(missablesDueOnDays([old], [WEDNESDAY]).length, 1, 'missed on its day this year');
        const leap = item({ kind: 'birthdays', month: 1, day: 29, hour: 9, minute: 0 });
        assert(shownOnDate(leap, new Date(2028, 1, 29, 12)), 'with no saved year, a 29 February keeps its day');
    });

    test('A first-Thursday Monthly item is due that Thursday and not the Wednesday before', () => {
        const monthly = item({
            kind: 'monthly',
            weekdayOrdinal: 1,
            ordinalWeekday: 4,
            hour: 8,
            minute: 0,
        });
        assert(shownOnDate(monthly, THURSDAY), 'expected first Thursday on 3 September 2026');
        assert(!shownOnDate(monthly, WEDNESDAY), 'expected first Thursday off on Wednesday');
    });

    test('A 2nd Wednesday saved on the 9th stays off Daily until the 14th', () => {
        const monthly = item({
            kind: 'monthly',
            weekdayOrdinal: 2,
            ordinalWeekday: 3,
            year: 2026,
            month: 9,
            day: 9,
            hour: 8,
            minute: 0,
        });
        const savedDay = new Date(2026, 9, 9, 10, 0, 0, 0);
        const secondWednesday = new Date(2026, 9, 14, 10, 0, 0, 0);
        assert(!shownOnDate(monthly, savedDay), 'expected the saved 9th off Daily');
        assert(shownOnDate(monthly, secondWednesday), 'expected the 2nd Wednesday on Daily');
    });

    test('Done on a Wednesday-after-the-6th Monthly item takes it off Daily', () => {
        const today = new Date(2026, 8, 9, 10, 0, 0, 0);
        const monthly = item({
            kind: 'monthly',
            afterWeekday: 3,
            afterDayCount: 6,
            year: 2026,
            month: 8,
            day: 9,
            hour: 8,
            minute: 0,
        });
        assert(shownOnDate(monthly, today), 'expected Wednesday after the 6th on 9 September 2026');
        const after = { ...advanceDatedItem(monthly, today.getTime()), completed: true };
        assert(!shownOnDate(after, today), 'expected it off Daily once Done moved the date');
    });

    test('A Bucket List item is due on no day', () => {
        assert(!shownOnDate(item({ kind: 'bucketlist' }), WEDNESDAY), 'expected Bucket List off');
    });

    test('The ordinary next morning is only yesterday', () => {
        const days = unprocessedDays(YESTERDAY, THURSDAY);
        assertSame(
            days.map((d) => d.toLocaleDateString()),
            [YESTERDAY],
            'expected yesterday alone',
        );
    });

    test('A stretch away includes the last reset day', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(monday.toLocaleDateString(), THURSDAY);
        assertSame(
            days.map((d) => d.toLocaleDateString()),
            [
                new Date(2026, 8, 2, 12, 0, 0, 0).toLocaleDateString(),
                new Date(2026, 8, 1, 12, 0, 0, 0).toLocaleDateString(),
                monday.toLocaleDateString(),
            ],
            'expected Wednesday back through Monday',
        );
    });

    test('A Daily item left undone yesterday is still a miss', () => {
        const misses = missesOn([item({ kind: 'daily', label: 'Sit Daily' })], [WEDNESDAY], false);
        assertSame(misses.map((m) => m.label), ['Sit Daily'], 'expected the Daily miss');
    });

    test('A Weekly item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' })],
            [WEDNESDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Weekly'], 'expected the Weekly miss');
    });

    test('A Weekly item waited off yesterday is not a miss that day', () => {
        const misses = missesOn(
            [waitedTo(
                item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' }),
                new Date(2026, 8, 3, 8, 0, 0, 0).getTime(),
                WEDNESDAY.getTime(),
            )],
            [WEDNESDAY],
            false,
        );
        assert(misses.length === 0, 'expected no miss for a day the wait left');
    });

    test('A Weekly item left undone on the day it was moved to is a miss', () => {
        const misses = missesOn(
            [waitedTo(
                item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' }),
                THURSDAY.getTime(),
                WEDNESDAY.getTime(),
            )],
            [THURSDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Weekly'], 'expected the moved day to count when left undone');
    });

    test('A Weekly item for a different day is not a miss', () => {
        const misses = missesOn(
            [item({ kind: 'weekly', day: THURSDAY.getDay(), label: 'Sit Thursday' })],
            [WEDNESDAY],
            false,
        );
        assert(misses.length === 0, 'expected no miss for a Thursday weekly on Wednesday');
    });

    test('A Monthly item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({
                kind: 'monthly',
                year: WEDNESDAY.getFullYear(),
                month: WEDNESDAY.getMonth(),
                day: WEDNESDAY.getDate(),
                label: 'Sit Monthly',
            })],
            [WEDNESDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Monthly'], 'expected the Monthly miss');
    });

    test('A Monthly item for yesterday that was done is not a miss', () => {
        const misses = missesOn(
            [item({
                kind: 'monthly',
                year: WEDNESDAY.getFullYear(),
                month: WEDNESDAY.getMonth(),
                day: WEDNESDAY.getDate(),
                completed: true,
                label: 'Sit Monthly',
            })],
            [WEDNESDAY],
            false,
        );
        assert(misses.length === 0, 'expected no miss after Done');
    });

    test('A Quarterly item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({
                kind: 'quarterly',
                year: WEDNESDAY.getFullYear(),
                month: WEDNESDAY.getMonth(),
                day: WEDNESDAY.getDate(),
                label: 'Sit Quarterly',
            })],
            [WEDNESDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Quarterly'], 'expected the Quarterly miss');
    });

    test('A Yearly item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({
                kind: 'yearly',
                year: WEDNESDAY.getFullYear(),
                month: WEDNESDAY.getMonth(),
                day: WEDNESDAY.getDate(),
                label: 'Sit Yearly',
            })],
            [WEDNESDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Yearly'], 'expected the Yearly miss');
    });

    test('An Appointments item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({
                kind: 'appointments',
                year: WEDNESDAY.getFullYear(),
                month: WEDNESDAY.getMonth(),
                day: WEDNESDAY.getDate(),
                label: 'Sit Appointments',
            })],
            [WEDNESDAY],
            false,
        );
        assertSame(misses.map((m) => m.label), ['Sit Appointments'], 'expected the Appointments miss');
    });

    test('A Bucket List item is never a miss', () => {
        const misses = missesOn([item({ kind: 'bucketlist', hour: 8, minute: 0 })], [WEDNESDAY], false);
        assert(misses.length === 0, 'expected Bucket List to stay out');
    });

    test('A first-Thursday item is not a miss on the Wednesday before', () => {
        const misses = missesOn(
            [item({
                kind: 'monthly',
                weekdayOrdinal: 1,
                ordinalWeekday: 4,
                label: 'Sit first Thursday',
            })],
            [WEDNESDAY],
            false,
        );
        assert(misses.length === 0, 'expected no miss the day before it falls');
    });

    test('A Weekly miss from a stretch away is still one line, dated yesterday', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(monday.toLocaleDateString(), THURSDAY);
        const misses = missesOn(
            [item({ kind: 'weekly', day: monday.getDay(), label: 'Sit Monday' })],
            days,
            true,
        );
        assertSame(
            misses.map((m) => [m.label, m.forDay]),
            [['Sit Monday', YESTERDAY]],
            'expected one miss dated yesterday',
        );
    });

    test('A Monthly tick comes off when that kind of day comes round again', () => {
        const monthly = item({
            kind: 'monthly',
            year: THURSDAY.getFullYear(),
            month: THURSDAY.getMonth(),
            day: THURSDAY.getDate(),
            completed: true,
            priorYear: 2026,
            priorMonth: 7,
            priorDay: 2,
        });
        const after = clearStartingOccurrenceTicks([monthly], THURSDAY);
        assert(after[0].completed === false, 'expected the old tick off at the new occurrence');
        assertSame(
            [after[0].priorYear, after[0].priorMonth, after[0].priorDay],
            [undefined, undefined, undefined],
            'the spent date must not come back on a later un-check',
        );
    });

    test('A Monthly tick stays while the next due date is still ahead', () => {
        const nextMonth = new Date(THURSDAY);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        const monthly = item({
            kind: 'monthly',
            year: nextMonth.getFullYear(),
            month: nextMonth.getMonth(),
            day: nextMonth.getDate(),
            completed: true,
        });
        const after = clearStartingOccurrenceTicks([monthly], THURSDAY);
        assert(after[0].completed === true, 'expected the tick still there');
    });

    test('A Monthly tick comes off when the saved date is already past', () => {
        const monthly = item({
            kind: 'monthly',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
            completed: true,
        });
        const after = clearStartingOccurrenceTicks([monthly], THURSDAY);
        assert(after[0].completed === false, 'expected the tick off after the due day');
    });

    test('A Birthdays tick comes off on its due morning', () => {
        const birthdays = item({
            kind: 'birthdays',
            year: THURSDAY.getFullYear(),
            month: THURSDAY.getMonth(),
            day: THURSDAY.getDate(),
            completed: true,
        });
        const after = clearStartingOccurrenceTicks([birthdays], THURSDAY);
        assert(after[0].completed === false, 'expected the Birthdays tick off');
    });

    test('An Appointments tick stays even when its date is past', () => {
        // Done ends the item, so the dated-tick morning clear does not apply.
        const appointments = item({
            kind: 'appointments',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
            completed: true,
        });
        const after = clearStartingOccurrenceTicks([appointments], THURSDAY);
        assert(after[0].completed === true, 'expected Appointments still done');
    });
}
