// Helpers the tests share. Nothing in the app imports from this folder.

import { baseMoment, leadMomentsOf } from '../leadmoments.ts';
import type { ClockTimes } from '../leadmoments.ts';
import type { ShapedItem } from '../inputshape.ts';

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
    return leadMomentsOf(item, base.moment, clockTimes).filter((at) => at > now);
}
