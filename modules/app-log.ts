// The App's log: a plain record of who did what and when, for the
// oddballs. It is never shown. Its ruling is in `docs/rulings.md`; its
// design is in `docs/designed-implementation.md` under "The App's log".
//
// Two records. What happened to a reminder is kept thirteen months, one
// month to a pocket, so a Yearly still has its last one and a tap only
// ever rewrites the month it is in. What the app itself did is kept two
// weeks in one pocket, trimmed as it is written. When the log cannot be
// read or written, the app carries on as it does without it, and nothing
// the person does is held up: every write is quiet.
//
// One thing looks in it: Claude, when Patrick sends it to have a fault
// found. Export gathers the whole log into the backup file under the one
// name `SAVED.appLog`; Replace leaves the phone's log as it is. A person
// sends it to Patrick from Feedback, in a file of its own with what they
// typed X-ed out; that file is made in `modules/app-log-file.ts`.

import { dayKeyOf } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';
import { phoneStorage, type KeyValueStorage } from './phone-storage.ts';
import type { ReminderItem, ReminderKind } from './reminder-types.ts';
import { createTurns } from './turns.ts';

/** Where an act came from: an alert's button, a page, or the app's own working. */
export type ActFrom = 'alert' | 'page' | 'app';

/** Where a tap's line says it came from: the alert's button, or else a page. */
export function actFromOf(tap: 'list' | 'alert'): ActFrom {
    return tap === 'alert' ? 'alert' : 'page';
}

/** What happened to one reminder. Kept thirteen months. */
export interface ItemLine {
    /** When it happened. */
    at: number;
    /** Which reminder it was, by its own id. */
    id: string;
    /** Its kind, left off where the act cannot know it (an alert's OK), or where the kind is no longer one the app has (a Bucket List line deleted on opening). */
    kind?: ReminderKind;
    /** Its name then. */
    name: string;
    what: 'made' | 'changed' | 'deleted' | 'done' | 'uncheck' | 'skip'
        | 'snooze' | 'delay' | 'ok' | 'miss-deleted' | 'missed';
    /** The time it was due, when the act was about one. */
    due?: number;
    from: ActFrom;
    /** Where a push-back moved it to. */
    until?: number;
    /**
     * The reminder whole, as it was saved, on a made or a changed line: its
     * kind, its day and time, its settings and its options.
     */
    item?: ReminderItem;
    /**
     * The reminder whole, as it was until then, on a changed line and on a
     * deleted one. With `item`, the log shows how a reminder was set on the
     * day of a fault, whatever was done to it afterward.
     */
    was?: ReminderItem;
}

/**
 * What the app itself did. Kept two weeks. Every save the person makes
 * writes one, `saved` or `not-saved`, from the one door in
 * `modules/not-saved.ts`.
 */
export interface AppLine {
    at: number;
    what: 'opened' | 'alert-set' | 'alert-off' | 'saved' | 'not-saved'
        | 'replace' | 'merge' | 'export' | 'export-failed' | 'send' | 'send-failed' | 'fault';
    /** The reminder an alert line is for, and its name. */
    id?: string;
    name?: string;
    /** When an alert it set will speak. */
    speaksAt?: number;
    /** The alert is an early reminder. */
    early?: boolean;
    /** What was saved, by the name it is saved under; or which kind of fault. */
    which?: string;
    /** The words the person was shown when a save failed. */
    said?: string;
    /**
     * What went wrong, in the phone's own words: on a save that failed, and
     * on an Export or a sending of the log that failed.
     */
    problem?: string;
    /**
     * What went wrong writing a backup into a folder the person chose, in
     * the phone's own words. They may name that folder, which is the
     * person's, so this is not `problem` and not among the fields whose text
     * is the app's own: the file sent from Feedback X-es it out, and a
     * backup carries it whole.
     */
    folderProblem?: string;
    /** How many reminders Merge brought in. */
    count?: number;
}

/**
 * The fields of a line whose text is the app's own and never typed by the
 * person. A line's `name` is the reminder's name, `said` holds it inside the
 * app's words, and `problem` is the phone's words; the file sent from
 * Feedback deals with each of those three, keeps the text in these, and
 * X-es out any other.
 */
