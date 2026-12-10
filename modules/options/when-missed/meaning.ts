// If it is missed: what it means (Options made plug-in, Step 2).
//
// How long a missed reminder's line stays. It is offered only on a reminder
// that comes due at a time. Its entry in the engine is `reminderFactsOf` in
// `scheduler/tree.ts`, which reads the answer into the facts; `warningLasts`
// and `reminderImpossible` there act on it.

import type { ReminderKind } from '../../reminder-types.ts';
import type { ShapedItem, WhenMissedCode } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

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

/** The words of each answer (Patrick, #160-new and 179-new). */
export function whenMissedWordsOf(code: WhenMissedCode, kind: ReminderKind): string {
    switch (code) {
        case 'holdUntilDeleted':
            return 'Hold it until I delete it.';
        case 'holdUntilNext':
            return 'Hold it until the next one comes, then let it go.';
        case 'holdAWhile':
            return kind === 'weekly' || kind === 'daily'
                ? 'The missed line stays a short while: 3 days.'
                : 'The missed line stays a short while: a week.';
        case 'drop':
            return 'Drop it.';
    }
}

const WORDS: OptionWords = {
    icon: '⏳',
    name: 'If it is missed',
    // The question it asks, in Patrick's words (171-new).
    body: 'Choose how long a Missed & Done message should persist afterwards.',
    more: [
        'When a reminder goes by without being marked done, the app tells you the next time it opens. These answers say what happens after that.',
        'Hold it until I delete it: the missed line stays until the reminder is done or deleted.',
        'Hold it until the next one comes, then let it go: the missed line stays until the next one is due.',
        'The missed line stays a short while: 3 days on Daily and Weekly, and a week on Monthly, Quarterly, Yearly, and Birthdays.',
        'Drop it: the opening message names it, and then it is gone. With nothing chosen, a missed reminder is dropped.',
    ].join('\n\n'),
    guide: 'Daily (once it has a time), Weekly, Monthly, Quarterly, Yearly, and Birthdays.',
};

export const whenMissedOption: OptionMeaning<'whenMissed', WhenMissedValue> = {
    id: 'whenMissed',
    words: WORDS,
    savedFields: ['whenMissed'],

    empty() {
        return undefined;
    },

    read(item) {
        return isAnswer(item.whenMissed) ? item.whenMissed : undefined;
    },

    write(item, value) {
        const out = { ...item };
        if (value !== undefined) out.whenMissed = value;
        else delete out.whenMissed;
        return out;
    },

    keepValid(item) {
        if (isAnswer(item.whenMissed)) return item;
        const out = { ...item };
        delete out.whenMissed;
        return out;
    },

    // Drop it is what a reminder is when nothing is chosen, so it shows nothing.
    summary(value, kind) {
        return value !== undefined && value !== 'drop'
            ? `${WORDS.name}: ${whenMissedWordsOf(value, kind).replace(/\.$/, '')}`
            : undefined;
    },

    // Asked only of a reminder with a time (#160-new).
    offeredWhen({ hasTime }) {
        return hasTime;
    },

    // Where it is asked and nothing is chosen, Drop it (Patrick, 176-new).
    // Where it is not asked, nothing goes across, so the kind keeps its own
    // length: Appointments, Bucket List, and a reminder with no time.
    toEngine(saved, shaped: ShapedItem): ShapedItem {
        return { ...shaped, whenMissedCode: isAnswer(saved.whenMissed) ? saved.whenMissed : 'drop' };
    },
};
