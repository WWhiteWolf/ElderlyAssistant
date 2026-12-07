/**
 * Every notification source produced from the one saved reminder list.
 *
 * The scheduler's ownership boundary, unread-list protection, and queue view
 * all read this same typed list. Adding a source here makes every consumer
 * account for it instead of relying on three lists that can drift apart.
 */
export const REMINDER_LIST_SOURCE_CODES = [
    'daily',
    'dailysnooze',
    'weekly',
    'weeklysnooze',
    'monthly',
    'monthlydelay',
    'quarterly',
    'quarterlydelay',
    'yearly',
    'yearlydelay',
    'appointments',
    'appointmentssnooze',
    'birthdays',
    'birthdayssnooze',
] as const;

export type ReminderListSourceCode = (typeof REMINDER_LIST_SOURCE_CODES)[number];

/**
 * Sources nothing makes any more. One Time came out of Daily (#161-new); an
 * alert still waiting on a phone under its old names is still the
 * scheduler's, so it is cancelled rather than left to go off.
 */
export const RETIRED_REMINDER_LIST_SOURCE_CODES = ['oneTime', 'oneTimesnooze'] as const;

/** Every source the scheduler answers for: the current ones and the retired. */
export const OWNED_REMINDER_LIST_SOURCE_CODES: string[] = [
    ...REMINDER_LIST_SOURCE_CODES,
    ...RETIRED_REMINDER_LIST_SOURCE_CODES,
];

/** True when a phone reminder names one source from the saved reminder list. */
export function isReminderListSourceCode(value: unknown): value is ReminderListSourceCode {
    return typeof value === 'string'
        && (REMINDER_LIST_SOURCE_CODES as readonly string[]).includes(value);
}
