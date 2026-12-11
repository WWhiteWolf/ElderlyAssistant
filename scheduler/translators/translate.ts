// The one translator, and the table of rules that drives it.
//
// It is handed one saved reminder at a time and turns it into the shape the
// engine reads. It decides nothing about which reminders to arm, how
// many occurrences to work out, or whether a done item still wants speaking to
// — all of that is answered further along, once, against the common shape. Its
// whole job is to say what an item IS.
//
// There is one translator because nothing in the engine goes by page.
// The decision tree (`tree.ts`) branches on the capability bits, the state
// fields and `hasDueTimeBit`; no branch reads the screen code.
// `armdepth.ts` answers one for every item. The screen code is carried as
// the source word an alert is owned and named by. That is what the codes and
// the bits were designed to do: turn each reminder kind's difference into
// data, set once at the boundary. The differences live in a table of rules below,
// and the translating work itself is written once.
//
// The rules are written as accessors rather than as field-name strings, so the
// compiler checks each rule set against the one saved shape. A table
// of strings could not be checked, and readability and the compiler's checking
// are what this app trades for.
//
// It reads nothing, writes nothing, and knows nothing about the phone — so
// Node can check it in a fraction of a second. What it hands over does not
// depend on the time (#154-new): the same saved item translates the same at
// any moment, so translating once, at the real time, serves every day the
// tree is asked about. Which year a Birthday falls in next is the calendar
// code's work, walked from the saved year.

import { NO_TIME_HOUR, NO_TIME_MINUTE, dayThatExists, fullDateText, twelveHourTime } from '../../constants/dates.ts';
import type {
    BannerButtonsCode,
    DateWriteCode,
    DoneActionCode,
    HowLongCode,
    LeadTime,
    PushBackSourceCode,
    PushBackWordCode,
    QuarterlyStepCode,
    ReminderSourceCode,
    RepeatUnitCode,
    ShapedItem,
    TimeWriteCode,
} from '../inputshape.ts';
import { quarterlyStepCodeOf, quarterlyStepDaysOf } from '../inputshape.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import {
    birthdayReminderLine,
    birthdayRowName,
    withDerivedBirthdaySetting,
} from '../../modules/birth-year.ts';
import {
    keepOfferedOptions,
    listedOptionsToEngine,
    offeredOf,
    type OptionId,
} from '../../modules/options/all-options.ts';
import { isFlexible } from '../../modules/options/flexible/meaning.ts';
import type { KindFacts } from '../../modules/options/option-shape.ts';

// ---------------------------------------------------------------------------
// One: what a reminder kind's rules are
// ---------------------------------------------------------------------------

/**
 * When an item comes due, as one reminder kind's rules work it out.
 *
 * Repeating items set the hour and the minute, and a one-off sets the moment
 * alone. The fields that do not belong are left off rather than filled in with
 * something meaningless.
 */
export interface DueFields {
    hasDueTimeBit: boolean;
    dueHour?: number;
    dueMinute?: number;
    dueMonthDay?: number;
    dueMoment?: number;
}

/**
 * Everything the translator needs to know about one reminder kind.
 *
 * The first group is constant — the same for every item of that kind — and
 * the second group is read from the saved item. Between them they are the whole
 * difference between kinds, which is why there is only one translator.
 */
export interface ScreenRules {
    // ---- constants, the same for every item of the kind ----

