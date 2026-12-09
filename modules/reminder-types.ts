// The one saved reminder list. Pages, banners and Siri write this shape.
// The scheduler reads it. Nothing here touches storage or the phone.

export interface LeadReminder {
    id: string;
    amount: number;
    unit: 'minutes' | 'hours' | 'days';
    kind?: 'offset' | 'clock';
    daysBefore?: number;
    timeOfDay?: 'morning' | 'midday' | 'evening';
}

// A day of the person's own on a reminder's Holidays. Months count from 0.
// A year makes it once only, as on an Appointment; without one it comes
// every year. The page decides which, with nobody asked.
export interface SavedCustomHoliday {
    name: string;
    month: number;
    day: number;
    year?: number;
}

export type ReminderKind =
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'quarterly'
    | 'yearly'
    | 'appointments'
    | 'birthdays'
    | 'bucketlist';

// One row on the saved list `reminder_items`. A page is a filter on this
// list rather than a store of its own.
export interface ReminderItem {
    id: string;
    kind: ReminderKind;
    label: string;
    hour?: number;
    minute?: number;
    // Calendar anchor for a dated cadence. Weekday patterns keep it so Done
    // can move the cycle from the date that was due.
    year?: number;
    month?: number;
    day?: number;
    // Year of birth. Stays put when Done moves the next date. Left off
    // when this kind does not keep a birth year.
    birthYear?: number;
    intervalMonths?: number;
    // Quarterly Add chips: 30, 60, or 90 days from the entered date.
    // Left off means every three months, as before.
    intervalDays?: number;
    reminders?: LeadReminder[];
    // The Done tick, and when Done was pressed. Every kind saves both. The
    // tree says from the time how long the tick shows; once it no longer
    // shows, the tick and every note below that went with it are cleared
    // (#156-new).
    completed?: boolean;
    doneAt?: number;
    // The time Done marked, on a Daily or a Weekly (piece 5b). Done marks
    // the one it was tapped on: a row the time it shows, an alert its own
    // time (Patrick, #151-new). The tree reads this, not a guess from when
    // Done was tapped. Cleared with the tick. Absent on an older save, and
    // then the tree works it out from doneAt as before.
    doneFor?: number;
    // A reminder from another page that was on Daily when Done was tapped.
    // It stays there the rest of that day with the word Done (#148-new).
    doneOnDaily?: boolean;
    // The date that was on the item before dated Done moved it. Un-check
    // puts these back. They are cleared with the tick.
    priorYear?: number;
    priorMonth?: number;
    priorDay?: number;
    // When this day and time were saved. A moment before it never spoke, so
    // there is no alert there to snooze. Absent on an older save.
    timeSetAt?: number;
    // A One Time turned into an Appointment, or an Appointment saved with no
    // time, had its time set to 12 noon or its date set to the day it came
    // in (#161-new). Its row says so until it is opened and saved.
    timeSetToNoon?: boolean;
    dateSetToToday?: boolean;
    snoozedUntil?: number;
    // The fire a wait moved off this time. Absent when the wait stays on
    // that fire's day. It is cleared with the wait, not on its own.
    leftCycleStamp?: number;
    // Skip: the due moment of the cycle that was skipped. The engine drops
    // that cycle and arms the next. Not Done.
    skippedCycleStamp?: number;
    // "If it is missed" (#160-new): on every kind with a day but Bucket List,
    // and only when it has a time. Left off until it is answered. With
    // nothing chosen it reads as Drop it (Patrick, 176-new and 179-new).
    whenMissed?: 'holdUntilDeleted' | 'holdUntilNext' | 'holdAWhile' | 'drop';
    // Weekly only: fixed stays on its weekday; flexible counts a week from
    // Done (#157-new). Left off until it is answered, and then it reads as
    // fixed.
    weeklyTiming?: 'fixed' | 'flexible';
    // A flexible Weekly's last Done, kept when the tick and its Done time are
    // cleared, so the week goes on counting from it (#157-new).
    flexibleFrom?: number;
    // The days this reminder was missed, each a moment at noon on that day
    // (piece 5a). The morning roll writes a day when the tree calls it
    // missed; deleting its missed line takes it off; a day whose warning no
    // longer shows is cleared. Each reminder keeps its own, so it goes with
    // the reminder, and travels in a backup.
    missedDays?: number[];
    // When Done or Snooze was last tapped, on any line or alert (piece 5a).
    // It is not cleared with the tick. A missed line held until the next
    // one comes goes once the new one is marked Done or snoozed.
    doneOrSnoozedAt?: number;
    // The time the ahead-of-time alert went off that OK was last tapped on
    // (piece 6). The OK is recorded so the "Coming up" line clears; an early
    // alert swiped away or never seen leaves nothing here. An older value
    // answers no later alert, so it is never cleared.
    okedEarlyAt?: number;
    // Options written from + OPT (#37-new). Time zone, holidays, a second
    // Thursday and a Wednesday after the 6th are read by the translator.
    // Extra tap is Then or Next Day on a shifted banner, not a field.
    // Float is not a row; last existing day is always the engine's rule.
    // The same-week move was dropped (#119-new). A leftover afterSetDay
    // bit on an older save is ignored and stripped on the next Save.
    holidayMove?: 'before' | 'after';
    // Holidays, chosen per reminder (Options redesign, 176-new). Present
    // `holidayMove` means Holidays is on, and `after` is Day after. The
    // state picked, the holidays ticked by id in `scheduler/holidays.ts`,
    // and up to three days of the person's own. A reminder set up on the
    // new Options page always saves its ticked list, even an empty one; a
    // reminder with a move and no list was saved before the redesign and
    // moves for the 11 federal holidays.
    holidayState?: string;
    holidayIds?: string[];
    customHolidays?: SavedCustomHoliday[];
    floatsWithPhone?: boolean;
    dueTimeZoneText?: string;
    shadeCalendar?: boolean;
    notes?: string;
    floatDay?: boolean;
    shiftedChoice?: 'then' | 'next';
    weekdayOrdinal?: number;
    ordinalWeekday?: number;
    afterWeekday?: number;
    afterDayCount?: number;
}
