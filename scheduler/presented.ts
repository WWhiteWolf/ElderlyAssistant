// Which banners already delivered by the phone should be taken down.
//
// A banner from before today is stale. A banner for an item that is now Done
// has also finished its work, even when another copy of that banner was already
// delivered before Done reached the saved list.
//
// This file only selects identifiers. The scheduler remains the one place that
// touches the phone.

import { doneOnDate } from './shown-on-date.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';

/** The part of a delivered banner needed to decide whether it stays. */
export interface PresentedReminder {
    identifier: string;
    deliveredAt: number;
    itemId?: string;
}

/**
 * Item identities that Done covers today. The tree answers it, from each
 * item's saved Done time, so a tick still showing from an earlier time does
 * not take down today's banner (#156-new).
 */
export function doneItemIdsOf(items: ReminderItem[], now: number): string[] {
    const today = new Date(now);
    return items.filter((item) => doneOnDate(item, today)).map((item) => item.id);
}

/** Delivered banners that are stale or belong to an item now marked Done. */
export function presentedIdentifiersToDismiss(
    presented: PresentedReminder[],
    startOfToday: number,
    doneItemIds: string[],
): string[] {
    const done = new Set(doneItemIds);
    const identifiers = new Set<string>();
    for (const banner of presented) {
        const belongsToDoneItem =
            banner.itemId !== undefined && done.has(banner.itemId);
        if (banner.deliveredAt < startOfToday || belongsToDoneItem) {
            identifiers.add(banner.identifier);
        }
    }
    return [...identifiers];
}
