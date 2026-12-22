// Restoring from a backup: reading the file, Replace, and Merge.
//
// The Backup page asks and says what happened; what happens is here. The
// phone's own work is handed in, so the Mac tests run the same steps.
//
// Replace is for a fresh start: it works out everything it will put on the
// phone before it changes anything, then puts the whole backup in place of
// what is there. Merge is for a phone that already has things: one change to
// the saved list, like any other, and then each log takes the lines it does
// not have.

import { dayKeyOf } from '../constants/dates.ts';
import { SAVED, ownWayByName, savedNamesWhereBackup } from '../constants/saved-names.ts';
import { sanitizeCurrentReminderItems, type CheckedReminderList } from '../scheduler/translators/translate.ts';
import { dataInBackupFile, type BackupData, type BackupFileProblem } from './backup-file.ts';
import { settingsFromBackup, type Restore } from './backup-settings.ts';
import { homeArrangementFromBackup, homeOrderText } from './home-badges.ts';
import { oneTimesAsAppointmentsIn } from './one-time-to-appointment.ts';
import type { KeyValueStorage } from './phone-storage.ts';
import type { ReminderItem, ReminderKind } from './reminder-types.ts';
import { SavedListUnread, listInText, textOfList } from './saved-list-store.ts';
import type { TakeTurn } from './turns.ts';

/** A backup that has been read and checked, ready to Replace or Merge. */
export interface CheckedBackup {
    data: BackupData;
    /** The reminders Replace and Merge put in: each one the app knows. */
    reminderItems: ReminderItem[];
    /**
     * The name of each reminder in the file that the app does not know, which
     * is left out; null for one with no name. The page names them before
     * Replace or Merge is tapped.
     */
    leftOutNames: (string | null)[];
}

/** Why a file cannot be restored. The last is a reminder list that cannot be read. */
export type BackupProblem = BackupFileProblem | 'unreadableReminders';

function remindersIn(raw: unknown, now: number): CheckedReminderList | null {
    // Export writes null for a list that was never saved. A file with no list
    // at all is not one of ours to put in place of the phone's.
    if (raw === null) return { kept: [], leftOut: [] };
    if (typeof raw !== 'string') return null;
    try {
        // A backup's One Times become Appointments before the check.
        return sanitizeCurrentReminderItems(oneTimesAsAppointmentsIn(listInText(raw), now), now);
    } catch {
        return null;
    }
}

/** The name a left-out entry was saved with, or nothing when it has none. */
function leftOutNameOf(entry: unknown): string | null {
    if (!entry || typeof entry !== 'object') return null;
    const label = (entry as { label?: unknown }).label;
    return typeof label === 'string' && label.trim() !== '' ? label.trim() : null;
}

/**
 * Read a backup file and check it, or say why it cannot be used. A reminder
 * the app does not know is left out, and the rest are kept.
 */
export function readBackup(text: string, now: number): CheckedBackup | BackupProblem {
    const data = dataInBackupFile(text);
    if (typeof data === 'string') return data;
    const list = remindersIn(data[SAVED.reminderList.name], now);
    if (list === null) return 'unreadableReminders';
    return {
        data,
        reminderItems: list.kept,
        leftOutNames: list.leftOut.map(leftOutNameOf),
    };
}

/**
 * Everything Replace writes to the phone's storage, by saved name. The logs
 * go in by their own door and are not here. The list starts from the day of
 * the restore: the days since the backup was made are not called missed,
 * since what was done on them is not in the file.
 */
export function restoreOf(backup: CheckedBackup, now: number): Restore {
    const arrangement = homeArrangementFromBackup(backup.data[SAVED.homeOrder.name]);
    const restore: Restore = {};
    // The list is first, so when there is no room for it nothing has changed.
    const ownWay = ownWayByName<string | undefined>({
        reminderList: textOfList(backup.reminderItems),
        homeOrder: arrangement ? homeOrderText(arrangement) : undefined,
        // Replace leaves the phone's own record as it is: it is the app's
        // account of this phone, for fault-finding, and never shown.
        appLog: undefined,
    });
    for (const [name, value] of Object.entries(ownWay)) {
        // What the file has no answer for is left as it is on the phone.
        if (value !== undefined) restore[name] = value;
    }
    Object.assign(restore, settingsFromBackup(backup.data));
    for (const name of savedNamesWhereBackup('today')) restore[name] = dayKeyOf(now);
    for (const name of savedNamesWhereBackup('cleared')) restore[name] = null;
    return restore;
}

