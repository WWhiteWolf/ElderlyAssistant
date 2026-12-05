// Whether an item would have shown on Daily on a given day.
//
// Daily already asks this of today. Miss-telling asks it of the days that
// rolled over unopened, so the same question has to take a date rather than
// reading the clock. A wait that moves a reminder from another page onto
// another day is answered here too: that day shows, and the day it left
// does not. Nothing here touches storage or the phone.

import { DEFAULT_CLOCK_TIMES } from './clocktimes.ts';
import { baseMoment, momentsFor, weeklyDoneCovers, weeklyDoneHoldsUntil } from './leadmoments.ts';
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
 * after the set day, until it is marked done. A Weekly marked done ahead of
 * its day stays off that day. A wait onto another day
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
    if (doneCoversDay(shaped, when)) return false;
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

/** Where a Snooze was tapped: the Snooze button on a list, or a delay on an alert. */
export type SnoozeTap = 'list' | 'alert';

/** The alert a Snooze is about. Daily and One Time have no day to leave, so no fire. */
export interface AlertInFront {
    fire: number | null;
}

/**
 * The alert there is to snooze right now, or nothing.
 *
 * Snooze waits for the alert (Patrick, 2026-12-04). Before it comes there is
 * nothing to snooze, and a coming reminder is moved by changing its time.
 * Each alert gets one Snooze. While that one waits there is nothing to
 * snooze, and once it fires again, that alert can be snoozed. Once the
 * reminder is done or skipped, Snooze does nothing to it.
 *
 * The row's button, the list's Snooze and the alert's delay all ask this.
 */
export function alertInFront(item: ReminderItem, now: number, tap: SnoozeTap): AlertInFront | null {
    const shaped = translateReminderItems([item], now)[0];
    if (!shaped || !shaped.canBePushedBackBit || !shaped.hasDueTimeBit || shaped.isDoneBit) return null;

    if (skippedThisTime(shaped, item, now)) return null;

    const waitedTo = shaped.pushedBackToStamp;
    const waiting = waitedTo !== undefined && waitedTo > now;
    // A time saved after its moment had gone by has not spoken yet. An alert
    // is its own proof that it came.
    const setAt = tap === 'list' && typeof item.timeSetAt === 'number' ? item.timeSetAt : -Infinity;

    if (shaped.sourceScreenCode === 'daily' || shaped.sourceScreenCode === 'oneTime') {
        if (waiting) return null;
        const came = tap === 'alert'
            || (waitedTo !== undefined && waitedTo > setAt)
            || momentsOfTheDay(shaped, now).some((at) => at <= now && at > setAt);
        return came ? { fire: null } : null;
    }

    // A Weekly mark covers its fire until the next one. A dated Done has
    // already moved the saved date, so nothing has spoken for the new one.
    if (shaped.repeatUnitCode === 'week' && shaped.doneAtStamp !== undefined) {
        const held = weeklyDoneHoldsUntil(shaped, shaped.doneAtStamp);
        if (held !== null && held > now) return null;
    }

    const reached = fireBefore(shaped, now + 1);
    const usual = reached !== null && reached > setAt ? reached : null;
    const left = quietedByWait(shaped);

    if (waiting) {
        // The usual day can come round while a long delay is still waiting.
        // That is a new alert, unless the delay already speaks for that day.
        const isNew = usual !== null
            && (left === null || usual > left)
            && !sameCalendarDay(usual, waitedTo);
        return isNew ? { fire: usual } : null;
    }

    let fire = usual;
    let spokeAt = usual;
    if (waitedTo !== undefined && waitedTo > setAt && (spokeAt === null || waitedTo > spokeAt)) {
        fire = fireOnCalendarDay(shaped, waitedTo) ?? left;
        spokeAt = waitedTo;
    }
    if (spokeAt === null) return null;
    if (tap === 'alert' || sameCalendarDay(spokeAt, now)) return { fire };

    // Nearer the next one than the last, the row is about the next one, as a
    // Weekly Done already is. That alert has not come.
    const next = fireAfter(shaped, now);
    if (next !== null && next - now < now - spokeAt) return null;
    return { fire };
}

