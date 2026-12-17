// Tests for the holiday move's own file (Options made plug-in, Step 4).
//
// The bits are read alone first: the moment each set of facts gives, with no
// calendar at all. Then the facts gathered from real days. Then four cases
// the engine's holiday tests did not cover, through the engine itself. Last,
// an Appointment a holiday moves, made through the translator: it belongs on
// the day it moved to everywhere it shows.

import { baseMoment, shadedDaysInMonth } from '../leadmoments.ts';
import type { ShapedItem, ShapedItemFields } from '../inputshape.ts';
import { missablesDueOnDays } from '../miss-candidates.ts';
import { remindersFor } from '../remindersfor.ts';
import { comingUpOf, onDailyToday, rowFireOfItem } from '../shown-on-date.ts';
import { translateReminderItem } from '../translators/translate.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { CLOCK } from './helpers.ts';
import { FEDERAL_HOLIDAY_IDS } from '../../modules/options/holidays/holiday-lists.ts';
import {
    carriedBitsOf,
    carriedIsNextBit,
    moveBitsOf,
    moveStepOf,
    type CarriedBits,
    type MoveBits,
    type Occurrence,
} from '../../modules/options/holidays/holiday-move.ts';
import { assertSame, test } from './runner.ts';

const FEDERAL = [...FEDERAL_HOLIDAY_IDS];

function at(year: number, month: number, day: number, hour: number, minute: number): number {
    return new Date(year, month, day, hour, minute, 0, 0).getTime();
}

/** An occurrence no short month moved. */
function occurrence(moment: number): Occurrence {
    return { moment, shiftedForMissingDayBit: false };
}

/** A shaped reminder; each test changes only the fields it is about. */
function item(changes: Partial<ShapedItemFields> = {}): ShapedItem {
    return {
        sourceScreenCode: 'appointments',
        itemIdText: 'a1',
        itemNameText: 'Book the boiler',
        hasDueTimeBit: true,
        dueMoment: at(2026, 11, 25, 9, 0),
        pushBackSourceCode: 'appointmentssnooze',
        doneActionCode: 'advanceDate',
        tickLastsCode: 'aWeek',
        missedLineLastsCode: 'aWeek',
        isDoneBit: false,
        doneOnDailyBit: false,
        leadTimeList: [],
        ...changes,
    };
}

/** Every fact yes, apart from the ones named. */
function moveBits(changes: Partial<MoveBits>): MoveBits {
    return {
        holidaysOnBit: true,
        shiftedForMissingDayBit: false,
        onChosenDayBit: true,
        dayBeforeBit: true,
        landsOnAnotherBit: false,
        ...changes,
    };
}

const ALL_CARRIED: CarriedBits = {
    dayAfterBit: true,
    repeatsBit: true,
    previousPassedBit: true,
    previousMovedBit: true,
    movedStillAheadBit: true,
    earlierThanNextBit: true,
};

/** A Thursday weekly at noon, Day after, on the federal days. */
const THURSDAY_WEEKLY = item({
    sourceScreenCode: 'weekly',
    repeatUnitCode: 'week',
    repeatWeekdayList: [{ weekdayNumber: 4 }],
    dueHour: 12,
    dueMinute: 0,
    dueMoment: undefined,
    holidayMoveCode: 'after',
    chosenHolidayIdList: FEDERAL,
});

