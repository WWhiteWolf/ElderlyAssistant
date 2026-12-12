// The one shape every screen's reminder is turned into before the engine sees
// it.
//
// Every current reminder page saves the same ReminderItem shape in one list.
// One translator, driven by a table of rules per saved kind, sets the fields
// below at the boundary, and from there on the engine is written once against
// one shape.
//
// Two rules from Patrick govern every name here. The name says what the thing
// does and carries its own kind in the name, so a bit reads as a bit and a code
// reads as a code. And the bits are separate named fields rather than one
// packed field: this app saves plain text on the phone, where packing buys
// nothing and costs both readability and the compiler's checking.
//
// A code is written as a named set of allowed words, which is what makes an
// impossible value impossible to write down at all.
//
// This file touches no storage, no phone, no React Native and no Expo. It is
// plain data, so Node can read it in a fraction of a second.

import type { ReminderKind } from '../modules/reminder-types.ts';

/**
 * How a kind's reminder is pushed back: snoozed or delayed. The kinds' table
 * gives each kind that can be pushed back one of the two; the words differ
 * only in what they are called.
 */
export type PushBackWordCode = 'snooze' | 'delay';

/**
 * The source word a pushed-back alert carries: its kind's word, then the
 * push-back word, as "dailysnooze" and "monthlydelay".
 */
export type PushBackSourceCode = `${ReminderKind}${PushBackWordCode}`;

/**
 * The source word an alert from the saved list carries: its kind's word, or,
 * pushed back, that word with the push-back word. The words in use are read
 * from the kinds' table, `REMINDER_SOURCE_CODES` in the translator.
 */
export type ReminderSourceCode = ReminderKind | PushBackSourceCode;

/**
 * A day of the person's own, for one reminder. Months count from 0 for
 * January. With a year it comes once, as on an Appointment; without one it
 * comes every year.
 */
export interface CustomHolidayDay {
    nameText: string;
    month: number;
    day: number;
    year?: number;
}

/**
 * A date the person typed for a holiday whose date is not set: the moon
 * holidays, the worked-out ones, and the ones the sources cannot pin down.
 * One per holiday and year, for the whole app. Months count from 0.
 */
export interface EnteredHolidayDate {
    holidayIdText: string;
    year: number;
    month: number;
    day: number;
}

/**
 * The unit a repeating item counts in.
 *
 * Left off, the item is a one-off: it comes due at one moment and does not
 * come round again. The phone still receives that moment as a single date
 * trigger, the same as it does now.
 */
export type RepeatUnitCode = 'day' | 'week' | 'month' | 'year';

/**
 * One weekday a repeating item comes due on.
 *
 * Sunday is 0 through Saturday is 6, the same counting as the machine's
 * ordinary day-of-week and as Weekly's saved day. An ordinal of 2 is the
 * second such weekday of the month, and -1 is the last. Left off means every
 * such weekday.
 */
export interface RepeatWeekday {
    weekdayNumber: number;
    weekdayOrdinalCount?: number;
}

/** A saved calendar date, as saved. The month counts from 0. */
export interface SavedDate {
    yearNumber: number;
    monthNumber: number;
    dayNumber: number;
}

/**
 * The answer to "If it is missed" (Patrick, #158-new to #160-new, and
 * 179-new). Only one of the four is in force. Longest first:
 *
 * holdUntilDeleted — "Hold it until I delete it." Until done or deleted.
 * holdUntilNext — "Hold it until the next one comes, then let it go."
 *   Offered only on a kind that comes round again.
 * holdAWhile — "The missed line stays a short while." The kind's own short
 *   while, from the kinds' table: 3 days on Daily and Weekly, a week on the
 *   others (Patrick, 179-new and 181-new).
 * drop — "Drop it." The opening message names it, and then it is gone; no
 *   missed line on any kind (Patrick, 179-new). Nothing chosen reads as
 *   this (Patrick, 176-new).
 */
export type WhenMissedCode = 'holdUntilDeleted' | 'holdUntilNext' | 'holdAWhile' | 'drop';

/** The units an offset lead time is counted in. */
export type LeadUnitCode = 'minutes' | 'hours' | 'days';

/** The three times of day named in Settings. */
export type LeadNamedTimeCode = 'morning' | 'midday' | 'evening';