/**
 * The saved item with this Snooze written on it, or the item as it was when
 * there is no alert to snooze. The list and the alert both save through here.
 *
 * Where it is snoozed to is where it shows and fires, and nowhere else. A
 * fire on another day is written down as left, so that day stays quiet.
 */
export function withWait(item: ReminderItem, destination: number, now: number, tap: SnoozeTap): ReminderItem {
    const alert = alertInFront(item, now, tap);
    if (alert === null) return item;
    const waited = { ...withoutWait(item), snoozedUntil: destination };
    if (alert.fire === null || sameCalendarDay(alert.fire, destination)) return waited;
    return { ...waited, leftCycleStamp: alert.fire };
}

/** The saved item with its wait taken off, destination and left fire together. */
export function withoutWait<T extends { snoozedUntil?: number; leftCycleStamp?: number }>(item: T): Omit<T, 'snoozedUntil' | 'leftCycleStamp'> {
    const { snoozedUntil: _snoozedUntil, leftCycleStamp: _leftCycleStamp, ...rest } = item;
    void _snoozedUntil;
    void _leftCycleStamp;
    return rest;
}

/**
 * True when the latest alert was skipped, so this time is finished.
 *
 * A Skip from before the day or time was changed belongs to the old time.
 */
function skippedThisTime(shaped: ShapedItem, item: ReminderItem, now: number): boolean {
    const stamp = shaped.skippedCycleStamp;
    if (stamp === undefined) return false;
    if (typeof item.timeSetAt === 'number' && item.timeSetAt > stamp) return false;
    if (shaped.repeatUnitCode !== 'week') return sameCalendarDay(stamp, now);
    const skipped = weeklyDoneCovers(shaped, stamp);
    const reached = fireBefore(shaped, now + 1);
    return skipped !== null && reached !== null && reached <= skipped;
}

/** The moments a Daily item has today, or a One Time has in all, early reminders included. */
function momentsOfTheDay(shaped: ShapedItem, now: number): number[] {
    if (shaped.repeatUnitCode === undefined) return momentsFor(shaped, 0, DEFAULT_CLOCK_TIMES);
    const today = fireOnCalendarDay(shaped, now);
    return today === null ? [] : [today];
}

/** True when a Weekly Done was for the fire on this day, even pressed ahead of it. */
function doneCoversDay(shaped: ShapedItem, when: Date): boolean {
    if (shaped.repeatUnitCode !== 'week' || shaped.doneAtStamp === undefined) return false;
    const covered = weeklyDoneCovers(shaped, shaped.doneAtStamp);
    return covered !== null && sameDay(new Date(covered), when);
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

/** The first fire after this moment. A holiday move back to a day already gone is passed over. */
function fireAfter(shaped: ShapedItem, moment: number): number | null {
    const from = new Date(moment);
    for (let day = 0; day < 10; day++) {
        const base = baseMoment(shaped, from.getTime());
        if (base === null) return null;
        if (base.moment > moment) return base.moment;
        from.setDate(from.getDate() + 1);
    }
    return null;
}

/** The latest fire before this moment, walked up to from two cycles back. */
function fireBefore(shaped: ShapedItem, moment: number): number | null {
    let latest: number | null = null;
    let fire = fireAfter(shaped, twoCyclesBefore(shaped, moment));
    while (fire !== null && fire < moment) {
        latest = fire;
        fire = fireAfter(shaped, fire);
    }
    return latest;
}

function twoCyclesBefore(shaped: ShapedItem, moment: number): number {
    const count = 2 * (shaped.repeatIntervalCount ?? 1);
    const back = new Date(moment);
    if (shaped.repeatUnitCode === 'week') {
        back.setDate(back.getDate() - 7 * count);
    } else if (shaped.repeatUnitCode === 'year') {
        back.setFullYear(back.getFullYear() - count);
    } else if (shaped.repeatUnitCode === 'day') {
        back.setDate(back.getDate() - count);
    } else {
        back.setDate(1);
        back.setMonth(back.getMonth() - count);
    }
    return back.getTime();
}

function startOfDay(stamp: number): number {
    const day = new Date(stamp);
    day.setHours(0, 0, 0, 0);
    return day.getTime();
}

function sameCalendarDay(a: number, b: number): boolean {
    return sameDay(new Date(a), new Date(b));
}