export function runHolidayMoveTests(): void {
    // ---- the bits alone ----

    test('The move reads its bits: no move unless Holidays is on, the day was not shifted, and it is a chosen day', () => {
        assertSame(moveStepOf(moveBits({})), -1, 'every fact for a move: Day before');
        assertSame(moveStepOf(moveBits({ holidaysOnBit: false })), 0, 'Holidays off');
        assertSame(moveStepOf(moveBits({ shiftedForMissingDayBit: true })), 0, 'a short month already moved it');
        assertSame(moveStepOf(moveBits({ onChosenDayBit: false })), 0, 'not a chosen day');
    });

    test('Day before goes back a day and Day after forward, each the other way onto another chosen day', () => {
        assertSame(moveStepOf(moveBits({ dayBeforeBit: true })), -1, 'Day before');
        assertSame(moveStepOf(moveBits({ dayBeforeBit: false })), 1, 'Day after');
        assertSame(moveStepOf(moveBits({ dayBeforeBit: true, landsOnAnotherBit: true })), 1, 'Day before onto another chosen day goes after');
        assertSame(moveStepOf(moveBits({ dayBeforeBit: false, landsOnAnotherBit: true })), -1, 'Day after onto another chosen day goes before');
    });

    test('The carried Day after alert comes first only when every one of its facts is yes', () => {
        assertSame(carriedIsNextBit(ALL_CARRIED), true, 'every fact yes');
        for (const name of Object.keys(ALL_CARRIED) as (keyof CarriedBits)[]) {
            assertSame(carriedIsNextBit({ ...ALL_CARRIED, [name]: false }), false, `${name} no`);
        }
    });

    // ---- the facts gathered from real days ----

    test('Christmas 2026 on Day before, with Christmas Eve also chosen, lands on another chosen day', () => {
        const christmas = item({ holidayMoveCode: 'before', chosenHolidayIdList: [...FEDERAL, 'christmas-eve'] });
        assertSame(
            moveBitsOf(occurrence(at(2026, 11, 25, 9, 0)), christmas),
            moveBits({ landsOnAnotherBit: true }),
            'on a chosen day, and the day before is another',
        );
    });

    test('With Holidays off, or on a day a short month moved, the chosen days are not looked at', () => {
        assertSame(
            moveBitsOf(occurrence(at(2026, 11, 25, 9, 0)), item({ chosenHolidayIdList: FEDERAL })),
            {
                holidaysOnBit: false,
                shiftedForMissingDayBit: false,
                onChosenDayBit: false,
                dayBeforeBit: false,
                landsOnAnotherBit: false,
            },
            'Christmas, with Holidays off, is not a chosen day to the move',
        );
        assertSame(
            moveBitsOf(
                { moment: at(2026, 11, 25, 9, 0), shiftedForMissingDayBit: true },
                item({ holidayMoveCode: 'before', chosenHolidayIdList: FEDERAL }),
            ),
            moveBits({ shiftedForMissingDayBit: true, onChosenDayBit: false }),
            'a shifted day is left where it is, so nothing more is asked',
        );
    });

    test('A day of one\'s own on February 29 falls on February 28 in a year without one', () => {
        // Saved on a reminder that repeats, so it has no year (finding 42).
        const leapDay = item({
            holidayMoveCode: 'before',
            chosenHolidayIdList: [],
            customHolidayDayList: [{ nameText: 'Leap Day', month: 1, day: 29 }],
        });
        const chosenOn = (moment: number) => moveBitsOf(occurrence(moment), leapDay).onChosenDayBit;
        assertSame(chosenOn(at(2027, 1, 28, 9, 0)), true, 'February 28, 2027 is the day');
        assertSame(chosenOn(at(2027, 2, 1, 9, 0)), false, 'March 1, 2027 is not');
        assertSame(chosenOn(at(2028, 1, 29, 9, 0)), true, 'February 29, 2028 is the day');
        assertSame(chosenOn(at(2028, 1, 28, 9, 0)), false, 'February 28, 2028 is not');
    });

    test('Thanksgiving afternoon on a Thursday weekly at noon: the carried Friday alert comes first', () => {
        // Thanksgiving 2026 is Thursday 26 November. At one o'clock the noon
        // alert has gone; the engine's next is Thursday 3 December. The
        // Thursday just stepped over moved to Friday, still ahead.
        const bits = carriedBitsOf(
            occurrence(at(2026, 11, 3, 12, 0)),
            () => occurrence(at(2026, 10, 26, 12, 0)),
            THURSDAY_WEEKLY,
            at(2026, 10, 26, 13, 0),
        );
        assertSame(bits, ALL_CARRIED, 'every fact yes');
    });

    test('Thanksgiving morning, before the noon alert: the Thursday before did not move, so nothing is carried', () => {
        const bits = carriedBitsOf(
            occurrence(at(2026, 10, 27, 12, 0)),
            () => occurrence(at(2026, 10, 19, 12, 0)),
            THURSDAY_WEEKLY,
            at(2026, 10, 26, 11, 0),
        );
        assertSame(bits.previousPassedBit, true, 'the 19th has passed');
        assertSame(bits.previousMovedBit, false, 'but was no holiday');
        assertSame(carriedIsNextBit(bits), false, 'so the upcoming alert, moved to Friday, is next');
    });

    test('A Daily on Thanksgiving afternoon: the carried Friday alert is not earlier than the next one', () => {
        const daily = item({
            sourceScreenCode: 'daily',
            repeatUnitCode: 'day',
            dueHour: 12,
            dueMinute: 0,
            holidayMoveCode: 'after',
            chosenHolidayIdList: FEDERAL,
        });
        const bits = carriedBitsOf(
            occurrence(at(2026, 10, 27, 12, 0)),
            () => occurrence(at(2026, 10, 26, 12, 0)),
            daily,
            at(2026, 10, 26, 13, 0),
        );
        assertSame(bits.movedStillAheadBit, true, 'Thursday\'s alert moved to Friday, still ahead');
        assertSame(bits.earlierThanNextBit, false, 'Friday\'s own alert is the same moment');
        assertSame(carriedIsNextBit(bits), false, 'so the upcoming alert is kept');
    });

    test('The step back is taken only for Day after on a reminder that repeats', () => {
        let asked = 0;
        const previousOf = () => {
            asked++;
            return occurrence(at(2026, 10, 26, 12, 0));
        };
        const upcoming = occurrence(at(2026, 11, 3, 12, 0));
        const now = at(2026, 10, 26, 13, 0);

        const before = carriedBitsOf(upcoming, previousOf, { ...THURSDAY_WEEKLY, holidayMoveCode: 'before' }, now);
        assertSame([before.dayAfterBit, carriedIsNextBit(before)], [false, false], 'Day before carries nothing');
        const once = carriedBitsOf(upcoming, previousOf, item({ holidayMoveCode: 'after', chosenHolidayIdList: FEDERAL }), now);
        assertSame([once.repeatsBit, carriedIsNextBit(once)], [false, false], 'an Appointment carries nothing');
        assertSame(asked, 0, 'neither stepped back');

        carriedBitsOf(upcoming, previousOf, THURSDAY_WEEKLY, now);
        assertSame(asked, 1, 'a repeating Day after steps back once');
    });

    // ---- four cases through the engine ----

    test('A monthly 31st that a short month moves onto a chosen day stays on it', () => {
        // November has no 31st, so the reminder comes on the 30th, which is
        // one of its own days. A day a short month moved is not moved again.
        const found = baseMoment(item({
            sourceScreenCode: 'monthly',
            repeatUnitCode: 'month',
            dueMoment: at(2026, 0, 31, 9, 0),
            dueMonthDay: 31,
            dueHour: 9,
            dueMinute: 0,
            holidayMoveCode: 'before',
            chosenHolidayIdList: [],
            customHolidayDayList: [{ nameText: 'Own', month: 10, day: 30 }],
        }), at(2026, 10, 1, 0, 0));
        assertSame(found, { moment: at(2026, 10, 30, 9, 0), shiftedForMissingDayBit: true }, 'the 30th, as the short month left it');
    });

    test('A monthly 28th with a day of one\'s own on February 29 moves to the 27th in 2027', () => {
        const found = baseMoment(item({
            sourceScreenCode: 'monthly',
            repeatUnitCode: 'month',
            dueMoment: at(2027, 0, 28, 9, 0),
            dueMonthDay: 28,
            dueHour: 9,
            dueMinute: 0,
            holidayMoveCode: 'before',
            chosenHolidayIdList: [],
            customHolidayDayList: [{ nameText: 'Leap Day', month: 1, day: 29 }],
        }), at(2027, 1, 1, 0, 0));
        assertSame(found?.moment, at(2027, 1, 27, 9, 0), 'February 28 is the own day this year, so the day before');
    });

    test('Christmas 2026 on Day after, with the 26th also chosen, goes to the 24th', () => {
        const found = baseMoment(item({
            holidayMoveCode: 'after',
            chosenHolidayIdList: FEDERAL,
            customHolidayDayList: [{ nameText: 'Boxing Day', month: 11, day: 26 }],
        }), at(2026, 11, 1, 0, 0));
        assertSame(found?.moment, at(2026, 11, 24, 9, 0), 'the day after is another chosen day, so it goes the other way');
    });

    test('A Daily on Day after, on Thanksgiving afternoon, comes on Friday at its time', () => {
        const found = baseMoment(item({
            sourceScreenCode: 'daily',
            repeatUnitCode: 'day',
            dueMoment: undefined,
            dueHour: 12,
            dueMinute: 0,
            holidayMoveCode: 'after',
            chosenHolidayIdList: FEDERAL,
        }), at(2026, 10, 26, 13, 0));
        assertSame(found?.moment, at(2026, 10, 27, 12, 0), 'Friday at noon, once, whichever road found it');
    });

    // An Appointment a holiday moves belongs on the day it moved to, as a
    // repeating kind's does (Patrick, finding 128). Built through the
    // translator, as the app builds it.
    const doctor: ReminderItem = {
        id: 'a', kind: 'appointments', label: 'Doctor',
        year: 2026, month: 11, day: 25, hour: 10, minute: 0,
        timeSetAt: at(2026, 10, 1, 9, 0),
        holidayMove: 'before', holidayIds: ['federal-christmas'],
    };

    test('A moved Appointment is on Daily on the day it moved to, not its saved day', () => {
        assertSame(onDailyToday(doctor, at(2026, 11, 24, 8, 0)), true, 'on the 24th');
        assertSame(onDailyToday(doctor, at(2026, 11, 25, 8, 0)), false, 'not on the 25th');
    });

    test('A moved Appointment left undone is missed on the day it moved to, not its saved day', () => {
        const missedOn = (day: number) => missablesDueOnDays([doctor], [new Date(at(2026, 11, day, 12, 0))])
            .flatMap((one) => one.missedDays);
        assertSame(missedOn(24).length, 1, 'missed on the 24th');
        assertSame(missedOn(25).length, 0, 'not on the 25th');
    });

    test('A moved Appointment sounds, and its row and calendar stand, on the day it moved to', () => {
        assertSame(remindersFor([doctor], at(2026, 11, 20, 8, 0), CLOCK)[0]?.trigger.at, at(2026, 11, 24, 10, 0), 'its alert');
        assertSame(rowFireOfItem(doctor, at(2026, 11, 20, 8, 0)), at(2026, 11, 24, 10, 0), 'the time its row marks');
        assertSame(shadedDaysInMonth(translateReminderItem(doctor), 2026, 11).join(), '24', 'its calendar day');
    });

    test('A moved Appointment\'s early reminder not answered shows Coming up for the day it moved to', () => {
        const withEarly: ReminderItem = {
            ...doctor,
            reminders: [{ id: 'r1', amount: 1, unit: 'days', setAt: at(2026, 10, 1, 9, 0) }],
        };
        assertSame(comingUpOf(withEarly, at(2026, 11, 23, 12, 0), CLOCK), at(2026, 11, 24, 10, 0), 'Coming up the 24th');
    });

    test('An Appointment no holiday moves stays on its saved day', () => {
        const plain: ReminderItem = { ...doctor, day: 28 };
        assertSame(onDailyToday(plain, at(2026, 11, 28, 8, 0)), true, 'on its day');
        assertSame(onDailyToday(plain, at(2026, 11, 27, 8, 0)), false, 'not the day before');
    });
}
