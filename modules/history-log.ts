// The logs: one per page, each a list of lines, newest on top, fifty kept.
//
// Here on its own so the morning roll in the scheduler can write a missed day
// without reaching into the list module, which itself calls the scheduler.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReminderKind } from './reminder-types';

// Which log this kind writes.
export function historyKeyFor(kind: ReminderKind): string | null {
    if (kind === 'daily') return 'daily_history';
    if (kind === 'weekly') return 'weekly_history';
    if (kind === 'monthly') return 'monthly_history';
    if (kind === 'quarterly') return 'quarterly_history';
    if (kind === 'yearly') return 'yearly_history';
    if (kind === 'appointments') return 'appointments_history';
    if (kind === 'birthdays') return 'birthdays_history';
    if (kind === 'bucketlist') return 'bucket_list_history';
    return null;
}

interface HistoryEntry {
    id: string;
    date: string;
    sched: string;
    actual: string;
    what?: string;
    note?: string;
}

/** One line to add: the clock time, the label, what happened, and its day. */
export interface HistoryLine {
    clockTime: string;
    sched: string;
    what: string;
    /** The day the line is for. A missed day carries its own (piece 5a). */
    on: Date;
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
): Promise<void> {
    await writeHistoryLines(historyKey, [{ clockTime, sched, what, on: new Date() }]);
}
