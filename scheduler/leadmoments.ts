// The piece that turns a lead time into a moment on the clock.
//
// A shaped item says when it comes due. It does not say which moments to
// actually arm. For the repeating kinds those were the same thing.
// Appointments are different: each lead is a moment of its own, counted back
// from the appointment. This is the counting.
//
// Every screen states its own lead times. An empty list means nothing to say.
// There is no branch on a three-word trigger to interpret the list, and none
// is to be added.
//
// `now` is handed in rather than read from the clock, so a test can say what
// time it is. The file reads nothing, writes nothing, and knows nothing about
// the phone, so Node can check it in a fraction of a second.

import { nextHolidayFire } from '../modules/options/holidays/holiday-move.ts';
import { belongsToThisSchedule, type LeadTime, type RepeatWeekday, type ShapedItem } from './inputshape.ts';
import {
    civilDayAhead,
    civilDayOf,
    dayThatExists,
    daysInMonth,
    daysLater,
    minutesLater,
    isSameDate,
    monthAhead,
    nearestDayOnWeekday,
    nthWeekdayInMonth,
    sameCalendarDay,
    startOfDay,
    timeOn,
    weekdaysInMonth,
    type CivilDay,
} from '../constants/dates.ts';

/** A time of day, as Settings holds it. */
export interface TimeOfDay {
    hour: number;
    minute: number;
}

/** One of the Settings times, with what it was before it was last changed. */
export interface ClockTime extends TimeOfDay {
    /** When it was changed to this, and from what, or nothing when it has been this all along. */
    changed?: { at: number; from: ClockTime };
}

/** The three fixed times of day, read from Settings by the caller. */
export interface ClockTimes {
    morning: ClockTime;
    midday: ClockTime;
    evening: ClockTime;
}

/**
 * The next due moment, and whether the last-existing-day rule had to move it.
 */
export interface BaseMoment {
    moment: number;
    shiftedForMissingDayBit: boolean;
}

/**
 * The moment the lead times are counted back from.
 *
 * Every reminder follows the phone: its date and its due clock time are read
 * on the phone's own calendar, and so are the last-existing-day rule and the
 * weekday counts. Every calendar sum is read from `constants/dates.ts`. Each
 * step of a walk is the date moved on, at the reminder's own time, so a time
 * the spring clock change skips moves that one day only.
 */
export function baseMoment(item: ShapedItem, now: number): BaseMoment | null {
    // The step back is for a Day after whose set time has passed.
    return movedBase(item, now, (upcoming) => previousSet(item, upcoming));
}

/**
 * The fire of the cycle the saved date names, or nothing when there is no
 * date: its first set time on or after that date, with the last day that
 * exists in a short month, the weekday a Monthly pair picks, and a holiday
 * move all taken in. It is the saved date's own cycle, so the one before it
 * is never handed back.
 */
export function savedCycleFire(item: ShapedItem): number | null {
    if (item.dueMoment === undefined) return null;
    const found = movedBase(item, startOfDay(item.dueMoment) - 1, () => null);
    return found === null ? null : found.moment;
}

/**
 * The date to save once the time `fire` is done: the cycle of the first one
 * that comes after it, holiday move included. Nothing when the reminder has no
 * date to move. Done asks this, so it and the alerts step from one time to
 * the next by the same walk.
 *
 * A day of the month stays the saved day, so a 31st stays the 31st. Where a
 * Monthly pair picks the day, the date is the day it picks.
 */
export function savedDateAfter(item: ShapedItem, fire: number): CivilDay | null {
    if (item.dueMoment === undefined) return null;
    // The first set time, from the saved date on, whose own moment, holiday
    // move included, comes after the one done.
    const found = firstSet(item, item.dueMoment, (set) =>
        nextHolidayFire(set.base, () => null, item, fire).moment > fire);
    return found === null ? null : found.savedDay;
}

/**
 * The next set occurrence after `now`, moved for Holidays: Holidays' one
 * entry in the engine (Options made plug-in), in
 * `modules/options/holidays/holiday-move.ts`. `previousOf` is the step back
 * to the occurrence before.
 */
function movedBase(
    item: ShapedItem,
    now: number,
    previousOf: (upcoming: number) => BaseMoment | null,
): BaseMoment | null {
    const found = nextBase(item, now);
    if (found === null) return null;
    return nextHolidayFire(found, () => previousOf(found.moment), item, now);
}

