// Helpers the tests share. Nothing in the app imports from this folder.

import { baseMoment, leadMomentsOf } from '../leadmoments.ts';
import type { ClockTimes } from '../leadmoments.ts';
import type { PushBackWordCode, ShapedItem } from '../inputshape.ts';
import type { KeyValueStorage } from '../../modules/phone-storage.ts';
import type { SavedListRead } from '../../modules/saved-list-store.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import * as dated from '../../modules/advance-dated-item.ts';
import * as shown from '../shown-on-date.ts';
import { controlWordOn, decide, fireIsLive as fireIsLiveShaped } from '../tree.ts';
import { translateReminderItem } from '../translators/translate.ts';
import type { CivilDay } from '../../constants/dates.ts';

/**
 * The Settings morning, midday and evening the tests hand in. They are not
 * Settings' fallbacks, so a clock lead time that used a default instead of
 * what was handed in would miss the assertion.
 */
export const CLOCK: ClockTimes = {
    morning: { hour: 7, minute: 15 },
    midday: { hour: 13, minute: 45 },
    evening: { hour: 19, minute: 30 },
};

/**
 * The moments an item wants speaking after `now`, for the calendar tests.
 *
 * Built from the app's own two steps, so the tests check the arithmetic the
 * app runs: the next due moment from `baseMoment`, then the lead times
 * counted back from it by `leadMomentsOf`. A moment at or before `now` has
 * already gone and is left out.
 */
export function momentsFor(item: ShapedItem, now: number, clockTimes: ClockTimes): number[] {
    const base = baseMoment(item, now);
    if (base === null) return [];
    return leadMomentsOf(item, base.moment, clockTimes).map((one) => one.at).filter((at) => at > now);
}

/**
 * True when this item belongs on Daily on `when`, as the tree's belongsOnDaily
 * answers it for that day, seen at that moment.
 *
 * Daily items belong every day, and keep their place after Done. Every other
 * reminder belongs on the day its own schedule chose, including a holiday move
 * and a day after the set day, until it is marked done. A Weekly marked done
 * ahead of its day stays off that day. A wait onto another day shows on that
 * day for this time only, and the day it left stays quiet. Bucket List never
 * belongs; it has no day.
 */
export function shownOnDate(item: ReminderItem, when: Date): boolean {
    return decide(controlWordOn(translateReminderItem(item), when, when.getTime())).belongsOnDaily;
}

/** How many days ahead a kind's due date may be before it takes a slot, from the kinds' table. */
export function waitsUntilNearDaysOf(kind: ReminderItem['kind']): number | undefined {
    return translateReminderItem({ id: 'near', label: 'near', kind }).waitsUntilNearDays;
}

/** A reminder's fields, whatever order they were saved in. */
export function fieldsOf(item: ReminderItem): [string, unknown][] {
    return Object.entries(item).sort(([a], [b]) => a.localeCompare(b));
}

/** A stand-in for the phone's storage, and what it holds. */
export function memoryStorage(
    initial: Record<string, string | null> = {},
): { storage: KeyValueStorage; store: Record<string, string | null> } {
    const store: Record<string, string | null> = { ...initial };
    return {
        store,
        storage: {
            async getItem(key) {
                return key in store ? store[key] : null;
            },
            async setItem(key, value) {
                store[key] = value;
            },
            async removeItem(key) {
                delete store[key];
            },
        },
    };
}

/** The items a read gave, for a test that expects it to have worked. */
export function itemsRead<T>(saved: SavedListRead<T>): T[] {
    if (saved.failed) throw new Error('The list could not be read.');
    return saved.items;
}

// A tap translates its reminder once and hands that on. These ask one step of
// a tap on its own, with the reminder translated for it.

export function advanceDatedItem(item: ReminderItem, fire: number): ReminderItem {
    return dated.advanceDatedItem(item, translateReminderItem(item), fire);
}

export function withWait(
    item: ReminderItem,
    destination: number,
    wordCode: PushBackWordCode,
    now: number,
    tap: shown.TapPlace,
): ReminderItem {
    return shown.withWait(item, translateReminderItem(item), destination, wordCode, now, tap);
}

export function tapTakenOn(
    item: ReminderItem,
    effect: shown.TapEffect,
    due: number | null,
    now: number,
    tap: shown.TapPlace,
): shown.TapTaken | null {
    return shown.tapTakenOn(translateReminderItem(item), effect, due, now, tap);
}

export function rowDateOf(item: ReminderItem, now: number): CivilDay | null {
    return shown.rowDateOf(translateReminderItem(item), now);
}

export function fireIsLive(item: ReminderItem, fire: number, now: number): boolean {
    return fireIsLiveShaped(translateReminderItem(item), fire, now);
}