    /**
     * The unit they repeat in, left off for an appointment or Bucket List item.
     *
     * The translator writes the repeat group from the row. It does not read a
     * repeat rule from the saved item.
     */
    repeatUnitCode?: RepeatUnitCode;
    /** How many units between occurrences. Written with the unit, as 1. */
    repeatIntervalCount?: number;
    /**
     * The weekday this saved item comes due on, when its kind has one.
     */
    weekdayNumberOf?: (saved: ReminderItem) => number | undefined;
    /** The items can be marked done at all. */
    canBeDoneBit: boolean;
    /**
     * How the kind is pushed back: snoozed or delayed. Left off, it cannot
     * be pushed back. Its pushed-back alerts' source word is made from it,
     * `pushBackSourceCodeOf`.
     */
    pushBackWordCode?: PushBackWordCode;
    /** What Done does for this kind. */
    doneActionCode: DoneActionCode;
    /** What Save writes for year, month, and day. */
    dateWriteCode: DateWriteCode;
    /** What Save writes for hour and minute. */
    timeWriteCode: TimeWriteCode;
    /**
     * The options this kind offers, in the order its Options sheet shows
     * them. An option may also have its own condition, such as If it is
     * missed asking only a reminder with a time; `optionsOfferedFor` says
     * what one reminder is offered.
     */
    allowedOptionIds: readonly OptionId[];
    /**
     * The date line on New and Edit. Left off, it is Due Date.
     */
    dateLabelText?: string;
    /** True when Save keeps the reminders-before chips. */
    keepsLeadChipsBit: boolean;
    /**
     * True when the birthdate is identity: it belongs with the name, Done
     * does not move it, and the next fire date is derived from it.
     *
     * Left off, this kind has none.
     */
    keepsBirthYearBit?: boolean;
    /**
     * How many calendar days ahead the date may be before it takes a slot.
     *
     * Left off, this kind does not wait. The join reads this number and
     * measures from the due date, so a reminder-before can be armed.
     */
    waitsUntilNearDays?: number;
    /**
     * A snooze must land later the same day it is tapped. One that would go
     * over into the next day is not saved, so the day is missed (Patrick,
     * 169-new). Birthdays only. Left off, a snooze may go to another day.
     */
    snoozeStaysInItsDayBit?: boolean;
    /**
     * The reminder lives on Daily: its row there has buttons and opens Edit.
     * Left off, it is a visitor on Daily, with no buttons, and a tap opens its
     * own page (piece 7). Daily only.
     */
    livesOnDailyBit?: boolean;
    /**
     * The Snooze pop-up from the row offers 1, 5 and 10 minutes first, then
     * the alert's own delays (piece 7). Daily, Appointments and Birthdays.
     */
    asksShortSnoozeMinutesBit?: boolean;
    /**
     * The calendar page leaves it out (piece 7). Daily, which is every day,
     * and Bucket List, which has no day.
     */
    leftOffCalendarBit?: boolean;
    /**
     * The reminder has no day: it never comes due, so Daily never draws a
     * missed line for it (piece 7). Bucket List only.
     */
    hasNoDayBit?: boolean;
    /** How long the Done tick on its own page lasts (#159-new). */
    tickLastsCode: HowLongCode;
    /**
     * The kind's own short length for the not-done warning: the answer "The
     * missed line stays a short while" (179-new), and the length on a kind
     * that is not asked "If it is missed" (#160-new).
     */
    unansweredWarningLastsCode: HowLongCode;
    /**
     * The short while, where it differs from the length above: Daily keeps
     * the line 3 days, though its next one comes the next day (Patrick,
     * 181-new). `shortWhileOf` reads the two as one rule, for the engine and
     * for the words of If it is missed alike.
     */
    shortWhileLastsCode?: HowLongCode;
    /** Which registered button set the banner carries. */
    bannerButtonsCode?: BannerButtonsCode;
    /**
     * Which registered button set a missing-day occurrence carries.
     *
     * Left off when this kind has no Then / Next Day banner.
     */
    shiftedBannerButtonsCode?: BannerButtonsCode;
    /**
     * Which registered button set a reminder-before alert carries, when it
     * differs from the alert at the moment itself. Appointments only: a
     * before alert has OK alone, and the alert at its own time has Done, OK
     * and the delays (Patrick, #161-new). Left off, every alert carries
     * the one set.
     */
    beforeBannerButtonsCode?: BannerButtonsCode;
    /**
     * The Quarterly step, left off on every other kind.
     *
     * none is every three months. A day-count is that many days from the
     * entered date.
     */
    quarterlyStepOf?: (saved: ReminderItem) => QuarterlyStepCode;

    // ---- read from the saved item ----
    //
    // The id, Done and the push-back time are read the same way for every
    // kind, once, in the translating work below.

    /** The name the banner and the rows show. Left off, the saved label. */
    nameOf?: (saved: ReminderItem) => string;
    dueOf: (saved: ReminderItem) => DueFields;
    leadTimesOf: (saved: ReminderItem) => LeadTime[];
    bannerTitleTextOf: (saved: ReminderItem) => string;
    bannerBodyTextOf: (saved: ReminderItem) => string;
}

// ---------------------------------------------------------------------------
// Two: the core
// ---------------------------------------------------------------------------

/**
 * Turn one saved reminder into the common shape the engine reads.
 */
