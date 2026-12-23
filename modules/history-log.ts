// The logs: one per page, each a list of lines, newest on top, fifty kept.
//
// Everything that reads or changes a log is here. The taps, the morning roll
// and the Log page all come through these doors, and each log has its own
// queue, so no line is written over. Nothing that happens takes a line off:
// only the person does, or the newest fifty. A line holds what happened, and
// `logLineText` is the one place it is put into words.
//
// Here on its own so the morning roll in the scheduler can write a missed day
// without reaching into the list module, which itself calls the scheduler.
//
// A backup carries every log, each under its saved name. Export saves each as
// it is saved; Replace puts the file's in place of the phone's; and Merge adds
// the file's lines a log does not already have. All three come through here.

import type { BackupData } from './backup-file.ts';
import { savedOrSaid } from './not-saved.ts';
import { phoneStorage, type ReadingStorage, type SavingStorage } from './phone-storage.ts';
import type { ReminderItem, ReminderKind } from './reminder-types.ts';
import {
    createSavedListStore,
    listInText,
    type SavedListRead,
    type SavedListStore,
} from './saved-list-store.ts';
import { appNow } from '../constants/app-clock.ts';
import { dayKeyOf, noonOfDayKey, timeOfDayOf, timeOfDayOrder, timeOfDayText, type TimeOfDay } from '../constants/dates.ts';
import { SAVED, type SavedNameText } from '../constants/saved-names.ts';
import { doneLogDays } from '../scheduler/done-log.ts';

// Each kind's log. Every kind has one, so a new kind without a log is refused.
const LOG_OF: Record<ReminderKind, SavedNameText> = {
    daily: SAVED.dailyLog.name,
    weekly: SAVED.weeklyLog.name,
    monthly: SAVED.monthlyLog.name,
    quarterly: SAVED.quarterlyLog.name,
    yearly: SAVED.yearlyLog.name,
    appointments: SAVED.appointmentsLog.name,
    birthdays: SAVED.birthdaysLog.name,
};

/** The name a kind's log is saved under, for the save that names it. */
export function logNameOf(kind: ReminderKind): SavedNameText {
    return LOG_OF[kind];
}

const LINES_KEPT = 50;

/** What can happen to a reminder, and the word its line says. A Done says none. */
const LOG_WORDS = { done: '', skipped: 'Skipped', missed: 'Missed' } as const;

type LogWord = keyof typeof LOG_WORDS;

/** What a tap writes. A miss is written by the morning roll, and by Un-check after its day. */
export type TapWord = Exclude<LogWord, 'missed'>;

/** One thing that happened to one reminder. */
interface ReminderLine {
    id: string;
    what: LogWord;
    /** The reminder's name when it happened. */
    name: string;
    /** The day the line goes under, in the form `dayKeyOf` writes. */
    day: string;
    /** The time tapped, or the time a missed one was due. Neither when it had none. */
    hour?: number;
    minute?: number;
    /** The day it was due, when it was answered on another day. */
    due?: string;
    /** The person's own note. */
    note: string;
}

/** Stands where lines were that could not be read. */
interface LostLine {
    id: string;
    what: 'lost';
    note: string;
}

export type LogLine = ReminderLine | LostLine;

const LOST_LINE: LostLine = { id: 'lost', what: 'lost', note: '' };

function isDayKey(value: unknown): boolean {
    return typeof value === 'string' && noonOfDayKey(value) !== null;
}

function isLogLine(value: unknown): value is LogLine {
    if (typeof value !== 'object' || value === null) return false;
    const line = value as Record<string, unknown>;
    if (typeof line.id !== 'string' || typeof line.note !== 'string') return false;
    if (line.what === 'lost') return true;
    return typeof line.what === 'string'
        && Object.hasOwn(LOG_WORDS, line.what)
        && typeof line.name === 'string'
        && isDayKey(line.day)
        && (line.due === undefined || isDayKey(line.due))
        && typeof line.hour === typeof line.minute
        && (line.hour === undefined || typeof line.hour === 'number');
}

/**
 * The lines in a log's saved text. A damaged log is started again: the lines
 * that can still be read are kept, and one line stands where the rest were,
 * saying so. A log the phone would not hand over never comes here, so it is
 * left alone.
 */
function linesIn(raw: string): LogLine[] {
    let saved: unknown[];
    try {
        saved = listInText(raw);
    } catch {
        return [LOST_LINE];
    }
    const lines: LogLine[] = [];
    for (const one of saved) {
        if (isLogLine(one)) lines.push(one);
        else if (!lines.some((line) => line.what === 'lost')) lines.push(LOST_LINE);
    }
    return lines;
}

