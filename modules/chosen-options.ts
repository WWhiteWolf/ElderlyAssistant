// The options one reminder shows, and the quick list of those chosen
// (Options build sheet, Steps 4 and 5). Edit and Scheduled Reminders'
// details both ask here, so the two lists cannot disagree.
//
// It sits apart from the option list and the option files because it asks
// the kinds' table, and they must not.

import type { ReminderItem, ReminderKind } from './reminder-types';
import { allowedOptionIdsOf, kindFactsOf, kindsOffering } from '../scheduler/translators/translate.ts';
import { pageLabelFor } from '../constants/page-names.ts';
import type { OfferingKind } from './options/option-shape.ts';
import {
    chosenOptionLines,
    keepOfferedOptions,
    offeredOf,
    optionCasesFor,
    optionValuesFromItem,
    type OptionCase,
    type OptionId,
    type OptionValues,
} from './options/all-options.ts';

/** What the Options sheet shows for one reminder. */
export type SheetCasesOfReminder = {
    /** The options this reminder is offered, in the sheet's order. */
    offeredIds: readonly OptionId[];
    /** Their rows on the sheet. */
    cases: OptionCase[];
};

/**
 * The options the sheet shows for a reminder of this kind: the kind's list,
 * less any whose own condition the form does not meet. `hasTime` is whether
 * the form has a time set. Of the kinds that ask If it is missed, only a
 * Daily can be without one (#160-new); every other comes due at a time.
 */
export function sheetCasesOfReminder(parts: {
    kind: ReminderKind;
    hasTime: boolean;
}): SheetCasesOfReminder {
    const offeredIds = offeredOf(allowedOptionIdsOf(parts.kind), {
        hasTime: parts.kind !== 'daily' || parts.hasTime,
    });
    return { offeredIds, cases: optionCasesFor(offeredIds, offeringKindsOf) };
}

/** The kinds that offer an option, as the kinds' table gives them, with the names a person sees. */
export function offeringKindsOf(id: OptionId): OfferingKind[] {
    return kindsOffering(id).map((kind) => ({ name: pageLabelFor(kind), comesOnce: kindFactsOf(kind).comesOnce }));
}

/**
 * The quick list of options chosen on one reminder, as Edit shows it while
 * the form is open. Only an option the reminder is offered can show.
 */
export function chosenOptionLinesFor(parts: {
    kind: ReminderKind;
    hasTime: boolean;
    values: OptionValues;
}): string[] {
    const { cases } = sheetCasesOfReminder(parts);
    // With nothing offered there is nothing to list, and no kind facts to ask.
    if (cases.length === 0) return [];
    return chosenOptionLines({ values: parts.values, cases, kindFacts: kindFactsOf(parts.kind) });
}

/**
 * The option values of a saved reminder, as Edit opens it: the reminder
 * itself kept to what its kind offers, in a shape that can be read, then
 * each option's value read from it. Edit and the quick list both read a
 * saved reminder here, so the two cannot read it differently.
 */
export function optionValuesOfSaved(item: ReminderItem): OptionValues {
    return optionValuesFromItem(keepOfferedOptions(item, allowedOptionIdsOf(item.kind)));
}

/**
 * The quick list of a saved reminder: what Scheduled Reminders' details
 * show. It reads the reminder as Edit does when it opens it.
 */
export function chosenOptionLinesOfItem(item: ReminderItem): string[] {
    return chosenOptionLinesFor({
        kind: item.kind,
        hasTime: typeof item.hour === 'number',
        values: optionValuesOfSaved(item),
    });
}
