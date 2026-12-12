// The logs: one per page, each a list of lines, newest on top, fifty kept.
//
// Here on its own so the morning roll in the scheduler can write a missed day
// without reaching into the list module, which itself calls the scheduler.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReminderKind } from './reminder-types';
import { SAVED } from '../constants/saved-names';

// Each kind's log. Every kind has one, so a new kind without a log is refused.
const LOG_OF: Record<ReminderKind, string> = {
    daily: SAVED.dailyLog.name,
    weekly: SAVED.weeklyLog.name,
    monthly: SAVED.monthlyLog.name,
    quarterly: SAVED.quarterlyLog.name,
    yearly: SAVED.yearlyLog.name,
    appointments: SAVED.appointmentsLog.name,
    birthdays: SAVED.birthdaysLog.name,
    bucketlist: SAVED.bucketListLog.name,
};

// Which log this kind writes.
export function historyKeyFor(kind: ReminderKind): string {
    return LOG_OF[kind];
}

interface HistoryEntry {
    id: string;
    date: string;
    sched: string;
    actual: string;
    what?: string;
    note?: string;
    /** The day it was due, when a Done was tapped on another day (167-new). */
    due?: string;
}

/** One line to add: the clock time, the label, what happened, and its day. */
export interface HistoryLine {
    clockTime: string;
    sched: string;
    what: string;
    /** The day the line is for. A missed day carries its own (piece 5a). */
    on: Date;
    /** The day it was due, when a Done was tapped on another day (167-new). */
    due?: Date;
}

const LINES_KEPT = 50;

/** The log's month and day, as every line writes it. */
function logDate(on: Date): string {
    return on.toLocaleDateString([], { month: '2-digit', day: '2-digit' });
}

// Add lines to one log in one write, in the order given, the last one on top.
export async function writeHistoryLines(historyKey: string, lines: HistoryLine[]): Promise<void> {
    if (lines.length === 0) return;
    const saved = await AsyncStorage.getItem(historyKey);
    const existing: HistoryEntry[] = saved ? JSON.parse(saved) : [];
    const stamp = Date.now();
    const added: HistoryEntry[] = lines.map((line, index) => ({
        id: lines.length === 1 ? stamp.toString() : `${stamp}-${index}`,
        date: logDate(line.on),
        sched: line.sched,
        actual: line.clockTime,
        what: line.what,
        note: '',
        ...(line.due ? { due: logDate(line.due) } : {}),
    }));
    await AsyncStorage.setItem(
        historyKey,
        JSON.stringify([...added.reverse(), ...existing].slice(0, LINES_KEPT)),
    );
}

// One line on this log, Done unless `what` says otherwise. The caller
// passes the clock time so a page can write now and a banner can write the
// fire time. Cap 50. The label is the line's sched, as the list already
// writes it. A Skip writes Skipped in `what`, the line's note.
export async function writeHistoryEntry(
    historyKey: string,
    clockTime: string,
    sched: string,
    what = '',
    on: Date = new Date(),
    due?: Date,
): Promise<void> {
    await writeHistoryLines(historyKey, [{ clockTime, sched, what, on, due }]);
}

/**
 * Take back the "Missed" line the morning roll wrote for this reminder on
 * this day (piece 5b). A late Done is taken, not missed, so the log never
 * says both (Patrick, #151-new). The line is found by its day, its name and
 * the word Missed, which is how the roll wrote it. Nothing else is touched.
 */
export async function takeBackMissedLine(historyKey: string, sched: string, on: Date): Promise<void> {
    const saved = await AsyncStorage.getItem(historyKey);
    if (!saved) return;
    const existing: HistoryEntry[] = JSON.parse(saved);
    const date = logDate(on);
    const index = existing.findIndex((one) => one.what === 'Missed' && one.sched === sched && one.date === date);
    if (index < 0) return;
    existing.splice(index, 1);
    await AsyncStorage.setItem(historyKey, JSON.stringify(existing));
}