function translateOne(rules: ScreenRules, saved: ReminderItem): ShapedItem {
    const due = rules.dueOf(saved);
    // Only a kind that can be pushed back carries a push-back time.
    const pushedBackToStamp = rules.pushBackWordCode !== undefined ? saved.snoozedUntil : undefined;
    const weekdayNumber = rules.weekdayNumberOf?.(saved);
    // The weekday list is written only when the weekly item has a complete
    // weekday and time.
    const repeatWeekdayList =
        due.hasDueTimeBit && weekdayNumber !== undefined
            ? [{ weekdayNumber }]
            : undefined;
    const quarterlyStep = rules.quarterlyStepOf?.(saved);
    const quarterlyDays = quarterlyStep !== undefined ? quarterlyStepDaysOf(quarterlyStep) : undefined;
    // Only real stamps are carried; anything else on an older or hand-made
    // save is passed over.
    const missedDays = Array.isArray(saved.missedDays)
        ? saved.missedDays.filter((one): one is number => typeof one === 'number' && Number.isFinite(one))
        : [];

    return {
        // ---- what the item is ----

        sourceScreenCode: saved.kind,
        itemIdText: saved.id,
        itemNameText: nameOfItem(rules, saved),

        // ---- when it comes due ----

        hasDueTimeBit: due.hasDueTimeBit,
        // The due fields the kind's rules worked out, spread in as they came.
        // Each rule set leaves off the fields that do not belong, and leaves
        // off all of them when the item has no time, rather than filling them
        // in with zeros. Midnight is a real time, so a zero would have to be
        // interpreted before it could be told apart from an absence.
        ...(due.dueHour !== undefined ? { dueHour: due.dueHour } : {}),
        ...(due.dueMinute !== undefined ? { dueMinute: due.dueMinute } : {}),
        ...(due.dueMonthDay !== undefined ? { dueMonthDay: due.dueMonthDay } : {}),
        ...(due.dueMoment !== undefined ? { dueMoment: due.dueMoment } : {}),
        ...(quarterlyDays !== undefined
            ? { repeatUnitCode: 'day' as const, repeatIntervalCount: quarterlyDays }
            : {
                ...(rules.repeatUnitCode !== undefined ? { repeatUnitCode: rules.repeatUnitCode } : {}),
                ...(rules.repeatIntervalCount !== undefined
                    ? { repeatIntervalCount: rules.repeatIntervalCount }
                    : {}),
            }),
        ...(quarterlyStep !== undefined ? { quarterlyStepCode: quarterlyStep } : {}),
        ...(repeatWeekdayList !== undefined ? { repeatWeekdayList } : {}),

        // ---- capability bits: what this kind of item is allowed to do ----

        canBeDoneBit: rules.canBeDoneBit,
        ...(rules.snoozeStaysInItsDayBit ? { snoozeStaysInItsDayBit: true } : {}),
        ...(rules.livesOnDailyBit ? { livesOnDailyBit: true } : {}),
        ...(rules.hasNoDayBit ? { hasNoDayBit: true } : {}),
        tickLastsCode: rules.tickLastsCode,
        unansweredWarningLastsCode: rules.unansweredWarningLastsCode,
        shortWhileLastsCode: shortWhileOf(rules),
        ...(rules.pushBackWordCode !== undefined
            ? { pushBackSourceCode: pushBackSourceCodeOf(saved.kind, rules.pushBackWordCode) }
            : {}),
        doneActionCode: rules.doneActionCode,
        ...(rules.waitsUntilNearDays !== undefined
            ? { waitsUntilNearDays: rules.waitsUntilNearDays }
            : {}),

        // ---- state: what has actually happened to this occurrence ----

        isDoneBit: saved.completed === true,
        doneOnDailyBit: saved.doneOnDaily === true,
        ...(typeof saved.timeSetAt === 'number'
            ? { timeSetAtStamp: saved.timeSetAt }
            : {}),
        ...(typeof saved.year === 'number'
            && typeof saved.month === 'number'
            && typeof saved.day === 'number'
            ? { savedDate: { yearNumber: saved.year, monthNumber: saved.month, dayNumber: saved.day } }
            : {}),
        // Carried through exactly as saved, a stamp already in the past
        // included. Whether a stamp has been spent is a judgment, and
        // the decision tree already makes it; making it twice, in two places,
        // is how the two would come to disagree.
        ...(pushedBackToStamp != null ? { pushedBackToStamp } : {}),
        ...(typeof saved.leftCycleStamp === 'number'
            ? { leftCycleStamp: saved.leftCycleStamp }
            : {}),
        ...(typeof saved.skippedCycleStamp === 'number'
            ? { skippedCycleStamp: saved.skippedCycleStamp }
            : {}),
        ...(typeof saved.doneAt === 'number'
            ? { doneAtStamp: saved.doneAt }
            : {}),
        ...(typeof saved.doneFor === 'number'
            ? { doneForStamp: saved.doneFor }
            : {}),
        ...(typeof saved.priorYear === 'number'
            && typeof saved.priorMonth === 'number'
            && typeof saved.priorDay === 'number'
            ? { priorSavedDate: { yearNumber: saved.priorYear, monthNumber: saved.priorMonth, dayNumber: saved.priorDay } }
            : {}),
        ...(missedDays.length > 0 ? { missedDayStampList: missedDays } : {}),
        ...(typeof saved.doneOrSnoozedAt === 'number'
            ? { doneOrSnoozedAtStamp: saved.doneOrSnoozedAt }
            : {}),
        ...(typeof saved.okedEarlyAt === 'number'
            ? { okedEarlyAtStamp: saved.okedEarlyAt }
            : {}),

        // ---- how far ahead to speak ----

        // Each kind states its own lead times. An empty list means nothing to
        // say. The recurring kinds speak at the moment itself. Appointments
        // add the reminders the person set, and Bucket List has none.
        leadTimeList: rules.leadTimesOf(saved),

        // ---- the banner's words ----

        // The heading and sentence are accessors because some reminder kinds
        // include the item's name or cadence in their banner words.
        bannerTitleText: rules.bannerTitleTextOf(saved),
        bannerBodyText: rules.bannerBodyTextOf(saved),
        ...(rules.bannerButtonsCode !== undefined
            ? { bannerButtonsCode: rules.bannerButtonsCode }
            : {}),
        ...(rules.shiftedBannerButtonsCode !== undefined
            ? { shiftedBannerButtonsCode: rules.shiftedBannerButtonsCode }
            : {}),
        ...(rules.beforeBannerButtonsCode !== undefined
            ? { beforeBannerButtonsCode: rules.beforeBannerButtonsCode }
            : {}),
    };
}

