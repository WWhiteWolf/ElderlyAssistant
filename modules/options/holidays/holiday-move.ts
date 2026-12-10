// Holidays: the move (Options made plug-in, Step 4).
//
// Holidays' one entry in the engine. An occurrence that falls on one of the
// reminder's chosen days moves one day before, or one day after when Day
// after is chosen. If that day is another chosen day, it goes the other way
// instead, and nothing more elaborate (Patrick, 174-new). The same holiday's
// kept Friday or Monday is not another day. A day a short month already
// moved is left where it is.
//
// The facts that decide it are gathered first as plain yes-or-no bits, and
// the moment is read off them. A fact that cannot apply is a plain no and is
// not worked out, so the phone does no more work than the move needs.
//
// One direction: this file never asks the engine, the kinds' table or the
// translator. The engine hands it the occurrence, its calendar arithmetic,
// and a way to step back to the occurrence before. The engine calls it from
// two places in `scheduler/leadmoments.ts`: `baseMoment`, for the next fire,
// and the Weekly Done road, for one known set day.

import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import { chosenDaysOn, type CivilDay } from './holiday-lists.ts';

/** An occurrence as the engine finds it: its moment, and whether a short month moved it. */
export interface Occurrence {
    moment: number;
    shiftedForMissingDayBit: boolean;
}

/** The engine's calendar arithmetic, on the phone's own calendar. */
export interface MoveCalendar {
    /** The calendar day a moment falls on. */
    dayOf(moment: number): CivilDay;
    /** The same clock time, a number of calendar days away. */
    daysAway(moment: number, count: number): number;
}

// ---- one occurrence ----

/** The facts that decide whether one occurrence moves, and which way. */
export interface MoveBits {
    /** Holidays is on for this reminder. */
    holidaysOnBit: boolean;
    /** A short month already moved this occurrence to its last day. */
    shiftedForMissingDayBit: boolean;
    /** The occurrence falls on one of the reminder's chosen days. */
    onChosenDayBit: boolean;
    /** Day before; otherwise Day after. */
    dayBeforeBit: boolean;
    /** The day it would move to is another of the chosen days. */
    landsOnAnotherBit: boolean;
}

/** Gather the facts for one occurrence. */
export function moveBitsOf(occurrence: Occurrence, item: ShapedItem, calendar: MoveCalendar): MoveBits {
    const holidaysOnBit = item.holidayMoveCode !== undefined;
    const dayBeforeBit = item.holidayMoveCode === 'before';
    const shiftedForMissingDayBit = occurrence.shiftedForMissingDayBit;
    const here = holidaysOnBit && !shiftedForMissingDayBit
        ? chosenDaysOn(calendar.dayOf(occurrence.moment), item)
        : [];
    const onChosenDayBit = here.length > 0;
    const landsOnAnotherBit = onChosenDayBit
        && chosenDaysOn(calendar.dayOf(calendar.daysAway(occurrence.moment, dayBeforeBit ? -1 : 1)), item)
            .some((name) => !here.includes(name));
    return { holidaysOnBit, shiftedForMissingDayBit, onChosenDayBit, dayBeforeBit, landsOnAnotherBit };
}

/** How many days the occurrence moves, read off its bits: none, one before, or one after. */
export function moveStepOf(bits: MoveBits): -1 | 0 | 1 {
    if (!bits.holidaysOnBit || bits.shiftedForMissingDayBit || !bits.onChosenDayBit) {
        return 0;
    }
    if (bits.dayBeforeBit) {
        return bits.landsOnAnotherBit ? 1 : -1;
    }
    return bits.landsOnAnotherBit ? -1 : 1;
}

/** One occurrence, moved for Holidays when its bits say so. The Weekly Done road's way in. */
export function movedOccurrence(occurrence: Occurrence, item: ShapedItem, calendar: MoveCalendar): Occurrence {
    const step = moveStepOf(moveBitsOf(occurrence, item, calendar));
    if (step === 0) {
        return occurrence;
    }
    return { moment: calendar.daysAway(occurrence.moment, step), shiftedForMissingDayBit: false };
}

// ---- the next fire ----

/**
 * The facts that decide whether a Day after alert carried over is the next
 * fire. Day after puts the alert on the next day. Once the set time has
 * passed, the engine's next occurrence is a week or a month ahead, and the
 * moved alert would be left out. So the occurrence just stepped over is asked
 * again: when it moved and its alert is still ahead, that alert comes first.
 */
export interface CarriedBits {
    /** Day after is chosen. */
    dayAfterBit: boolean;
    /** The reminder repeats, so there is an occurrence before the upcoming one. */
    repeatsBit: boolean;
    /** That occurrence was found, and its set time has passed. */
    previousPassedBit: boolean;
    /** It moved for Holidays. */
    previousMovedBit: boolean;
    /** Its moved alert is still ahead. */
    movedStillAheadBit: boolean;
    /** And comes before the upcoming occurrence's own alert, moved or not. */
    earlierThanNextBit: boolean;
}

/** Whether the carried Day after alert is the next fire, read off its bits. */
export function carriedIsNextBit(bits: CarriedBits): boolean {
    return bits.dayAfterBit
        && bits.repeatsBit
        && bits.previousPassedBit
        && bits.previousMovedBit
        && bits.movedStillAheadBit
        && bits.earlierThanNextBit;
}

/** Gather the carried facts, with the moved alert they are about. */
function gatherCarried(
    upcomingFire: Occurrence,
    previousOf: () => Occurrence | null,
    item: ShapedItem,
    now: number,
    calendar: MoveCalendar,
): { bits: CarriedBits; carried: Occurrence | null } {
    const dayAfterBit = item.holidayMoveCode === 'after';
    const repeatsBit = item.repeatUnitCode !== undefined;
    const previous = dayAfterBit && repeatsBit ? previousOf() : null;
    const previousPassedBit = previous !== null && previous.moment <= now;
    const carried = previous !== null && previousPassedBit ? movedOccurrence(previous, item, calendar) : null;
    const previousMovedBit = previous !== null && carried !== null && carried.moment !== previous.moment;
    const movedStillAheadBit = previousMovedBit && carried !== null && carried.moment > now;
    const earlierThanNextBit = previousMovedBit && carried !== null && carried.moment < upcomingFire.moment;
    return {
        bits: { dayAfterBit, repeatsBit, previousPassedBit, previousMovedBit, movedStillAheadBit, earlierThanNextBit },
        carried,
    };
}

/**
 * Gather the carried facts for the upcoming occurrence, already moved.
 * `previousOf` is the engine's step back to the occurrence before the
 * upcoming one; it is taken only when Day after is chosen on a reminder
 * that repeats.
 */
export function carriedBitsOf(
    upcomingFire: Occurrence,
    previousOf: () => Occurrence | null,
    item: ShapedItem,
    now: number,
    calendar: MoveCalendar,
): CarriedBits {
    return gatherCarried(upcomingFire, previousOf, item, now, calendar).bits;
}

/**
 * The next fire for the engine's upcoming occurrence: that occurrence moved
 * for Holidays, or the carried Day after alert when its bits say it comes
 * first. `baseMoment`'s way in.
 */
export function nextHolidayFire(
    upcoming: Occurrence,
    previousOf: () => Occurrence | null,
    item: ShapedItem,
    now: number,
    calendar: MoveCalendar,
): Occurrence {
    const moved = movedOccurrence(upcoming, item, calendar);
    const { bits, carried } = gatherCarried(moved, previousOf, item, now, calendar);
    return carriedIsNextBit(bits) && carried !== null ? carried : moved;
}
