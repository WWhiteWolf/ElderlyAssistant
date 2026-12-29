// The list of options, by their meanings (Options made plug-in).
//
// An option goes in or comes out whole: its folder, one line here, and one
// line in `all-option-pages.ts`. The sheet's rows, its Guide, the quick list,
// Save, the translator and the daily roll go through this list instead of
// naming options.
// A test checks that the folders and both lists agree
// (`scheduler/tests/optionfolders.test.ts`).
//
// The list's work is written once, in `optionListOf`, for whatever list it is
// handed, and the app's own list is handed in at the bottom. So a test can
// hand in the app's list with a pretend option added, and see it go
// everywhere a real one goes with no other file touched
// (`scheduler/tests/optionproof.test.ts`).
//
// Like every option file, this one never asks the kinds' table or the
// translator: which options a kind offers is handed in.

import type { ReminderItem } from '../reminder-types.ts';
import type { ShapedItem } from '../../scheduler/inputshape.ts';
import { namesInWords } from '../../constants/words.ts';
import { clearFields, type AnyOptionMeaning, type KindFacts, type OfferingKind, type OptionMeaning, type OptionRowWords, type SaveStop } from './option-shape.ts';
import { holidaysOption } from './holidays/meaning.ts';
import { flexibleOption } from './flexible/meaning.ts';
import { whenMissedOption } from './when-missed/meaning.ts';
import { sameDayNthWeekOption } from './same-day-nth-week/meaning.ts';
import { dayOfFirstFullWeekOption } from './day-of-first-full-week/meaning.ts';

export const ALL_OPTIONS = [
    holidaysOption,
    flexibleOption,
    whenMissedOption,
    sameDayNthWeekOption,
    dayOfFirstFullWeekOption,
] as const;

/** Any list of options. */
type OptionList = readonly AnyOptionMeaning[];

/** The names of the options on a list. */
type IdsOf<L extends OptionList> = L[number]['id'];

type ValueOf<M> = M extends OptionMeaning<string, infer Value> ? Value : never;

/** The value store for a list: each option's value, under its name. */
type ValuesOf<L extends OptionList> = { [M in L[number] as M['id']]: ValueOf<M> };

/**
 * The name of an option on the app's list. The kinds' table and the pages
 * list take only these, so the TypeScript check refuses a misspelling.
 */
export type OptionId = IdsOf<typeof ALL_OPTIONS>;

/**
 * The one value store the Edit page holds while the form is open: each
 * listed option's value, under its name.
 */
export type OptionValues = ValuesOf<typeof ALL_OPTIONS>;

/** One option as the Options sheet shows it: its name and its row's words. */
export type OptionCase<Id extends string = OptionId> = { id: Id } & OptionRowWords;

/**
 * The sentence that ends the More about text of an option that shuts others
 * out, naming them: "It cannot be used together with Same Day Nth Week."
 */
export function shutOutSentence(names: readonly string[]): string {
    return `It cannot be used together with ${namesInWords(names, 'or')}.`;
}

// The Guide's own words, before and after the options' lines. The words are
// drafts until Patrick approves them; they are gathered in
// `docs/guide-changes.md` (Options build sheet, Step 3).
const GUIDE_OPENING = [
    'Options change how one reminder behaves. Nothing here is on until you turn it on, and what you choose belongs to this reminder only.',
    'Each kind of reminder shows only the options that work for it:',
];
const GUIDE_CLOSING = 'Tap an option to set it. Each one has its own "More about" link that explains it in full.';