/**
 * The days in this month that this item actually falls on.
 *
 * The page asks this so shading is a view of the same calculation that
 * finds the next occurrence, including a last-existing day and a holiday
 * move. It is not a scheduling instruction, and it does not guess from
 * the weekday alone.
 */
export function shadedDaysInMonth(item: ShapedItem, year: number, month: number): number[] {
    const last = daysInMonth(year, month);
    const days: number[] = [];
    for (let day = 1; day <= last; day++) {
        const before = timeOn({ year, month, day }, 0, 0) - 1;
        const found = baseMoment(item, before);
        if (found === null) {
            continue;
        }
        if (isSameDate(year, month, day, new Date(found.moment))) {
            days.push(day);
        }
    }
    return days;
}

/**
 * The occurrence immediately before `upcoming`, in this item's own step.
 * The holiday move is handed it, for a Day after whose set time has passed.
 */
function previousSet(item: ShapedItem, upcoming: number): BaseMoment | null {
    const on = civilDayOf(upcoming);
    const cycle = { ...on, day: monthDayOf(item) ?? on.day };
    const startsAt = startsAtOf(item);
    const earlier = [cycleAhead(item, cycle, -1), cycle]
        .flatMap((one) => setsInCycle(item, one))
        .filter((set) => set.base.moment < upcoming && set.base.moment >= startsAt);
    return earlier.length === 0 ? null : earlier[earlier.length - 1].base;
}

/**
 * The speaking time a Weekly Done applies to.
 *
 * That is the fire nearest the moment Done was pressed. Pressed before a
 * coming speech, that speech is the one marked. Pressed after a speech, that
 * speech is the one marked. A Weekly has no Holidays, so the one before is its
 * set weekday and the holiday move is not asked.
 */
export function weeklyDoneCovers(item: ShapedItem, doneAt: number): number | null {
    const latest = setMomentAtOrBefore(item, doneAt);
    const upcoming = baseMoment(item, doneAt);
    if (latest === null) {
        return upcoming === null ? null : upcoming.moment;
    }
    if (upcoming === null) {
        return latest;
    }
    const sinceSpoke = doneAt - latest;
    const untilNext = upcoming.moment - doneAt;
    if (untilNext < sinceSpoke) {
        return upcoming.moment;
    }
    return latest;
}

/** The real fire after the one a Weekly Done covers: when its spent cycle ends. */
export function weeklyHoldsUntilAfter(item: ShapedItem, covered: number): number | null {
    const next = baseMoment(item, covered);
    return next === null ? null : next.moment;
}

/** The set weekday at its clock time, on or before `now`. */
function setMomentAtOrBefore(item: ShapedItem, now: number): number | null {
    const weekday = item.repeatWeekdayList?.[0]?.weekdayNumber;
    if (weekday === undefined
        || item.dueHour === undefined
        || item.dueMinute === undefined) {
        return null;
    }
    const day = nearestDayOnWeekday(civilDayOf(now), [weekday], -1);
    if (day === null) {
        return null;
    }
    const moment = timeOn(day, item.dueHour, item.dueMinute);
    return moment <= now ? moment : timeOn(civilDayAhead(day, -7), item.dueHour, item.dueMinute);
}

/** How many units between occurrences, 1 when the count is left off. */
function intervalOf(item: SetSchedule): number {
    return item.repeatIntervalCount === undefined ? 1 : item.repeatIntervalCount;
}

function nextBase(item: ShapedItem, now: number): BaseMoment | null {
    if (item.repeatUnitCode === undefined) {
        if (item.dueMoment === undefined) {
            return null;
        }
        // A one-off's dueMoment is the date and clock the translator packed
        // on the phone's own calendar, so that moment is the fire.
        return { moment: item.dueMoment, shiftedForMissingDayBit: false };
    }
    switch (item.repeatUnitCode) {
        case 'week':
            return nextWeekly(item, now);
        case 'day':
        case 'month':
        case 'year':
            return firstSet(item, now, (set) => set.base.moment > now)?.base ?? null;
    }
}

