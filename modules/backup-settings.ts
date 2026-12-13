import { savedNamesWhereBackup } from '../constants/saved-names.ts';
import type { BackupData } from './backup-file.ts';

/** The one list of Settings names that a backup carries, read from the saved names. */
export const BACKUP_SETTING_NAMES = savedNamesWhereBackup('setting');

export interface KeyValueStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
}

/** What Replace puts on the phone, by saved name. Null takes the thing off. */
export type Restore = Record<string, string | null>;

export async function readBackupSettings(
    storage: Pick<KeyValueStorage, 'getItem'>,
): Promise<BackupData> {
    const out: BackupData = {};
    for (const key of BACKUP_SETTING_NAMES) {
        out[key] = await storage.getItem(key);
    }
    return out;
}

/**
 * What Replace makes of the Settings in a backup file, by saved name. One the
 * file carries empty comes off the phone, and one it does not carry is left out.
 */
export function settingsFromBackup(data: BackupData): Restore {
    const out: Restore = {};
    for (const key of BACKUP_SETTING_NAMES) {
        if (!(key in data)) continue;
        const value = data[key];
        out[key] = typeof value === 'string' && value !== '' ? value : null;
    }
    return out;
}