/** A line with no time is placed at the start of its day. */
const START_OF_THE_DAY: TimeOfDay = { hour: 0, minute: 0 };

/** Lines by their day, and on one day by their time. */
function earlierFirst(a: Omit<ReminderLine, 'id'>, b: Omit<ReminderLine, 'id'>): number {
    return a.day.localeCompare(b.day)
        || timeOfDayOrder(timeOfDayOf(a) ?? START_OF_THE_DAY, timeOfDayOf(b) ?? START_OF_THE_DAY);
}

/** Lines newest on top, as a log keeps them. The line standing for lost lines goes last. */
function newestFirst(a: LogLine, b: LogLine): number {
    if (a.what === 'lost' || b.what === 'lost') return Number(a.what === 'lost') - Number(b.what === 'lost');
    return earlierFirst(b, a);
}

/**
 * The lines here with the backup's added, each line once by its own id, newest
 * on top, the newest fifty kept. A line already here is left as it is, and
 * among lines of one moment the ones here keep their place.
 */
function withLinesMerged(lines: LogLine[], incoming: LogLine[]): LogLine[] {
    const have = new Set(lines.map((line) => line.id));
    return [...lines, ...incoming.filter((line) => !have.has(line.id))].sort(newestFirst).slice(0, LINES_KEPT);
}

/** The lines a backup carries for one log, read as the page reads a saved log. Export writes null for one never saved. */
function linesInBackup(text: string | null): LogLine[] {
    return text === null ? [] : linesIn(text);
}

/** The lines with new ones on top, the last one given highest, each with an id of its own. */
function withLinesAdded(lines: LogLine[], added: Omit<ReminderLine, 'id'>[]): LogLine[] {
    const taken = new Set(lines.map((line) => line.id));
    let next = appNow();
    const made = added.map((line): LogLine => {
        while (taken.has(String(next))) next += 1;
        const id = String(next);
        taken.add(id);
        return { id, ...line };
    });
    return [...made.reverse(), ...lines].slice(0, LINES_KEPT);
}

/** The month and day as a log line shows it, the phone's own way: "12/07". */
function shortDate(dayKey: string): string {
    const noon = noonOfDayKey(dayKey);
    return noon === null ? '' : new Date(noon).toLocaleDateString([], { month: '2-digit', day: '2-digit' });
}

/** A line as the Log page shows it: "12/07 | 9:15 AM | Trash | Due 12/05 | Skipped | my note". */
export function logLineText(line: LogLine): string {
    const parts = line.what === 'lost'
        ? ['Earlier log entries could not be read.', line.note]
        : [
            shortDate(line.day),
            timeOfDayText(line),
            line.name,
            line.due === undefined ? '' : `Due ${shortDate(line.due)}`,
            LOG_WORDS[line.what],
            line.note,
        ];
    return parts.filter((part) => part !== '').join(' | ');
}

/** A reminder that was missed, and a moment on each day it was missed. */
export interface MissedReminder {
    item: ReminderItem;
    days: number[];
}

export interface ReminderLogs {
    read(kind: ReminderKind): Promise<SavedListRead<LogLine>>;
    /** Hear of every change to a page's log, as a saved list tells it. Gives back the way to stop. */
    onChange(kind: ReminderKind, heard: () => void): () => void;
    /** Throws when the line cannot be saved. The door for the tap says so. */
    logTap(before: ReminderItem, fire: number | null, what: TapWord, tappedAt: number): Promise<void>;
    logMissed(missed: MissedReminder[]): Promise<void>;
    // The person's own changes on the Log page. One that cannot be saved is
    // said, and the answer is whether it was saved.
    setNote(kind: ReminderKind, id: string, note: string): Promise<boolean>;
    deleteLine(kind: ReminderKind, id: string): Promise<boolean>;
    clear(kind: ReminderKind): Promise<boolean>;
    // The logs' side of a backup. The file names each log by its saved name.
    /**
     * Each log's text as it is saved, by its saved name, for the backup file,
     * and the pages whose log the phone would not hand over, which are left out.
     */
    forBackup(): Promise<{ texts: BackupData; unread: ReminderKind[] }>;
    /**
     * Put the file's logs in place of the phone's, each in its own turn and
     * without reading what is there, so a damaged one is mended. One the file
     * does not carry is left as it is. One that cannot be saved does not keep
     * the others from going in, and is then thrown: the Backup page says so.
     */
    replaceFrom(data: BackupData): Promise<void>;
    /**
     * Add the file's lines each log does not already have. One the file does
     * not carry, or carries empty, is left alone. The answer names the pages
     * whose log could not take its lines, for the Backup page to say.
     */
    mergeFrom(data: BackupData): Promise<ReminderKind[]>;
}

