// Day of First Full Week: what it means (Options made plug-in, Step 3).
//
// A set weekday a number of days into each month, such as the Wednesday
// after the 6th. It cannot be on with Same Day Nth Week; the rule between
// them is said once, in `all-options.ts`. Its entry in the engine is
// `setsInCycle` in `scheduler/leadmoments.ts`.

import { DAY_NAMES, isWeekday } from '../../../constants/dates.ts';
import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import { clearFields, type OptionMeaning, type OptionWords } from '../option-shape.ts';

/** The fields Day of First Full Week owns on a saved reminder. `ReminderItem` takes them from here. */
export type DayOfFirstFullWeekSavedFields = {
    /** The weekday: Sunday is 0 through Saturday is 6. */
    afterWeekday?: number;
    /** The day of the month it comes after. Left off, the 6th. */
    afterDayCount?: number;
};

/** What the Edit page holds: the weekday until picked, and the day it comes after. */
export type DayOfFirstFullWeekValue = {
    afterWeekday?: number;
    afterDayCount: number;
};

/** The day it comes after when none is set. */
const FIRST_AFTER_DAY = 6;

/** The days the page's buttons reach, from the 1st to the 28th, which every month has. */
export const AFTER_DAY_LIMITS = { lowest: 1, highest: 28 } as const;

/** A day the page's buttons can reach: a whole number within the limits. */
function isAfterDay(value: unknown): value is number {
    return Number.isInteger(value)
        && (value as number) >= AFTER_DAY_LIMITS.lowest
        && (value as number) <= AFTER_DAY_LIMITS.highest;
}

/**
 * Complete once a weekday the page offers is picked. One rule for the sheet,
 * Save, Restore, the quick list and the engine: a saved weekday the page
 * cannot pick is of the wrong shape, and the option is dropped rather than
 * guessed at.
 */
function isComplete(value: DayOfFirstFullWeekValue): value is Required<DayOfFirstFullWeekValue> {
    return isWeekday(value.afterWeekday);
}

/** The day it picks, in words: "Wed after 6"; nothing without a weekday. */
function dayText(value: DayOfFirstFullWeekValue): string | undefined {
    return isComplete(value) ? `${DAY_NAMES[value.afterWeekday]} after ${value.afterDayCount}` : undefined;
}

// A day after left off is the 6th, so a saved one the buttons cannot reach
// is dropped and reads as the 6th.
function read(item: ReminderItem): DayOfFirstFullWeekValue {
    return {
        afterWeekday: item.afterWeekday,
        afterDayCount: isAfterDay(item.afterDayCount) ? item.afterDayCount : FIRST_AFTER_DAY,
    };
}

const WORDS: OptionWords = {
    icon: '📅',
    name: 'Day of First Full Week',
    body: 'A particular day in the first full week of each month. You pick the weekday and the day.',
    more: () => 'For a reminder that comes on a set weekday a number of days into the month, such as the Wednesday after the 6th. Pick the weekday and the day.',
    guide: 'Monthly.',
};

/** The option's fields, written once: its declared fields and its clearings read this. */
const SAVED_FIELDS = ['afterWeekday', 'afterDayCount'] as const satisfies readonly (keyof DayOfFirstFullWeekSavedFields)[];

export const dayOfFirstFullWeekOption: OptionMeaning<'dayOfFirstFullWeek', DayOfFirstFullWeekValue> = {
    id: 'dayOfFirstFullWeek',
    words: WORDS,
    savedFields: SAVED_FIELDS,
    completion: {
        isComplete,
        shutsOut: ['sameDayNthWeek'],
        picksTheDay: { dayText },
    },
    read,

    empty() {
        return { afterDayCount: FIRST_AFTER_DAY };
    },

    // The day it comes after is written only with a weekday.
    write(item, value) {
        if (!isComplete(value)) return clearFields(item, SAVED_FIELDS);
        return { ...item, afterWeekday: value.afterWeekday, afterDayCount: value.afterDayCount };
    },

    // Without a real weekday, both go. With one, a day after the buttons
    // cannot reach goes, and the 6th applies.
    keepValid(item) {
        if (!isComplete(read(item))) return clearFields(item, SAVED_FIELDS);
        if (item.afterDayCount !== undefined && !isAfterDay(item.afterDayCount)) {
            return clearFields(item, ['afterDayCount']);
        }
        return item;
    },

    summary(value) {
        const day = dayText(value);
        return day === undefined ? undefined : `${WORDS.name}: ${day}`;
    },

    // Handed kept values, so one without a weekday has already gone to
    // nothing, and a day after left off reads as the 6th.
    changesSchedule(before, after) {
        return before.afterWeekday !== after.afterWeekday
            || before.afterDayCount !== after.afterDayCount;
    },

    // The weekday entry rides the month repeat the kind already has.
    toEngine(saved, shaped): ShapedItem {
        const value = read(saved);
        if (!isComplete(value)) return shaped;
        return {
            ...shaped,
            repeatWeekdayList: [{ weekdayNumber: value.afterWeekday }],
            repeatAfterDayCount: value.afterDayCount,
        };
    },
};
