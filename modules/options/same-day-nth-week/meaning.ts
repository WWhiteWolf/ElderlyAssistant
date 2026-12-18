// Same Day Nth Week: what it means (Options made plug-in, Step 3).
//
// The same weekday of one particular week of each month, such as the second
// Thursday, whatever the date. It cannot be on with Day of First Full Week;
// the rule between them is said once, in `all-options.ts`. Its entry in the
// engine is `setsInCycle` in `scheduler/leadmoments.ts`.

import { DAY_NAMES, isWeekday } from '../../../constants/dates.ts';
import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

/** The fields Same Day Nth Week owns on a saved reminder. `ReminderItem` takes them from here. */
export type SameDayNthWeekSavedFields = {
    /** Which week: 1 to 4, or -1 for the last. */
    weekdayOrdinal?: number;
    /** Which weekday: Sunday is 0 through Saturday is 6. */
    ordinalWeekday?: number;
};

/** What the Edit page holds: the week and the weekday, each until picked. */
export type SameDayNthWeekValue = {
    weekdayOrdinal?: number;
    ordinalWeekday?: number;
};

/** The weeks to pick from, in the page's order. */
export const WEEK_CHOICES: { value: number; label: string }[] = [
    { value: 1, label: '1st' },
    { value: 2, label: '2nd' },
    { value: 3, label: '3rd' },
    { value: 4, label: '4th' },
    { value: -1, label: 'Last' },
];

/**
 * Complete once both the week and the weekday are picked, each one the page
 * offers. One rule for the sheet, Save, Restore, the quick list and the
 * engine: a saved number the page cannot pick is of the wrong shape, and the
 * pair is dropped rather than guessed at.
 */
function isComplete(value: SameDayNthWeekValue): value is Required<SameDayNthWeekValue> {
    return WEEK_CHOICES.some((one) => one.value === value.weekdayOrdinal) && isWeekday(value.ordinalWeekday);
}

function weekWord(ordinal: number): string {
    return WEEK_CHOICES.find((one) => one.value === ordinal)?.label ?? String(ordinal);
}

/** The day it picks, in words: "2nd Thu"; nothing for a half pair. */
function dayText(value: SameDayNthWeekValue): string | undefined {
    return isComplete(value) ? `${weekWord(value.weekdayOrdinal)} ${DAY_NAMES[value.ordinalWeekday]}` : undefined;
}

function read(item: ReminderItem): SameDayNthWeekValue {
    return { weekdayOrdinal: item.weekdayOrdinal, ordinalWeekday: item.ordinalWeekday };
}

const WORDS: OptionWords = {
    icon: '📆',
    name: 'Same Day Nth Week',
    body: 'The same day of one particular week of each month. You pick the weekday and which week: 1st, 2nd, 3rd, 4th, or Last.',
    more: () => 'For a reminder that comes on, say, the second Thursday of every month, whatever the date. Pick the week and the weekday.',
    guide: 'Monthly.',
};

export const sameDayNthWeekOption: OptionMeaning<'secondThursday', SameDayNthWeekValue> = {
    id: 'secondThursday',
    words: WORDS,
    savedFields: ['weekdayOrdinal', 'ordinalWeekday'],
    completion: {
        isComplete,
        shutsOut: ['wednesdayAfter'],
        picksTheDay: { dayText },
    },
    read,

    empty() {
        return {};
    },

    // Only a complete pair is written; a half-picked one is left off.
    write(item, value) {
        const out = { ...item };
        if (isComplete(value)) {
            out.weekdayOrdinal = value.weekdayOrdinal;
            out.ordinalWeekday = value.ordinalWeekday;
        } else {
            delete out.weekdayOrdinal;
            delete out.ordinalWeekday;
        }
        return out;
    },

    // A half pair, or a number the page cannot pick, drops both.
    keepValid(item) {
        if (isComplete(read(item))) return item;
        const out = { ...item };
        delete out.weekdayOrdinal;
        delete out.ordinalWeekday;
        return out;
    },

    summary(value) {
        const day = dayText(value);
        return day === undefined ? undefined : `${WORDS.name}: ${day}`;
    },

    // Handed kept values, so a half pair has already gone to nothing.
    changesSchedule(before, after) {
        return before.weekdayOrdinal !== after.weekdayOrdinal
            || before.ordinalWeekday !== after.ordinalWeekday;
    },

    // The weekday entry rides the month repeat the kind already has.
    toEngine(saved, shaped): ShapedItem {
        const value = read(saved);
        if (!isComplete(value)) return shaped;
        return {
            ...shaped,
            repeatWeekdayList: [{
                weekdayNumber: value.ordinalWeekday,
                weekdayOrdinalCount: value.weekdayOrdinal,
            }],
        };
    },
};
