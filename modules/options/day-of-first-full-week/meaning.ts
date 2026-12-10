// Day of First Full Week: what it means (Options made plug-in, Step 3).
//
// A set weekday a number of days into each month, such as the Wednesday
// after the 6th. It cannot be on with Same Day Nth Week; the rule between
// them is said once, in `all-options.ts`. Its entry in the engine is
// `nextMonthlyByWeekday` in `scheduler/leadmoments.ts`.

import { DAY_NAMES } from '../../../constants/day-names.ts';
import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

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

/** A weekday the page can pick: a whole number, Sunday 0 through Saturday 6. */
function isWeekday(value: unknown): value is number {
    return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 6;
}

/** A day the page's buttons can reach: a whole number from 1 to 28. */
function isAfterDay(value: unknown): value is number {
    return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 28;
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
    more: 'For a reminder that comes on a set weekday a number of days into the month, such as the Wednesday after the 6th. Pick the weekday and the day. It cannot be used together with Same Day Nth Week.',
    guide: 'Monthly.',
};

export const dayOfFirstFullWeekOption: OptionMeaning<'wednesdayAfter', DayOfFirstFullWeekValue> = {
    id: 'wednesdayAfter',
    words: WORDS,
    savedFields: ['afterWeekday', 'afterDayCount'],
    completion: {
        isComplete,
        shutsOut: ['secondThursday'],
        picksTheDay: true,
    },
    read,

    empty() {
        return { afterDayCount: FIRST_AFTER_DAY };
    },

    // The day it comes after is written only with a weekday.
    write(item, value) {
        const out = { ...item };
        if (isComplete(value)) {
            out.afterWeekday = value.afterWeekday;
            out.afterDayCount = value.afterDayCount;
        } else {
            delete out.afterWeekday;
            delete out.afterDayCount;
        }
        return out;
    },

    // Without a real weekday, both go. With one, a day after the buttons
    // cannot reach goes, and the 6th applies.
    keepValid(item) {
        const out = { ...item };
        if (!isComplete(read(item))) {
            delete out.afterWeekday;
            delete out.afterDayCount;
        } else if (out.afterDayCount !== undefined && !isAfterDay(out.afterDayCount)) {
            delete out.afterDayCount;
        }
        return out;
    },

    summary(value) {
        return isComplete(value)
            ? `${WORDS.name}: ${DAY_NAMES[value.afterWeekday]} after ${value.afterDayCount}`
            : undefined;
    },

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
