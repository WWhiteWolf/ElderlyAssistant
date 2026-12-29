// The one saved reminder list. Pages and banners write this shape.
// The scheduler reads it. Nothing here touches storage or the phone.

// Each option describes its own saved fields in its folder, and the
// reminder takes them by name below.
import type { HolidaysSavedFields } from './options/holidays/meaning.ts';
import type { FlexibleSavedFields } from './options/flexible/meaning.ts';
import type { WhenMissedSavedFields } from './options/when-missed/meaning.ts';
import type { SameDayNthWeekSavedFields } from './options/same-day-nth-week/meaning.ts';
import type { DayOfFirstFullWeekSavedFields } from './options/day-of-first-full-week/meaning.ts';

export interface LeadReminder {
    id: string;
    amount: number;
    unit: 'minutes' | 'hours' | 'days';
    kind?: 'offset' | 'clock';
    daysBefore?: number;
    timeOfDay?: 'morning' | 'midday' | 'evening';
    // When this early reminder was saved on the reminder. One whose moment had
    // already gone by never spoke.
    setAt?: number;
}

// A waiting snooze: the fields of `ReminderItem` it is saved in.
export type SavedSnooze =
    Required<Pick<ReminderItem, 'snoozedUntil'>>
    & Pick<ReminderItem, 'leftCycleStamp' | 'doneOrSnoozedAt'>;

export type ReminderKind =
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'quarterly'
    | 'yearly'
    | 'appointments'
    | 'birthdays';

// One row on the saved reminder list, `SAVED.reminderList`. A page is a filter on this
// list rather than a store of its own.
export interface ReminderItem
    extends HolidaysSavedFields,
        FlexibleSavedFields,
        WhenMissedSavedFields,
        SameDayNthWeekSavedFields,
        DayOfFirstFullWeekSavedFields {
    id: string;
    kind: ReminderKind;
    label: string;
    hour?: number;
    minute?: number;
    // The date a dated reminder starts from: its next time is the first one
    // on or after it. Done moves it on to the next one. Where an option picks
    // the weekday, the date Done saves is the day it picks.
    year?: number;
    month?: number;
    day?: number;
    // Year of birth. Stays put when Done moves the next date. Left off
    // when this kind does not keep a birth year.
    birthYear?: number;
    // The Quarterly step's day count, from the entered date; the steps are
    // the table in scheduler/inputshape.ts. Left off means the kinds'
    // table's own step.
    intervalDays?: number;
    reminders?: LeadReminder[];
    // The Done tick, and when Done was pressed. Every kind saves both. The
    // tree says from the time Done marked how long the tick shows; once it no
    // longer shows, the tick and every note below that went with it are
    // cleared (#156-new).
    completed?: boolean;
    doneAt?: number;
    // The time Done marked. Done marks the one it was tapped on: a row the
    // time it shows, an alert its own time (Patrick, #151-new). Which time a
    // Done was for is read from this alone, never from when Done was tapped.
    // Cleared with the tick.
    doneFor?: number;
    // A reminder from another page that was on Daily when Done was tapped.
    // It stays there the rest of that day with the word Done (#148-new).
    doneOnDaily?: boolean;
    // The date that was on the item before dated Done moved it. Un-check
    // puts these back. They are cleared with the tick.
    priorYear?: number;
    priorMonth?: number;
    priorDay?: number;
    // The snooze that was waiting when Done was tapped, with its own tap time.
    // Un-check puts it back. Cleared with the tick.
    priorSnooze?: SavedSnooze;
    // When this day and time were saved. A moment before it never spoke, so
    // there is no alert there to snooze and nothing was missed, and a snooze
    // tapped before it belonged to the old time, so the tree counts it as over.
    // Save writes it on every new reminder, whenever the day or time
    // changes, and whenever an option that says it is part of the schedule
    // changes (`changesSchedule`). With none saved, there is only the one
    // schedule, by the engine's one rule, `belongsToThisSchedule`.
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
    // Skip: the set time that was skipped, before any holiday move, and when
    // Skip was tapped. The engine drops that time and arms the next. Not Done.
    skippedCycleStamp?: number;
    skippedAt?: number;
    // "If it is missed" and Flexible's fields are described in their own
    // folders and taken in above.
    // The days this reminder was missed, each a moment at noon on that day
    // (piece 5a). The morning roll writes a day when the tree calls it
    // missed, and so does Un-check after its day; deleting its missed line
    // takes it off; a day whose warning no longer shows is cleared. Each
    // reminder keeps its own, so it goes with the reminder, and travels in a
    // backup.
    missedDays?: number[];
    // When Done or Snooze was last tapped, on any line or alert (piece 5a).
    // It is not cleared with the tick. A missed line held until the next
    // one comes goes once the new one is marked Done or snoozed. Un-check
    // takes a Done's own tap off, since that Done no longer counts.
    doneOrSnoozedAt?: number;
    // The time the latest early reminder with an OK went off, and the time of
    // the appointment or birthday it was about (piece 6). The OK is recorded
    // so the "Coming up" line clears; an early alert swiped away or never seen
    // leaves nothing here. An older pair answers no later alert, so it is never
    // cleared.
    okedEarlyAt?: number;
    okedEarlyFor?: number;
    // Every option's fields are described in its own folder and taken in
    // above.
    shadeCalendar?: boolean;
    notes?: string;
}

/**
 * The fields above whose text is the app's own and never typed by the
 * person, a reminder's and an early reminder's alike. Each option says its
 * own, in its folder. The file sent with the App's log keeps the text in
 * these and X-es out every other piece of text on a reminder, so a typed
 * field added later is X-ed out with nobody having to remember it.
 */
export const APPS_OWN_TEXT_FIELDS = ['id', 'kind', 'unit', 'timeOfDay'] as const satisfies
    readonly (keyof ReminderItem | keyof LeadReminder)[];

/**
 * A saved item as it may still be stored on a phone: One Time and Bucket
 * List are no longer kinds, and each has its door on opening, in
 * `modules/one-time-to-appointment.ts` and `modules/bucket-list-deleted.ts`.
 */
export type StoredReminderItem = Omit<ReminderItem, 'kind'> & { kind: ReminderKind | 'oneTime' | 'bucketlist' };
