// What a Done leaves on a reminder, listed once.
//
// Done writes these, and Un-check and the clean-up take them off. Each reads
// the list here, so a field added to a Done is added in this one place.

import type { ReminderItem } from './reminder-types.ts';

/**
 * The tick, when Done was tapped, the time it marked, whether the reminder was
 * on Daily then, the saved date as it was before Done moved it, and the snooze
 * Done took off.
 */
const TICK_FIELDS = [
    'completed',
    'doneAt',
    'doneFor',
    'doneOnDaily',
    'priorYear',
    'priorMonth',
    'priorDay',
    'priorSnooze',
] as const;

/** The fields a Done leaves on a reminder. */
export type DoneTick = Pick<ReminderItem, (typeof TICK_FIELDS)[number]>;

/** True when there is any of a Done's fields to take off. A tick saved as off is none. */
export function hasTickFields(item: ReminderItem): boolean {
    return TICK_FIELDS.some((field) => item[field] !== undefined && item[field] !== false);
}

/** The reminder with its Done tick, and everything saved with it, taken off. */
export function withoutTick<T extends DoneTick>(item: T): Omit<T, keyof DoneTick> {
    const out = { ...item };
    for (const field of TICK_FIELDS) delete out[field];
    return out;
}