export const LINES_OWN_TEXT_FIELDS = ['id', 'kind', 'what', 'from', 'which'] as const satisfies
    readonly (keyof ItemLine | keyof AppLine)[];

/** What went wrong, in the words of whatever failed, for a line's `problem`. */
export function problemText(problem: unknown): string {
    return problem instanceof Error ? problem.message : String(problem);
}

/** The whole log: what happened to the reminders, by month, oldest first, and what the app did. */
export interface GatheredLog {
    items: Record<string, ItemLine[]>;
    app: AppLine[];
}

/** How many months of item lines are kept: this month and twelve back. */
const MONTHS_KEPT = 13;
/** How far past the kept months the opening sweep reaches, for a phone left unopened. */
const MONTHS_SWEPT = 26;
/** How long app lines are kept. */
const APP_LINES_KEPT_MS = 14 * 24 * 60 * 60 * 1000;

/** The month a moment is in, such as 2026-12. */
function monthKeyOf(at: number): string {
    return dayKeyOf(at).slice(0, 7);
}

/** The month key `back` months before `now`. Mid-month noon dodges month-length edges. */
function monthKeyBack(now: number, back: number): string {
    const day = new Date(now);
    return monthKeyOf(new Date(day.getFullYear(), day.getMonth() - back, 15, 12).getTime());
}

/** The pocket one month of item lines is saved under. */
function itemsPocketName(monthKey: string): string {
    return `${SAVED.appLog.name}_items_${monthKey}`;
}

/** The pocket the app lines are saved under. */
const APP_POCKET_NAME = `${SAVED.appLog.name}_app`;

/** The lines in a pocket's saved text, or none when it is empty or damaged. */
function linesIn<T>(raw: string | null): T[] {
    if (raw === null) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
        return [];
    }
}

export interface AppLog {
    /** Write what happened to a reminder. Quiet when it cannot be. */
    itemLine(line: ItemLine): Promise<void>;
    /** Write what the app did, dropping app lines past two weeks. Quiet when it cannot be. */
    appLine(line: AppLine): Promise<void>;
    /** The opening's line, and the sweep of item pockets past thirteen months. */
    opened(now: number): Promise<void>;
    /** The whole log, for the file sent from Feedback. Empty when it cannot be read. */
    lines(now: number): Promise<GatheredLog>;
    /** The whole log as one text, for the backup file. */
    gathered(now: number): Promise<string>;
}

/** The log over any storage, so the Mac tests hand in a stand-in. */
export function createAppLog(storage: KeyValueStorage): AppLog {
    const takeTurn = createTurns();

    const quietly = (work: () => Promise<void>): Promise<void> =>
        takeTurn(work).catch(() => undefined);

    const writeAppLine = (line: AppLine): Promise<void> => quietly(async () => {
        const kept = linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME))
            .filter((one) => one.at > line.at - APP_LINES_KEPT_MS);
        await storage.setItem(APP_POCKET_NAME, JSON.stringify([...kept, line]));
    });

    const gatherLines = (now: number): Promise<GatheredLog> => takeTurn(async () => {
        const items: Record<string, ItemLine[]> = {};
        for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
            const key = monthKeyBack(now, back);
            const lines = linesIn<ItemLine>(await storage.getItem(itemsPocketName(key)));
            if (lines.length > 0) items[key] = lines;
        }
        return { items, app: linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME)) };
    }).catch(() => ({ items: {}, app: [] }));

    return {
        itemLine: (line) => quietly(async () => {
            const pocket = itemsPocketName(monthKeyOf(line.at));
            const lines = linesIn<ItemLine>(await storage.getItem(pocket));
            await storage.setItem(pocket, JSON.stringify([...lines, line]));
        }),

        appLine: writeAppLine,

        async opened(now) {
            await writeAppLine({ at: now, what: 'opened' });
            await quietly(async () => {
                for (let back = MONTHS_KEPT; back <= MONTHS_SWEPT; back++) {
                    await storage.removeItem(itemsPocketName(monthKeyBack(now, back)));
                }
            });
        },

        lines: gatherLines,

        gathered: async (now) => JSON.stringify(await gatherLines(now)),
    };
}

/** The App's log, on this phone. */
export const appLog = createAppLog(phoneStorage);
