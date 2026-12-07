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
    // and only when it has a time. Left off until it is answered; Save asks
    // it then. Unanswered, it keeps the length its kind had before.
    whenMissed?: 'holdUntilDeleted' | 'holdUntilNext' | 'drop';
    // Weekly only: fixed stays on its weekday; flexible counts a week from
    // Done (#157-new). Left off until it is answered, and then it reads as
    // fixed.
    weeklyTiming?: 'fixed' | 'flexible';
    // A flexible Weekly's last Done, kept when the tick and its Done time are
    // cleared, so the week goes on counting from it (#157-new).
    flexibleFrom?: number;
    // Options written from + OPT (#37-new). Time zone, holidays, a second
    // Thursday and a Wednesday after the 6th are read by the translator.
    // Extra tap is Then or Next Day on a shifted banner, not a field.
    // Float is not a row; last existing day is always the engine's rule.
    // The same-week move was dropped (#119-new). A leftover afterSetDay
    // bit on an older save is ignored and stripped on the next Save.
    holidayMove?: 'before' | 'after';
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