/** The list's work, written once, for the list it is handed. */
export function optionListOf<L extends OptionList>(list: L) {
    type Id = IdsOf<L>;
    type Values = ValuesOf<L>;

    /** The listed option of this name, or nothing when it is not on the list. */
    function listedOption(id: string): AnyOptionMeaning | undefined {
        return list.find((one) => one.id === id);
    }

    /**
     * The words an option's row and page show, without its Guide line. Each
     * word is named, so the TypeScript check refuses this if a word is added
     * to the row and left out here.
     *
     * The More about text is the option's own, made from the kinds offering
     * it, and for an option that shuts others out, a last sentence naming
     * them, made here from `shutsOut` and the names on the list. So the words
     * cannot disagree with the kinds' table or with the link.
     */
    function rowWordsOf(one: AnyOptionMeaning, offering: readonly OfferingKind[]): OptionRowWords {
        const { words } = one;
        const shutOutNames = (one.completion?.shutsOut ?? []).flatMap((id) => listedOption(id)?.words.name ?? []);
        const own = words.more(offering);
        const more = shutOutNames.length === 0 ? own : `${own} ${shutOutSentence(shutOutNames)}`;
        return { icon: words.icon, name: words.name, body: words.body, more };
    }

    /**
     * What a kind offers this reminder: the kind's list, less any listed
     * option whose own condition is not met. `parts.hasTime` is whether the
     * reminder comes due at a time, worked out by whoever asks.
     */
    function offeredOf(kindList: readonly Id[], parts: { hasTime: boolean }): Id[] {
        return kindList.filter((id) => listedOption(id)?.offeredWhen?.(parts) ?? true);
    }

    /**
     * True when any option says a Save from `before` to `after` changes the
     * schedule. Each reminder comes with what its kind offers it, handed in.
     *
     * Both are kept as the engine reads them, by the same keeping Save and
     * Restore use: an option not offered is cleared, a value of the wrong
     * shape is dropped, and two that shut each other out are both taken off.
     * Each option is then handed its own value from each, read by its own
     * rule. This is the one place the reading is done, so an option compares
     * what it means, never the saved fields as they lie.
     */
    function listedScheduleChanged(
        before: { item: ReminderItem; offered: readonly Id[] },
        after: { item: ReminderItem; offered: readonly Id[] },
    ): boolean {
        const was = keepOfferedOptions(before.item, before.offered);
        const now = keepOfferedOptions(after.item, after.offered);
        return list.some((one) => one.changesSchedule?.(one.read(was), one.read(now)) ?? false);
    }

    /** One listed option's value, out of the store. */
    function listedValueOf(values: Values, id: string): unknown {
        return (values as Record<string, unknown>)[id];
    }

    /** True when a listed option says this value of its own is complete. */
    function completeIn(one: AnyOptionMeaning, value: unknown): boolean {
        return one.completion?.isComplete(value) ?? false;
    }

    /** Build the store from each listed option's own answer. */
    function valuesFrom(valueOf: (one: AnyOptionMeaning) => unknown): Values {
        const values: Record<string, unknown> = {};
        for (const one of list) values[one.id] = valueOf(one);
        // Built by going through the list itself, so every option has its value.
        return values as Values;
    }

    /**
     * One option's new value from its page. When it becomes complete, the
     * options it shuts out go back to nothing chosen. This is the one place
     * the rule is applied on the sheet, for every option that shuts another
     * out.
     */
    function withOptionChange(values: Values, id: string, next: unknown): Values {
        const out: Record<string, unknown> = { ...values, [id]: next };
        const one = listedOption(id);
        if (one && completeIn(one, next)) {
            for (const otherId of one.completion?.shutsOut ?? []) {
                const other = listedOption(otherId);
                if (other) out[otherId] = other.empty();
            }
        }
        // Every listed option still has its value: one was replaced, and some
        // set back to empty.
        return out as Values;
    }

    /**
     * True when an option that picks the day is complete, so Edit's date
     * picker asks only the time.
     */
    function dayPickedByOption(values: Values): boolean {
        return list.some((one) => one.completion?.picksTheDay !== undefined
            && completeIn(one, listedValueOf(values, one.id)));
    }

    /** A new date on Edit: every option that picks the day goes back to nothing chosen. */
    function clearDayPickers(values: Values): Values {
        return valuesFrom((one) => (one.completion?.picksTheDay !== undefined ? one.empty() : listedValueOf(values, one.id)));
    }

    /** The store as a new reminder starts: nothing chosen. */
    function emptyOptionValues(): Values {
        return valuesFrom((one) => one.empty());
    }

    /** The store, read from a saved reminder. */
    function optionValuesFromItem(item: ReminderItem): Values {
        return valuesFrom((one) => one.read(item));
    }

    /** Write every listed option's value onto a reminder being saved. */
    function writeOptionValues(item: ReminderItem, values: Values): ReminderItem {
        let out = { ...item };
        for (const one of list) out = one.write(out, listedValueOf(values, one.id));
        return out;
    }

    /** Take an option's fields off a reminder: the one clearing, in the shape file. */
    function clearOption(item: ReminderItem, one: AnyOptionMeaning): ReminderItem {
        return clearFields(item, one.savedFields);
    }

    /**
     * The options on a saved reminder that are complete together with one
     * they shut out, among those named in `among`. Both of each such pair are
     * in it.
     */
    function clashingIds(item: ReminderItem, among: ReadonlySet<string>): Set<string> {
        const clash = new Set<string>();
        for (const one of list) {
            if (!among.has(one.id) || !completeIn(one, one.read(item))) continue;
            for (const otherId of one.completion?.shutsOut ?? []) {
                const other = listedOption(otherId);
                if (other && among.has(otherId) && completeIn(other, other.read(item))) {
                    clash.add(one.id);
                    clash.add(otherId);
                }
            }
        }
        return clash;
    }

    /**
     * Clear each listed option the kind does not offer, and keep the rest in
     * a shape that can be read. `offered` is the kind's list, handed in.
     *
     * Then both complete is neither: an option complete alongside one it
     * shuts out is cleared, and so is the other, rather than guessing which
     * was meant.
     */
    function keepOfferedOptions(item: ReminderItem, offered: readonly Id[]): ReminderItem {
        const ids = new Set<string>(offered);
        let out = { ...item };
        for (const one of list) {
            out = ids.has(one.id) ? one.keepValid(out) : clearOption(out, one);
        }
        const clash = clashingIds(out, ids);
        for (const one of list) {
            if (clash.has(one.id)) out = clearOption(out, one);
        }
        return out;
    }

    /**
     * The first option offered this reminder that stops Save, with what it
     * says; nothing when Save may go ahead. `offered` is what the sheet
     * shows, handed in, and `parts.year` the year being saved for, worked out
     * by whoever asks.
     */
    function saveStopOf(
        values: Values,
        offered: readonly Id[],
        parts: { year: number },
    ): { id: Id; stop: SaveStop } | undefined {
        for (const id of offered) {
            const stop = listedOption(id)?.stopsSave?.(listedValueOf(values, id), parts);
            if (stop) return { id, stop };
        }
        return undefined;
    }

    /**
     * The listed options that act on a saved reminder: those offered it,
     * less any complete alongside one it shuts out, which act as neither.
     * The engine and the daily roll both ask through this, so the two never
     * disagree about which options act.
     */
    function actingOptions(saved: ReminderItem, offered: readonly Id[]): AnyOptionMeaning[] {
        const ids = new Set<string>(offered);
        const clash = clashingIds(saved, ids);
        return list.filter((one) => ids.has(one.id) && !clash.has(one.id));
    }

    /**
     * The day an option acting on a saved reminder picks, in words, as the
     * line under its name writes it, or nothing when none picks it.
     * `offered` is what the reminder is offered, handed in. Two that shut
     * each other out act as neither, so neither names a day.
     */
    function pickedDayTextOf(saved: ReminderItem, offered: readonly Id[]): string | undefined {
        for (const one of actingOptions(saved, offered)) {
            const text = one.completion?.picksTheDay?.dayText(one.read(saved));
            if (text !== undefined) return text;
        }
        return undefined;
    }

    /**
     * Hand each listed option acting on this reminder to the engine.
     * `offered` is what the reminder is offered, handed in, as the daily
     * roll's is.
     */
    function listedOptionsToEngine(saved: ReminderItem, shaped: ShapedItem, offered: readonly Id[]): ShapedItem {
        let out = shaped;
        for (const one of actingOptions(saved, offered)) {
            out = one.toEngine(saved, out);
        }
        return out;
    }

    /**
     * A spent tick cleared by the daily roll: each option acting on the
     * reminder keeps what it says it keeps. `before` is the reminder as it
     * was, `cleared` with its tick and notes taken off, and `offered` what
     * its kind offers it, handed in.
     */
    function keptWhenTickCleared(before: ReminderItem, cleared: ReminderItem, offered: readonly Id[]): ReminderItem {
        let out = cleared;
        for (const one of actingOptions(before, offered)) {
            if (one.keptWhenTickCleared) out = one.keptWhenTickCleared(before, out);
        }
        return out;
    }

    /**
     * Turn the options a reminder is offered into their rows on the sheet, in
     * order. `offeringOf` gives the kinds that offer each option, from the
     * kinds' table, handed in.
     */
    function optionCasesFor(ids: readonly Id[], offeringOf: (id: Id) => readonly OfferingKind[]): OptionCase<Id>[] {
        const cases: OptionCase<Id>[] = [];
        for (const id of ids) {
            const listed = listedOption(id);
            if (listed) cases.push({ id, ...rowWordsOf(listed, offeringOf(id)) });
        }
        return cases;
    }

    /**
     * The options chosen on one reminder, one line each: the quick list Edit
     * shows, and Scheduled Reminders' details. Only what was opted into is
     * listed. The lines come in the order the sheet shows the cases.
     * `kindFacts` is what the kinds' table says about the reminder's kind,
     * handed in.
     */
    function chosenOptionLines(parts: {
        values: Values;
        cases: readonly OptionCase<Id>[];
        kindFacts: KindFacts;
    }): string[] {
        const lines: string[] = [];
        for (const { id } of parts.cases) {
            const line = listedOption(id)?.summary(listedValueOf(parts.values, id), parts.kindFacts);
            if (line !== undefined) lines.push(line);
        }
        return lines;
    }

    /**
     * The Options sheet's Guide: Options in general, then each listed
     * option's own line, in the list's order.
     */
    function guideText(): string {
        return [
            ...GUIDE_OPENING,
            ...list.map((one) => `• ${one.words.name}: ${one.words.guide}`),
            GUIDE_CLOSING,
        ].join('\n\n');
    }

    /**
     * The saved fields whose text is the app's own words, by each listed
     * option's own saying.
     */
    function appsOwnTextOfOptions(): string[] {
        return list.flatMap((one) => one.appsOwnText ?? []);
    }

    return {
        offeredOf,
        listedScheduleChanged,
        listedValueOf,
        withOptionChange,
        dayPickedByOption,
        clearDayPickers,
        emptyOptionValues,
        optionValuesFromItem,
        writeOptionValues,
        keepOfferedOptions,
        saveStopOf,
        listedOptionsToEngine,
        keptWhenTickCleared,
        pickedDayTextOf,
        optionCasesFor,
        chosenOptionLines,
        guideText,
        appsOwnTextOfOptions,
    };
}

/** The app's own list at work. */
const APP_OPTIONS = optionListOf(ALL_OPTIONS);

export const {
    offeredOf,
    listedScheduleChanged,
    listedValueOf,
    withOptionChange,
    dayPickedByOption,
    clearDayPickers,
    emptyOptionValues,
    optionValuesFromItem,
    writeOptionValues,
    keepOfferedOptions,
    saveStopOf,
    listedOptionsToEngine,
    keptWhenTickCleared,
    pickedDayTextOf,
    optionCasesFor,
    chosenOptionLines,
} = APP_OPTIONS;

/** The saved fields whose text is the app's own words, by the app's list of options. */
export const OPTIONS_OWN_TEXT_FIELDS: readonly string[] = APP_OPTIONS.appsOwnTextOfOptions();

/** The Options sheet's Guide, from the app's list. */
export const OPTIONS_GUIDE_TEXT = APP_OPTIONS.guideText();
