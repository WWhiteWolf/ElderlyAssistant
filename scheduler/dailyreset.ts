// The daily reset's day check, and the clean-up of what has run its time, as
// plain arithmetic.
//
// Nothing wipes the ticks (Patrick, #155-new). A tick shows for as long as the
// tree says, from the Done time saved with it. Once it no longer shows, it is
// cleared together with the notes that went with it, so nothing stale is left
// (Patrick, #156-new). A saved missed day and a snooze are taken off the same
// way, once the tree says they are spent. The new day itself clears nothing.
// The deciding is done here, where Node can check it; the reading and writing
// is done by the module.
//
// Nothing in this file touches storage, the phone, React Native or Expo.

import type { ReminderItem } from '../modules/reminder-types.ts';
import { keptWhenTickCleared } from '../modules/options/all-options.ts';
import { missedDaysShowing, tickShowsNow, withoutWait } from './shown-on-date.ts';
import { snoozeStandingOf } from './tree.ts';
import { optionsOfferedFor, translateReminderItem } from './translators/translate.ts';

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
 * The list with every tick whose time is up cleared, with its notes.
 *
 * The tick goes when the tree says it no longer shows on its own page, and
 * the notes that went with it go too: the Done time, the time it marked, the old date kept for
 * Undo, and whether it was done on Daily. An item whose tick still shows,
 * or that has none, is handed back exactly as it was. Each option acting on
 * it keeps what it says it keeps, as Flexible keeps the Done its week counts
 * from (#157-new).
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
        // The cleared reminder carries every field the item had but the tick's,
        // and an option adds only its own, so it is still the item's kind.
        return keptWhenTickCleared(item, rest, optionsOfferedFor(item)) as T;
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
 * The list with every snooze the tree says is over taken off, on every kind
 * alike: its next one has come due, or a new day or time was saved after it
 * was made. Until then the tree reads it, so a snooze that gave way to the new
 * one's day leaves the old one with no buttons until the new one's time
 * (piece 5c); the morning roll has already written the old time as missed. A
 * snooze that gave way takes its tap time with it: the tap was the old one's,
 * not the new one snoozed. An item with nothing to take off is handed back
 * exactly as it was.
 */
export function clearSpentSnoozes<T extends ReminderItem>(items: T[], now: number): T[] {
    return items.map((item) => {
        if (item.snoozedUntil === undefined) return item;
        const snooze = snoozeStandingOf(translateReminderItem(item), now);
        if (snooze === null || !snooze.over) return item;
        const rest = withoutWait(item) as T;
        const tappedOnTheOldOne = snooze.gaveWay && snooze.givesWayAt !== null
            && rest.doneOrSnoozedAt !== undefined && rest.doneOrSnoozedAt < snooze.givesWayAt;
        if (!tappedOnTheOldOne) return rest;
        const { doneOrSnoozedAt: _doneOrSnoozedAt, ...plain } = rest;
        void _doneOrSnoozedAt;
        return plain as T;
    });
}
