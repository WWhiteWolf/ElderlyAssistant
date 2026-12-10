// Tests for the holiday move's own file (Options made plug-in, Step 4).
//
// The bits are read alone first: the moment each set of facts gives, with no
// calendar at all. Then the facts gathered from real days. Then three cases
// the engine's holiday tests did not cover, through the engine itself.

import { baseMoment } from '../leadmoments.ts';
import type { ShapedItem } from '../inputshape.ts';
import { FEDERAL_HOLIDAY_IDS } from '../../modules/options/holidays/holiday-lists.ts';
import {
    carriedBitsOf,
    carriedIsNextBit,
    moveBitsOf,
    moveStepOf,
    type CarriedBits,
    type MoveBits,
    type MoveCalendar,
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

/** The machine's own calendar, as the engine hands it for a reminder that floats with the phone. */
const LOCAL: MoveCalendar = {
    dayOf: (moment) => {
        const when = new Date(moment);
        return { year: when.getFullYear(), month: when.getMonth(), day: when.getDate() };
    },
    daysAway: (moment, count) => {
        const when = new Date(moment);
        when.setDate(when.getDate() + count);
        return when.getTime();
    },
};

/** A shaped reminder; each test changes only the fields it is about. */
function item(changes: Partial<ShapedItem> = {}): ShapedItem {
    return {
        sourceScreenCode: 'appointments',
        itemIdText: 'a1',
        itemNameText: 'Book the boiler',
        hasDueTimeBit: true,
        dueMoment: at(2026, 11, 25, 9, 0),
        floatsWithPhoneBit: true,
        canBeDoneBit: false,
        canBePushedBackBit: true,
        doneActionCode: 'advanceDate',
        tickLastsCode: 'aWeek',
        unansweredWarningLastsCode: 'aWeek',
        shortWhileLastsCode: 'aWeek',
        standsForGroupBit: false,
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
            moveBitsOf(occurrence(at(2026, 11, 25, 9, 0)), christmas, LOCAL),
            moveBits({ landsOnAnotherBit: true }),
            'on a chosen day, and the day before is another',
        );
    });

    test('With Holidays off, or on a day a short month moved, the chosen days are not looked at', () => {
        assertSame(
            moveBitsOf(occurrence(at(2026, 11, 25, 9, 0)), item({ chosenHolidayIdList: FEDERAL }), LOCAL),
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
                LOCAL,
            ),
            moveBits({ shiftedForMissingDayBit: true, onChosenDayBit: false }),
            'a shifted day is left where it is, so nothing more is asked',
        );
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
            LOCAL,
        );
        assertSame(bits, ALL_CARRIED, 'every fact yes');
    });

    test('Thanksgiving morning, before the noon alert: the Thursday before did not move, so nothing is carried', () => {
        const bits = carriedBitsOf(
            occurrence(at(2026, 10, 27, 12, 0)),
            () => occurrence(at(2026, 10, 19, 12, 0)),
            THURSDAY_WEEKLY,
            at(2026, 10, 26, 11, 0),
            LOCAL,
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
            LOCAL,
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

        const before = carriedBitsOf(upcoming, previousOf, { ...THURSDAY_WEEKLY, holidayMoveCode: 'before' }, now, LOCAL);
        assertSame([before.dayAfterBit, carriedIsNextBit(before)], [false, false], 'Day before carries nothing');
        const once = carriedBitsOf(upcoming, previousOf, item({ holidayMoveCode: 'after', chosenHolidayIdList: FEDERAL }), now, LOCAL);
        assertSame([once.repeatsBit, carriedIsNextBit(once)], [false, false], 'an Appointment carries nothing');
        assertSame(asked, 0, 'neither stepped back');

        carriedBitsOf(upcoming, previousOf, THURSDAY_WEEKLY, now, LOCAL);
        assertSame(asked, 1, 'a repeating Day after steps back once');
    });

    // ---- three cases through the engine ----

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
}
