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
import type { LeadTime, RepeatWeekday, ShapedItem } from './inputshape.ts';
import {
    civilDayAhead,
    civilDayOf,
    dayThatExists,
    daysInMonth,
    daysLater,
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

/** The three fixed times of day, read from Settings by the caller. */
export interface ClockTimes {
    morning: TimeOfDay;
    midday: TimeOfDay;
    evening: TimeOfDay;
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
 * date: the last day that exists in a short month, the weekday a Monthly
 * pair picks in that month, and a holiday move, all taken in. It is the
 * saved date's own cycle, so the one before it is never handed back.
 */
export function savedCycleFire(item: ShapedItem): number | null {
    if (item.dueMoment === undefined) return null;
    const on = civilDayOf(item.dueMoment);
    // A weekday can fall before the saved day of the month.
    const picksWeekday = item.repeatWeekdayList !== undefined && item.repeatWeekdayList.length > 0;
    const from = timeOn(picksWeekday ? { ...on, day: 1 } : on, 0, 0) - 1;
    const found = movedBase(item, from, () => null);
    return found === null ? null : found.moment;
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
    if (item.dueHour === undefined || item.dueMinute === undefined) {
        return null;
    }
    const hour = item.dueHour;
    const minute = item.dueMinute;
    const step = intervalOf(item);
    const on = civilDayOf(upcoming);
    switch (item.repeatUnitCode) {
        case 'day':
            return {
                moment: timeOn(civilDayAhead(on, -step), hour, minute),
                shiftedForMissingDayBit: false,
            };
        case 'week':
            return {
                moment: timeOn(civilDayAhead(on, -7 * step), hour, minute),
                shiftedForMissingDayBit: false,
            };
        case 'year':
            return civilAt(on.year - step, on.month, item.dueMonthDay ?? on.day, hour, minute);
        case 'month':
            return previousMonthSet(item, upcoming, on, step, hour, minute);
        default:
            return null;
    }
}

function previousMonthSet(
    item: ShapedItem,
    upcoming: number,
    on: CivilDay,
    step: number,
    hour: number,
    minute: number,
): BaseMoment | null {
    const prev = monthAhead(on.year, on.month, -step);
    if (item.repeatWeekdayList !== undefined && item.repeatWeekdayList.length > 0) {
        const sameMonth = weekdayMomentsInMonth(item, on.year, on.month)
            .filter((one) => one.moment < upcoming);
        const earlier = weekdayMomentsInMonth(item, prev.year, prev.month);
        const pool = [...sameMonth, ...earlier];
        if (pool.length === 0) {
            return null;
        }
        pool.sort((a, b) => b.moment - a.moment);
        return pool[0];
    }
    return civilAt(prev.year, prev.month, item.dueMonthDay ?? on.day, hour, minute);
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
function intervalOf(item: ShapedItem): number {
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
        case 'day':
            return nextDaily(item, now);
        case 'week':
            return nextWeekly(item, now);
        case 'month':
            return item.repeatWeekdayList !== undefined && item.repeatWeekdayList.length > 0
                ? nextMonthlyByWeekday(item, now)
                : nextByMonthDay(item, now, false);
        case 'year':
            return nextByMonthDay(item, now, true);
    }
}

function nextDaily(item: ShapedItem, now: number): BaseMoment | null {
    if (item.dueHour === undefined || item.dueMinute === undefined) {
        return null;
    }
    const step = intervalOf(item);
    let day = civilDayOf(item.dueMoment !== undefined ? item.dueMoment : now);
    let moment = timeOn(day, item.dueHour, item.dueMinute);
    while (moment <= now) {
        day = civilDayAhead(day, step);
        moment = timeOn(day, item.dueHour, item.dueMinute);
    }
    return { moment, shiftedForMissingDayBit: false };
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

/**
 * Month or year, using the day of the month as the seed.
 *
 * The seed day comes from `dueMoment` when it is present, otherwise from
 * `now`'s date. Year also takes the month, and the year, from that same seed.
 * A Birthday's next year is found here, walked from its saved year, not by
 * the translator (#154-new).
 * Done moves that date; walking from now's year would still pick today's
 * still-ahead time after the date had already moved. Monthly already starts
 * from the saved date. A several-month step (quarterly) takes that month too,
 * then walks forward by the step — walking from now's month would land on
 * the wrong third of the year.
 * A day that does not exist in the target month uses the last day that does,
 * and that occurrence is marked shifted.
 */
function nextByMonthDay(
    item: ShapedItem,
    now: number,
    yearly: boolean,
): BaseMoment | null {
    if (item.dueHour === undefined || item.dueMinute === undefined) {
        return null;
    }
    const seed = civilDayOf(item.dueMoment !== undefined ? item.dueMoment : now);
    const seedDay = item.dueMonthDay ?? seed.day;
    const seedMonth = seed.month;
    const step = intervalOf(item);
    if (yearly) {
        let year = seed.year;
        // A seed years back, such as a Birthday whose saved year has gone
        // by, starts at last year, in step. Every year before that is
        // already behind `now`, so the walk finds the same fire.
        const lastYear = civilDayOf(now).year - 1;
        if (year < lastYear) {
            year += Math.floor((lastYear - year) / step) * step;
        }
        for (let n = 0; n < 8; n++) {
            const candidate = civilAt(year, seedMonth, seedDay, item.dueHour, item.dueMinute);
            if (candidate.moment > now) {
                return candidate;
            }
            year += step;
        }
        return null;
    }
    let year = seed.year;
    let month = seed.month;
    for (let n = 0; n < 48; n++) {
        const candidate = civilAt(year, month, seedDay, item.dueHour, item.dueMinute);
        if (candidate.moment > now) {
            return candidate;
        }
        const next = monthAhead(year, month, step);
        year = next.year;
        month = next.month;
    }
    return null;
}

// The Monthly pair's entry in the engine (Options made plug-in): Same Day Nth
// Week and Day of First Full Week each hand a weekday entry, and this reads
// it. The options themselves are `modules/options/same-day-nth-week/` and
// `modules/options/day-of-first-full-week/`.
function nextMonthlyByWeekday(item: ShapedItem, now: number): BaseMoment | null {
    if (item.dueHour === undefined || item.dueMinute === undefined
        || item.repeatWeekdayList === undefined) {
        return null;
    }
    const step = intervalOf(item);
    // The saved date is the seed, the same as a numbered-day monthly. Done
    // moves that date, so the next occurrence is next month's weekday, not
    // today's. A missing date still starts from now.
    const seed = civilDayOf(item.dueMoment !== undefined ? item.dueMoment : now);
    let year = seed.year;
    let month = seed.month;
    for (let n = 0; n < 48; n++) {
        const candidates = weekdayMomentsInMonth(item, year, month);
        const later = candidates.filter((one) => one.moment > now);
        if (later.length > 0) {
            later.sort((a, b) => a.moment - b.moment);
            return later[0];
        }
        const next = monthAhead(year, month, step);
        year = next.year;
        month = next.month;
    }
    return null;
}

function weekdayMomentsInMonth(item: ShapedItem, year: number, month: number): BaseMoment[] {
    if (item.dueHour === undefined
        || item.dueMinute === undefined
        || item.repeatWeekdayList === undefined) {
        return [];
    }
    const candidates: BaseMoment[] = [];
    for (const weekday of item.repeatWeekdayList) {
        let days = daysMatching(year, month, weekday);
        if (item.repeatAfterDayCount !== undefined) {
            // Only the first weekday after the numbered day is the occurrence.
            const afterDay = item.repeatAfterDayCount;
            days = days.filter((day) => day > afterDay);
            if (days.length > 0) {
                days = [days[0]];
            }
        }
        for (const day of days) {
            candidates.push({
                moment: timeOn({ year, month, day }, item.dueHour, item.dueMinute),
                shiftedForMissingDayBit: false,
            });
        }
    }
    return candidates;
}

/** The days of a month a weekday entry names: every one of them, the nth, or the last. */
function daysMatching(year: number, month: number, weekday: RepeatWeekday): number[] {
    if (weekday.weekdayOrdinalCount === undefined) {
        return weekdaysInMonth(year, month, weekday.weekdayNumber);
    }
    const day = nthWeekdayInMonth(year, month, weekday.weekdayNumber, weekday.weekdayOrdinalCount);
    return day === null ? [] : [day];
}

function civilAt(
    year: number,
    month: number,
    seedDay: number,
    hour: number,
    minute: number,
): BaseMoment {
    const day = dayThatExists(year, month, seedDay);
    return {
        moment: timeOn({ year, month, day }, hour, minute),
        shiftedForMissingDayBit: day !== seedDay,
    };
}

/**
 * One lead time, as a moment, counted back from the base.
 *
 * Offset amounts are converted by multiplication: minutes times sixty
 * thousand, hours times three million six hundred thousand, and days times
 * eighty-six million four hundred thousand. Clock lead times step the
 * calendar day.
 */
function momentFromLead(lead: LeadTime, base: number, clockTimes: ClockTimes): number {
    if (lead.leadFormCode === 'offset') {
        let howLongBefore = 0;
        if (lead.leadUnitCode === 'minutes') howLongBefore = lead.leadAmount * 60 * 1000;
        if (lead.leadUnitCode === 'hours') howLongBefore = lead.leadAmount * 60 * 60 * 1000;
        if (lead.leadUnitCode === 'days') howLongBefore = lead.leadAmount * 24 * 60 * 60 * 1000;
        return base - howLongBefore;
    }
    const which = clockTimes[lead.leadNamedTimeCode];
    return timeOn(civilDayAhead(civilDayOf(base), -lead.leadDaysBefore), which.hour, which.minute);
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

/** The moments one due fire's lead times speak at, in the order of the lead list, gone or not. */
export function leadMomentsOf(item: ShapedItem, due: number, clockTimes: ClockTimes): number[] {
    return item.leadTimeList.map((lead) => momentFromLead(lead, due, clockTimes));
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
    const count = 2 * (shaped.repeatIntervalCount ?? 1);
    if (shaped.repeatUnitCode === 'week') return daysLater(moment, -7 * count);
    if (shaped.repeatUnitCode === 'day') return daysLater(moment, -count);
    const on = civilDayOf(moment);
    const months = shaped.repeatUnitCode === 'year' ? 12 * count : count;
    const back = monthAhead(on.year, on.month, -months);
    return timeOn({ year: back.year, month: back.month, day: 1 }, 0, 0);
}
