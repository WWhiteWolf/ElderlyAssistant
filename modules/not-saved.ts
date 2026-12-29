// Saying so when something the person did could not be saved, and writing
// every save the person makes in the App's log.
//
// Every save the person makes goes through `savedOrSaid`, in the file that does
// the saving, so no page has to remember to. The words are here. The root
// housing shows them, once the app is in front of the person. Each save names
// what it saves, by the name it is saved under, and the door writes that in
// the App's log: `saved` when it worked, `not-saved` with the words shown and
// what went wrong when it did not. A save that gives no name is refused by the
// type check, so none can be forgotten.
//
// What the app saves for itself does not come here. Each of those files says
// why it is quiet, and `scheduler/tests/notsaved.test.ts` holds the list.
//
// Plain, with no React Native of its own, so the Mac tests load it; they
// hand in where the lines go.

import { appNow } from '../constants/app-clock.ts';
import { SAVED, type SavedNameText } from '../constants/saved-names.ts';
import { appLog, problemText, type AppLine } from './app-log.ts';
import { SavedListUnread } from './saved-list-store.ts';
import { createTurns } from './turns.ts';

export const NOT_SAVED_TITLE = 'Not Saved';
export const TRY_AGAIN = 'Try Again';

/** The way back when the reminders on the phone cannot be read. */
export const REPLACE_IS_THE_WAY_BACK =
    'If you have a backup, Replace from Backup in Settings can put your reminders back.';

/** Said when a change needs the reminders on the phone and they cannot be read. */
export const REMINDERS_UNREAD =
    `Your reminders on this phone could not be read, so nothing was changed. ${REPLACE_IS_THE_WAY_BACK}`;

/** The words for a save that failed, from what went wrong. */
export type NotSavedWords = (problem: unknown) => string;

/** A button tapped for a reminder: Done on "Pills". */
export function tapOn(buttonTitle: string, label: string): string {
    return `${buttonTitle} on "${label}"`;
}

/**
 * The words a failed save showed, with the reminder's name replaced by what
 * `standInFor` answers for it. A reminder's name gets into those words only
 * through `tapOn`, between its double quotes, so the taking out is written
 * here beside it: the name is what lies between the first double quote and
 * the last. A name that itself holds a double quote goes whole, since the
 * first and the last are `tapOn`'s own. Words with no name in them come back
 * as they were.
 */
export function withTappedNameAs(said: string, standInFor: (name: string) => string): string {
    const first = said.indexOf('"');
    const last = said.lastIndexOf('"');
    if (last <= first) return said;
    return `${said.slice(0, first + 1)}${standInFor(said.slice(first + 1, last))}${said.slice(last)}`;
}

/** `what` was not saved, and nothing was changed. */
export function changeNotSaved(what = 'Your change'): NotSavedWords {
    return (problem) => {
        const remindersUnread = problem instanceof SavedListUnread
            && problem.listName === SAVED.reminderList.name;
        return remindersUnread
            ? `${what} could not be saved. ${REMINDERS_UNREAD}`
            : `${what} could not be saved on this phone. Nothing was changed.`;
    };
}

/** `what` was saved, and only its log line was not. */
export function logLineNotSaved(what: string): NotSavedWords {
    return () => `${what} was saved, but its line could not be added to the log.`;
}

/** Shows the words, and answers true for Try Again. */
export type NotSavedSayer = (words: string) => Promise<boolean>;

let sayerIsHere: (sayer: NotSavedSayer) => void;
let sayer = new Promise<NotSavedSayer>((resolve) => {
    sayerIsHere = resolve;
});

/** The root housing hands over how the words are shown. One that failed before then waits for it. */
export function notSavedIsSaidBy(next: NotSavedSayer): void {
    sayerIsHere(next);
    sayer = Promise.resolve(next);
}

// One message at a time: the next is shown when the one before is answered.
const sayInTurn = createTurns();

/** Where each save's line goes: the App's log. The tests hand in a collector. */
let recordSave: (line: AppLine) => Promise<void> = (line) => appLog.appLine(line);

/** Hands over where the lines go. Only the tests do; the app writes the App's log. */
export function savesAreRecordedBy(record: (line: AppLine) => Promise<void>): void {
    recordSave = record;
}

/**
 * Do this save, and say so when it fails. Try Again does it again, from the
 * start. The answer is whether it was saved. `which` is what is being saved,
 * by the name it is saved under; each try writes its line in the App's log.
 */
export async function savedOrSaid(
    save: () => Promise<unknown>,
    which: SavedNameText,
    words: NotSavedWords = changeNotSaved(),
): Promise<boolean> {
    for (;;) {
        try {
            await save();
            void recordSave({ at: appNow(), what: 'saved', which });
            return true;
        } catch (problem) {
            const said = words(problem);
            void recordSave({ at: appNow(), what: 'not-saved', which, said, problem: problemText(problem) });
            const tryAgain = await sayInTurn(async () => (await sayer)(said));
            if (!tryAgain) return false;
        }
    }
}
