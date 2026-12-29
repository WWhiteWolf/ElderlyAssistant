// The names a person sees: the app's own name, and the name of each page.
//
// Routes and saved kinds are the same word, `appointments` for one.
// These labels are the words a person sees. Every live screen, sentence and
// alert title reads from here, so a visible rename is one change.

import type { ReminderKind } from '../modules/reminder-types';
import { fileStampOf } from './dates.ts';

/**
 * The app's name, as the person sees it: on Home's title, in the sentences
 * that name the app, and on the foot of Settings. The store name and the
 * purchase name are these same words (Patrick). The backup file's own `app`
 * line reads it too; nothing checks that line, so files made under an older
 * name still restore.
 */
export const APP_NAME = 'Daily Reminders';

/**
 * The name of a file the app makes: the app's name, what the file is, and
 * the day and time it was made, such as
 * Daily-Reminders-Backup-2026-12-10-0905.json.
 */
export function appFileName(what: string, madeAt: number): string {
    return `${APP_NAME.split(' ').join('-')}-${what}-${fileStampOf(madeAt)}.json`;
}

export const PAGE_LABELS = {
    home: APP_NAME,
    daily: 'Daily',
    helper: 'Helper',
    weekly: 'Weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    yearly: 'Yearly',
    appointments: 'Appointments',
    birthdays: 'Birthdays',
    options: 'Options',
    calendar: 'Calendar',
    settings: 'Settings',
    reminders: 'Scheduled Reminders',
    backup: 'Backup & Restore',
    log: 'Log',
    userGuide: "User's Guide",
} as const;

/** The page title for a saved reminder kind. */
export function pageLabelFor(kind: ReminderKind): string {
    return PAGE_LABELS[kind];
}
