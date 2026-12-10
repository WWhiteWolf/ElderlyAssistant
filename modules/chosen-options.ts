// The options one reminder shows, and the quick list of those chosen
// (Options build sheet, Steps 4 and 5). Edit and Scheduled Reminders'
// details both ask here, so the two lists cannot disagree.
//
// It sits apart from `option-cases.ts` and the option files because it asks
// the kinds' table, and they must not.

import type { ReminderItem, ReminderKind } from './reminder-types';
import type { OptionCaseCode, QuarterlyStepCode } from '../scheduler/inputshape.ts';
import { quarterlyStepCodeOf } from '../scheduler/inputshape.ts';
import { allowedOptionCaseCodesOf } from '../scheduler/translators/translate.ts';
import {
    chosenOptionLines,
    keepOptionSettingsForCodes,
    optionCasesForCodes,
    optionsFromItem,
    type OptionCase,
    type OptionSettings,
} from './option-cases.ts';
import {
    keepOptionValuesForCodes,
    offeredOf,
    optionValuesFromItem,
    type OptionValues,
} from './options/all-options.ts';

/** What the Options sheet shows for one reminder. */
export type SheetCasesOfReminder = {
    /** The options this reminder is offered, in the sheet's order. */
    offeredCodes: readonly OptionCaseCode[];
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
    quarterlyStep: QuarterlyStepCode;
    hasTime: boolean;
}): SheetCasesOfReminder {
    const offeredCodes = offeredOf(allowedOptionCaseCodesOf(parts.kind, parts.quarterlyStep), {
        kind: parts.kind,
        hasTime: parts.kind !== 'daily' || parts.hasTime,
    });
    return { offeredCodes, cases: optionCasesForCodes(offeredCodes) };
}

/**
 * The quick list of options chosen on one reminder, as Edit shows it while
 * the form is open. Only an option the reminder is offered can show.
 */
export function chosenOptionLinesFor(parts: {
    kind: ReminderKind;
    quarterlyStep: QuarterlyStepCode;
    hasTime: boolean;
    settings: OptionSettings;
    values: OptionValues;
}): string[] {
    const { cases } = sheetCasesOfReminder(parts);
    return chosenOptionLines({
        settings: parts.settings,
        values: parts.values,
        cases,
        kind: parts.kind,
    });
}

/**
 * The quick list of a saved reminder: what Scheduled Reminders' details
 * show. It reads the reminder as Edit does when it opens it.
 */
export function chosenOptionLinesOfItem(item: ReminderItem): string[] {
    const quarterlyStep = quarterlyStepCodeOf(item.intervalDays);
    const kindList = allowedOptionCaseCodesOf(item.kind, quarterlyStep);
    return chosenOptionLinesFor({
        kind: item.kind,
        quarterlyStep,
        hasTime: typeof item.hour === 'number',
        settings: keepOptionSettingsForCodes(optionsFromItem(item), kindList),
        values: keepOptionValuesForCodes(optionValuesFromItem(item), kindList),
    });
}
