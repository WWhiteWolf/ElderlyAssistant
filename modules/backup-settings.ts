import { savedNamesWhereBackup } from '../constants/saved-names.ts';

/** The one list of Settings names that a backup carries, read from the saved names. */
export const BACKUP_SETTING_NAMES = savedNamesWhereBackup('setting');

export interface KeyValueStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
}

export async function readBackupSettings(
    storage: KeyValueStorage,
): Promise<Record<string, string | null>> {
    const out: Record<string, string | null> = {};
    for (const key of BACKUP_SETTING_NAMES) {
        out[key] = await storage.getItem(key);
    }
    return out;
}

/** Write Settings from a backup file. Keys the file does not carry are left as they are. */
export async function writeReplacedBackupSettings(
    storage: KeyValueStorage,
    data: Record<string, string | null | undefined>,
): Promise<void> {
    for (const key of BACKUP_SETTING_NAMES) {
        if (!(key in data)) continue;
        const value = data[key];
        if (typeof value === 'string' && value !== '') {
            await storage.setItem(key, value);
        } else {
            await storage.removeItem(key);
        }
    }
}
