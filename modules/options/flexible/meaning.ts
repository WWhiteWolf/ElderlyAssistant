// Flexible: what it means (Options made plug-in, Step 2).
//
// Left alone, a Weekly stays on its weekday, like trash day. Flexible counts
// the next one from when this one is marked done, like laundry. It is saved
// as a switch, on or left off (Patrick, 190-new).
//
// Flexible hands the engine the Done it counts from and that Done's weekday,
// in place of the one picked, and keeps that Done through the daily roll.
// The engine's entry for it is `isFlexibleWeekly` in `scheduler/tree.ts`. A
// Done from before the day or time was last set belongs to the old schedule
// and is never counted, by the engine's one rule, `belongsToThisSchedule`.

import type { ReminderItem } from '../../reminder-types.ts';
import { civilDayOf, weekdayOf } from '../../../constants/dates.ts';
import { belongsToThisSchedule, type ShapedItem } from '../../../scheduler/inputshape.ts';
import { clearFields, type OptionMeaning, type OptionWords } from '../option-shape.ts';

/** The fields Flexible owns on a saved reminder. `ReminderItem` takes them from here. */
export type FlexibleSavedFields = {
    /** On for Flexible; left off for Fixed, which is what a Weekly is when nothing is chosen. */
    flexible?: boolean;
    /**
     * A flexible Weekly's last Done, kept when the tick and its Done time
     * are cleared, so the week goes on counting from it (#157-new).
     */
    flexibleFrom?: number;
};

/** What the Edit page holds: whether Flexible is on. */
export type FlexibleValue = boolean;

/** True when Flexible is on. */
function isFlexible(item: ReminderItem): boolean {
    return item.flexible === true;
}

/**
 * The Done a flexible reminder counts its week from, or nothing: the later
 * of its Done time, while the tick shows, and the Done kept once the tick
 * was cleared, and only when it is from this schedule.
 */
function countsFromOf(item: ReminderItem): number | undefined {
    if (!isFlexible(item)) return undefined;
    const stamps = [item.doneAt, item.flexibleFrom].filter(
        (one): one is number => typeof one === 'number',
    );
    if (stamps.length === 0) return undefined;
    const latest = Math.max(...stamps);
    return belongsToThisSchedule(latest, item.timeSetAt) ? latest : undefined;
}

const MORE = [
    'A weekly reminder normally stays on its weekday. Trash day is Tuesday whether or not last week\'s was done on time.',
    'A Flexible one comes a week after it was last marked done. If the laundry set for Monday is done on Thursday, the next one comes the following Thursday.',
].join('\n\n');

const WORDS: OptionWords = {
    icon: '🔄',
    name: 'Flexible',
    body: 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.',
    more: () => MORE,
    guide: 'Weekly.',
};

/** The option's fields, written once: its declared fields and its clearings read this. */
const SAVED_FIELDS = ['flexible', 'flexibleFrom'] as const satisfies readonly (keyof FlexibleSavedFields)[];

export const flexibleOption: OptionMeaning<'flexible', FlexibleValue> = {
    id: 'flexible',
    words: WORDS,
    savedFields: SAVED_FIELDS,

    empty() {
        return false;
    },

    read(item) {
        return isFlexible(item);
    },

    // The kept Done is the reminder's own record, not the form's, so writing
    // the switch leaves it; keeping valid decides whether it stays.
    write(item, value) {
        if (!value) return clearFields(item, ['flexible']);
        return { ...item, flexible: true };
    },

    // Anything but on is left off. A kept Done stays only on a flexible
    // reminder, and only when it is from this schedule: a Save that starts
    // the schedule again sets the moment before the options are kept, so the
    // old Done goes there.
    keepValid(item) {
        if (!isFlexible(item)) return clearFields(item, SAVED_FIELDS);
        const out = { ...item, flexible: true as const };
        const kept = out.flexibleFrom;
        if (typeof kept !== 'number' || !belongsToThisSchedule(kept, out.timeSetAt)) {
            return clearFields(out, ['flexibleFrom']);
        }
        return out;
    },

    // Fixed is what a reminder is when nothing is chosen, so it shows nothing.
    summary(value) {
        return value ? WORDS.name : undefined;
    },

    // Fixed or flexible is part of the schedule.
    changesSchedule(before, after) {
        return before !== after;
    },

    // The bit, and once there is a Done to count from, that Done and its
    // weekday in place of the one picked, as the Monthly pair hand over
    // theirs. The weekday is written only where the translator wrote one,
    // which is when the Weekly has its day and time.
    toEngine(saved, shaped): ShapedItem {
        if (!isFlexible(saved)) return { ...shaped, countsFromDoneBit: false };
        const from = countsFromOf(saved);
        if (from === undefined) return { ...shaped, countsFromDoneBit: true };
        return {
            ...shaped,
            countsFromDoneBit: true,
            countsFromDoneStamp: from,
            ...(shaped.repeatWeekdayList !== undefined
                ? { repeatWeekdayList: [{ weekdayNumber: weekdayOf(civilDayOf(from)) }] }
                : {}),
        };
    },

    // The week goes on counting from the Done when its tick is cleared.
    keptWhenTickCleared(before, cleared) {
        const from = countsFromOf(before);
        return from === undefined ? cleared : { ...cleared, flexibleFrom: from };
    },
};