/** The name the banner and the rows show: the row's own, or the saved label. */
function nameOfItem(rules: ScreenRules, saved: ReminderItem): string {
    return rules.nameOf?.(saved) ?? saved.label;
}

// ---------------------------------------------------------------------------
// Three: the one saved list, by kind
// ---------------------------------------------------------------------------

/**
 * One lead time of nothing-before: speak at the moment itself.
 *
 * The recurring kinds want that and only that. An amount of zero is not a
 * special case later on — zero taken from the base is the base.
 */
const atTheMomentItself: LeadTime[] = [
    { leadFormCode: 'offset', leadAmount: 0, leadUnitCode: 'minutes', leadIsBeforeBit: false },
];

/** A dated item's due fields. The day of the month stays the saved day. */
function datedDueOf(item: ReminderItem, hour: number | undefined, minute: number | undefined): DueFields {
    if (typeof item.year !== 'number'
        || typeof item.month !== 'number'
        || typeof item.day !== 'number') {
        if (hour !== undefined && minute !== undefined) {
            return { hasDueTimeBit: true, dueHour: hour, dueMinute: minute };
        }
        return { hasDueTimeBit: false };
    }
    const h = hour ?? 0;
    const m = minute ?? 0;
    const day = dayThatExists(item.year, item.month, item.day);
    return {
        hasDueTimeBit: true,
        dueMoment: new Date(item.year, item.month, day, h, m, 0, 0).getTime(),
        dueHour: h,
        dueMinute: m,
        dueMonthDay: item.day,
    };
}

/**
 * The banner's due sentence for an appointment, in the pages' own words:
 * "Due: Dec 5, 2026 at 2:00 PM" (Patrick).
 */
function dueSentence(year: number, month: number, day: number, hour: number, minute: number): string {
    return `Due: ${fullDateText(year, month, day)} at ${twelveHourTime(hour, minute)}`;
}

function leadTimesFromReminders(item: ReminderItem): LeadTime[] {
    if (!item.reminders || item.reminders.length === 0) {
        return [];
    }
    return item.reminders.map((reminder) => {
        if (reminder.kind === 'clock') {
            const named = reminder.timeOfDay === 'evening' ? 'evening'
                : reminder.timeOfDay === 'midday' ? 'midday'
                    : 'morning';
            return {
                leadFormCode: 'clock' as const,
                leadDaysBefore: reminder.daysBefore ?? 0,
                leadNamedTimeCode: named,
                leadIsBeforeBit: true,
                leadPartText: reminder.id,
            };
        }
        return {
            leadFormCode: 'offset' as const,
            leadAmount: reminder.amount,
            leadUnitCode: reminder.unit,
            leadIsBeforeBit: true,
            leadPartText: reminder.id,
        };
    });
}

/**
 * The lead times of a kind that speaks at the moment itself and nothing
 * before.
 */
function speaksAtTheMoment(): LeadTime[] {
    return atTheMomentItself;
}

/**
 * The set time itself, then any reminders-before chips. An empty chip list
 * still speaks at the moment itself (#74-new; reverses #52-new).
 */
function speaksAtTheMomentAndChips(item: ReminderItem): LeadTime[] {
    return [...atTheMomentItself, ...leadTimesFromReminders(item)];
}

/** The alert sentence of the kinds that come round on their own. */
function timeForSentence(item: ReminderItem): string {
    return `Time for ${item.label}!`;
}

/** The alert heading that names the reminder. */
function reminderHeading(item: ReminderItem): string {
    return `📋 Reminder: ${item.label}`;
}

/** The due fields of a Monthly, Quarterly or Yearly: its saved date and time. */
function cadenceDueOf(item: ReminderItem): DueFields {
    const hour = typeof item.hour === 'number' ? item.hour : undefined;
    const minute = typeof item.minute === 'number' ? item.minute : undefined;
    return datedDueOf(item, hour, minute);
}

/** The seed year for a Birthday saved with no year. A leap year. */
const BIRTHDAY_SEED_YEAR = 2000;

/**
 * The kinds' table: one row for each saved kind, each stating its own facts
 * in full. No row is made from another.
 */