/**
 * Which registered set of banner buttons an item's reminder carries.
 *
 * These are exactly the category names the housing registers at launch, in
 * `app/_layout.tsx`, and no others. Writing them out as a named set is what
 * makes a button set that was never registered impossible to ask for: a
 * banner naming a category the phone does not know shows no buttons at all,
 * and that has bitten this app before.
 */
export type BannerButtonsCode =
    | 'routineactions'
    | 'weeklyactions'
    | 'cadenceactions'
    | 'appointmentsok'
    | 'appointmentactions'
    | 'shifteddayactions';

/**
 * What Done does. Only one of the three words is in force.
 *
 * thisCycle — this occurrence is done, and the item comes round again.
 * advanceDate — this cycle is done, and the saved date moves to the next.
 * endItem — the item is finished.
 */
export type DoneActionCode = 'thisCycle' | 'advanceDate' | 'endItem';

/**
 * How long a mark lasts after its due day: the Done tick on the reminder's
 * own page, or the missed line.
 *
 * never — not at all.
 * thatDay — that day only.
 * untilDealtWith — until it is done or deleted.
 * untilDeleted — until the reminder is deleted.
 * threeDays — three days, or until the next one comes due if sooner.
 * threeDaysPastTheNext — three days, even after the next one comes due:
 *   Daily's missed line, where the next one comes the next day (181-new).
 * aWeek — a week.
 * untilNextComesDue — until the next one comes due.
 * untilNewOneDoneOrSnoozed — until the new one is marked Done or snoozed.
 */
export type HowLongCode =
    | 'never'
    | 'thatDay'
    | 'untilDealtWith'
    | 'untilDeleted'
    | 'threeDays'
    | 'threeDaysPastTheNext'
    | 'aWeek'
    | 'untilNextComesDue'
    | 'untilNewOneDoneOrSnoozed';

/**
 * What Save writes for year, month, and day.
 *
 * none — drop them.
 * weekday — day is the weekday number; drop year and month.
 * calendar — write the pending date as the cycle anchor. A weekday pattern
 * may use that anchor as well.
 * today — write today’s date.
 * required — always write the pending date.
 */
export type DateWriteCode =
    | 'none'
    | 'weekday'
    | 'calendar'
    | 'today'
    | 'required';

/**
 * What Save writes for hour and minute.
 *
 * none — drop them.
 * ifPendingTime — write from the pending time when it is there.
 * alwaysPendingTime — always write from the pending time; noon if missing.
 * alwaysPendingDate — always write from the pending date’s time.
 * ifTimeSet — write from the pending date’s time when a time was set.
 */
export type TimeWriteCode =
    | 'none'
    | 'ifPendingTime'
    | 'alwaysPendingTime'
    | 'alwaysPendingDate'
    | 'ifTimeSet';

/**
 * The Quarterly steps, each word with its day count, in the order the chips
 * show. This table is the one place they are written: the words, the chips,
 * a step's days, and the word for a saved day count are all read from it.
 */
const QUARTERLY_STEPS = [
    { code: 'days30', days: 30 },
    { code: 'days60', days: 60 },
    { code: 'days90', days: 90 },
] as const;

/**
 * The Quarterly step. Only one word is in force.
 *
 * none — every three months. Each step on the table — that many days from
 * the date entered. One chip at a time. A second tap is none.
 */
export type QuarterlyStepCode = 'none' | (typeof QUARTERLY_STEPS)[number]['code'];

export const QUARTERLY_STEP_CHIPS: readonly Exclude<QuarterlyStepCode, 'none'>[] =
    QUARTERLY_STEPS.map((step) => step.code);

/** The named Quarterly step for a saved day-count, or none. */
export function quarterlyStepCodeOf(intervalDays?: number): QuarterlyStepCode {
    return QUARTERLY_STEPS.find((step) => step.days === intervalDays)?.code ?? 'none';
}

/** The day-count the engine already steps, left off when the step is none. */
export function quarterlyStepDaysOf(code: QuarterlyStepCode): number | undefined {
    return QUARTERLY_STEPS.find((step) => step.code === code)?.days;
}

/**
 * One lead time — how far ahead of the due moment to speak.
 *
 * The form code says which of the two sets of fields is the live one, so a
 * lead time can never be half of each.
 */
