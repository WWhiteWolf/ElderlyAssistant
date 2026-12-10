// Flexible: what it means (Options made plug-in, Step 2).
//
// Left alone, a Weekly stays on its weekday, like trash day. Flexible counts
// the next one from when this one is marked done, like laundry. Its entry in
// the engine is `isFlexibleWeekly` in `scheduler/tree.ts`. The Done it counts
// from is worked out by `flexibleCountsFrom` in the translator, and kept
// through the daily roll in `scheduler/dailyreset.ts`.

import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem, WeeklyTimingCode } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

/** The fields Flexible owns on a saved reminder. `ReminderItem` takes them from here. */
export type FlexibleSavedFields = {
    /**
     * Fixed stays on its weekday; flexible counts a week from Done
     * (#157-new). Left off until it is answered, and then it reads as fixed.
     */
    weeklyTiming?: WeeklyTimingCode;
    /**
     * A flexible Weekly's last Done, kept when the tick and its Done time
     * are cleared, so the week goes on counting from it (#157-new).
     */
    flexibleFrom?: number;
};

/** What the Edit page holds: the answer, or nothing while it is unanswered. */
export type FlexibleValue = WeeklyTimingCode | undefined;

/** A reminder's timing as it reads: an unanswered one is fixed. */
export function weeklyTimingOf(item: ReminderItem): WeeklyTimingCode {
    return item.weeklyTiming === 'flexible' ? 'flexible' : 'fixed';
}

function isTiming(value: unknown): value is WeeklyTimingCode {
    return value === 'fixed' || value === 'flexible';
}

const WORDS: OptionWords = {
    icon: '🔄',
    name: 'Flexible',
    body: 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.',
    more: [
        'A weekly reminder normally stays on its weekday. Trash day is Tuesday whether or not last week\'s was done on time.',
        'A Flexible one comes a week after it was last marked done. If the laundry set for Monday is done on Thursday, the next one comes the following Thursday.',
    ].join('\n\n'),
};

export const flexibleOption: OptionMeaning<'flexible', FlexibleValue> = {
    id: 'flexible',
    words: WORDS,
    savedFields: ['weeklyTiming', 'flexibleFrom'],

    empty() {
        return undefined;
    },

    read(item) {
        return isTiming(item.weeklyTiming) ? item.weeklyTiming : undefined;
    },

    // The kept Done is the reminder's own record, not the form's, so a Save
    // leaves it; a change of schedule clears it in Save itself.
    write(item, value) {
        const out = { ...item };
        if (value !== undefined) out.weeklyTiming = value;
        else delete out.weeklyTiming;
        return out;
    },

    // A kept Done means something only on a flexible reminder.
    keepValid(item) {
        const out = { ...item };
        if (!isTiming(out.weeklyTiming)) delete out.weeklyTiming;
        if (out.weeklyTiming !== 'flexible' || typeof out.flexibleFrom !== 'number') {
            delete out.flexibleFrom;
        }
        return out;
    },

    // Fixed is what a reminder is when nothing is chosen, so it shows nothing.
    summary(value) {
        return value === 'flexible' ? WORDS.name : undefined;
    },

    // Fixed or flexible is part of the schedule. An older Weekly answered
    // fixed is no change, because it already read as fixed (#157-new).
    changesSchedule(before, after) {
        return weeklyTimingOf(before) !== weeklyTimingOf(after);
    },

    toEngine(saved, shaped): ShapedItem {
        return { ...shaped, weeklyTimingCode: weeklyTimingOf(saved) };
    },
};
