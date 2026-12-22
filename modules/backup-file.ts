// The backup file itself: how one is written, and how one is read back.
//
// Plain, so the Mac tests load it.

import { APP_NAME } from '../constants/page-names.ts';

// Bump this only when the backup shape changes, so Restore can reject a file
// whose shape this version does not understand.
export const BACKUP_VERSION = 3;

const BACKUP_TYPE = 'remember-backup';

/** What a backup carries, each thing by its saved name. */
export type BackupData = Record<string, string | null>;

/** Why a file cannot be used: not a backup file, not this app's, or another version's. */
export type BackupFileProblem = 'unreadable' | 'notOurs' | 'otherVersion';

/** The text of a backup file made at `now`. */
export function backupFileText(data: BackupData, now: Date): string {
    const backup = {
        // Who wrote the file, and when, for a person looking at it; the
        // read checks `type` and `version`, not these lines, so files made
        // under an older name still restore.
        app: APP_NAME,
        type: BACKUP_TYPE,
        version: BACKUP_VERSION,
        exportedAt: now.toISOString(),
        data,
    };
    return JSON.stringify(backup, null, 2);
}

/** What the file carries, or why it cannot be used. */
export function dataInBackupFile(text: string): BackupData | BackupFileProblem {
    let parsed: { type?: unknown; version?: unknown; data?: unknown } | null;
    try {
        parsed = JSON.parse(text);
    } catch {
        return 'unreadable';
    }
    if (parsed?.type !== BACKUP_TYPE || !parsed.data || typeof parsed.data !== 'object') return 'notOurs';
    if (parsed.version !== BACKUP_VERSION) return 'otherVersion';
    return parsed.data as BackupData;
}