function nextWeekly(item: ShapedItem, now: number): BaseMoment | null {
    if (item.dueHour === undefined
        || item.dueMinute === undefined
        || item.repeatWeekdayList === undefined
        || item.repeatWeekdayList.length === 0) {
        return null;
    }
    const day = nearestDayOnWeekday(civilDayOf(now), item.repeatWeekdayList.map((one) => one.weekdayNumber), 1);
    if (day === null) {
        return null;
    }
    let moment = timeOn(day, item.dueHour, item.dueMinute);
    if (moment <= now) {
        moment = timeOn(civilDayAhead(day, 7), item.dueHour, item.dueMinute);
    }
    return { moment, shiftedForMissingDayBit: false };
}

// ---- one walk, from cycle to cycle ----
//
// "When is the next one" is answered here and nowhere else, for every kind
// that steps by days, months or years. The alerts ask it for the next set time
// after a moment, Done asks it for the date to save, and Save and Restore ask
// it for a Birthday's year. A Weekly has no saved date; it goes by its
// weekday, in `nextWeekly`.

/** What the walk reads: how the reminder repeats, and the date and time it starts from. */
type SetSchedule = Pick<
    ShapedItem,
    | 'repeatUnitCode'
    | 'repeatIntervalCount'
    | 'repeatWeekdayList'
    | 'repeatAfterDayCount'
    | 'dueMoment'
    | 'dueHour'
    | 'dueMinute'
    | 'dueMonthDay'
>;

/** One set time, and the date that stands for its cycle when it is saved. */
interface SetTime {
    base: BaseMoment;
    savedDay: CivilDay;
}

/**
 * How many cycles in a row may hold no set time before the walk stops. A
 * weekday of one week can be missing from a month; a time that cannot be read
 * is missing from every one.
 */
const MOST_EMPTY_CYCLES = 48;

/**
 * The first set time, from the saved date on, that `isIt` says is the one.
 *
 * With no saved date the walk starts from `from`. It goes on for as many
 * cycles as it takes, so a reminder left alone for years still finds its next
 * time.
 */
function firstSet(
    item: SetSchedule,
    from: number,
    isIt: (set: SetTime) => boolean,
): SetTime | null {
    const seed = civilDayOf(item.dueMoment ?? from);
    const startsAt = startsAtOf(item);
    let cycle: CivilDay = { ...seed, day: monthDayOf(item) ?? seed.day };
    let empty = 0;
    while (empty < MOST_EMPTY_CYCLES) {
        const sets = setsInCycle(item, cycle).filter((set) => set.base.moment >= startsAt);
        const found = sets.find(isIt);
        if (found !== undefined) return found;
        empty = sets.length === 0 ? empty + 1 : 0;
        cycle = cycleAhead(item, cycle, 1);
    }
    return null;
}

/**
 * The start of the saved date's day, where the reminder starts: no set time
 * before it is one of its own. Done moves that date on. A reminder with no
 * saved date has no start.
 */
function startsAtOf(item: SetSchedule): number {
    return item.dueMoment === undefined ? -Infinity : startOfDay(item.dueMoment);
}

/** The day of the month the series is for, on a kind that steps by months or years. */
function monthDayOf(item: SetSchedule): number | undefined {
    return item.repeatUnitCode === 'month' || item.repeatUnitCode === 'year' ? item.dueMonthDay : undefined;
}

/**
 * The cycle this many steps after this one; a negative count goes back. A step
 * of months or years keeps the day of the month, whether or not that month has
 * it.
 */
function cycleAhead(item: SetSchedule, cycle: CivilDay, count: number): CivilDay {
    const steps = intervalOf(item) * count;
    switch (item.repeatUnitCode) {
        case 'month':
            return { ...monthAhead(cycle.year, cycle.month, steps), day: cycle.day };
        case 'year':
            return { ...cycle, year: cycle.year + steps };
        case 'week':
            return civilDayAhead(cycle, 7 * steps);
        default:
            return civilDayAhead(cycle, steps);
    }
}

/**
 * The set times in one cycle, earliest first, before any holiday move. A day
 * that does not exist in the month is its last day, and that occurrence is
 * marked shifted. The Monthly pair, Same Day Nth Week and Day of First Full
 * Week, each hand a weekday entry, and it is read here; the options themselves
 * are `modules/options/same-day-nth-week/` and
 * `modules/options/day-of-first-full-week/`.
 */
