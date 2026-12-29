// The file a person sends Patrick from Feedback, so a fault can be found.
//
// It holds the App's log, the reminders and the Settings as they stand at the
// sending, and the app's and the phone's details. Before it leaves the phone,
// what the person typed is X-ed out: a piece of text is X-ed out unless its
// field is said to hold the app's own words, so a typed field added later is
// X-ed out with nobody having to remember it. A reminder's name becomes its
// kind and its place on its own page, such as "Daily 3", the same on every
// line, so what a person writes in the letter is matched to a reminder by its
// kind and its time. The log on the phone, and Export, keep the names.
//
// The file is not a backup and does not carry a backup's mark, so Restore
// refuses it, and names X-ed out can never be put over a person's real ones.
//
// The phone's side, which gathers all this and opens the letter, is
// `modules/app-log-send.ts`. Plain, with no React Native, so the Mac tests
// load it.

import { APP_NAME, pageLabelFor } from '../constants/page-names.ts';
import { settingNamesWithoutOwnWords } from '../constants/saved-names.ts';
import { isCurrentSavedKind } from '../scheduler/translators/translate.ts';
import { LINES_OWN_TEXT_FIELDS, type GatheredLog } from './app-log.ts';
import { withTappedNameAs } from './not-saved.ts';
import { OPTIONS_OWN_TEXT_FIELDS } from './options/all-options.ts';
import { APPS_OWN_TEXT_FIELDS, type ReminderItem } from './reminder-types.ts';

/** The app's and the phone's details, as the phone's side reads them at the sending. */
export interface SendingDetails {
    appVersion: string;
    /** The build's own number, or nothing when the phone gives none. */
    buildNumber: string | null;
    /** The phone's model and its system, as the phone names them. */
    phoneModel: string | null;
    systemName: string | null;
    systemVersion: string | null;
    /**
     * How far the phone's clock stands from UTC at the sending, in minutes,
     * ahead counted as more. Every moment in the file is the phone's count of
     * milliseconds; with this it reads as the time the person saw.
     */
    minutesFromUtc: number;
    /** What the phone answers about this app's notifications, or nothing when it would not say. */
    notifications: unknown;
}

/** Everything the file is made from, as it stands at the sending. */
export interface LogFileParts {
    log: GatheredLog;
    /** The reminders, in their saved order, or nothing when they could not be read. */
    reminders: ReminderItem[] | null;
    /** The Settings, by saved name, or nothing when they could not be read. */
    settings: Record<string, string | null> | null;
    details: SendingDetails;
}

/** What marks the file as the App's log for sending. It is not a backup's mark, so Restore refuses the file. */
const LOG_FILE_TYPE = 'app-log';

/** The fields of a reminder whose text is the app's own: the reminder's, and each option's. */
const REMINDER_OWN_TEXT: ReadonlySet<string> = new Set([...APPS_OWN_TEXT_FIELDS, ...OPTIONS_OWN_TEXT_FIELDS]);

/** The fields of a log line whose text is the app's own. */
const LINE_OWN_TEXT: ReadonlySet<string> = new Set(LINES_OWN_TEXT_FIELDS);

/** What stands where a piece of typed text was: that it was there, and how long it was. */
export function xedOut(text: string): string {
    if (text === '') return '';
    return `X-ed out, ${text.length} ${text.length === 1 ? 'character' : 'characters'}`;
}

