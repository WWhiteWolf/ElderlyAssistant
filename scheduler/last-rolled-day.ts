// The day the reminder list was last rolled over.
//
// It is saved in the one fixed form, 2026-12-10, so a change of the phone's
// region setting changes nothing. A backup carries it under the same name and
// in the same form. Every read and write of it goes through this file: the
// roll in `scheduler.ts`, and the backup's export and restore.

import AsyncStorage from '@react-native-async-storage/async-storage';

/** Where the last-rolled day is kept, and its name in a backup. */
export const LAST_ROLLED_DAY_KEY = 'reminder_last_rolled_day';

/** The last day the list was rolled over, or nothing when it has never been rolled. */
export async function readLastRolledDay(): Promise<string | null> {
    return AsyncStorage.getItem(LAST_ROLLED_DAY_KEY);
}

/** Write down the day the list has just been rolled over. */
export async function writeLastRolledDay(dayKey: string): Promise<void> {
    await AsyncStorage.setItem(LAST_ROLLED_DAY_KEY, dayKey);
}

/** Replace takes the backup's day. A backup without one leaves the list as never rolled. */
export async function replaceLastRolledDay(fromBackup: unknown): Promise<void> {
    if (typeof fromBackup === 'string') await writeLastRolledDay(fromBackup);
    else await AsyncStorage.removeItem(LAST_ROLLED_DAY_KEY);
}

/** Merge takes the backup's day only when this phone's list has never been rolled. */
export async function mergeLastRolledDay(fromBackup: unknown): Promise<void> {
    if (typeof fromBackup !== 'string' || await readLastRolledDay() !== null) return;
    await writeLastRolledDay(fromBackup);
}
