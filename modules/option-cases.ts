import type { ReminderItem, ReminderKind } from './reminder-types';
import type { OptionCaseCode } from '../scheduler/inputshape.ts';
import {
    keepListedOptionsForCodes,
    listedOption,
    listedSummaryLine,
    type OptionValues,
} from './options/all-options.ts';

/** One option as the Options sheet shows it: its name and its words. */
export type OptionCase = {
    id: OptionCaseCode;
    icon: string;
    name: string;
    body: string;
    /** The case's own explanation, opened from its "More about" link. */
    more: string;
};

// The words below are drafts until Patrick approves them; they are gathered
// in `docs/guide-changes.md` (Options build sheet, Step 3).

/** The Options sheet's own Guide: Options in general, and which kinds have which. */
export const OPTIONS_GUIDE_TEXT = [
    'Options change how one reminder behaves. Nothing here is on until you turn it on, and what you choose belongs to this reminder only.',
    'Each kind of reminder shows only the options that work for it:',
    '• Holidays: Monthly, Quarterly, Yearly, and Appointments.',
    '• Time zone: every kind except Bucket List.',
    '• Flexible: Weekly.',
    '• If it is missed: Daily (once it has a time), Weekly, Monthly, Quarterly, Yearly, and Birthdays.',
    '• Same Day Nth Week and Day of First Full Week: Monthly.',
    'Tap an option to set it. Each one has its own "More about" link that explains it in full.',
].join('\n\n');

/** One option's row on the sheet, from its words on the option list. */
function caseOf(id: OptionCaseCode): OptionCase | undefined {
    const listed = listedOption(id);
    return listed ? { id, ...listed.words } : undefined;
}

/** Turn the options a reminder is offered into their rows on the sheet, in order. */
export function optionCasesForCodes(codes: readonly OptionCaseCode[]): OptionCase[] {
    return codes.map(caseOf).filter((one): one is OptionCase => one != null);
}

/**
 * The options chosen on one reminder, one line each: the quick list Edit
 * shows, and Scheduled Reminders' details (Options build sheet, Steps 4 and
 * 5). Only what was opted into is listed. The lines come in the order the
 * sheet shows the cases.
 */
export function chosenOptionLines(parts: {
    values: OptionValues;
    cases: readonly OptionCase[];
    kind: ReminderKind;
}): string[] {
    const lines: string[] = [];
    for (const { id } of parts.cases) {
        const listed = listedOption(id);
        const line = listed && listedSummaryLine(listed, parts.values, parts.kind);
        if (line !== undefined) lines.push(line);
    }
    return lines;
}

/**
 * Strip every live Options field the kind table does not allow, and keep the
 * rest in a shape that can be read: each listed option does its own. Then
 * the fields no page writes any more are taken off.
 */
export function keepOptionsForCodes(
    item: ReminderItem,
    allowedCodes: readonly OptionCaseCode[],
): ReminderItem {
    const out = keepListedOptionsForCodes(item, allowedCodes);
    delete out.floatDay;
    delete out.shiftedChoice;
    delete (out as { afterSetDay?: boolean }).afterSetDay;
    // The calendar page replaced the shading row, but the saved field stays.
    return out;
}
