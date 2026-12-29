// The shape every option fills (Options made plug-in, Step 1).
//
// Each option lives in a folder of its own under `modules/options/`, holding
// two files: `meaning.ts`, what the option means, which the Mac tests can
// reach; and `page.tsx`, its page on the Options sheet. The meaning fills in
// the shape below, so every option answers the same questions. A folder may
// hold more beside those two, as Holidays' does; the guard test asks only
// that the two are there.
//
// One direction only: an option file never asks the kinds' table or the
// translator anything. They ask the options, and the options answer from
// what they are handed. Which options a kind offers is the table's to say,
// never the option's. Nor is an option told a reminder's kind: it is handed
// what the table says about the kind, `KindFacts`, so no option can name one.
//
// An option's name is its own. The list in `all-options.ts` gathers the
// names, and the kinds' table and the pages list take only names on it, so
// the TypeScript check refuses a misspelling there. "Shuts out" names other
// options, and the guard test checks that each one named is on the list.

import type { ReminderItem } from '../reminder-types.ts';
import type { HowLongCode, ShapedItem } from '../../scheduler/inputshape.ts';

/**
 * What the kinds' table says about a reminder's kind, as an option is handed
 * it. Whoever asks the option asks the table for these and hands them in.
 */
export type KindFacts = {
    /** True when the reminder comes once rather than repeating, as an Appointment does. */
    comesOnce: boolean;
    /** How long the kind's missed line lasts: the length of "The missed line stays a short while". */
    missedLineLasts: HowLongCode;
};

/**
 * A kind that offers an option, as the option is handed it: the name a person
 * sees, and the kind's facts. Whoever asks the kinds' table hands these in.
 */
export type OfferingKind = KindFacts & {
    name: string;
};

/** The words the sheet shows for an option, on its row and its page. */
export type OptionRowWords = {
    icon: string;
    name: string;
    /** The short line at the top of its page. */
    body: string;
    /** Its explanation, opened from its "More about" link. */
    more: string;
};

/** All of an option's words: its row's and page's, and its Guide line. */
export type OptionWords = Omit<OptionRowWords, 'more'> & {
    /**
     * Its own explanation, opened from its "More about" link, made from the
     * kinds that offer it, handed in. An option that names those kinds makes
     * the words from them, where they belong in its text, so the words cannot
     * disagree with the kinds' table. An option that shuts others out does
     * not name them here: the list adds the sentence from `shutsOut`.
     */
    more(offering: readonly OfferingKind[]): string;
    /**
     * Its line in the Options sheet's Guide, after its name: which kinds
     * offer it. The Guide is built from these lines, in the list's order.
     */
    guide: string;
};

/**
 * What one option means. `Id` is its name, as the kinds' table and the pages
 * list write it. `Value` is what the Edit page holds for it while the form
 * is open.
 *
 * The answers are written as methods rather than as function fields, so the
 * list can hold options whose values differ and still be gone through alike.
 */
