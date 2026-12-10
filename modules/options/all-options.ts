// The list of options, by their meanings (Options made plug-in).
//
// An option goes in or comes out whole: its folder, one line here, and one
// line in `all-option-pages.ts`. The quick list, Save, and the translator go
// through this list instead of naming options. A test checks that the
// folders and both lists agree (`scheduler/tests/optionfolders.test.ts`).
//
// Options not yet moved into folders are still written out in
// `modules/option-cases.ts`, which asks this list first.
//
// Like every option file, this one never asks the kinds' table or the
// translator: which options a kind offers is handed in.

import type { ReminderItem, ReminderKind } from '../reminder-types.ts';
import type { OptionCaseCode, ShapedItem } from '../../scheduler/inputshape.ts';
import type { AnyOptionMeaning, OptionMeaning } from './option-shape.ts';
import { timeZoneOption } from './time-zone/meaning.ts';
import { flexibleOption } from './flexible/meaning.ts';
import { whenMissedOption } from './when-missed/meaning.ts';

export const ALL_OPTIONS = [
    timeZoneOption,
    flexibleOption,
    whenMissedOption,
] as const;

/** The same list, seen alike, for going through every option in turn. */
const EVERY_OPTION: readonly AnyOptionMeaning[] = ALL_OPTIONS;

type ListedOption = (typeof ALL_OPTIONS)[number];

/** The name of an option on the list. */
export type OptionId = ListedOption['id'];

type ValueOf<M> = M extends OptionMeaning<OptionCaseCode, infer Value> ? Value : never;

/**
 * The one value store the Edit page holds while the form is open: each
 * listed option's value, under its name.
 */
export type OptionValues = { [M in ListedOption as M['id']]: ValueOf<M> };

/** The listed option of this name, or nothing when it is not on the list. */
export function listedOption(id: string): AnyOptionMeaning | undefined {
    return EVERY_OPTION.find((one) => one.id === id);
}

/**
 * What a kind offers this reminder: the kind's list, less any listed option
 * whose own condition is not met. `parts.hasTime` is whether the reminder
 * comes due at a time, worked out by whoever asks.
 */
export function offeredOf(
    kindList: readonly OptionCaseCode[],
    parts: { kind: ReminderKind; hasTime: boolean },
): OptionCaseCode[] {
    return kindList.filter((id) => listedOption(id)?.offeredWhen?.(parts) ?? true);
}

/** True when any option says a Save from `before` to `after` changes the schedule. */
export function listedScheduleChanged(before: ReminderItem, after: ReminderItem): boolean {
    return EVERY_OPTION.some((one) => one.changesSchedule?.(before, after) ?? false);
}

/** One listed option's value, out of the store. */
export function listedValueOf(values: OptionValues, id: string): unknown {
    return (values as Record<string, unknown>)[id];
}

/** Build the store from each listed option's own answer. */
function valuesFrom(valueOf: (one: AnyOptionMeaning) => unknown): OptionValues {
    const values: Record<string, unknown> = {};
    for (const one of EVERY_OPTION) values[one.id] = valueOf(one);
    // Built by going through the list itself, so every option has its value.
    return values as OptionValues;
}

/** The store as a new reminder starts: nothing chosen. */
export function emptyOptionValues(): OptionValues {
    return valuesFrom((one) => one.empty());
}

/** The store, read from a saved reminder. */
export function optionValuesFromItem(item: ReminderItem): OptionValues {
    return valuesFrom((one) => one.read(item));
}

/** Write every listed option's value onto a reminder being saved. */
export function writeOptionValues(item: ReminderItem, values: OptionValues): ReminderItem {
    let out = { ...item };
    for (const one of EVERY_OPTION) out = one.write(out, listedValueOf(values, one.id));
    return out;
}

/** Take an option's fields off a reminder. Written once, for every option. */
function clearOption(item: ReminderItem, one: AnyOptionMeaning): ReminderItem {
    const out: Partial<ReminderItem> = { ...item };
    for (const field of one.savedFields) delete out[field];
    return out as ReminderItem;
}

/**
 * Clear each listed option the kind does not offer, and keep the rest in a
 * shape that can be read. `offered` is the kind's list, handed in.
 */
export function keepListedOptionsForCodes(
    item: ReminderItem,
    offered: readonly OptionCaseCode[],
): ReminderItem {
    const ids = new Set(offered);
    let out = { ...item };
    for (const one of EVERY_OPTION) {
        out = ids.has(one.id) ? one.keepValid(out) : clearOption(out, one);
    }
    return out;
}

/** The same keeping, for the store rather than a saved reminder. */
export function keepOptionValuesForCodes(
    values: OptionValues,
    offered: readonly OptionCaseCode[],
): OptionValues {
    const stub: ReminderItem = { id: '', kind: 'quarterly', label: '' };
    return optionValuesFromItem(keepListedOptionsForCodes(writeOptionValues(stub, values), offered));
}

/** A listed option's line for the quick list, or nothing when it is not on. */
export function listedSummaryLine(
    one: AnyOptionMeaning,
    values: OptionValues,
    kind: ReminderKind,
): string | undefined {
    return one.summary(listedValueOf(values, one.id), kind);
}

/**
 * Hand each listed option the kind offers this reminder to the engine.
 * Whether it comes due at a time is the engine's own reading of it.
 */
export function listedOptionsToEngine(
    saved: ReminderItem,
    shaped: ShapedItem,
    kindList: readonly OptionCaseCode[],
): ShapedItem {
    const ids = new Set(offeredOf(kindList, { kind: saved.kind, hasTime: shaped.hasDueTimeBit }));
    let out = shaped;
    for (const one of EVERY_OPTION) {
        if (ids.has(one.id)) out = one.toEngine(saved, out);
    }
    return out;
}
