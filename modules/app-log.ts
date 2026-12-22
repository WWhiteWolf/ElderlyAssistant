// The app's own log: a plain record of who did what and when, for the
// oddballs. It is never shown. Its ruling is in `docs/rulings.md`; its
// design is in `docs/designed-implementation.md` under "The app's own log".
//
// Two records. What happened to a reminder is kept thirteen months, one
// month to a pocket, so a Yearly still has its last one and a tap only
// ever rewrites the month it is in. What the app itself did is kept two
// weeks in one pocket, trimmed as it is written. When the log cannot be
// read or written, the app carries on as it does without it, and nothing
// the person does is held up: every write is quiet.
//
// Two things look in it: Replace from a backup, for the Dones and
// Un-checks made since the backup was made, and Claude, when Patrick
// sends it to have a fault found. Export gathers the whole log into the
// backup file under the one name `SAVED.appLog`; Replace leaves the
// phone's log as it is.

import { dayKeyOf } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';
import { phoneStorage, type KeyValueStorage } from './phone-storage.ts';
import type { ReminderItem, ReminderKind } from './reminder-types.ts';
import { doneTapped, unchecked } from './taps.ts';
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
    /** Its kind, left off where the act cannot know it (an alert's OK). */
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
}

/** What the app itself did. Kept two weeks. */
export interface AppLine {
    at: number;
    what: 'opened' | 'alert-set' | 'alert-off' | 'settings-change'
        | 'replace' | 'merge' | 'export' | 'fault';
    /** The reminder an alert line is for, and its name. */
    id?: string;
    name?: string;
    /** When an alert it set will speak. */
    speaksAt?: number;
    /** The alert is an early reminder. */
    early?: boolean;
    /** Which Settings time it was, or which kind of fault. */
    which?: string;
    /** How many reminders Merge brought in. */
    count?: number;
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
    /** Every item line since `after`, oldest first, for Replace's put-back. */
    itemLinesSince(after: number): Promise<ItemLine[]>;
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

        itemLinesSince: (after) => takeTurn(async () => {
            const now = Date.now();
            const lines: ItemLine[] = [];
            for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
                const key = monthKeyBack(now, back);
                if (key < monthKeyOf(after)) continue;
                lines.push(...linesIn<ItemLine>(await storage.getItem(itemsPocketName(key))));
            }
            return lines.filter((line) => line.at > after).sort((a, b) => a.at - b.at);
        }).catch(() => []),

        gathered: (now) => takeTurn(async () => {
            const items: Record<string, ItemLine[]> = {};
            for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
                const key = monthKeyBack(now, back);
                const lines = linesIn<ItemLine>(await storage.getItem(itemsPocketName(key)));
                if (lines.length > 0) items[key] = lines;
            }
            return JSON.stringify({
                items,
                app: linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME)),
            });
        }).catch(() => JSON.stringify({ items: {}, app: [] })),
    };
}

/**
 * The saved list with the Dones and Un-checks in `lines` replayed, in their
 * order, through the same taps as the originals, each with its own time
 * (Patrick). One that no longer fits its reminder is quietly left out, and
 * so is a line about a reminder the list does not hold. Replaying the same
 * lines twice lands on the same result. Replace's put-back is the one
 * caller. An Un-check replayed takes its Done back and lists no miss: a
 * restored list claims no miss from the days since its backup was made.
 */
export function withTapsReplayed(items: ReminderItem[], lines: ItemLine[]): ReminderItem[] {
    let next = items;
    for (const line of lines) {
        if (line.what !== 'done' && line.what !== 'uncheck') continue;
        next = next.map((one) => {
            if (one.id !== line.id) return one;
            if (line.what === 'uncheck') return unchecked(one, line.at);
            const tapped = doneTapped(one, line.due ?? null, line.at, 'list');
            return tapped === null ? one : tapped.item;
        });
    }
    return next;
}

/** The app's own log, on this phone. */
export const appLog = createAppLog(phoneStorage);
