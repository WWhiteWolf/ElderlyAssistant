// The daily reset, and the clean-up of ticks whose time is up, as plain
// arithmetic.
//
// Nothing wipes the ticks (Patrick, #155-new). A tick shows for as long as the
// tree says, from the Done time saved with it. Once it no longer shows, it is
// cleared together with the notes that went with it, so nothing stale is left
// (Patrick, #156-new). The new day takes a Daily snooze off; nothing else.
// The deciding is done here, where Node can check it; the reading and writing
// is done by the module.
//
// Nothing in this file touches storage, the phone, React Native or Expo.

import type { ReminderItem } from '../modules/reminder-types.ts';
import { missedDaysShowing, tickShowsNow, withoutWait } from './shown-on-date.ts';
import { givenWayFireOf, snoozeGivesWayAt } from './tree.ts';
import { fireAfter } from './leadmoments.ts';
import { flexibleCountsFrom, translateReminderItem } from './translators/translate.ts';

/** What the new day needs of a Daily item. */
export interface ResettableItem {
    id: string;
    // A snooze belongs to the day it was made, so a new day clears it.
    snoozedUntil?: number;
}

/**
 * Is the saved day different from today?
 *
 * Both are days in the one fixed form, 2026-12-10, so the same day is always
 * the same text whatever the phone's region setting. A day that has never been
 * written counts as a new day, which is right: the reset is harmless when
 * there is nothing to clear.
 */
export function isNewDay(savedDate: string | null, today: string): boolean {
    return savedDate !== today;
}

/**
 * Yesterday's Daily list, made ready for today.
 *
 * A snooze still waiting comes off: the new one wins at the start of its day
 * (Patrick, #155-new). The tick stays; the tree says whether it shows, from
 * its Done time. Nothing else about an item is touched.
 */
export function resetForNewDay<T extends ResettableItem>(items: T[]): T[] {
    return items.map((item) => {
        if (item.snoozedUntil === undefined) return item;
        const { snoozedUntil: _snoozedUntil, ...rest } = item;
        void _snoozedUntil;
        return rest as T;
    });
}

/**
 * The list with every tick whose time is up cleared, with its notes.
 *
 * The tick goes when the tree says it no longer shows on its own page, and
 * the notes that went with it go too: the Done time, the time it marked, the old date kept for
 * Undo, and whether it was done on Daily. An item whose tick still shows,
 * or that has none, is handed back exactly as it was. A flexible Weekly
 * keeps its last Done as the moment its week counts from (#157-new).
 */
export function clearSpentTicks<T extends ReminderItem>(items: T[], now: number): T[] {
    return items.map((item) => {
        const hasTick = item.completed === true || item.doneAt !== undefined || item.doneFor !== undefined
            || item.priorYear !== undefined || item.doneOnDaily !== undefined;
        if (!hasTick || tickShowsNow(item, now)) return item;
        const {
            completed: _completed,
            doneAt: _doneAt,
            doneFor: _doneFor,
            priorYear: _priorYear,
            priorMonth: _priorMonth,
            priorDay: _priorDay,
            doneOnDaily: _doneOnDaily,
            ...rest
        } = item;
        void _completed;
        void _doneAt;
        void _doneFor;
        void _priorYear;
        void _priorMonth;
        void _priorDay;
        void _doneOnDaily;
        // Flexible's spot in the daily roll: a flexible Weekly keeps the Done
        // it counts from when its tick is cleared.
        const countsFrom = flexibleCountsFrom(item);
        if (countsFrom !== undefined) return { ...rest, flexibleFrom: countsFrom } as T;
        return rest as T;
    });
}

/**
 * The list with every saved missed day whose warning no longer shows taken
 * off (piece 5a). The tree decides, from the answer to "If it is missed": a
 * line held until deleted stays; one held until the next goes once the new
 * one is marked Done or snoozed; a dropped one goes when the next comes due,
 * or at once on Daily. An item with nothing to take off is handed back
 * exactly as it was.
 */
export function clearSpentMisses<T extends ReminderItem>(items: T[], now: number): T[] {
    return items.map((item) => {
        const days = item.missedDays;
        if (days === undefined) return item;
        const showing = missedDaysShowing(item, now);
        if (Array.isArray(days) && showing.length === days.length) return item;
        const { missedDays: _missedDays, ...rest } = item;
        void _missedDays;
        return (showing.length > 0 ? { ...rest, missedDays: showing } : rest) as T;
    });
}

/**
 * The list with every snooze that gave way to the new one taken off, once the
 * new one has come due (piece 5c). The morning roll has already written the
 * old time as missed. The notes stay until the new one's time, so the old one
 * has no buttons from the start of the new one's day. The snooze's tap time
 * goes with it: it was the old one's, not the new one snoozed. An item with
 * nothing to take off is handed back exactly as it was.
 */
export function clearGivenWaySnoozes<T extends ReminderItem>(items: T[], now: number): T[] {
    return items.map((item) => {
        if (item.snoozedUntil === undefined) return item;
        const shaped = translateReminderItem(item);
        const fire = givenWayFireOf(shaped, now);
        if (fire === null) return item;
        const next = fireAfter(shaped, fire);
        if (next === null || next > now) return item;
        const rest = withoutWait(item) as T;
        const givesWay = snoozeGivesWayAt(shaped);
        if (rest.doneOrSnoozedAt === undefined || givesWay === null || rest.doneOrSnoozedAt >= givesWay) return rest;
        const { doneOrSnoozedAt: _doneOrSnoozedAt, ...plain } = rest;
        void _doneOrSnoozedAt;
        return plain as T;
    });
}
