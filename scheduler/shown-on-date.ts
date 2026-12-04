// Whether an item would have shown on Daily on a given day.
//
// Daily already asks this of today. Miss-telling asks it of the days that
// rolled over unopened, so the same question has to take a date rather than
// reading the clock. A wait that moves a reminder from another page onto
// another day is answered here too: that day shows, and the day it left
// does not. Nothing here touches storage or the phone.

import { baseMoment } from './leadmoments.ts';
import { sameDay } from './readers/occurrences.ts';
import { translateReminderItems } from './translators/translate.ts';
import type { ShapedItem } from './inputshape.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';

/** True when the item's saved year, month and day are that calendar day. */
export function isDateOf(item: ReminderItem, when: Date): boolean {
    if (typeof item.year !== 'number' || typeof item.month !== 'number' || typeof item.day !== 'number') {
        return false;
    }
    return item.year === when.getFullYear() && item.month === when.getMonth() && item.day === when.getDate();
}

/**
 * True when this item belongs on Daily on `when`.
 *
 * Daily items belong every day. One Time for today belongs only on its
 * saved date, and it keeps its place after Done. An Appointment belongs
 * on its saved date until it is marked done. Every other reminder belongs
 * on the day its own schedule chose, including a holiday move and a day
 * after the set day, until it is marked done. A wait onto another day
 * shows on that day for this time only, and the day it left stays quiet.
 * Bucket List never belongs; it has no day.
 */
export function shownOnDate(item: ReminderItem, when: Date): boolean {
    if (item.kind === 'daily') return true;
    if (item.kind === 'oneTime') return isDateOf(item, when);
    if (item.kind === 'bucketlist') return false;
    if (item.completed) return false;
    if (item.kind === 'appointments') return isDateOf(item, when);

    const shaped = translateReminderItems([item], when.getTime())[0];
    if (!shaped?.repeatUnitCode) return false;
    if (typeof item.snoozedUntil === 'number') {
        if (sameCalendarDay(item.snoozedUntil, when.getTime())) return true;
        const quiet = quietedByWait(shaped);
        if (quiet !== null && sameCalendarDay(quiet, when.getTime())) return false;
    }
    return occursOn(shaped, when);
}

/**
 * The fire a saved wait left quiet, or nothing.
 *
 * The wait writes this when it is saved. A short wait writes nothing.
 */
export function quietedByWait(shaped: ShapedItem): number | null {
    return typeof shaped.leftCycleStamp === 'number' ? shaped.leftCycleStamp : null;
}

/**
 * The fire this wait leaves, or nothing when the destination stays on that
 * fire's day.
 *
 * The occurrence in force is the one falling on the day of the tap, or the
 * latest fire already reached when the tap is on some other day. Daily and
 * One Time never leave a fire. The caller saves the answer with the wait.
 */
export function leftCycleOf(
    shaped: ShapedItem,
    destination: number,
    now: number,
): number | undefined {
    if (shaped.sourceScreenCode === 'daily' || shaped.sourceScreenCode === 'oneTime') return undefined;
    if (!shaped.canBePushedBackBit || shaped.repeatUnitCode === undefined) return undefined;
    const current = occurrenceInForce(shaped, now);
    if (current === null || sameCalendarDay(current, destination)) return undefined;
    return current;
}

/** The saved item with this wait written on it, replacing any wait already there. */
export function withWait(item: ReminderItem, destination: number, now: number): ReminderItem {
    const shaped = translateReminderItems([item], now)[0];
    const left = shaped === undefined ? undefined : leftCycleOf(shaped, destination, now);
    const cleared = withoutWait(item);
    if (left === undefined) return { ...cleared, snoozedUntil: destination };
    return { ...cleared, snoozedUntil: destination, leftCycleStamp: left };
}

/** The saved item with its wait taken off, destination and left fire together. */
export function withoutWait<T extends { snoozedUntil?: number; leftCycleStamp?: number }>(item: T): Omit<T, 'snoozedUntil' | 'leftCycleStamp'> {
    const { snoozedUntil: _snoozedUntil, leftCycleStamp: _leftCycleStamp, ...rest } = item;
    void _snoozedUntil;
    void _leftCycleStamp;
    return rest;
}

function occurrenceInForce(shaped: ShapedItem, now: number): number | null {
    const today = fireOnCalendarDay(shaped, now);
    if (today !== null) return today;
    return fireBefore(shaped, now);
}

function occursOn(shaped: ShapedItem, when: Date): boolean {
    const start = new Date(when);
    start.setHours(0, 0, 0, 0);
    const base = baseMoment(shaped, start.getTime() - 1);
    if (base === null) return false;
    return sameDay(new Date(base.moment), when);
}

function fireOnCalendarDay(shaped: ShapedItem, stamp: number): number | null {
    const base = baseMoment(shaped, startOfDay(stamp) - 1);
    if (base === null || !sameCalendarDay(base.moment, stamp)) return null;
    return base.moment;
}

function fireBefore(shaped: ShapedItem, moment: number): number | null {
    const upcoming = baseMoment(shaped, moment - 1);
    if (upcoming === null) return null;
    const previous = baseMoment(shaped, probeBefore(shaped, upcoming.moment));
    if (previous === null || previous.moment >= moment) return null;
    return previous.moment;
}

function probeBefore(shaped: ShapedItem, upcoming: number): number {
    const interval = shaped.repeatIntervalCount === undefined ? 1 : shaped.repeatIntervalCount;
    const probe = new Date(upcoming);
    if (shaped.repeatUnitCode === 'week') {
        probe.setDate(probe.getDate() - (7 * interval + 1));
    } else if (shaped.repeatUnitCode === 'year') {
        probe.setFullYear(probe.getFullYear() - interval);
        probe.setDate(probe.getDate() - 1);
    } else if (shaped.repeatUnitCode === 'day') {
        probe.setDate(probe.getDate() - (interval + 1));
    } else {
        probe.setDate(1);
        probe.setMonth(probe.getMonth() - interval);
        probe.setDate(0);
    }
    return probe.getTime();
}

function startOfDay(stamp: number): number {
    const day = new Date(stamp);
    day.setHours(0, 0, 0, 0);
    return day.getTime();
}

function sameCalendarDay(a: number, b: number): boolean {
    return sameDay(new Date(a), new Date(b));
}
