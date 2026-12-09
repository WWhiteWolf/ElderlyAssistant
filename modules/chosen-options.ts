// The options one reminder shows, and the quick list of those chosen
// (Options build sheet, Steps 4 and 5). Edit and Scheduled Reminders'
// details both ask here, so the two lists cannot disagree.
//
// It sits apart from `option-cases.ts` because the kinds' table imports that
// file, and this one asks the table.

import type { ReminderItem, ReminderKind } from './reminder-types';
import type { QuarterlyStepCode, WeeklyTimingCode, WhenMissedCode } from '../scheduler/inputshape.ts';
import { quarterlyStepCodeOf } from '../scheduler/inputshape.ts';
import {
    allowedOptionCaseCodesOf,
    asksWeeklyTimingOf,
    whenMissedChoicesOf,
} from '../scheduler/translators/translate.ts';
import {
    chosenOptionLines,
    keepOptionSettingsForCodes,
    optionsFromItem,
    sheetCasesFor,
    type OptionCase,
    type OptionSettings,
} from './option-cases.ts';
import type { OptionCaseCode } from '../scheduler/inputshape.ts';

/** What the Options sheet shows for one reminder. */
export type SheetCasesOfReminder = {
    /** The kind's own cases, from its table row. */
    allowedCodes: readonly OptionCaseCode[];
    /** The answers "If it is missed" offers; none when it is not asked. */
    missedChoices: readonly WhenMissedCode[];
    /** Every case the sheet shows. */
    cases: OptionCase[];
};

/**
 * The cases the sheet shows for a reminder of this kind. "If it is missed"
 * is asked only of a reminder with a time; of the kinds that ask it, only a
 * Daily can have none (#160-new).
 */
export function sheetCasesOfReminder(parts: {
    kind: ReminderKind;
    quarterlyStep: QuarterlyStepCode;
    hasTime: boolean;
}): SheetCasesOfReminder {
    const allowedCodes = allowedOptionCaseCodesOf(parts.kind, parts.quarterlyStep);
    const willHaveTime = parts.kind !== 'daily' || parts.hasTime;
    const missedChoices = willHaveTime ? whenMissedChoicesOf(parts.kind) : [];
    const cases = sheetCasesFor(allowedCodes, asksWeeklyTimingOf(parts.kind), missedChoices.length > 0);
    return { allowedCodes, missedChoices, cases };
}

/**
 * The quick list of options chosen on one reminder, as Edit shows it while
 * the form is open. An answer to "If it is missed" counts only where it is
 * offered.
 */
export function chosenOptionLinesFor(parts: {
    kind: ReminderKind;
    quarterlyStep: QuarterlyStepCode;
    hasTime: boolean;
    settings: OptionSettings;
    weeklyTiming?: WeeklyTimingCode;
    whenMissed?: WhenMissedCode;
}): string[] {
    const { missedChoices, cases } = sheetCasesOfReminder(parts);
    return chosenOptionLines({
        settings: parts.settings,
        cases,
        kind: parts.kind,
        weeklyTiming: parts.weeklyTiming,
        whenMissed:
            parts.whenMissed !== undefined && missedChoices.includes(parts.whenMissed)
                ? parts.whenMissed
                : undefined,
    });
}

/**
 * The quick list of a saved reminder: what Scheduled Reminders' details
 * show. It reads the reminder as Edit does when it opens it.
 */
export function chosenOptionLinesOfItem(item: ReminderItem): string[] {
    const quarterlyStep = quarterlyStepCodeOf(item.intervalDays);
    return chosenOptionLinesFor({
        kind: item.kind,
        quarterlyStep,
        hasTime: typeof item.hour === 'number',
        settings: keepOptionSettingsForCodes(
            optionsFromItem(item),
            allowedOptionCaseCodesOf(item.kind, quarterlyStep),
        ),
        weeklyTiming: item.weeklyTiming,
        whenMissed: item.whenMissed,
    });
}