/** A saved thing's fields, or nothing when it is not a thing with fields. */
function fieldsOf(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/**
 * A saved thing with every piece of text X-ed out, except the text in the
 * fields named as holding the app's own words. A number, a switch and an
 * empty place go as they are. A list is gone through under its own field's
 * name, and a thing inside a thing field by field, however deep.
 */
function withTextXedOut(value: unknown, ownText: ReadonlySet<string>, field?: string): unknown {
    if (typeof value === 'string') return field !== undefined && ownText.has(field) ? value : xedOut(value);
    if (Array.isArray(value)) return value.map((one) => withTextXedOut(one, ownText, field));
    const fields = fieldsOf(value);
    if (fields === null) return value;
    return Object.fromEntries(Object.entries(fields).map(([name, one]) => [name, withTextXedOut(one, ownText, name)]));
}

/** The word a stand-in name begins with: the kind's page name, or Reminder when the kind is not one the app has. */
function kindWordOf(kind: unknown): string {
    return isCurrentSavedKind(kind) ? pageLabelFor(kind) : 'Reminder';
}

/** Every line of the log, what happened to the reminders first, oldest month first. */
function everyLineOf(log: GatheredLog): Record<string, unknown>[] {
    return [...Object.values(log.items).flat(), ...log.app].flatMap((line: unknown) => {
        const fields = fieldsOf(line);
        return fields === null ? [] : [fields];
    });
}

/**
 * The name each reminder goes by in the file, by its id.
 *
 * One on the saved list is its kind and its place among that kind there,
 * which is its place on its own page: "Daily 3". One the log knows and the
 * list no longer holds is counted on after those, in the order the log first
 * names it, and says so: "Daily 5 (deleted)". When the list could not be
 * read, every reminder is counted in the log's order and none says deleted.
 */
function standInNames(reminders: readonly ReminderItem[] | null, lines: readonly Record<string, unknown>[]): Map<unknown, string> {
    const names = new Map<unknown, string>();
    const counted = new Map<string, number>();
    const nameNext = (id: unknown, kind: unknown, ending: string): void => {
        if (names.has(id)) return;
        const word = kindWordOf(kind);
        const place = (counted.get(word) ?? 0) + 1;
        counted.set(word, place);
        names.set(id, `${word} ${place}${ending}`);
    };

    for (const one of reminders ?? []) nameNext(fieldsOf(one)?.id, fieldsOf(one)?.kind, '');

    // A line that cannot know its reminder's kind, an alert's OK for one,
    // takes the kind from another line about the same reminder.
    const kindById = new Map<unknown, unknown>();
    for (const line of lines) {
        if (isCurrentSavedKind(line.kind) && !kindById.has(line.id)) kindById.set(line.id, line.kind);
    }
    const ending = reminders === null ? '' : ' (deleted)';
    for (const line of lines) {
        if (line.id !== undefined) nameNext(line.id, kindById.get(line.id), ending);
    }
    return names;
}

/**
 * The stand-in for each name a reminder has gone by, for the places where a
 * name stands with no id beside it. A name two reminders share cannot say
 * which one it means, so it is X-ed out plainly.
 */
function standInsByName(
    reminders: readonly ReminderItem[] | null,
    lines: readonly Record<string, unknown>[],
    names: ReadonlyMap<unknown, string>,
): Map<string, string> {
    const idsByName = new Map<string, Set<unknown>>();
    const note = (name: unknown, id: unknown): void => {
        if (typeof name !== 'string' || name === '') return;
        const ids = idsByName.get(name) ?? new Set<unknown>();
        ids.add(id);
        idsByName.set(name, ids);
    };
    for (const one of reminders ?? []) note(fieldsOf(one)?.label, fieldsOf(one)?.id);
    for (const line of lines) note(line.name, line.id);

    const standIns = new Map<string, string>();
    for (const [name, ids] of idsByName) {
        const only = ids.size === 1 ? names.get([...ids][0]) : undefined;
        standIns.set(name, only ?? xedOut(name));
    }
    return standIns;
}

/** True for a letter or a digit, in any alphabet. */
function isLetterOrDigit(character: string | undefined): boolean {
    if (character === undefined) return false;
    return character.toLowerCase() !== character.toUpperCase() || (character >= '0' && character <= '9');
}

/**
 * The storage's own words about what went wrong, with any reminder's name
 * they quote replaced by its stand-in. A name is taken out where it stands
 * as whole words, the longest name first, and what has been put in is not
 * gone through again.
 */
function withoutKnownNames(text: string, standIns: ReadonlyMap<string, string>): string {
    const longestFirst = [...standIns.keys()].sort((a, b) => b.length - a.length);
    let out = '';
    let at = 0;
    while (at < text.length) {
        const name = longestFirst.find((one) => text.startsWith(one, at)
            && !isLetterOrDigit(text[at - 1])
            && !isLetterOrDigit(text[at + one.length]));
        if (name === undefined) {
            out += text[at];
            at += 1;
        } else {
            out += standIns.get(name);
            at += name.length;
        }
    }
    return out;
}

/** A reminder as the file carries it: its typed text X-ed out, and its name its stand-in. */
function reminderForSending(item: unknown, names: ReadonlyMap<unknown, string>): unknown {
    const xed = withTextXedOut(item, REMINDER_OWN_TEXT);
    const fields = fieldsOf(xed);
    const standIn = names.get(fieldsOf(item)?.id);
    return fields === null || standIn === undefined ? xed : { ...fields, label: standIn };
}

/**
 * A line of the log as the file carries it. Its `name` becomes the
 * reminder's stand-in; its `item` and its `was` are each a reminder, and go
 * as one; the name
 * inside the words a failed save showed becomes its stand-in; the storage's
 * words lose any name they quote; and any other text that is not the app's
 * own is X-ed out.
 */
function lineForSending(
    line: unknown,
    names: ReadonlyMap<unknown, string>,
    standIns: ReadonlyMap<string, string>,
): unknown {
    const fields = fieldsOf(line);
    if (fields === null) return withTextXedOut(line, LINE_OWN_TEXT);
    return Object.fromEntries(Object.entries(fields).map(([field, value]) => {
        if (field === 'item' || field === 'was') return [field, reminderForSending(value, names)];
        if (typeof value !== 'string') return [field, withTextXedOut(value, LINE_OWN_TEXT, field)];
        if (field === 'name') return [field, names.get(fields.id) ?? xedOut(value)];
        if (field === 'said') return [field, withTappedNameAs(value, (name) => standIns.get(name) ?? xedOut(name))];
        if (field === 'problem') return [field, withoutKnownNames(value, standIns)];
        return [field, withTextXedOut(value, LINE_OWN_TEXT, field)];
    }));
}

/** The Settings as the file carries them: one that holds the person's own words X-ed out, the rest as they are. */
function settingsForSending(settings: Record<string, string | null>): Record<string, string | null> {
    const asTheyAre = new Set(settingNamesWithoutOwnWords());
    return Object.fromEntries(Object.entries(settings).map(([name, value]) =>
        [name, value === null || asTheyAre.has(name) ? value : xedOut(value)]));
}

/** The text of the file made at `now`. What it is handed is left as it was. */
export function logFileText(parts: LogFileParts, now: number): string {
    const lines = everyLineOf(parts.log);
    const names = standInNames(parts.reminders, lines);
    const standIns = standInsByName(parts.reminders, lines, names);
    const forSending = (line: unknown) => lineForSending(line, names, standIns);
    return JSON.stringify({
        // Who made the file, and when, for a person looking at it.
        app: APP_NAME,
        type: LOG_FILE_TYPE,
        madeAt: new Date(now).toISOString(),
        details: parts.details,
        settings: parts.settings === null ? null : settingsForSending(parts.settings),
        reminders: parts.reminders === null ? null : parts.reminders.map((one) => reminderForSending(one, names)),
        log: {
            items: Object.fromEntries(Object.entries(parts.log.items).map(([month, monthLines]) =>
                [month, Array.isArray(monthLines) ? monthLines.map(forSending) : []])),
            app: parts.log.app.map(forSending),
        },
    }, null, 2);
}