export type LeadTime = {
    // A reminder-before, one of the person's chips, rather than the alert at
    // the moment itself. Set once by the translator; the join, the tree and
    // the alert all read it here.
    leadIsBeforeBit: boolean;
    // Which of this item's reminders this is, when the saved list names
    // them. Used as the third part of a one-off's key so two leads on one
    // appointment never share a name. The moment itself leaves it off.
    leadPartText?: string;
} & (
    | {
        leadFormCode: 'offset';
        // Counted straight back from the due moment.
        leadAmount: number;
        leadUnitCode: LeadUnitCode;
    }
    | {
        leadFormCode: 'clock';
        // Counted back this many whole days, then set to the named time.
        leadDaysBefore: number;
        leadNamedTimeCode: LeadNamedTimeCode;
    }
);

/**
 * One item, in the shape the engine reads.
 *
 * The fields fall into four groups, and the third and fourth are deliberately
 * kept apart. The capability bits say what this kind of item is ALLOWED to do
 * and are set once by the translator; the state fields say what has actually
 * HAPPENED to this occurrence and change constantly.
 *
 * Keeping them apart is what lets a kind answer a question differently as a
 * rule rather than as an exception. An appointment simply has its push-back
 * bit clear, so nothing anywhere has to special-case it.
 *
 * `ShapedItem` is these fields and the missed-line length, below.
 */
export interface ShapedItemFields {
    // ---- what the item is ----

    /** The saved kind: the source word its alerts carry. */
    sourceScreenCode: ReminderKind;
    /** The item's own id on that screen. */
    itemIdText: string;
    /** The name the banner shows. */
    itemNameText: string;

    // ---- when it comes due ----

    /**
     * The unit the item repeats in, left off when it is a one-off.
     *
     * Daily writes day, Weekly writes week, the dated cadences write month or
     * year, and Appointments and Bucket List leave the whole repeat group off.
     */
    repeatUnitCode?: RepeatUnitCode;
    /**
     * How many units between occurrences.
     *
     * When the unit is present and this is left off, it is treated as 1. The
     * translator writes 1 on the three repeating screens so a missing count
     * and a count of one never have to be told apart downstream.
     */
    repeatIntervalCount?: number;
    /**
     * The weekdays the item comes due on, left off when it does not use them.
     *
     * Weekly writes the item's own day here. A monthly rule that names a
     * weekday — the second Thursday, Wednesday after the sixth — writes that
     * weekday here too, with or without an ordinal.
     */
    repeatWeekdayList?: RepeatWeekday[];
    /**
     * A numbered day of the month, used with a weekday list.
     *
     * 6 means the first matching weekday after the 6th, and only that
     * occurrence (Patrick, #42-new). Left off means no numbered day.
     */
    repeatAfterDayCount?: number;
    /**
     * The Quarterly step, when this item is Quarterly.
     *
     * Left off for every other kind. none is every three months.
     */
    quarterlyStepCode?: QuarterlyStepCode;
    /**
     * The item actually has a time.
     *
     * The wanted-block asks this as its last question: an item with no time
     * has nothing to arm, though a promise already made to it can still stand.
     */
    hasDueTimeBit: boolean;
    /**
     * The time of day it comes due, set by repeating items. A one-off
     * carries the hour inside `dueMoment` instead.
     *
     * Both are left off when the item has no time, the way a weekday list and
     * a single moment are left off when they do not belong. An absent field
     * says plainly that there is nothing here; a zero has to be interpreted,
     * and midnight is a real time, so the two could not be told apart.
     */
    dueHour?: number;
    dueMinute?: number;
    /**
     * The day of the month the series is for.
     *
     * A 31st stays 31 even when this month only has 28 days. The last day
     * that exists is used for that month; the series is still the 31st.
     * Left off when dueMoment already carries a real calendar day, as a
     * one-off does.
     */
    dueMonthDay?: number;
    /**
     * The one moment it comes due, as the ordinary count of milliseconds.
     *
     * A one-off uses this as the due moment itself. A monthly or yearly item
     * may also carry it as the seed for the month of the year. The day of
     * the month is `dueMonthDay` when that is present, so a 31st is not
     * lost inside a shorter month.
     */
    dueMoment?: number;
    /**
     * Move the occurrence to the day before or after one of this reminder's
     * chosen days.
     *
     * Left off when unused. The translator writes `before` or `after` from
     * the saved Options field. A missing day and a holiday move cannot both
     * apply, so a shifted occurrence is left as it is. With nothing chosen
     * in the three lists below, nothing moves.
     */
    holidayMoveCode?: 'before' | 'after';
    /**
     * The holidays this reminder moves for, by id in
     * `modules/options/holidays/holiday-lists.ts`.
     */
    chosenHolidayIdList?: string[];
    /** Up to three days of the person's own, for this reminder. */
    customHolidayDayList?: CustomHolidayDay[];
    /**
     * The dates the person typed for holidays the app cannot pin down. They
     * are kept once for the whole app; the translator hands them to every
     * reminder.
     */
    enteredHolidayDateList?: EnteredHolidayDate[];
    /**
     * A Weekly whose next one counts a week from its last Done, like laundry:
     * Flexible (#157-new; a switch since 190-new). Off, it stays on its
     * weekday, like trash day. Left off on every other kind.
     *
     * The bit is there before any Done, so the row knows to wait on the time
     * that is hanging rather than step past it.
     */
    countsFromDoneBit?: boolean;
    /**
     * The Done a flexible Weekly counts its week from, or nothing: the later
     * of its Done time and its kept Done, and only one from this schedule.
     * Flexible hands it across with the weekday of that Done in place of the
     * one picked, so the calendar steps a week at a time from it. Left off
     * before the first Done of this schedule, and on every other reminder.
     */
    countsFromDoneStamp?: number;

