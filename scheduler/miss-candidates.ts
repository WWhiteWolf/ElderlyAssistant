// Which saved items were due on the days that have just rolled over.
//
// Misses are worked out at the day-roll. The tree says, from each item's
// saved Done time, whether Done covered the day. Daily items are due every
// day, so the old loop could hand the whole Daily slice to
// `missesForRollover`. Weekly, Monthly, Quarterly, Yearly and Appointments are
// due only on the day they fall, so the same loop has to pick the ones that
// actually fell. Bucket List never falls; it has no day.
//
// The last reset day is a locale date string, the same form `isNewDay` already
// compares, and is not parsed. The unprocessed days are walked back from
// yesterday until that string matches, so a stretch away still sees a Monday
// weekly item when Friday is the first open.
//
// Nothing here touches storage or the phone.

import { sameCalendarDay } from './leadmoments.ts';
import { controlWordOn, decide, givenWayFireOf } from './tree.ts';
import type { MissableItem } from './health.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';
import { translateReminderItem } from './translators/translate.ts';

/**
 * The days whose occurrences have not yet been written as misses.
 *
 * Yesterday is always first. Walking stops when the cursor's locale date is
 * the last reset day, and that day is included: Monday's reset recorded
 * Sunday, so Monday's own items are still waiting.
 */
export function unprocessedDays(savedDate: string, today: Date, maxDays = 366): Date[] {
    const days: Date[] = [];
    const cursor = new Date(today);
    cursor.setHours(12, 0, 0, 0);
    for (let i = 0; i < maxDays; i++) {
        cursor.setDate(cursor.getDate() - 1);
        days.push(new Date(cursor));
        if (cursor.toLocaleDateString() === savedDate) break;
    }
    return days;
}

/**
 * The items called missed on one of those days, each with the days it was
 * missed, oldest first. The tree's calledMissed answers it, and nothing else
 * does: each day is seen from the morning after, and the saved Done time says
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
            .filter((day) => decide(controlWordOn(shaped, day, morningAfter(day))).calledMissed)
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
 */
export function missablesGivenWay(items: ReminderItem[], now: number): MissableItem[] {
    const missed: MissableItem[] = [];
    for (const item of items) {
        const shaped = translateReminderItem(item);
        const fire = givenWayFireOf(shaped, now);
        if (fire === null) continue;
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

/** The start of the day after this one. */
function morningAfter(day: Date): number {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
}
