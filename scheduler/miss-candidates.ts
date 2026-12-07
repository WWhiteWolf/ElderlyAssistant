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

import { controlWordOn, decide } from './tree.ts';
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

export function missableOf(item: ReminderItem): MissableItem {
    return {
        id: item.id,
        label: item.label,
        hour: typeof item.hour === 'number' ? item.hour : null,
        minute: typeof item.minute === 'number' ? item.minute : null,
        completed: !!item.completed,
    };
}

/**
 * The items that can be called missed on one of those days. The tree's
 * calledMissed answers it, each day seen from the morning after. A skip is
 * not a miss (Patrick, #147-new), and the notice says nothing about it. A
 * day it was due and not skipped still counts. `missesForRollover` still
 * reads the Daily tick, and every item after a gap.
 */
export function missablesDueOnDays(items: ReminderItem[], days: Date[]): MissableItem[] {
    return items
        .filter((item) => {
            // Translated once; each day is asked about the same translation.
            const shaped = translateReminderItem(item);
            return days.some((day) => decide(controlWordOn(shaped, day, morningAfter(day))).calledMissed);
        })
        .map(missableOf);
}

/** The start of the day after this one. */
function morningAfter(day: Date): number {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
}