function setsInCycle(item: SetSchedule, cycle: CivilDay): SetTime[] {
    if (item.dueHour === undefined || item.dueMinute === undefined) return [];
    const { dueHour, dueMinute } = item;
    const picksWeekday = item.repeatUnitCode === 'month'
        && item.repeatWeekdayList !== undefined && item.repeatWeekdayList.length > 0;
    if (picksWeekday) {
        return item.repeatWeekdayList!
            .flatMap((weekday) => daysMatching(item, cycle, weekday))
            .sort((a, b) => a - b)
            .map((day) => {
                const on = { ...cycle, day };
                return { base: { moment: timeOn(on, dueHour, dueMinute), shiftedForMissingDayBit: false }, savedDay: on };
            });
    }
    const day = dayThatExists(cycle.year, cycle.month, cycle.day);
    return [{
        base: {
            moment: timeOn({ ...cycle, day }, dueHour, dueMinute),
            shiftedForMissingDayBit: day !== cycle.day,
        },
        savedDay: cycle,
    }];
}

/**
 * The days of a cycle's month a weekday entry names: every one of them, the
 * nth, or the last. With a numbered day to come after, only the first after it.
 */
function daysMatching(item: SetSchedule, { year, month }: CivilDay, weekday: RepeatWeekday): number[] {
    const { weekdayNumber, weekdayOrdinalCount } = weekday;
    const nth = weekdayOrdinalCount === undefined ? null : nthWeekdayInMonth(year, month, weekdayNumber, weekdayOrdinalCount);
    const days = weekdayOrdinalCount === undefined
        ? weekdaysInMonth(year, month, weekdayNumber)
        : nth === null ? [] : [nth];
    const afterDay = item.repeatAfterDayCount;
    return afterDay === undefined ? days : days.filter((day) => day > afterDay).slice(0, 1);
}

/**
 * One lead time, as a moment, counted back from the base.
 *
 * Minutes and hours before are lengths of time, so they are counted as
 * elapsed time. Days before count calendar days, at the same time of day, so
 * a clock change in between does not move the time. Clock lead times step the
 * calendar day to their Settings time.
 */
function momentFromLead(lead: LeadTime, base: number, clockTimes: ClockTimes): number {
    if (lead.leadFormCode === 'offset') {
        if (lead.leadUnitCode === 'days') return daysLater(base, -lead.leadAmount);
        const minutesBefore = lead.leadUnitCode === 'hours' ? lead.leadAmount * 60 : lead.leadAmount;
        return minutesLater(base, -minutesBefore);
    }
    return clockMoment(lead, base, clockTimes[lead.leadNamedTimeCode]);
}

/** A clock lead time's moment, at this time of day. */
function clockMoment(lead: Extract<LeadTime, { leadFormCode: 'clock' }>, base: number, time: TimeOfDay): number {
    return timeOn(civilDayAhead(civilDayOf(base), -lead.leadDaysBefore), time.hour, time.minute);
}

// ---------------------------------------------------------------------------
// Walking the calendar from one fire to the next
// ---------------------------------------------------------------------------
// Moved here from shown-on-date.ts with the decision tree (#151-new): the
// tree's stage one and the Snooze save both walk the calendar, and the
// calendar work lives in this file.

/** True when the item's own schedule fires on that day, holiday moves included. */
export function occursOn(shaped: ShapedItem, when: Date): boolean {
    return fireOnCalendarDay(shaped, when.getTime()) !== null;
}

/** The fire on the calendar day of this moment, or nothing. */
export function fireOnCalendarDay(shaped: ShapedItem, stamp: number): number | null {
    const base = baseMoment(shaped, startOfDay(stamp) - 1);
    if (base === null || !sameCalendarDay(base.moment, stamp)) return null;
    return base.moment;
}

/**
 * The set time behind this fire, before any holiday move, or nothing when no
 * set time of this schedule moves to it. A holiday moves a set time one day
 * at most, so only the set times from a day before the fire to a day after it
 * are asked. Skip saves this, so a holiday date changed after the Skip moves
 * the skipped time with it.
 */
export function setTimeOf(shaped: ShapedItem, fire: number): number | null {
    const last = daysLater(fire, 1);
    let set = nextBase(shaped, daysLater(fire, -1) - 1);
    while (set !== null && set.moment <= last) {
        if (nextHolidayFire(set, () => null, shaped, fire).moment === fire) return set.moment;
        set = nextBase(shaped, set.moment);
    }
    return null;
}

/**
 * The fire of this set time, holiday move included, or nothing when it is not
 * a set time of this schedule. `setTimeOf`, the other way round.
 */