const rulesByKind: Record<ReminderItem['kind'], ScreenRules> = {
    daily: {
        tickLastsCode: 'thatDay',
        // It comes round again the next day.
        unansweredWarningLastsCode: 'never',
        // The short while is 3 days, past the next day's one (Patrick, 181-new).
        shortWhileLastsCode: 'threeDaysPastTheNext',
        repeatUnitCode: 'day',
        repeatIntervalCount: 1,
        canBeDoneBit: true,
        pushBackWordCode: 'snooze',
        livesOnDailyBit: true,
        asksShortSnoozeMinutesBit: true,
        leftOffCalendarBit: true,
        doneActionCode: 'thisCycle',
        dateWriteCode: 'none',
        timeWriteCode: 'ifPendingTime',
        allowedOptionIds: ['whenMissed'],
        keepsLeadChipsBit: false,
        bannerTitleTextOf: () => 'Daily Routine',
        bannerButtonsCode: 'routineactions',
        dueOf: (item) =>
            typeof item.hour === 'number' && typeof item.minute === 'number'
                ? { hasDueTimeBit: true, dueHour: item.hour, dueMinute: item.minute }
                : { hasDueTimeBit: false },
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    weekly: {
        tickLastsCode: 'threeDays',
        unansweredWarningLastsCode: 'threeDays',
        repeatUnitCode: 'week',
        repeatIntervalCount: 1,
        canBeDoneBit: true,
        pushBackWordCode: 'snooze',
        doneActionCode: 'thisCycle',
        dateWriteCode: 'weekday',
        timeWriteCode: 'alwaysPendingTime',
        // Weekly has no Holidays; it has Fixed or flexible (Patrick, #157-new,
        // in place of the #119-new Thanksgiving move).
        allowedOptionIds: ['flexible', 'whenMissed'],
        keepsLeadChipsBit: false,
        bannerTitleTextOf: () => 'Weekly Chore',
        bannerButtonsCode: 'weeklyactions',
        // A flexible Weekly comes on the weekday of its last Done, so the calendar
        // steps a week at a time from that Done. Before any Done it is the
        // weekday picked, as a fixed one is (Patrick, #157-new).
        weekdayNumberOf: (item) => {
            if (typeof item.day !== 'number') return undefined;
            const from = flexibleCountsFrom(item);
            return from === undefined ? item.day : new Date(from).getDay();
        },
        dueOf: (item) =>
            typeof item.day === 'number'
                && typeof item.hour === 'number'
                && typeof item.minute === 'number'
                ? {
                    hasDueTimeBit: true,
                    dueHour: item.hour,
                    dueMinute: item.minute,
                }
                : { hasDueTimeBit: false },
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    monthly: {
        tickLastsCode: 'aWeek',
        unansweredWarningLastsCode: 'aWeek',
        repeatUnitCode: 'month',
        repeatIntervalCount: 1,
        canBeDoneBit: true,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'calendar',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'secondThursday', 'wednesdayAfter', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 30,
        bannerTitleTextOf: () => 'Monthly',
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        dueOf: cadenceDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    quarterly: {
        tickLastsCode: 'aWeek',
        unansweredWarningLastsCode: 'aWeek',
        repeatUnitCode: 'month',
        repeatIntervalCount: 3,
        canBeDoneBit: true,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'calendar',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 60,
        bannerTitleTextOf: () => 'Quarterly',
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        quarterlyStepOf: (item) => quarterlyStepCodeOf(item.intervalDays),
        dueOf: cadenceDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    yearly: {
        tickLastsCode: 'aWeek',
        unansweredWarningLastsCode: 'aWeek',
        repeatUnitCode: 'year',
        repeatIntervalCount: 1,
        canBeDoneBit: true,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'calendar',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 60,
        bannerTitleTextOf: () => 'Yearly',
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        dueOf: cadenceDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    // The alert at an Appointment's own time has Done, OK and the delays; a
    // reminder-before alert has OK alone. An Appointment can be snoozed, from its
    // alert and from its row (Patrick, #161-new).
    appointments: {
        tickLastsCode: 'untilDeleted',
        // Not asked; it stays until it is deleted.
        unansweredWarningLastsCode: 'untilDealtWith',
        canBeDoneBit: true,
        pushBackWordCode: 'snooze',
        // The same 1 to 60 minutes as Daily (#161-new).
        asksShortSnoozeMinutesBit: true,
        doneActionCode: 'endItem',
        dateWriteCode: 'required',
        // An Appointment must have a time (Patrick, #161-new).
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays'],
        keepsLeadChipsBit: true,
        bannerButtonsCode: 'appointmentactions',
        beforeBannerButtonsCode: 'appointmentsok',
        dueOf: (item) => {
            if (typeof item.year === 'number'
                && typeof item.month === 'number'
                && typeof item.day === 'number') {
                return {
                    hasDueTimeBit: true,
                    dueMoment: new Date(
                        item.year,
                        item.month,
                        item.day,
                        item.hour ?? NO_TIME_HOUR,
                        item.minute ?? NO_TIME_MINUTE,
                        0,
                        0,
                    ).getTime(),
                };
            }
            return { hasDueTimeBit: false };
        },
        leadTimesOf: speaksAtTheMomentAndChips,
        bannerTitleTextOf: reminderHeading,
        bannerBodyTextOf: (item) => {
            if (typeof item.year !== 'number'
                || typeof item.month !== 'number'
                || typeof item.day !== 'number') {
                return '';
            }
            return dueSentence(
                item.year,
                item.month,
                item.day,
                item.hour ?? NO_TIME_HOUR,
                item.minute ?? NO_TIME_MINUTE,
            );
        },
    },

    // The alert at the birthday itself has Done, OK and the delays, by minutes
    // only; a reminder-before alert has OK alone, as on Appointments. The row's
    // Snooze waits for the alert at the birthday itself (piece 6, #149-new).
    birthdays: {
        tickLastsCode: 'aWeek',
        unansweredWarningLastsCode: 'aWeek',
        repeatUnitCode: 'year',
        repeatIntervalCount: 1,
        canBeDoneBit: true,
        pushBackWordCode: 'snooze',
        // The same choices as Appointments (170-new).
        asksShortSnoozeMinutesBit: true,
        // By minutes, to later the same day, never by days (#149-new). Over
        // midnight it is not saved, and the birthday is missed (169-new).
        snoozeStaysInItsDayBit: true,
        doneActionCode: 'advanceDate',
        dateWriteCode: 'required',
        timeWriteCode: 'ifTimeSet',
        // Holidays came off Birthdays: a birthday stays on its date (174-new).
        allowedOptionIds: ['whenMissed'],
        keepsLeadChipsBit: true,
        keepsBirthYearBit: true,
        dateLabelText: 'Birthdate',
        waitsUntilNearDays: 60,
        bannerButtonsCode: 'appointmentactions',
        beforeBannerButtonsCode: 'appointmentsok',
        shiftedBannerButtonsCode: 'shifteddayactions',
        nameOf: birthdayRowName,
        // The saved year is the seed, as saved; the calendar code walks on from
        // it to the next birthday after whatever moment it is asked about, so a
        // past day still finds its own. Done moves the saved year on. With no
        // saved year, a leap year seeds it, so a 29 February keeps its day.
        dueOf: (item) => {
            if (typeof item.month !== 'number' || typeof item.day !== 'number') {
                return { hasDueTimeBit: false };
            }
            const year = typeof item.year === 'number' ? item.year : BIRTHDAY_SEED_YEAR;
            return datedDueOf({ ...item, year }, item.hour ?? NO_TIME_HOUR, item.minute ?? NO_TIME_MINUTE);
        },
        leadTimesOf: speaksAtTheMomentAndChips,
        bannerTitleTextOf: reminderHeading,
        bannerBodyTextOf: birthdayReminderLine,
    },

    bucketlist: {
        tickLastsCode: 'untilDeleted',
        // It has no day.
        unansweredWarningLastsCode: 'never',
        canBeDoneBit: true,
        leftOffCalendarBit: true,
        hasNoDayBit: true,
        doneActionCode: 'endItem',
        dateWriteCode: 'none',
        timeWriteCode: 'none',
        allowedOptionIds: [],
        keepsLeadChipsBit: false,
        dueOf: () => ({ hasDueTimeBit: false }),
        leadTimesOf: () => [],
        bannerTitleTextOf: reminderHeading,
        bannerBodyTextOf: () => '',
    },
};

/** True when a value names one row in the current saved-kind table. */
export function isCurrentSavedKind(value: unknown): value is ReminderItem['kind'] {
    return typeof value === 'string'
        && Object.prototype.hasOwnProperty.call(rulesByKind, value);
}

/**
 * Validate one stored item against the current kind table and sanitize its
 * Options fields from that same row. When the row keeps a birthdate, Restore
 * writes the year of birth and derives the next fire date from it.
 */
export function sanitizeCurrentReminderItem(
    value: unknown,
    nowMs: number = Date.now(),
): ReminderItem | null {
    if (!value || typeof value !== 'object') return null;
    const candidate = value as { id?: unknown; kind?: unknown };
    if (typeof candidate.id !== 'string' || !isCurrentSavedKind(candidate.kind)) {
        return null;
    }
    const saved = value as ReminderItem;
    const rules = rulesByKind[candidate.kind];
    let out = dropRetiredFields(keepOfferedOptions(saved, optionsOfferedFor(saved)));
    if (rules.keepsBirthYearBit) {
        out = withDerivedBirthdaySetting(out, nowMs);
    }
    return out;
}

/** Validate and sanitize a whole current saved list, or reject it whole. */
export function sanitizeCurrentReminderItems(
    value: unknown,
    nowMs: number = Date.now(),
): ReminderItem[] | null {
    if (!Array.isArray(value)) return null;
    const out: ReminderItem[] = [];
    for (const one of value) {
        const sanitized = sanitizeCurrentReminderItem(one, nowMs);
        if (!sanitized) return null;
        out.push(sanitized);
    }
    return out;
}

/** Turn one saved item into the shape the engine reads. */
export function translateReminderItem(item: ReminderItem): ShapedItem {
    const rules = rulesByKind[item.kind];
    return withSavedOptions(rules, item, translateOne(rules, item));
}

/**
 * Carry the Options fields the engine already knows how to read.
 *
 * The kind's row decides which options are allowed, one list whatever a
 * Quarterly steps by. Each option on the option list hands its own
 * part across through its file. Then or Next Day is the table's missing-day
 * button set, not a saved preference.
 */
function withSavedOptions(
    rules: ScreenRules,
    saved: ReminderItem,
    shaped: ShapedItem,
): ShapedItem {
    return listedOptionsToEngine(saved, shaped, rules.allowedOptionIds);
}

/** The unit this saved kind repeats in, from the translator's table. */
export function repeatUnitCodeOf(kind: ReminderItem['kind']): RepeatUnitCode | undefined {
    return rulesByKind[kind].repeatUnitCode;
}

/**
 * True when this saved kind comes once rather than repeating, as an
 * Appointment does: its row has no unit to repeat in.
 */
export function comesOnceOf(kind: ReminderItem['kind']): boolean {
    return repeatUnitCodeOf(kind) === undefined;
}

/**
 * How long the missed line stays for the answer "The missed line stays a
 * short while": the row's own short while where it gives one, and its
 * unanswered length otherwise. The one rule for it: the engine and the words
 * of If it is missed both read it here, so the two cannot drift apart.
 */
function shortWhileOf(rules: ScreenRules): HowLongCode {
    return rules.shortWhileLastsCode ?? rules.unansweredWarningLastsCode;
}

/**
 * What the kinds' table says about a kind, as an option is handed it, so no
 * option is ever told the kind itself.
 */
export function kindFactsOf(kind: ReminderItem['kind']): KindFacts {
    return { comesOnce: comesOnceOf(kind), shortWhileLasts: shortWhileOf(rulesByKind[kind]) };
}

/** What Done does for this saved kind, from the translator's table. */
export function doneActionCodeOf(kind: ReminderItem['kind']): DoneActionCode {
    return rulesByKind[kind].doneActionCode;
}

/**
 * True when Done is for this cycle and that cycle repeats by week.
 *
 * This is derived from the two existing table facts. It is not another
 * Weekly capability bit.
 */
export function usesWeeklyCycleStampOf(kind: ReminderItem['kind']): boolean {
    return doneActionCodeOf(kind) === 'thisCycle'
        && repeatUnitCodeOf(kind) === 'week';
}

/** What Save writes for year, month, and day, from the translator's table. */
export function dateWriteCodeOf(kind: ReminderItem['kind']): DateWriteCode {
    return rulesByKind[kind].dateWriteCode;
}

/** What Save writes for hour and minute, from the translator's table. */
export function timeWriteCodeOf(kind: ReminderItem['kind']): TimeWriteCode {
    return rulesByKind[kind].timeWriteCode;
}

/** True when Save keeps the reminders-before chips. */
export function keepsLeadChipsOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].keepsLeadChipsBit;
}

/** True when the birthdate is identity and the next fire is derived from it. */
export function keepsBirthYearOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].keepsBirthYearBit === true;
}

/** True when the reminder lives on Daily; otherwise it is a visitor there (piece 7). */
export function livesOnDailyOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].livesOnDailyBit === true;
}

