// Tests for which items were due on the days that rolled over, and so which
// misses the day-roll should write.

import type { PushBackWordCode } from '../inputshape.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { missesForRollover } from '../health.ts';
import {
    missablesDueOnDays,
    unprocessedDays,
} from '../miss-candidates.ts';
import { dayKeyOf } from '../../constants/dates.ts';
import { advanceDatedItem, shownOnDate, withWait } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

/** This item waited to one exact moment, from the alert. */
function waitedTo(item: ReminderItem, destination: number, wordCode: PushBackWordCode, now: number): ReminderItem {
    return withWait(item, destination, wordCode, now, 'alert');
}

const WEDNESDAY = new Date(2026, 8, 2, 9, 0, 0, 0);
const THURSDAY = new Date(2026, 8, 3, 9, 0, 0, 0);
const YESTERDAY = dayKeyOf(WEDNESDAY.getTime());

function item(changes: Partial<ReminderItem> & Pick<ReminderItem, 'kind'>): ReminderItem {
    return {
        id: '1',
        label: 'Sit',
        hour: 8,
        minute: 0,
        ...changes,
    };
}

function missesOn(items: ReminderItem[], days: Date[]) {
    return missesForRollover(missablesDueOnDays(items, days));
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
            'delay',
            WEDNESDAY.getTime(),
        );
        assert(!shownOnDate(weekly, WEDNESDAY), 'expected the usual Wednesday quiet');
        assert(shownOnDate(weekly, THURSDAY), 'expected Thursday, the day it was moved to');
    });

    test('A Weekly wait on its own day still shows that day', () => {
        const weekly = waitedTo(
            item({ kind: 'weekly', day: WEDNESDAY.getDay() }),
            new Date(2026, 8, 2, 9, 0, 0, 0).getTime(),
            'snooze',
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
            'delay',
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
            'delay',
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

    test('A Weekly stays on its day on a holiday, even with an old holiday move saved', () => {
        const friday = new Date(2026, 6, 3, 9, 0, 0, 0);
        const saturday = new Date(2026, 6, 4, 9, 0, 0, 0);
        const weekly = item({
            kind: 'weekly',
            day: saturday.getDay(),
            hour: 10,
            minute: 0,
            holidayMove: 'before',
        });
        // Weekly has no Holidays (Patrick, #157-new).
        assert(shownOnDate(weekly, saturday), 'expected Weekly on its Saturday, the 4th of July');
        assert(!shownOnDate(weekly, friday), 'expected Weekly not moved to the Friday');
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
        const days = unprocessedDays('2026-12-31', new Date(2027, 0, 1, 8));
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
            // Save writes the date picked on every Monthly.
            year: 2026,
            month: 8,
            day: 1,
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
            days.map((d) => dayKeyOf(d.getTime())),
            [YESTERDAY],
            'expected yesterday alone',
        );
    });

    test('A last reset day of today or later gives no days at all', () => {
        assertSame(unprocessedDays(dayKeyOf(THURSDAY.getTime()), THURSDAY), [], 'expected none for today');
        assertSame(unprocessedDays('2026-09-04', THURSDAY), [], 'expected none for tomorrow, as after a clock put right');
        assertSame(unprocessedDays('2027-09-03', THURSDAY), [], 'expected none for a year ahead');
    });

    test('A last reset day that cannot be read gives no days at all', () => {
        assertSame(unprocessedDays('9/2/2026', THURSDAY), [], 'expected none from a date written another way');
        assertSame(unprocessedDays('', THURSDAY), [], 'expected none from nothing');
    });

    test('No more than a year of days is given', () => {
        const days = unprocessedDays('2020-01-01', THURSDAY);
        assertSame(days.length, 366, 'expected a year of days');
        assertSame(dayKeyOf(days[0].getTime()), YESTERDAY, 'expected yesterday first');
    });

    test('Each unopened day is at its noon, across a clock change', () => {
        // November 1, 2026 is the day the clocks move back.
        const days = unprocessedDays('2026-10-31', new Date(2026, 10, 2, 9, 0));
        assertSame(
            days.map((d) => [dayKeyOf(d.getTime()), d.getHours()]),
            [['2026-11-01', 12], ['2026-10-31', 12]],
            'expected Sunday and Saturday, each at noon',
        );
    });

    test('A stretch away includes the last reset day', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(dayKeyOf(monday.getTime()), THURSDAY);
        assertSame(
            days.map((d) => dayKeyOf(d.getTime())),
            ['2026-09-02', '2026-09-01', '2026-08-31'],
            'expected Wednesday back through Monday',
        );
    });

    test('A Daily item left undone yesterday is still a miss', () => {
        const misses = missesOn([item({ kind: 'daily', label: 'Sit Daily' })], [WEDNESDAY]);
        assertSame(misses.map((m) => m.label), ['Sit Daily'], 'expected the Daily miss');
    });

    test('A Weekly item for yesterday left undone is a miss', () => {
        const misses = missesOn(
            [item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' })],
            [WEDNESDAY]
        );
        assertSame(misses.map((m) => m.label), ['Sit Weekly'], 'expected the Weekly miss');
    });

    test('A Weekly item waited off yesterday is not a miss that day', () => {
        const misses = missesOn(
            [waitedTo(
                item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' }),
                new Date(2026, 8, 3, 8, 0, 0, 0).getTime(),
                'delay',
                WEDNESDAY.getTime(),
            )],
            [WEDNESDAY]
        );
        assert(misses.length === 0, 'expected no miss for a day the wait left');
    });

    test('A Weekly item left undone on the day it was moved to is a miss', () => {
        const misses = missesOn(
            [waitedTo(
                item({ kind: 'weekly', day: WEDNESDAY.getDay(), label: 'Sit Weekly' }),
                THURSDAY.getTime(),
                'delay',
                WEDNESDAY.getTime(),
            )],
            [THURSDAY]
        );
        assertSame(misses.map((m) => m.label), ['Sit Weekly'], 'expected the moved day to count when left undone');
    });

    test('A Weekly item for a different day is not a miss', () => {
        const misses = missesOn(
            [item({ kind: 'weekly', day: THURSDAY.getDay(), label: 'Sit Thursday' })],
            [WEDNESDAY]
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
            [WEDNESDAY]
        );
        assertSame(misses.map((m) => m.label), ['Sit Monthly'], 'expected the Monthly miss');
    });

    test('A Monthly item for yesterday that was done is not a miss', () => {
        // Done moves a dated reminder on and keeps the old date, as the real
        // Done does; the tree alone reads it (piece 5a).
        const due = item({
            kind: 'monthly',
            year: WEDNESDAY.getFullYear(),
            month: WEDNESDAY.getMonth(),
            day: WEDNESDAY.getDate(),
            label: 'Sit Monthly',
        });
        const done = {
            ...advanceDatedItem({ ...due, priorYear: due.year, priorMonth: due.month, priorDay: due.day }, WEDNESDAY.getTime()),
            completed: true,
            doneAt: WEDNESDAY.getTime(),
        };
        const misses = missesOn([done], [WEDNESDAY]);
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
            [WEDNESDAY]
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
            [WEDNESDAY]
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
            [WEDNESDAY]
        );
        assertSame(misses.map((m) => m.label), ['Sit Appointments'], 'expected the Appointments miss');
    });

    test('A Bucket List item is never a miss', () => {
        const misses = missesOn([item({ kind: 'bucketlist', hour: 8, minute: 0 })], [WEDNESDAY]);
        assert(misses.length === 0, 'expected Bucket List to stay out');
    });

    test('A first-Thursday item is not a miss on the Wednesday before', () => {
        const misses = missesOn(
            [item({
                kind: 'monthly',
                weekdayOrdinal: 1,
                ordinalWeekday: 4,
                // Save writes the date picked on every Monthly.
                year: 2026,
                month: 8,
                day: 1,
                label: 'Sit first Thursday',
            })],
            [WEDNESDAY]
        );
        assert(misses.length === 0, 'expected no miss the day before it falls');
        assertSame(missesOn([item({
            kind: 'monthly', weekdayOrdinal: 1, ordinalWeekday: 4, year: 2026, month: 8, day: 1, label: 'Sit first Thursday',
        })], [THURSDAY]).length, 1, 'expected the miss on the Thursday itself');
    });

    test('A Weekly miss from a stretch away is one notice line, dated the day it was missed', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(dayKeyOf(monday.getTime()), THURSDAY);
        const misses = missesOn(
            [item({ kind: 'weekly', day: monday.getDay(), label: 'Sit Monday' })],
            days
        );
        assertSame(
            misses.map((m) => [m.label, m.forDay]),
            [['Sit Monday', '2026-08-31']],
            'expected one miss dated Monday',
        );
    });

    test('A Daily done the day before is still missed on a day it was not done', () => {
        // Nothing wipes the ticks (#156-new): the time Done marked says which day it covers.
        const tuesday = new Date(2026, 8, 1, 9, 0, 0, 0).getTime();
        const doneTuesday = item({ kind: 'daily', completed: true, doneAt: tuesday, doneFor: new Date(2026, 8, 1, 8).getTime() });
        assertSame(missablesDueOnDays([doneTuesday], [WEDNESDAY]).length, 1, 'expected Wednesday missed');
        const doneWednesday = item({
            kind: 'daily', completed: true, doneAt: WEDNESDAY.getTime(), doneFor: new Date(2026, 8, 2, 8).getTime(),
        });
        assertSame(missablesDueOnDays([doneWednesday], [WEDNESDAY]).length, 0, 'expected Wednesday not missed');
    });

    // Piece 5a: the tree alone decides, after a stretch away as on an ordinary morning.
    test('After a stretch away, a day that was done is not missed, and each missed day is kept', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(dayKeyOf(monday.getTime()), THURSDAY);
        const doneMonday = item({
            kind: 'daily', completed: true,
            doneAt: new Date(2026, 7, 31, 9).getTime(), doneFor: new Date(2026, 7, 31, 8).getTime(),
        });
        const missed = missablesDueOnDays([doneMonday], days);
        assertSame(
            missed.map((one) => one.missedDays.map((day) => new Date(day).getDate())),
            [[1, 2]],
            'expected Tuesday and Wednesday, not Monday',
        );
    });

    test('A Weekly done on its day is not missed after a stretch away', () => {
        const monday = new Date(2026, 7, 31, 12, 0, 0, 0);
        const days = unprocessedDays(dayKeyOf(monday.getTime()), THURSDAY);
        const undone = item({ kind: 'weekly', day: monday.getDay() });
        assertSame(missablesDueOnDays([undone], days).length, 1, 'expected Monday missed when not done');
        const done = {
            ...undone, completed: true,
            doneAt: new Date(2026, 7, 31, 9).getTime(), doneFor: new Date(2026, 7, 31, 8).getTime(),
        };
        assertSame(missablesDueOnDays([done], days).length, 0, 'expected no miss once done on Monday');
    });

    test('A time that had gone by when it was saved is not missed, and its next one is', () => {
        // Each comes at 8 on Wednesday.
        const date = { year: 2026, month: 8, day: 2 };
        const items = [
            item({ kind: 'daily' }),
            item({ kind: 'weekly', day: WEDNESDAY.getDay() }),
            item({ kind: 'weekly', day: WEDNESDAY.getDay(), flexible: true }),
            ...(['monthly', 'quarterly', 'yearly', 'birthdays', 'appointments'] as const).map((kind) => item({ kind, ...date })),
        ];
        const next: Partial<Record<ReminderItem['kind'], Date>> = {
            daily: THURSDAY, weekly: new Date(2026, 8, 9), monthly: new Date(2026, 9, 2),
            quarterly: new Date(2026, 11, 2), yearly: new Date(2027, 8, 2), birthdays: new Date(2027, 8, 2),
        };
        for (const one of items) {
            const misses = (timeSetAt: number, day: Date) => missablesDueOnDays([{ ...one, timeSetAt }], [day]).length;
            const at7 = new Date(2026, 8, 2, 7).getTime();
            const at5pm = new Date(2026, 8, 2, 17).getTime();
            assertSame(misses(at5pm, WEDNESDAY), 0, `${one.kind}, saved at 5 PM for 8 that morning`);
            assertSame(misses(at7, WEDNESDAY), 1, `${one.kind}, saved an hour before its time`);
            const after = next[one.kind];
            if (after !== undefined) assertSame(misses(at5pm, after), 1, `${one.kind}: its next one, left undone`);
        }
    });

    test('A day snoozed and left undone is still missed', () => {
        const saved = item({ kind: 'weekly', day: WEDNESDAY.getDay(), timeSetAt: new Date(2026, 8, 1, 17).getTime() });
        const moved = waitedTo(saved, new Date(2026, 8, 3, 8).getTime(), 'delay', WEDNESDAY.getTime());
        assertSame(missablesDueOnDays([moved], [THURSDAY]).length, 1, 'the day it was moved to');
        assertSame(missablesDueOnDays([moved], [WEDNESDAY]).length, 0, 'not the day it left');
    });
}
