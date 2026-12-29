// If it is missed: what it means (Options made plug-in, Step 2).
//
// How long a missed reminder's line stays. It is offered only on a reminder
// that comes due at a time. Its entry in the engine is `reminderFactsOf` in
// `scheduler/tree.ts`, which reads the answer into the facts; `warningLasts`
// there acts on it. The tree's check, `scheduler/tests/tree.test.ts`, lists
// an answer on a reminder that is not asked as a word that cannot happen.
//
// How long "a short while" is comes from the kinds' table, handed in, the
// same length the engine reads, so the words say what the reminder does.

import type { HowLongCode, ShapedItem, WhenMissedCode } from '../../../scheduler/inputshape.ts';
import { namesInWords } from '../../../constants/words.ts';
import { clearFields, type OfferingKind, type OptionMeaning, type OptionWords } from '../option-shape.ts';

/** The field If it is missed owns on a saved reminder. `ReminderItem` takes it from here. */
export type WhenMissedSavedFields = {
    /**
     * Left off until it is answered. With nothing chosen it reads as Drop it
     * (Patrick, 176-new and 179-new).
     */
    whenMissed?: WhenMissedCode;
};

/** What the Edit page holds: the answer, or nothing while it is unanswered. */
export type WhenMissedValue = WhenMissedCode | undefined;

/** The answers, longest first. Every kind that asks offers all four (181-new). */
export const WHEN_MISSED_ANSWERS: readonly WhenMissedCode[] = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'];

function isAnswer(value: unknown): value is WhenMissedCode {
    return WHEN_MISSED_ANSWERS.includes(value as WhenMissedCode);
}

/**
 * A length, in the words of "The missed line stays a short while". Every
 * kind that asks has 3 days or a week; the other lengths have words here only
 * so that every length has its own.
 */
export function shortWhileWordsOf(lasts: HowLongCode): string {
    switch (lasts) {
        case 'threeDays':
        case 'threeDaysPastTheNext':
            return '3 days';
        case 'aWeek':
            return 'a week';
        case 'never':
            return 'not at all';
        case 'thatDay':
            return 'that day only';
        case 'untilDealtWith':
            return 'until it is done or deleted';
        case 'untilDeleted':
            return 'until it is deleted';
        case 'untilNewOneDoneOrSnoozed':
            return 'until the new one is done or snoozed';
    }
}

/**
 * The words of each answer (Patrick, #160-new and 179-new). `missedLineLasts`
 * is the kind's missed-line length, from the kinds' table: its short while.
 */
export function whenMissedWordsOf(code: WhenMissedCode, missedLineLasts: HowLongCode): string {
    switch (code) {
        case 'holdUntilDeleted':
            return 'Hold it until I delete it.';
        case 'holdUntilNext':
            return 'Hold it until the next one comes, then let it go.';
        case 'holdAWhile':
            return `${SHORT_WHILE_OPENING}${shortWhileWordsOf(missedLineLasts)}.`;
        case 'drop':
            return 'Drop it.';
    }
}

/** How the short-while answer and its explanation both begin. */
export const SHORT_WHILE_OPENING = 'The missed line stays a short while: ';

/**
 * The explanation's short-while paragraph, made from the kinds offering the
 * option: each length, then the kinds it is on, in the kinds' table's order:
 * "3 days on Daily and Weekly, and a week on Monthly, Quarterly, Yearly, and
 * Birthdays". With no kinds, the opening alone.
 */
function shortWhileParagraph(offering: readonly OfferingKind[]): string {
    const namesByLength = new Map<string, string[]>();
    for (const one of offering) {
        const length = shortWhileWordsOf(one.missedLineLasts);
        namesByLength.set(length, [...(namesByLength.get(length) ?? []), one.name]);
    }
    const parts = [...namesByLength].map(([length, names]) => `${length} on ${namesInWords(names, 'and')}`);
    return `${SHORT_WHILE_OPENING}${parts.join(', and ')}.`;
}

function moreWords(offering: readonly OfferingKind[]): string {
    return [
        'When a reminder goes by without being marked done, the app tells you the next time it opens. These answers say what happens after that.',
        'Hold it until I delete it: the missed line stays until the reminder is done or deleted.',
        'Hold it until the next one comes, then let it go: the missed line stays until the next one is due.',
        shortWhileParagraph(offering),
        'Drop it: the opening message names it, and then it is gone. With nothing chosen, a missed reminder is dropped.',
    ].join('\n\n');
}

const WORDS: OptionWords = {
    icon: '⏳',
    name: 'If it is missed',
    // The question it asks, in Patrick's words (171-new).
    body: 'Choose how long a Missed & Done message should persist afterwards.',
    more: moreWords,
    guide: 'Daily (once it has a time), Weekly, Monthly, Quarterly, Yearly, and Birthdays.',
};

/** The option's field, written once: its declared fields and its clearings read this. */
const SAVED_FIELDS = ['whenMissed'] as const satisfies readonly (keyof WhenMissedSavedFields)[];

export const whenMissedOption: OptionMeaning<'whenMissed', WhenMissedValue> = {
    id: 'whenMissed',
    words: WORDS,
    savedFields: SAVED_FIELDS,
    appsOwnText: ['whenMissed'],

    empty() {
        return undefined;
    },

    read(item) {
        return isAnswer(item.whenMissed) ? item.whenMissed : undefined;
    },

    write(item, value) {
        if (value === undefined) return clearFields(item, SAVED_FIELDS);
        return { ...item, whenMissed: value };
    },

    keepValid(item) {
        return isAnswer(item.whenMissed) ? item : clearFields(item, SAVED_FIELDS);
    },

    // Drop it is what a reminder is when nothing is chosen, so it shows nothing.
    summary(value, kindFacts) {
        return value !== undefined && value !== 'drop'
            ? `${WORDS.name}: ${whenMissedWordsOf(value, kindFacts.missedLineLasts).replace(/\.$/, '')}`
            : undefined;
    },

    // Asked only of a reminder with a time (#160-new).
    offeredWhen({ hasTime }) {
        return hasTime;
    },

    // Where it is asked and nothing is chosen, Drop it (Patrick, 176-new).
    // Where it is not asked, nothing goes across, so the kind's own
    // missed-line length stands, as on Appointments. A reminder with no time
    // is not asked, and is never missed.
    toEngine(saved, shaped: ShapedItem): ShapedItem {
        return { ...shaped, whenMissedCode: isAnswer(saved.whenMissed) ? saved.whenMissed : 'drop' };
    },
};