/** True when the row's Snooze offers 1, 5 and 10 minutes first (piece 7). */
export function asksShortSnoozeMinutesOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].asksShortSnoozeMinutesBit === true;
}

/** True when the reminder has no day, so Daily draws no missed line for it (piece 7). */
export function hasNoDayOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].hasNoDayBit === true;
}

/** True when the calendar page leaves the reminder out (piece 7). */
export function leftOffCalendarOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].leftOffCalendarBit === true;
}

/** The visible name from the translator's table. */
export function itemNameOf(item: ReminderItem): string {
    return nameOfItem(rulesByKind[item.kind], item);
}

/** The date line on New and Edit, or Due Date when the table leaves it off. */
export function dateLabelTextOf(kind: ReminderItem['kind']): string {
    return rulesByKind[kind].dateLabelText ?? 'Due Date';
}

/** How many days ahead the date may be, from the translator's table. */
export function waitsUntilNearDaysOf(kind: ReminderItem['kind']): number | undefined {
    return rulesByKind[kind].waitsUntilNearDays;
}

/**
 * The moment a flexible Weekly counts its week from, or nothing (#157-new).
 * Flexible's spot in the translator: the Weekly row's weekday and the daily
 * roll in `scheduler/dailyreset.ts` both ask here. The option itself is
 * `modules/options/flexible/`.
 *
 * That is its latest Done: the Done time while the tick shows, or the one
 * kept once the tick was cleared. A Done from before the day or time was
 * last set belongs to the old schedule and is not counted.
 */