/** The phone's own work that Replace needs done. */
export interface ReplaceWork {
    /** Finish the day for the list that is there, so what it missed is on the logs. */
    rollDay(): Promise<unknown>;
    /** Wait for any change to the saved list, and hold the next one. */
    inListTurn: TakeTurn;
    /** Where everything is saved. */
    storage: Pick<KeyValueStorage, 'setItem' | 'removeItem'>;
    /** Put the file's logs in place of the phone's, each in its own turn. */
    putLogs(data: BackupData): Promise<void>;
    /** Put the typed holiday dates in place, in their own turn, with the app's copy. Null takes them off. */
    putHolidayDates(text: string | null): Promise<void>;
    /** Bring the phone's alerts up to date. */
    setAlerts(): Promise<void>;
}

/**
 * Put a backup in place of what is on the phone. It never asks for the list
 * that is there, so it can mend one that is damaged. The answer is whether
 * everything went in; when it did not, Replace can be done again.
 */
export async function replaceWith(backup: CheckedBackup, now: number, work: ReplaceWork): Promise<boolean> {
    await work.rollDay();
    // The logs and the typed holiday dates are each kept through a queue of
    // their own, so they go in by their own doors, after the rest; everything
    // else is written here.
    const { [SAVED.holidayDates.name]: holidayDates, ...written } = restoreOf(backup, now);
    let allIn = true;
    try {
        await work.inListTurn(async () => {
            for (const [name, value] of Object.entries(written)) {
                if (value === null) await work.storage.removeItem(name);
                else await work.storage.setItem(name, value);
            }
        });
        await work.putLogs(backup.data);
        if (holidayDates !== undefined) await work.putHolidayDates(holidayDates);
    } catch {
        allIn = false;
    }
    // Once, and after everything is in: the alerts stand on the reminder
    // times and the holiday dates as well as on the list. Done even when
    // something did not go in, so the alerts match what is there.
    await work.setAlerts();
    return allIn;
}

/** The list with the backup's reminders that are not already in it added at the end. */
export function mergeReminderLists(current: ReminderItem[], incoming: ReminderItem[]): ReminderItem[] {
    const have = new Set(current.map((one) => one.id));
    return [...current, ...incoming.filter((one) => !have.has(one.id))];
}

/**
 * How a Merge came out. Every answer but 'merged' means nothing was changed,
 * and says why: the list could not be read, or it could not be saved. A
 * merge names the pages whose log could not take the backup's lines.
 */
export type MergeOutcome =
    | { outcome: 'merged'; logsNotTaken: ReminderKind[] }
    | { outcome: 'unread' }
    | { outcome: 'notSaved' };

/** The phone's own work that Merge needs done. */
export interface MergeWork {
    /** Make one change to the saved list. Throws when it cannot. */
    changeList(patch: (items: ReminderItem[]) => ReminderItem[]): Promise<unknown>;
    /** Add the file's lines each log does not have. Answers the pages whose log could not take them. */
    mergeLogs(data: BackupData): Promise<ReminderKind[]>;
}

/**
 * Add what a backup has and the phone does not: the reminders first, as one
 * change to the saved list, and then each log's lines. The logs are not
 * touched when the list could not be changed.
 */
export async function mergeWith(backup: CheckedBackup, work: MergeWork): Promise<MergeOutcome> {
    try {
        await work.changeList((current) => mergeReminderLists(current, backup.reminderItems));
    } catch (problem) {
        return { outcome: problem instanceof SavedListUnread ? 'unread' : 'notSaved' };
    }
    return { outcome: 'merged', logsNotTaken: await work.mergeLogs(backup.data) };
}