/** Each log the file carries, with its lines. */
function logsCarriedIn(data: BackupData): { kind: ReminderKind; lines: LogLine[] }[] {
    return (Object.entries(LOG_OF) as [ReminderKind, string][])
        .filter(([, name]) => name in data)
        .map(([kind, name]) => ({ kind, lines: linesInBackup(data[name]) }));
}

/** The first failure among settled work, or nothing when all of it went. */
function firstFailure(settled: PromiseSettledResult<unknown>[]): unknown {
    return settled.find((one): one is PromiseRejectedResult => one.status === 'rejected')?.reason;
}

/** The logs over any storage, so the tests can hand them a stand-in. */
export function createReminderLogs(storage: ReadingStorage & SavingStorage): ReminderLogs {
    const logs = Object.fromEntries(
        Object.entries(LOG_OF).map(([kind, name]) => [kind, createSavedListStore(storage, name, linesIn)]),
    ) as Record<ReminderKind, SavedListStore<LogLine>>;

    return {
        read: (kind) => logs[kind].read(),

        onChange: (kind, heard) => logs[kind].onChange(heard),

        /**
         * Write a Done or a Skip on the reminder's own page log, the two
         * exactly alike: under the day it was tapped, with the time it was
         * tapped, and the day it was due when that differs. `before` is the
         * reminder as it was when tapped.
         */
        async logTap(before, fire, what, tappedAt) {
            const tapped = new Date(tappedAt);
            const days = doneLogDays(fire, tappedAt);
            await logs[before.kind].change((lines) => withLinesAdded(lines, [{
                what,
                name: before.label,
                day: dayKeyOf(days.on),
                hour: tapped.getHours(),
                minute: tapped.getMinutes(),
                ...(days.due === null ? {} : { due: dayKeyOf(days.due) }),
                note: '',
            }]));
        },

        /**
         * Write each missed day as a line on the reminder's own page log,
         * dated the day it was missed, with the time it was due, the latest on
         * top. A log that cannot be written does not keep the others from
         * theirs, and is quiet: the missed days are already saved on the
         * reminders.
         */
        async logMissed(missed) {
            const byKind = new Map<ReminderKind, Omit<ReminderLine, 'id'>[]>();
            for (const { item, days } of missed) {
                const lines = days.map((day) => ({
                    what: 'missed' as const,
                    name: item.label,
                    day: dayKeyOf(day),
                    ...timeOfDayOf(item),
                    note: '',
                }));
                byKind.set(item.kind, [...(byKind.get(item.kind) ?? []), ...lines]);
            }
            await Promise.allSettled([...byKind].map(([kind, added]) =>
                logs[kind].change((lines) => withLinesAdded(lines, added.sort(earlierFirst)))));
        },

        setNote: (kind, id, note) => savedOrSaid(() =>
            logs[kind].change((lines) => lines.map((line) => line.id === id ? { ...line, note } : line)), LOG_OF[kind]),

        deleteLine: (kind, id) => savedOrSaid(() =>
            logs[kind].change((lines) => lines.filter((line) => line.id !== id)), LOG_OF[kind]),

        clear: (kind) => savedOrSaid(() => logs[kind].change(() => []), LOG_OF[kind]),

        async forBackup() {
            const texts: BackupData = {};
            const unread: ReminderKind[] = [];
            const entries = Object.entries(LOG_OF) as [ReminderKind, string][];
            const reads = await Promise.all(entries.map(([kind]) => logs[kind].read()));
            // In the pages' own order, whatever order the reads came back in.
            entries.forEach(([kind, name], at) => {
                const saved = reads[at];
                if (saved.failed) unread.push(kind);
                else texts[name] = saved.raw;
            });
            return { texts, unread };
        },

        async replaceFrom(data) {
            const failure = firstFailure(await Promise.allSettled(
                logsCarriedIn(data).map(({ kind, lines }) => logs[kind].putInPlace(lines)),
            ));
            if (failure !== undefined) throw failure;
        },

        async mergeFrom(data) {
            const carried = logsCarriedIn(data).filter(({ lines }) => lines.length > 0);
            const settled = await Promise.allSettled(carried.map(({ kind, lines }) =>
                logs[kind].change((here) => withLinesMerged(here, lines))));
            return carried.filter((_, at) => settled[at].status === 'rejected').map(({ kind }) => kind);
        },
    };
}

/** The app's logs, on this phone. */
export const reminderLogs = createReminderLogs(phoneStorage);
