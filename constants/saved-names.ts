// Every name the app saves under on the phone, written once.
//
// Every reader and writer takes its name from here, and so does the backup.
// Each name says what a backup does with it:
//   'setting' — carried with the Settings. Export saves it, Replace writes it
//               from the file, and Merge leaves the phone's. Each setting
//               also says whether it holds the person's own words, as their
//               name does; the file sent with the App's log X-es those out.
//   'own'     — carried, with its own rule for Replace and Merge, kept by the
//               file that reads and writes it.
//   'log'     — a page's log. Export saves it, Replace writes it from the
//               file, and Merge adds the lines the phone does not have. The
//               logs are one family, kept in modules/history-log.ts.
//   'today'   — not carried, and Replace writes the day it was done.
//   'cleared' — not carried, and Replace takes it off the phone.
//   'none'    — not carried, and left as it is.
// A backup file names each thing it carries by the same name.
//
// Plain, with no React Native, so the Mac tests load it.

export type BackupCarries = 'setting' | 'own' | 'log' | 'today' | 'cleared' | 'none';

/**
 * A saved name. A setting has to say whether it holds the person's own
 * words, and the TypeScript check refuses one that does not.
 */
type SavedName =
    | { readonly name: string; readonly backup: Exclude<BackupCarries, 'setting'> }
    | { readonly name: string; readonly backup: 'setting'; readonly ownWords: boolean };

export const SAVED = {
    // The reminders.
    reminderList: { name: 'reminder_items', backup: 'own' },
    lastRolledDay: { name: 'reminder_last_rolled_day', backup: 'today' },

    // The Home page's own arrangement. It is not a Setting.
    homeOrder: { name: 'home_badge_order', backup: 'own' },

    // The Settings.
    userName: { name: 'user_name', backup: 'setting', ownWords: true },
    theme: { name: 'app_theme', backup: 'setting', ownWords: false }, // 'light' or 'dark'
    popupStyle: { name: 'popup_style', backup: 'setting', ownWords: false }, // 'match' or 'phone'
    letteringLight: { name: 'look_lettering_light', backup: 'setting', ownWords: false },
    letteringDark: { name: 'look_lettering_dark', backup: 'setting', ownWords: false },
    pageLight: { name: 'look_page_light', backup: 'setting', ownWords: false },
    pageDark: { name: 'look_page_dark', backup: 'setting', ownWords: false },
    morningTime: { name: 'reminder_morning_time', backup: 'setting', ownWords: false },
    middayTime: { name: 'reminder_midday_time', backup: 'setting', ownWords: false },
    eveningTime: { name: 'reminder_evening_time', backup: 'setting', ownWords: false },
    holidayDates: { name: 'holiday_entered_dates', backup: 'setting', ownWords: false },

    // The logs, one for each page.
    dailyLog: { name: 'daily_log', backup: 'log' },
    weeklyLog: { name: 'weekly_log', backup: 'log' },
    monthlyLog: { name: 'monthly_log', backup: 'log' },
    quarterlyLog: { name: 'quarterly_log', backup: 'log' },
    yearlyLog: { name: 'yearly_log', backup: 'log' },
    appointmentsLog: { name: 'appointments_log', backup: 'log' },
    birthdaysLog: { name: 'birthdays_log', backup: 'log' },

    // The App's log, never shown; its ruling is in docs/rulings.md. On
    // the phone it is pockets built on this one name, in modules/app-log.ts:
    // one month of what happened to the reminders each, and what the app
    // itself did. A backup carries the whole log gathered under this name,
    // for fault-finding on the Mac, and Replace leaves the phone's own as it is.
    appLog: { name: 'app_log', backup: 'own' },

    // The record of the last several runs; what has already been said today;
    // and the reminders that never arrived, kept until the person is told.
    health: { name: 'reminder_health', backup: 'cleared' },
    noticeSeen: { name: 'reminder_notice_seen', backup: 'cleared' },
    misses: { name: 'reminder_misses', backup: 'cleared' },

    // The app's own marks.
    userGuideSeen: { name: 'user_guide_seen', backup: 'none' },
    lastBannerTap: { name: 'last_banner_tap', backup: 'none' },
    applePurchase: { name: 'apple_full_purchase', backup: 'none' },
    // The day Later was tapped on the New Year notice, in the form `dayKeyOf` writes.
    newYearLater: { name: 'new_year_later_day', backup: 'none' },
    // The test clock build only: how far ahead of the phone's clock the app's
    // clock runs, in milliseconds, kept by modules/test-clock.ts. Never
    // written by the real app, and not carried by a backup.
    testClockOffset: { name: 'test_clock_offset', backup: 'none' },
} as const satisfies Record<string, SavedName>;

export type SavedKey = keyof typeof SAVED;

/** The text a thing is saved under: one of the names above, and no other. */
export type SavedNameText = (typeof SAVED)[SavedKey]['name'];

/** The entries a backup carries with their own rule for Replace and Merge. */
export type CarriedOwnWay = {
    [K in SavedKey]: (typeof SAVED)[K]['backup'] extends 'own' ? K : never;
}[SavedKey];

/**
 * What Export or Replace makes of each of those entries, by its saved name.
 * Both go through here, and TypeScript refuses either when an entry is left out.
 */
export function ownWayByName<T>(values: Record<CarriedOwnWay, T>): Record<string, T> {
    const out: Record<string, T> = {};
    for (const key of Object.keys(values) as CarriedOwnWay[]) out[SAVED[key].name] = values[key];
    return out;
}

/**
 * The Settings' saved names that hold nothing the person typed in words: the
 * ones the file sent with the App's log may carry as they are.
 */
export function settingNamesWithoutOwnWords(): string[] {
    return Object.values(SAVED).flatMap((one) => (one.backup === 'setting' && !one.ownWords ? [one.name] : []));
}

/** The saved names a backup treats one way, in the order written above. */
export function savedNamesWhereBackup(carries: BackupCarries): string[] {
    return (Object.keys(SAVED) as SavedKey[])
        .filter((key) => SAVED[key].backup === carries)
        .map((key) => SAVED[key].name);
}
