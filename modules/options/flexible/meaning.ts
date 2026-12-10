// Flexible: what it means (Options made plug-in, Step 2).
//
// Left alone, a Weekly stays on its weekday, like trash day. Flexible counts
// the next one from when this one is marked done, like laundry. Its entry in
// the engine is `isFlexibleWeekly` in `scheduler/tree.ts`. The Done it counts
// from is worked out by `flexibleCountsFrom` in the translator, and kept
// through the daily roll in `scheduler/dailyreset.ts`.
//
// It answers one yes-or-no question, so it is saved as a switch, on or left
// off (Patrick, 190-new). Before that it was saved as a word, fixed or
// flexible. An older save or backup may still hold the word, so it is read
// here, and the next Save or Restore puts the switch in its place.

import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

/** The fields Flexible owns on a saved reminder. `ReminderItem` takes them from here. */
export type FlexibleSavedFields = {
    /** On for Flexible; left off for Fixed, which is what a Weekly is when nothing is chosen. */
    flexible?: boolean;
    /**
     * A flexible Weekly's last Done, kept when the tick and its Done time
     * are cleared, so the week goes on counting from it (#157-new).
     */
    flexibleFrom?: number;
    /**
     * The old word for the same choice, from before Flexible was a switch
     * (#157-new to 190-new). Nothing writes it now. It is read only so an
     * older save or backup keeps its answer, and Save and Restore take it off.
     */
    weeklyTiming?: 'fixed' | 'flexible';
};

/** What the Edit page holds: whether Flexible is on. */
export type FlexibleValue = boolean;

/** True when Flexible is on: the switch, or the old word on an older save. */
export function isFlexible(item: ReminderItem): boolean {
    return item.flexible === true || item.weeklyTiming === 'flexible';
}

const WORDS: OptionWords = {
    icon: '🔄',
    name: 'Flexible',
    body: 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.',
    more: [
        'A weekly reminder normally stays on its weekday. Trash day is Tuesday whether or not last week\'s was done on time.',
        'A Flexible one comes a week after it was last marked done. If the laundry set for Monday is done on Thursday, the next one comes the following Thursday.',
    ].join('\n\n'),
    guide: 'Weekly.',
};

export const flexibleOption: OptionMeaning<'flexible', FlexibleValue> = {
    id: 'flexible',
    words: WORDS,
    savedFields: ['flexible', 'flexibleFrom', 'weeklyTiming'],

    empty() {
        return false;
    },

    read(item) {
        return isFlexible(item);
    },

    // The switch takes the old word's place. The kept Done is the reminder's
    // own record, not the form's, so a Save leaves it; a change of schedule
    // clears it in Save itself.
    write(item, value) {
        const out = { ...item };
        delete out.weeklyTiming;
        if (value) out.flexible = true;
        else delete out.flexible;
        return out;
    },

    // The old word becomes the switch, and anything but on is left off. A
    // kept Done means something only on a flexible reminder.
    keepValid(item) {
        const out = { ...item };
        const on = isFlexible(out);
        delete out.weeklyTiming;
        if (on) out.flexible = true;
        else delete out.flexible;
        if (!on || typeof out.flexibleFrom !== 'number') delete out.flexibleFrom;
        return out;
    },

    // Fixed is what a reminder is when nothing is chosen, so it shows nothing.
    summary(value) {
        return value ? WORDS.name : undefined;
    },

    // Fixed or flexible is part of the schedule. An older save's word read
    // the same way, so the switch taking its place is no change.
    changesSchedule(before, after) {
        return isFlexible(before) !== isFlexible(after);
    },

    toEngine(saved, shaped): ShapedItem {
        return { ...shaped, countsFromDoneBit: isFlexible(saved) };
    },
};