export function flexibleCountsFrom(item: ReminderItem): number | undefined {
    if (!rulesByKind[item.kind].allowedOptionIds.includes('flexible')) return undefined;
    if (!isFlexible(item)) return undefined;
    const stamps = [item.doneAt, item.flexibleFrom].filter(
        (one): one is number => typeof one === 'number',
    );
    if (stamps.length === 0) return undefined;
    const latest = Math.max(...stamps);
    if (typeof item.timeSetAt === 'number' && latest < item.timeSetAt) return undefined;
    return latest;
}

/**
 * Drop the saved fields nothing writes any more, so an older save reads as a
 * new one would.
 *
 * - The yes or no of the old "If missed, does it still need doing?". It is
 *   not carried over, and the reminder reads as unanswered (Patrick,
 *   #160-new).
 * - Float, which is not a row: the last existing day is always the engine's
 *   rule.
 * - Then or Next Day on a shifted banner, which is a tap, not a field.
 * - The same-week move, dropped at #119-new.
 */
export function dropRetiredFields(item: ReminderItem): ReminderItem {
    const out: ReminderItem & {
        stillNeedsDoing?: unknown;
        floatDay?: unknown;
        shiftedChoice?: unknown;
        afterSetDay?: unknown;
    } = { ...item };
    delete out.stillNeedsDoing;
    delete out.floatDay;
    delete out.shiftedChoice;
    delete out.afterSetDay;
    return out;
}

