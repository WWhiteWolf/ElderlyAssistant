// Every name the app saves under on the phone, written once.
//
// Every reader and writer takes its name from here, and so does the backup.
// Each name says what a backup does with it:
//   'setting' — carried with the Settings. Export saves it, Replace writes it
//               from the file, and Merge leaves the phone's.
//   'own'     — carried, with its own rule for Replace and Merge, kept by the
//               file that reads and writes it.
//   'cleared' — not carried, and Replace takes it off the phone.
//   'none'    — not carried, and left as it is.
// A backup file names each thing it carries by the same name.
//
// Plain, with no React Native, so the Mac tests load it.

export type BackupCarries = 'setting' | 'own' | 'cleared' | 'none';

interface SavedName {
    readonly name: string;
    readonly backup: BackupCarries;
}

export const SAVED = {
    // The reminders.
    reminderList: { name: 'reminder_items', backup: 'own' },
    lastRolledDay: { name: 'reminder_last_rolled_day', backup: 'own' },

    // The Home page's own arrangement. It is not a Setting.
    homeOrder: { name: 'home_badge_order', backup: 'own' },

    // The Settings.
    userName: { name: 'user_name', backup: 'setting' },
    theme: { name: 'app_theme', backup: 'setting' }, // 'light' or 'dark'
    popupStyle: { name: 'popup_style', backup: 'setting' }, // 'match' or 'phone'
    letteringLight: { name: 'look_lettering_light', backup: 'setting' },
    letteringDark: { name: 'look_lettering_dark', backup: 'setting' },
    pageLight: { name: 'look_page_light', backup: 'setting' },
    pageDark: { name: 'look_page_dark', backup: 'setting' },
    morningTime: { name: 'reminder_morning_time', backup: 'setting' },
    middayTime: { name: 'reminder_midday_time', backup: 'setting' },
    eveningTime: { name: 'reminder_evening_time', backup: 'setting' },
    holidayDates: { name: 'holiday_entered_dates', backup: 'setting' },

    // The logs, one for each page.
    dailyLog: { name: 'daily_history', backup: 'none' },
    weeklyLog: { name: 'weekly_history', backup: 'none' },
    monthlyLog: { name: 'monthly_history', backup: 'none' },
    quarterlyLog: { name: 'quarterly_history', backup: 'none' },
    yearlyLog: { name: 'yearly_history', backup: 'none' },
    appointmentsLog: { name: 'appointments_history', backup: 'none' },
    birthdaysLog: { name: 'birthdays_history', backup: 'none' },
    bucketListLog: { name: 'bucket_list_history', backup: 'none' },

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
} as const satisfies Record<string, SavedName>;

export type SavedKey = keyof typeof SAVED;

/** The entries a backup carries with their own rule for Replace and Merge. */
export type CarriedOwnWay = {
    [K in SavedKey]: (typeof SAVED)[K]['backup'] extends 'own' ? K : never;
}[SavedKey];

/** The saved names a backup treats one way, in the order written above. */
export function savedNamesWhereBackup(carries: BackupCarries): string[] {
    return (Object.keys(SAVED) as SavedKey[])
        .filter((key) => SAVED[key].backup === carries)
        .map((key) => SAVED[key].name);
}
