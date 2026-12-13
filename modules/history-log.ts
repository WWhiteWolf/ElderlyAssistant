// The logs: one per page, each a list of lines, newest on top, fifty kept.
//
// Here on its own so the morning roll in the scheduler can write a missed day
// without reaching into the list module, which itself calls the scheduler.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReminderItem, ReminderKind } from './reminder-types';
import { sameCalendarDay, twentyFourHourTime } from '../constants/dates';
import { SAVED } from '../constants/saved-names';
import { doneLogDays } from '../scheduler/done-log';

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

/**
 * Take back the "Missed" line the morning roll wrote for this reminder on
 * this day (piece 5b). A late Done is taken, not missed, so the log never
 * says both (Patrick, #151-new). The line is found by its day, its name and
 * the word Missed, which is how the roll wrote it. Nothing else is touched.
 */
async function takeBackMissedLine(historyKey: string, sched: string, on: Date): Promise<void> {
    const saved = await AsyncStorage.getItem(historyKey);
    if (!saved) return;
    const existing: HistoryEntry[] = JSON.parse(saved);
    const date = logDate(on);
    const index = existing.findIndex((one) => one.what === 'Missed' && one.sched === sched && one.date === date);
    if (index < 0) return;
    existing.splice(index, 1);
    await AsyncStorage.setItem(historyKey, JSON.stringify(existing));
}

/** A Done line has no word of its own; a Skip's says Skipped. */
export type TapWord = '' | 'Skipped';

/**
 * Write a Done or a Skip on the reminder's own page log, the two exactly
 * alike: under the day it was tapped, with the time it was
 * tapped, and the day it was due when that differs. The time it was for is no
 * longer missed, so its "Missed" line comes off. `before` is the reminder as
 * it was when tapped.
 */
export async function logTap(before: ReminderItem, fire: number | null, what: TapWord, tappedAt: number): Promise<void> {
    const key = historyKeyFor(before.kind);
    const tapped = new Date(tappedAt);
    const days = doneLogDays(fire, tappedAt);
    await writeHistoryLines(key, [{
        clockTime: twentyFourHourTime(tapped.getHours(), tapped.getMinutes()),
        sched: before.label,
        what,
        on: new Date(days.on),
        ...(days.due !== null ? { due: new Date(days.due) } : {}),
    }]);
    if (fire !== null && (before.missedDays ?? []).some((day) => sameCalendarDay(day, fire))) {
        await takeBackMissedLine(key, before.label, new Date(fire));
    }
}