/** True when this kind writes a Quarterly step. */
export function hasQuarterlyStepOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].quarterlyStepOf !== undefined;
}

/**
 * The Quarterly step of a saved reminder, read by its kind's row: none on
 * every kind but Quarterly. The one reading of the saved step, for Edit's
 * chips and for moving a dated reminder on.
 */
export function quarterlyStepOfItem(item: ReminderItem): QuarterlyStepCode {
    return rulesByKind[item.kind].quarterlyStepOf?.(item) ?? 'none';
}

/**
 * The options a kind's row on the table allows: one list, so a Quarterly
 * every 30, 60 or 90 days has the same options as one every three months.
 * `optionsOfferedFor` also applies each option's own condition.
 */
export function allowedOptionIdsOf(kind: ReminderItem['kind']): readonly OptionId[] {
    return rulesByKind[kind].allowedOptionIds;
}

/**
 * The options one saved reminder is offered: its kind's list, less any whose
 * own condition it does not meet. Whether it comes due at a time is the
 * kind's own rule.
 */
export function optionsOfferedFor(item: ReminderItem): OptionId[] {
    const rules = rulesByKind[item.kind];
    return offeredOf(
        rules.allowedOptionIds,
        { hasTime: rules.dueOf(item).hasDueTimeBit },
    );
}

// ---------------------------------------------------------------------------
// Four: the alert sources, read from the table
// ---------------------------------------------------------------------------

/**
 * The source word a kind's pushed-back alerts carry: the kind's word, then
 * its push-back word, as "dailysnooze" and "monthlydelay". Made here only.
 */
function pushBackSourceCodeOf(kind: ReminderKind, word: PushBackWordCode): PushBackSourceCode {
    return `${kind}${word}`;
}

/** What one source word stands for: its kind, and how it was pushed back. */
export interface ReminderSource {
    kind: ReminderKind;
    /** Left off on the alert at the kind's own time. */
    pushBackWordCode?: PushBackWordCode;
}

/**
 * Every source word, from the table's rows: each kind's own, and each
 * pushed-back one. A kind added to the table brings its words with it.
 * Bucket List's word is here too, though it never makes an alert.
 */
const sourcePairs: readonly [ReminderSourceCode, ReminderSource][] =
    (Object.keys(rulesByKind) as ReminderKind[]).flatMap((kind) => {
        const word = rulesByKind[kind].pushBackWordCode;
        const own: [ReminderSourceCode, ReminderSource] = [kind, { kind }];
        return word === undefined
            ? [own]
            : [own, [pushBackSourceCodeOf(kind, word), { kind, pushBackWordCode: word }]];
    });

/** The same, looked up by any word the phone hands back. */
const sourcesByCode: ReadonlyMap<string, ReminderSource> = new Map(sourcePairs);

/**
 * The sources the scheduler answers for. A reminder carrying any other
 * source is never cancelled and never counted as one of the app's: it is
 * left where it is and counted against the room the phone has. When the
 * saved list cannot be read, reminders carrying these are left on the phone,
 * since unknown is not empty.
 */
export const REMINDER_SOURCE_CODES: readonly ReminderSourceCode[] = sourcePairs.map(([code]) => code);

/** What a source word stands for, or nothing when it is not one of these. */
export function reminderSourceOf(code: string): ReminderSource | undefined {
    return sourcesByCode.get(code);
}
