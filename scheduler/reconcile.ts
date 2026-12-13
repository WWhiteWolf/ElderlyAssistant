// The reconcile.
//
// It is handed the reminders the saved lists call for, and a plain description
// of what the phone is holding right now. It works out what to cancel, what to
// create, and what to leave exactly as it is — and it leaves alone anything the
// scheduler does not own.
//
// Nothing here touches storage or the phone. It is arithmetic and comparison,
// so Node can check every case of it in a fraction of a second.

import type { WantedReminder, WantedTrigger } from './types.ts';

/** One reminder the phone is holding, described plainly. */
export interface QueueEntry {
    // The phone's own name for it, which is what a cancel needs.
    identifier: string;
    // Our name for it, when it is one of ours. Reminders left over from the
    // old way of scheduling have none.
    key?: string;
    // Which current reminder source it belongs to.
    source?: string;
    // When it fires. Null when it could not be read.
    trigger: WantedTrigger | null;
    // The time it is for. Null when it could not be read.
    dueAt?: number | null;

    // Everything below used to be only for the Scheduled Reminders screen.
    // The reconcile now compares name, heading, sentence and buttons as well
    // as key and time, so a renamed item replaces the stale banner.

    // The item's own name, and which item on its page.
    label?: string;
    itemId?: string;
    // The heading and the sentence the banner will actually show.
    title?: string;
    body?: string;
    // Which set of buttons it carries when pressed and held.
    categoryIdentifier?: string;
    // The two marks an alert carries: its day did not exist and the last
    // one was used, and it is an early reminder.
    shiftedForMissingDayBit?: boolean;
    earlyReminderBit?: boolean;
}

/** What the reconcile decided. */
export interface Plan {
    // Phone names to cancel. These are gone, not being replaced.
    cancel: string[];
    // Reminders to create. These are new, not replacements.
    create: WantedReminder[];
    // A held reminder whose contents or time changed. Create the new one
    // first; cancel the old identifier only after that succeeds.
    replace: { identifier: string; reminder: WantedReminder }[];
    // How many were already right and were left untouched.
    keep: number;
    // Wanted reminders that did not fit under the ceiling. The furthest away.
    trimmed: WantedReminder[];
    // How many of the phone's reminders belong to something else. They are
    // never touched, but they do take up room.
    others: number;
}

// Apple holds sixty-four reminders that have not yet fired. Past that it keeps
// the soonest and throws the rest away without saying so.
export const CEILING = 64;

// The places held back from the ceiling. Why three is in
// `docs/reminder-shape.md` under "How far ahead". A reminder the scheduler
// does not own takes a place as well, counted in `others`.
export const PLACES_HELD_BACK = 3;

/**
 * Work out what to change so the phone holds exactly the wanted reminders.
 *
 * Anything already right is left alone, which matters: it means a save that
 * changes one item touches one reminder instead of tearing the whole set down
 * and building it again.
 *
 * `ownedSources` says which sources the scheduler answers for. A reminder from
 * anywhere else is normally never cancelled and never counted as ours.
 * `doneItemIds` is stronger than an old source name: every request carrying
 * one of those item identities is brought into line, so a stale base, delay or
 * duplicate cannot survive Done merely because its source word is retired.
 */
export function reconcile(
    wanted: WantedReminder[],
    queue: QueueEntry[],
    ownedSources: readonly string[],
    unreadSources: readonly string[] = [],
    doneItemIds: string[] = [],
): Plan {
    const done = new Set(doneItemIds);
    const owned = queue.filter((entry) =>
        (entry.source != null && ownedSources.includes(entry.source))
        || (entry.itemId != null && done.has(entry.itemId))
    );
    const others = queue.length - owned.length;

    // Trim to what the phone can actually hold, furthest away first.
    const allowance = Math.max(0, CEILING - PLACES_HELD_BACK - others);
    const sorted = [...wanted].sort((a, b) => a.trigger.at - b.trigger.at);
    const fits = sorted.slice(0, allowance);
    const trimmed = sorted.slice(allowance);

    // What the phone is holding, by our own name for it. A name that somehow
    // turns up twice keeps the first and the rest are cancelled below.
    const held = new Map<string, QueueEntry>();
    const spare: QueueEntry[] = [];
    let preserved = 0;
    for (const entry of owned) {
        if (entry.source != null && unreadSources.includes(entry.source)) {
            // Unknown, not empty: leave this source's requests where they are.
            preserved++;
            continue;
        }
        if (!entry.key) {
            // One of ours by screen, but with no name — left over from the old
            // way of scheduling. It goes.
            spare.push(entry);
        } else if (held.has(entry.key)) {
            spare.push(entry);
        } else {
            held.set(entry.key, entry);
        }
    }

    const create: WantedReminder[] = [];
    const replace: { identifier: string; reminder: WantedReminder }[] = [];
    const kept = new Set<string>();
    const accounted = new Set<string>();
    for (const reminder of fits) {
        const already = held.get(reminder.key);
        if (already && sameHeld(already, reminder)) {
            kept.add(reminder.key);
            accounted.add(reminder.key);
        } else if (already) {
            replace.push({ identifier: already.identifier, reminder });
            accounted.add(reminder.key);
        } else {
            create.push(reminder);
        }
    }

    const cancel: string[] = spare.map((entry) => entry.identifier);
    for (const [key, entry] of held) {
        if (!accounted.has(key)) cancel.push(entry.identifier);
    }

    return {
        cancel,
        create,
        replace,
        keep: kept.size + preserved,
        trimmed,
        others,
    };
}

/** True when the held request is already the wanted reminder, contents included. */
function sameHeld(already: QueueEntry, reminder: WantedReminder): boolean {
    if (!already.trigger || already.trigger.at !== reminder.trigger.at) return false;
    if ((already.dueAt ?? null) !== reminder.dueAt) return false;
    if (already.source !== reminder.source) return false;
    if (already.itemId !== reminder.itemId) return false;
    if (already.label !== reminder.label) return false;
    if (already.title !== reminder.title) return false;
    if (already.body !== reminder.body) return false;
    if ((already.categoryIdentifier ?? undefined) !== (reminder.categoryIdentifier ?? undefined)) {
        return false;
    }
    if ((already.shiftedForMissingDayBit === true) !== (reminder.shiftedForMissingDayBit === true)) return false;
    if ((already.earlyReminderBit === true) !== (reminder.earlyReminderBit === true)) return false;
    return true;
}