export function fireOfSetTime(shaped: ShapedItem, setTime: number): number | null {
    const set = nextBase(shaped, setTime - 1);
    if (set === null || set.moment !== setTime) return null;
    return nextHolidayFire(set, () => null, shaped, setTime).moment;
}

/** The first fire after this moment. A holiday move back to a day already gone is passed over. */
export function fireAfter(shaped: ShapedItem, moment: number): number | null {
    const base = baseAfter(shaped, moment);
    return base === null ? null : base.moment;
}

/** The first fire after this moment, with whether the last-existing-day rule moved it. */
export function baseAfter(shaped: ShapedItem, moment: number): BaseMoment | null {
    for (let day = 0; day < 10; day++) {
        const base = baseMoment(shaped, daysLater(moment, day));
        if (base === null) return null;
        if (base.moment > moment) return base;
    }
    return null;
}

/** One due fire's lead times, each with the moment it speaks at, in the order of the lead list, gone or not. */
export function leadMomentsOf(item: ShapedItem, due: number, clockTimes: ClockTimes): { lead: LeadTime; at: number }[] {
    return item.leadTimeList.map((lead) => ({ lead, at: momentFromLead(lead, due, clockTimes) }));
}

/** One early reminder's moment for the "Coming up" line, with whether it sounded there. */
export type LeadMomentAsItCame = {
    lead: LeadTime;
    at: number;
    // The moment it has now, by the Settings time it is now. Every lead has
    // exactly one such moment.
    currentBit: boolean;
    // It sounded there: it came after this early reminder was put on, and by
    // the Settings time in force at that moment. Whether it came after the day
    // and time were saved is the tree's to ask, as for every alert.
    soundedBit: boolean;
};

/**
 * One due fire's lead times as their moments came. Each lead has its moment by
 * the Settings time it is now, whether it sounded there or not: a time changed
 * to one already gone by, and an early reminder put on after its moment, never
 * sounded. A Settings time it had before adds its moment only where it sounded
 * before being changed. The alerts to come go by `leadMomentsOf`.
 */
export function leadMomentsAsTheyCame(item: ShapedItem, due: number, clockTimes: ClockTimes): LeadMomentAsItCame[] {
    const came: LeadMomentAsItCame[] = [];
    for (const lead of item.leadTimeList) {
        const putOnBy = (at: number) => belongsToThisSchedule(at, lead.leadSetAtStamp);
        if (lead.leadFormCode === 'offset') {
            const at = momentFromLead(lead, due, clockTimes);
            came.push({ lead, at, currentBit: true, soundedBit: putOnBy(at) });
            continue;
        }
        const timeNow: ClockTime = clockTimes[lead.leadNamedTimeCode];
        const atNow = clockMoment(lead, due, timeNow);
        const soundedNow = putOnBy(atNow) && belongsToThisSchedule(atNow, timeNow.changed?.at);
        came.push({ lead, at: atNow, currentBit: true, soundedBit: soundedNow });
        // The times before, newest first: each held from its own change until the next one.
        let until = timeNow.changed?.at;
        let time = timeNow.changed?.from;
        while (time !== undefined && until !== undefined) {
            const at = clockMoment(lead, due, time);
            if (at <= until && belongsToThisSchedule(at, time.changed?.at) && putOnBy(at)) {
                came.push({ lead, at, currentBit: false, soundedBit: true });
            }
            until = time.changed?.at;
            time = time.changed?.from;
        }
    }
    return came;
}

/** The latest fire before this moment, walked up to from two cycles back. */
export function fireBefore(shaped: ShapedItem, moment: number): number | null {
    let latest: number | null = null;
    let fire = fireAfter(shaped, twoCyclesBefore(shaped, moment));
    while (fire !== null && fire < moment) {
        latest = fire;
        fire = fireAfter(shaped, fire);
    }
    return latest;
}

/**
 * A moment at least two of the item's steps before this one, for the walk up
 * to the latest fire to start from. A month or a year goes back to the start
 * of the month's first day, which is earlier still and so walks to the same fire.
 */
function twoCyclesBefore(shaped: ShapedItem, moment: number): number {
    const back = cycleAhead(shaped, civilDayOf(moment), -2);
    const byMonth = shaped.repeatUnitCode === 'month' || shaped.repeatUnitCode === 'year';
    return timeOn(byMonth ? { ...back, day: 1 } : back, 0, 0);
}
