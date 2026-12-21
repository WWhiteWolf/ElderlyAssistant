// The shape of one reminder the app wants to exist, and the key that names it.
//
// Nothing in this file touches storage, the phone, React Native or Expo. It is
// plain data and plain arithmetic, so Node can run it on a Mac with no build
// and no simulator. Everything the scheduler works with is built from these
// two pieces.

import type { ReminderSourceCode } from './inputshape.ts';

/**
 * When a reminder fires: once, at one moment, and then it is spent. The
 * engine asks the phone only for single moments, never for a repeat.
 *
 * The moment is held as the ordinary count of milliseconds so that a reader
 * never has to build a date object the tests would then have to guess at.
 * Every alert carries this record inside it as `fires`, so its shape is the
 * shape already saved on the phone, word `date` included.
 */
export type WantedTrigger = { kind: 'date'; at: number };

/**
 * Read a `fires` record back from an alert the phone holds. Anything that is
 * not a single moment comes back as null, so the alert counts as one the app
 * cannot read and is made afresh.
 */
export function readTrigger(value: unknown): WantedTrigger | null {
    if (value == null || typeof value !== 'object') return null;
    const fires = value as { kind?: unknown; at?: unknown };
    if (fires.kind !== 'date' || typeof fires.at !== 'number') return null;
    return { kind: 'date', at: fires.at };
}

/**
 * Read `dueAt`, the time an alert is for, back from an alert the phone holds
 * or has shown. Anything that is not a moment comes back as null: such an
 * alert is made afresh, and its buttons change nothing.
 */
export function readDueAt(value: unknown): number | null {
    return typeof value === 'number' ? value : null;
}

/** One reminder that the saved lists call for. */
export interface WantedReminder {
    // Names this one reminder and nothing else. See makeKey below.
    key: string;
    // The source word: the saved kind, or its pushed-back word. The scheduler
    // owns an alert by it, and Scheduled Reminders names its page by it. A
    // tapped banner finds its page by the item, not by this.
    source: ReminderSourceCode;
    // Which item on that screen.
    itemId: string;
    // The item's saved name: Scheduled Reminders and the app's log read it from the alert.
    label: string;
    // The banner's heading and its sentence.
    title: string;
    body: string;
    // Which set of buttons the banner carries when it is pressed and held.
    // A few reminders deliberately have no buttons at all, and leave it out.
    categoryIdentifier?: string;
    trigger: WantedTrigger;
    // The time the alert is for: the one its Done, Skip and push-backs act
    // on. It is not always when the alert speaks, since a snooze moves that. An
    // early reminder's is the time it is ahead of, which its OK is saved with.
    // Nothing when the reminder has no such time.
    dueAt: number | null;
    /**
     * The due day did not exist in that month, so the last day that does
     * exist was used instead.
     *
     * Left off means it was not shifted. A one-off and an unshifted series
     * leave it off. A later sheet can show an extra tap from this bit; this
     * step only makes the bit available.
     */
    shiftedForMissingDayBit?: boolean;
    /**
     * The alert is an early reminder, one of the person's chips, rather than
     * the alert at the moment itself. Left off on the moment itself. An OK
     * tapped on it is written down, so the "Coming up" line clears.
     */
    earlyReminderBit?: boolean;
}

/**
 * Build the key that names one reminder.
 *
 * Three parts: the screen it came from, the item on that screen, and which of
 * that item's reminders this is. An order can want four reminders, so the
 * third part is what tells them apart — "daybefore" from "morningof". An item
 * with only one reminder uses "base".
 *
 * Because the key is built from what the reminder is rather than from when it
 * was made, the same item can never quietly end up with two of the same
 * reminder. That is what stops the piling up.
 */
export function makeKey(source: string, itemId: string, part: string): string {
    return `${source}:${itemId}:${part}`;
}