    // ---- capability bits: what this kind of item is allowed to do ----

    /** The item can be marked done at all. */
    canBeDoneBit: boolean;
    /**
     * The source word for a pushed-back moment, made by the translator from
     * the kind and its row's push-back word, so the join never names kinds.
     *
     * Left off when this kind cannot be pushed back, and that is the whole
     * of it: the tree reads "can be snoozed" from whether it is here.
     */
    pushBackSourceCode?: PushBackSourceCode;
    /**
     * What Done does for this kind.
     *
     * The three words cannot share a two-way bit. A chore ticked off is done
     * for today and comes round again; a dated cycle advances the saved date;
     * a task finished is finished.
     */
    doneActionCode: DoneActionCode;
    /**
     * How many calendar days ahead the due date may be before it takes a slot.
     *
     * Set once by the translator from the table. The join reads this number
     * and measures from the due date. Left off means this kind does not wait.
     */
    waitsUntilNearDays?: number;
    /** The reminder lives on Daily, not a visitor there. Set from the table (piece 7). */
    livesOnDailyBit?: boolean;
    /** How long the Done tick on its own page lasts. Set from the table. */
    tickLastsCode: HowLongCode;

    /**
     * The answer to "If it is missed" (#160-new). Left off while unanswered,
     * and on a kind or a reminder that is not asked; the tree then keeps
     * the length the kind had before the question.
     */
    whenMissedCode?: WhenMissedCode;

    // ---- state: what has actually happened to this occurrence ----

    /** The Done tick, as saved. */
    isDoneBit: boolean;
    /**
     * Done was tapped while the reminder was showing on Daily, from its own
     * page or its alert. Saved with Done, because Done clears a wait and
     * moves a dated item on, and either one hides which day it showed on.
     */
    doneOnDailyBit: boolean;
    /**
     * When the time or day was last set, or nothing.
     *
     * What came before it belongs to the old schedule: a time saved after
     * its moment had gone by has not spoken yet, and a Done, a Skip or a
     * snooze from before the change does not count. The rule is written once,
     * in `belongsToThisSchedule` below.
     */
    timeSetAtStamp?: number;
    /**
     * The saved year, month and day, as saved, or nothing.
     *
     * Written only when all three are there. A Weekly's saved day is its
     * weekday and has no year or month, so it has none. The month counts
     * from 0, as saved.
     */
    savedDate?: SavedDate;
    /**
     * The one moment this occurrence is pushed back to, or nothing.
     *
     * One stamp per item: pushing back a second time moves that moment rather
     * than leaving a second one behind. A snooze, a postpone and a banner's
     * delay are all the same act at different distances, so they all write
     * here.
     */
    pushedBackToStamp?: number;
    /**
     * The fire a wait moved off, or nothing.
     *
     * Written with the push-back when the destination is another day.
     * A short wait on the same day leaves it off. The day answer reads
     * it and does not work the day out again from the destination.
     */
    leftCycleStamp?: number;
    /**
     * The millisecond due of the cycle that was skipped, or nothing.
     *
     * One stamp, like push-back. Skip is this cycle, then the next event is
     * armed. It is not done. A one-off has no next event, so a stamp on an
     * item with no repeat unit is ignored. The translator reads this from the
     * saved item when Skip has written it.
     */
    skippedCycleStamp?: number;
    /**
     * When Done was pressed, or nothing. Every kind saves it (#156-new).
     *
     * The tick's length is worked from it: a Daily's tick covers the day it
     * was pressed, and on a Weekly, which speaking time the mark applies to
     * is worked from this moment. It is not a second saved time.
     */
    doneAtStamp?: number;
    /**
     * The time Done marked, or nothing (piece 5b). A row's Done marks the
     * time the row shows, and an alert's Done its own time. Absent on an
     * older save; the tree then works it out from `doneAtStamp`.
     */
    doneForStamp?: number;
    /**
     * The saved date as it was before Done moved it on, or nothing.
     *
     * Done on a dated kind moves the date to the next one and keeps the old
     * one, so Undo can put it back. It is the due day that Done was for, and
     * the tick's length counts from it.
     */
    priorSavedDate?: SavedDate;
    /**
     * The days this reminder was missed, as saved: each a moment on that day
     * (piece 5a). The morning roll writes them; the tree reads whether a past
     * day is on it. Left off when there are none.
     */
    missedDayStampList?: number[];
    /**
     * When Done or Snooze was last tapped, or nothing (piece 5a). Not cleared
     * with the tick, so a missed line held until the next one comes can tell
     * that the new one was marked Done or snoozed.
     */
    doneOrSnoozedAtStamp?: number;
    /**
     * The time the ahead-of-time alert went off that OK was last tapped on,
     * or nothing (piece 6). The tree reads it to tell whether the early
     * alert that has gone off was answered.
     */
    okedEarlyAtStamp?: number;