export interface OptionMeaning<Id extends string, Value> {
    id: Id;
    /** Its words: the icon, the name, the short line, and the More about text. */
    words: OptionWords;
    /**
     * The fields it owns on a saved reminder. Clearing an option is taking
     * these off, with `clearFields` below, so the clearing is written once
     * for every option.
     */
    savedFields: readonly (keyof ReminderItem)[];
    /**
     * The app's own text: those of its saved fields whose text is the app's
     * own words, as a code word or a holiday's id is, and never typed by the
     * person. The file sent with the App's log keeps the text in these and
     * X-es out every other piece of text on a reminder. Left off, none.
     */
    appsOwnText?: readonly (keyof ReminderItem)[];
    /** Its value when nothing is chosen, as a new reminder starts. */
    empty(): Value;
    /** Read: its value, from a saved reminder. */
    read(item: ReminderItem): Value;
    /** Write: its value, back onto a reminder being saved. */
    write(item: ReminderItem, value: Value): ReminderItem;
    /** Keep valid: drop a saved value of the wrong shape rather than guess. */
    keepValid(item: ReminderItem): ReminderItem;
    /**
     * Summary line: the one line for Edit's quick list and Scheduled
     * Reminders' details, or nothing when it is not on. `kindFacts` is what
     * the kinds' table says about the reminder's kind.
     */
    summary(value: Value, kindFacts: KindFacts): string | undefined;
    /**
     * Offered when: any condition beyond the kind's list. Left off, the
     * option is offered wherever the kind lists it. `hasTime` says whether
     * the reminder comes due at a time; whoever asks works it out and hands
     * it in, so the option never asks the kinds' table.
     */
    offeredWhen?(parts: { hasTime: boolean }): boolean;
    /**
     * For an option that acts once it is complete: how it says so, and what
     * follows from it. They are one part so neither of the two that follow
     * can be given without the question they rest on. Left off, none of it.
     */
    completion?: {
        /**
         * Complete: true when its value is whole enough to act on, as a
         * second Thursday is once both the week and the weekday are picked.
         */
        isComplete(value: Value): boolean;
        /**
         * Shuts out: the options it cannot be on with. When one becomes
         * complete on the sheet, the ones it shuts out go back to nothing
         * chosen; a saved reminder with both complete keeps neither. The rule
         * is written once, in `all-options.ts`. An option it names must shut
         * it out in return. Left off, none.
         */
        shutsOut?: readonly string[];
        /**
         * Picks the day: when complete, it chooses the day the reminder
         * comes, so Edit's date picker asks only the time, and a new date
         * clears it. It says which day in words, as "2nd Thu", for the line
         * under the reminder's name and for its own summary. Left off, it
         * does not pick the day.
         */
        picksTheDay?: {
            /** The day it picks, in words; nothing while it is not complete. */
            dayText(value: Value): string | undefined;
        };
    };
    /**
     * Changes the schedule: true when a Save from the value `before` to the
     * value `after` starts the reminder's schedule again. It is handed its
     * own values, never the saved reminders: the list keeps both reminders
     * as the engine reads them and reads each through the option's own
     * `read`, so no option can compare saved fields as they lie. Left off, a
     * change to it never does.
     */
    changesSchedule?(before: Value, after: Value): boolean;
    /**
     * Stops Save: what keeps the reminder from being saved while its value is
     * as it is, and the words to show; nothing when Save may go ahead. `year`
     * is the year being saved for, worked out by whoever asks. Left off, it
     * never stops Save.
     */
    stopsSave?(value: Value, parts: { year: number }): SaveStop | undefined;
    /**
     * To the engine: what it hands the translator for a saved reminder whose
     * kind offers it.
     */
    toEngine(saved: ReminderItem, shaped: ShapedItem): ShapedItem;
    /**
     * Kept when the tick is cleared: the daily roll clears a Done tick once
     * its time is up, with the notes that went with it. Handed the reminder
     * as it was and as cleared, the option answers with the cleared one and
     * whatever of its own it keeps, as Flexible keeps the Done it counts
     * from. Left off, it keeps nothing.
     */
    keptWhenTickCleared?(before: ReminderItem, cleared: ReminderItem): ReminderItem;
}

/**
 * The reminder with these saved fields taken off. Taking an option off a
 * reminder is written once, here, from its saved fields: the list clears a
 * whole option with it, and an option's own write and keep valid hand it
 * their file's one list of fields, or the one field a step drops on purpose.
 */
export function clearFields(item: ReminderItem, fields: readonly (keyof ReminderItem)[]): ReminderItem {
    const out: Partial<ReminderItem> = { ...item };
    for (const field of fields) delete out[field];
    return out as ReminderItem;
}

/** What an option says when it stops Save. */
export type SaveStop = {
    title: string;
    message: string;
    /** The button that opens the option's own page, so it can be put right. */
    fixLabel: string;
};

/** Any option at all, for the code that goes through the list alike. */
export type AnyOptionMeaning = OptionMeaning<string, unknown>;

/** What an option's page is handed on the Options sheet. */
export type OptionPageProps<Value> = {
    value: Value;
    onChange: (next: Value) => void;
    /**
     * What the kinds' table says about the reminder's kind. The sheet asks
     * the table and hands it in, so a page never names a kind to find out.
     */
    kindFacts: KindFacts;
};
