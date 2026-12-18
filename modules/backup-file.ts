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
        // Who wrote the file, for a person looking at it; the read
        // checks `type`, not this line, so files made under an older
        // name still restore.
        app: APP_NAME,
        type: BACKUP_TYPE,
        version: BACKUP_VERSION,
        exportedAt: now.toISOString(),
        data,
    };
    return JSON.stringify(backup, null, 2);
}

/** What a backup file holds once read: its data, and when it was made. */
export interface BackupFileContents {
    data: BackupData;
    /** The moment the file was made, or nothing when that cannot be read. */
    madeAt: number | null;
}

/** What the file carries, or why it cannot be used. */
export function dataInBackupFile(text: string): BackupFileContents | BackupFileProblem {
    let parsed: { type?: unknown; version?: unknown; exportedAt?: unknown; data?: unknown } | null;
    try {
        parsed = JSON.parse(text);
    } catch {
        return 'unreadable';
    }
    if (parsed?.type !== BACKUP_TYPE || !parsed.data || typeof parsed.data !== 'object') return 'notOurs';
    if (parsed.version !== BACKUP_VERSION) return 'otherVersion';
    const made = typeof parsed.exportedAt === 'string' ? Date.parse(parsed.exportedAt) : NaN;
    return {
        data: parsed.data as BackupData,
        madeAt: Number.isNaN(made) ? null : made,
    };
}