    // ---- how far ahead to speak ----

    /**
     * The lead times, if any.
     *
     * An empty list is answered by whether the item repeats rather than
     * globally: repeating items speak at the moment itself, and a one-off
     * with no lead time speaks never.
     */
    leadTimeList: LeadTime[];

    // ---- the banner's words ----

    /**
     * What the banner says, and which buttons it carries.
     *
     * These three ride inside the shaped item because the words are the
     * translator's work. Each saved kind builds its own sentence. Carrying
     * them here means the engine has everything one reminder needs in one
     * thing, and never has to reach back to a page to find out what to say.
     *
     * They are optional so that a test or a caller concerned only with when an
     * item comes due can write a shaped item without them. The translator sets
     * them for every kind that can produce a reminder.
     *
     * The placement is deliberately reversible. The output side has not been
     * designed yet, so if that work wants the words held somewhere else, it is
     * three fields moving.
     */
    bannerTitleText?: string;
    /** The sentence under the heading. */
    bannerBodyText?: string;
    /** Which registered button set the banner carries. */
    bannerButtonsCode?: BannerButtonsCode;
    /**
     * Which registered button set a missing-day occurrence carries.
     *
     * Left off when this kind has no extra tap for a day that does not
     * exist. Then and Next Day live here, not as a saved Options choice.
     */
    shiftedBannerButtonsCode?: BannerButtonsCode;
    /**
     * Which registered button set a reminder-before alert carries, when it
     * differs from the alert at the moment itself. Birthdays: a before alert
     * has OK alone, and the alert at its own time has Done, OK and the
     * snoozes (piece 6). Left off, every alert carries the one set, as on
     * Appointments, whose every alert has OK alone (Patrick).
     */
    beforeBannerButtonsCode?: BannerButtonsCode;
}

/**
 * One item, in the shape the engine reads: the fields above, and how long
 * its missed line lasts. A thing with a day carries its kind's length; a
 * thing with no day is never missed, so it carries none. Set from the table.
 */
export type ShapedItem = ShapedItemFields & (
    | {
        hasNoDayBit?: undefined;
        /**
         * How long the kind's missed line lasts. It is the length for the
         * answer "The missed line stays a short while", and the length where
         * "If it is missed" is not asked (Patrick, 179-new and 181-new).
         */
        missedLineLastsCode: HowLongCode;
    }
    | {
        /** It has no day: it never comes due and is never missed. Bucket List only. */
        hasNoDayBit: true;
        missedLineLastsCode?: undefined;
    }
);

/**
 * True when a time or a tap at `stamp` belongs to the schedule set at
 * `setAt`, the moment the day or time was last set: it falls after that
 * moment. At or before it, it belongs to the old schedule and does not count.
 * With no moment saved, there is only the one schedule, and everything
 * belongs to it. The tree, and Flexible's file on the saved reminder, read
 * this one rule.
 */
export function belongsToThisSchedule(stamp: number, setAt: number | undefined): boolean {
    return setAt === undefined || stamp > setAt;
}
