// Which saved items were due on the days that have just rolled over.
//
// Misses are worked out at the day-roll, and again for one reminder when it
// is un-checked after its day, of the days that went by while it was marked
// done (`uncheckTapped` in `modules/taps.ts`). The tree says, from each item's
// saved Done time, whether Done covered the day. Daily items are due every
// day; Weekly, Monthly, Quarterly, Yearly, Birthdays and Appointments are due
// only on the day they fall, and every kind is asked the same question of
// each day. Bucket List never falls; it has no day.
//
// The last reset day is saved in the one fixed form, 2026-12-10, and read
// back into a day. The unprocessed days run from yesterday back to that day,
// so a stretch away still sees a Monday weekly item when Friday is the first
// open.
//
// Nothing here touches storage or the phone.

import { controlWordOn, decide, snoozeStandingOf } from './tree.ts';
import type { MissableItem } from './health.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';
import { daysLater, noonOfDay, noonOfDayKey, sameCalendarDay, startOfDayAhead } from '../constants/dates.ts';
import { translateReminderItem } from './translators/translate.ts';

/**
 * The days whose occurrences have not yet been written as misses, each at its
 * noon, newest first.
 *
 * They run from yesterday back to the last reset day, and that day is
 * included: Monday's reset was made on Monday and covered Sunday, so Monday's
 * own items are still waiting. A last reset day of today or later gives none,
 * as after flying across the date line or a clock put right, and so does one
 * that cannot be read. No more than a year of days is ever given.
 */
export function unprocessedDays(savedDay: string, today: Date, maxDays = 366): Date[] {
    const saved = noonOfDayKey(savedDay);
    return saved === null ? [] : daysGoneBySince(saved, today, maxDays);
}

/**
 * The days that have gone by since a day, that day included: from yesterday
 * back to the day of `since`, each at its noon, newest first. A day of today
 * or later gives none. The roll asks it of the last reset day, and Un-check
 * of the day of the time its Done marked: the days that went by while the
 * reminder was marked done.
 */
export function daysGoneBySince(since: number, today: Date, maxDays = 366): Date[] {
    const first = noonOfDay(since);
    const days: Date[] = [];
    const todayNoon = noonOfDay(today.getTime());
    for (let back = 1; back <= maxDays; back++) {
        const day = daysLater(todayNoon, -back);
        if (day < first) break;
        days.push(new Date(day));
    }
    return days;
}

/**
 * The items called missed on one of those days, each with the days it was
 * missed, oldest first. The tree's calledMissed answers it, and nothing else
 * does: each day is seen from the morning after, and the time Done marked says
 * whether Done covered it, after a stretch away as on an ordinary morning
 * (Patrick, #155-new; piece 5a). A skip is not a miss (Patrick, #147-new),
 * and the notice says nothing about it. No time means no miss.
 */
export function missablesDueOnDays(items: ReminderItem[], days: Date[]): MissableItem[] {
    const missed: MissableItem[] = [];
    for (const item of items) {
        // Translated once; each day is asked about the same translation.
        const shaped = translateReminderItem(item);
        const on = days
            .filter((day) => decide(controlWordOn(shaped, day, startOfDayAhead(day.getTime(), 1))).calledMissed)
            .map((day) => day.getTime())
            .sort((a, b) => a - b);
        if (on.length > 0) missed.push({ id: item.id, label: item.label, missedDays: on });
    }
    return missed;
}

/**
 * The items whose snooze has given way to the new one at `now`, each with the
 * day of the time the snooze moved (piece 5c). At the start of the next due
 * day a snooze still waiting never goes off, and the old one is missed
 * (Patrick, #155-new). The tree's calledMissed answers it, as for any day.
 *
 * It is written once, by the first roll on or after the day it gave way.
 * The snooze stays saved until its next one has come due, so a later roll
 * still finds it; one that gave way on or before the last reset day was
 * written by that day's roll. With no last reset day, or one that cannot be
 * read, nothing has been written yet.
 */
export function missablesGivenWay(items: ReminderItem[], savedDay: string | null, now: number): MissableItem[] {
    const lastRolled = savedDay === null ? null : noonOfDayKey(savedDay);
    const writtenBefore = lastRolled === null ? -Infinity : startOfDayAhead(lastRolled, 1);
    const missed: MissableItem[] = [];
    for (const item of items) {
        const shaped = translateReminderItem(item);
        const snooze = snoozeStandingOf(shaped, now);
        if (snooze === null || !snooze.gaveWay || snooze.movedFire === null) continue;
        if (snooze.givesWayAt! < writtenBefore) continue;
        const fire = snooze.movedFire;
        if (!decide(controlWordOn(shaped, new Date(fire), now)).calledMissed) continue;
        missed.push({ id: item.id, label: item.label, missedDays: [fire] });
    }
    return missed;
}

/** Two lists of misses as one: each item once, each day once, oldest first. */
export function joinMissables(first: MissableItem[], second: MissableItem[]): MissableItem[] {
    const joined = first.map((one) => ({ ...one, missedDays: one.missedDays.slice() }));
    for (const one of second) {
        const same = joined.find((candidate) => candidate.id === one.id);
        if (same === undefined) {
            joined.push({ ...one, missedDays: one.missedDays.slice() });
            continue;
        }
        for (const day of one.missedDays) {
            if (!same.missedDays.some((kept) => sameCalendarDay(kept, day))) same.missedDays.push(day);
        }
        same.missedDays.sort((a, b) => a - b);
    }
    return joined;
}
