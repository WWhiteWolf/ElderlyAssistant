// The day the reminder list was last rolled over.
//
// It is saved in the one fixed form, 2026-12-10, so a change of the phone's
// region setting changes nothing. The roll in `scheduler.ts` reads and writes it
// here. A backup does not carry it: a restored list starts from the day of the
// restore, which `modules/backup-restore.ts` writes with the rest of it.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAVED } from '../constants/saved-names.ts';

/** The last day the list was rolled over, or nothing when it has never been rolled. */
export async function readLastRolledDay(): Promise<string | null> {
    return AsyncStorage.getItem(SAVED.lastRolledDay.name);
}

/** Write down the day the list has just been rolled over. */
export async function writeLastRolledDay(dayKey: string): Promise<void> {
    await AsyncStorage.setItem(SAVED.lastRolledDay.name, dayKey);
}
