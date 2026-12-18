// The options one reminder shows, and the quick list of those chosen
// (Options build sheet, Steps 4 and 5). Edit and Scheduled Reminders'
// details both ask here, so the two lists cannot disagree.
//
// It sits apart from the option list and the option files because it asks
// the kinds' table, and they must not.

import type { ReminderItem } from './reminder-types';
import { kindFactsOf, kindsOffering, optionsOfferedFor } from '../scheduler/translators/translate.ts';
import { pageLabelFor } from '../constants/page-names.ts';
import type { OfferingKind } from './options/option-shape.ts';
import {
    chosenOptionLines,
    keepOfferedOptions,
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
 * The options the sheet shows for one reminder: those it is offered, as
 * `optionsOfferedFor` says, the one road Save, Restore, the daily roll and
 * the engine ask. Edit hands in the reminder as Save would write it from the
 * form, so the sheet offers what Save keeps.
 */
export function sheetCasesOfReminder(item: ReminderItem): SheetCasesOfReminder {
    const offeredIds = optionsOfferedFor(item);
    return { offeredIds, cases: optionCasesFor(offeredIds, offeringKindsOf) };
}

/** The kinds that offer an option, as the kinds' table gives them, with the names a person sees. */
export function offeringKindsOf(id: OptionId): OfferingKind[] {
    return kindsOffering(id).map((kind) => ({ name: pageLabelFor(kind), comesOnce: kindFactsOf(kind).comesOnce }));
}

/**
 * The quick list of options chosen on one reminder. Only an option the
 * reminder is offered can show. Edit hands in the reminder as Save would
 * write it from the form, with the form's values; the details hand in the
 * saved reminder.
 */
export function chosenOptionLinesFor(item: ReminderItem, values: OptionValues): string[] {
    const { cases } = sheetCasesOfReminder(item);
    // With nothing offered there is nothing to list, and no kind facts to ask.
    if (cases.length === 0) return [];
    return chosenOptionLines({ values, cases, kindFacts: kindFactsOf(item.kind) });
}

/**
 * The option values of a saved reminder, as Edit opens it: the reminder
 * itself kept to what it is offered, in a shape that can be read, then each
 * option's value read from it. Edit and the quick list both read a saved
 * reminder here, so the two cannot read it differently.
 */
export function optionValuesOfSaved(item: ReminderItem): OptionValues {
    return optionValuesFromItem(keepOfferedOptions(item, optionsOfferedFor(item)));
}

/**
 * The quick list of a saved reminder: what Scheduled Reminders' details
 * show. It reads the reminder as Edit does when it opens it.
 */
export function chosenOptionLinesOfItem(item: ReminderItem): string[] {
    return chosenOptionLinesFor(item, optionValuesOfSaved(item));
}
