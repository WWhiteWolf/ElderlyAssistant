// The one translator, and the table of rules that drives it.
//
// It is handed the one saved reminder list and turns each saved item into the
// shape the engine reads. It decides nothing about which reminders to arm, how
// many occurrences to work out, or whether a done item still wants speaking to
// — all of that is answered further along, once, against the common shape. Its
// whole job is to say what an item IS.
//
// There is one translator because nothing in the engine goes by page.
// The decision tree (`tree.ts`) branches on the capability bits, the state
// fields and `hasDueTimeBit`; it reads the screen code only for whether a
// kind lives on Daily.
// `armdepth.ts` answers one for every item. The screen code is carried
// only so a tapped banner can be routed home. That is what the codes and the
// bits were designed to do: turn each reminder kind's difference into data,
// set once at the boundary. The differences live in a table of rules below,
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

import type {
    BannerButtonsCode,
    DateWriteCode,
    DoneActionCode,
    HowLongCode,
    LeadTime,
    OptionCaseCode,
    QuarterlyStepCode,
    RepeatUnitCode,
    ShapedItem,
    TimeWriteCode,
    WeeklyTimingCode,
    WhenMissedCode,
} from '../inputshape.ts';
import { MONTHLY_WEEKDAY_EXCLUSIVE_GROUP, quarterlyStepCodeOf, quarterlyStepDaysOf } from '../inputshape.ts';
import type { ReminderListSourceCode } from '../sources.ts';
import { enteredHolidayDates, FEDERAL_HOLIDAY_IDS } from '../holidays.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import {
    birthdayReminderLine,
    birthdayRowName,
    withDerivedBirthdaySetting,
} from '../../modules/birth-year.ts';
import {
    applyExclusiveGroupToItem,
    keepOptionsForCodes,
    optionsFromItem,
    secondThursdayComplete,
    wednesdayAfterComplete,
} from '../../modules/option-cases.ts';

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
    /** They can be snoozed, postponed or delayed. */
    canBePushedBackBit: boolean;
    /** The source used for a pushed-back reminder, when this kind allows one. */
    pushBackSourceCode?: ReminderListSourceCode;
    /** What Done does for this kind. */
    doneActionCode: DoneActionCode;
    /** What Save writes for year, month, and day. */
    dateWriteCode: DateWriteCode;
    /** What Save writes for hour and minute. */
    timeWriteCode: TimeWriteCode;
    /** The Options cases this kind is allowed to carry. */
    allowedOptionCaseCodes: readonly OptionCaseCode[];
    /**
     * Options this kind may carry when a Quarterly day-count chip is on.
     *
     * Left off, the kind has one Options list. A 30, 60, or 90 day chip
     * uses this list instead of allowedOptionCaseCodes.
     */
    allowedOptionCaseCodesWhenDayStep?: readonly OptionCaseCode[];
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
     * Bits that work together, of which only one can be true.
     *
     * Left off when the kind has no exclusive group. The monthly weekday
     * group is second Thursday and Wednesday after the 6th.
     */
    exclusiveGroupBits?: readonly OptionCaseCode[];
    /** The reminder stands for a group rather than one item. */
    standsForGroupBit: boolean;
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
     * 181-new).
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
    /**
     * True when this kind asks "If it is missed" (#160-new): every kind that
     * repeats. Appointments happen once and are not asked; a
     * missed one stays until it is deleted. A reminder with no time is not
     * asked either. Left off, it does not ask, and no answer is kept.
     */
    asksWhenMissedBit?: boolean;
    /** True when this kind asks Fixed or flexible (#157-new). Weekly only. */
    asksWeeklyTimingBit?: boolean;

    // ---- read from the saved item ----

    idOf: (saved: ReminderItem) => string;
    nameOf: (saved: ReminderItem) => string;
    isDoneOf: (saved: ReminderItem) => boolean;
    pushedBackStampOf: (saved: ReminderItem) => number | undefined;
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
    const pushedBackToStamp = rules.pushedBackStampOf(saved);
    const weekdayNumber = rules.weekdayNumberOf?.(saved);
    // The weekday list is written only when the weekly item has a complete
    // weekday and time.
    const repeatWeekdayList =
        due.hasDueTimeBit && weekdayNumber !== undefined
            ? [{ weekdayNumber }]
            : undefined;
    const quarterlyStep = rules.quarterlyStepOf?.(saved);
    const quarterlyDays = quarterlyStep !== undefined ? quarterlyStepDaysOf(quarterlyStep) : undefined;
    const whenMissed = whenMissedRead(saved);
    // Only real stamps are carried; anything else on an older or hand-made
    // save is passed over.
    const missedDays = Array.isArray(saved.missedDays)
        ? saved.missedDays.filter((one): one is number => typeof one === 'number' && Number.isFinite(one))
        : [];

    return {
        // ---- what the item is ----

        sourceScreenCode: saved.kind,
        itemIdText: rules.idOf(saved),
        itemNameText: rules.nameOf(saved),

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
        ...(rules.asksWeeklyTimingBit
            ? { weeklyTimingCode: weeklyTimingOf(saved) }
            : {}),
        // Default is float with the phone. The one-list translator overwrites
        // this from the saved Options fields when a named zone is present.
        floatsWithPhoneBit: true,

        // ---- capability bits: what this kind of item is allowed to do ----

        canBeDoneBit: rules.canBeDoneBit,
        canBePushedBackBit: rules.canBePushedBackBit,
        ...(rules.snoozeStaysInItsDayBit ? { snoozeStaysInItsDayBit: true } : {}),
        ...(rules.livesOnDailyBit ? { livesOnDailyBit: true } : {}),
        ...(rules.hasNoDayBit ? { hasNoDayBit: true } : {}),
        tickLastsCode: rules.tickLastsCode,
        unansweredWarningLastsCode: rules.unansweredWarningLastsCode,
        ...(rules.shortWhileLastsCode !== undefined
            ? { shortWhileLastsCode: rules.shortWhileLastsCode }
            : {}),
        ...(rules.pushBackSourceCode !== undefined
            ? { pushBackSourceCode: rules.pushBackSourceCode }
            : {}),
        doneActionCode: rules.doneActionCode,
        standsForGroupBit: rules.standsForGroupBit,
        ...(whenMissed !== undefined ? { whenMissedCode: whenMissed } : {}),
        ...(rules.waitsUntilNearDays !== undefined
            ? { waitsUntilNearDays: rules.waitsUntilNearDays }
            : {}),

        // ---- state: what has actually happened to this occurrence ----

        isDoneBit: rules.isDoneOf(saved),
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
    { leadFormCode: 'offset', leadAmount: 0, leadUnitCode: 'minutes' },
];

/**
 * The banner's due sentence for an appointment.
 */
function twoDigits(n: number): string {
    return n < 10 ? `0${n}` : `${n}`;
}

function lastDayOfMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
}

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
    const day = Math.min(item.day, lastDayOfMonth(item.year, item.month));
    return {
        hasDueTimeBit: true,
        dueMoment: new Date(item.year, item.month, day, h, m, 0, 0).getTime(),
        dueHour: h,
        dueMinute: m,
        dueMonthDay: item.day,
    };
}

function dueSentence(year: number, month: number, day: number, hour: number, minute: number): string {
    const date = `${twoDigits(month + 1)}/${twoDigits(day)}/${twoDigits(year % 100)}`;
    const time = `${twoDigits(hour)}:${twoDigits(minute)}`;
    return `Due: ${date} at ${time}`;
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
                leadPartText: reminder.id,
            };
        }
        return {
            leadFormCode: 'offset' as const,
            leadAmount: reminder.amount,
            leadUnitCode: reminder.unit,
            leadPartText: reminder.id,
        };
    });
}

const dailyCadenceRules: ScreenRules = {
    tickLastsCode: 'thatDay',
    // It comes round again the next day.
    unansweredWarningLastsCode: 'never',
    // The short while is 3 days, past the next day's one (Patrick, 181-new).
    shortWhileLastsCode: 'threeDaysPastTheNext',
    repeatUnitCode: 'day',
    repeatIntervalCount: 1,
    canBeDoneBit: true,
    canBePushedBackBit: true,
    pushBackSourceCode: 'dailysnooze',
    livesOnDailyBit: true,
    asksShortSnoozeMinutesBit: true,
    leftOffCalendarBit: true,
    doneActionCode: 'thisCycle',
    dateWriteCode: 'none',
    timeWriteCode: 'ifPendingTime',
    allowedOptionCaseCodes: ['timezone'],
    keepsLeadChipsBit: false,
    standsForGroupBit: false,
    asksWhenMissedBit: true,
    bannerTitleTextOf: () => 'Daily Routine',
    bannerButtonsCode: 'routineactions',
    idOf: (item) => item.id,
    nameOf: (item) => item.label,
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: (item) => item.snoozedUntil,
    dueOf: (item) =>
        typeof item.hour === 'number' && typeof item.minute === 'number'
            ? { hasDueTimeBit: true, dueHour: item.hour, dueMinute: item.minute }
            : { hasDueTimeBit: false },
    leadTimesOf: () => atTheMomentItself,
    bannerBodyTextOf: (item) => `Time for ${item.label}!`,
};

const weeklyCadenceRules: ScreenRules = {
    tickLastsCode: 'threeDays',
    unansweredWarningLastsCode: 'threeDays',
    repeatUnitCode: 'week',
    repeatIntervalCount: 1,
    canBeDoneBit: true,
    canBePushedBackBit: true,
    pushBackSourceCode: 'weeklysnooze',
    doneActionCode: 'thisCycle',
    dateWriteCode: 'weekday',
    timeWriteCode: 'alwaysPendingTime',
    // Weekly has no Holidays, fixed or flexible (Patrick, #157-new, in place
    // of the #119-new Thanksgiving move).
    allowedOptionCaseCodes: ['timezone'],
    keepsLeadChipsBit: false,
    standsForGroupBit: false,
    asksWhenMissedBit: true,
    asksWeeklyTimingBit: true,
    bannerTitleTextOf: () => 'Weekly Chore',
    bannerButtonsCode: 'weeklyactions',
    idOf: (item) => item.id,
    nameOf: (item) => item.label,
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: (item) => item.snoozedUntil,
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
    leadTimesOf: () => atTheMomentItself,
    bannerBodyTextOf: (item) => `Time for ${item.label}!`,
};

const datedCadenceRules: ScreenRules = {
    tickLastsCode: 'aWeek',
    unansweredWarningLastsCode: 'aWeek',
    repeatUnitCode: 'month',
    repeatIntervalCount: 1,
    canBeDoneBit: true,
    canBePushedBackBit: true,
    pushBackSourceCode: 'monthlydelay',
    doneActionCode: 'advanceDate',
    dateWriteCode: 'calendar',
    timeWriteCode: 'alwaysPendingDate',
    allowedOptionCaseCodes: ['holidays', 'timezone', 'secondThursday', 'wednesdayAfter'],
    keepsLeadChipsBit: false,
    exclusiveGroupBits: MONTHLY_WEEKDAY_EXCLUSIVE_GROUP,
    standsForGroupBit: false,
    // Quarterly and Yearly are built from this row and ask it too.
    asksWhenMissedBit: true,
    waitsUntilNearDays: 30,
    bannerTitleTextOf: () => 'Monthly',
    bannerButtonsCode: 'cadenceactions',
    shiftedBannerButtonsCode: 'shifteddayactions',
    idOf: (item) => item.id,
    nameOf: (item) => item.label,
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: (item) => item.snoozedUntil,
    dueOf: (item) => {
        const hour = typeof item.hour === 'number' ? item.hour : undefined;
        const minute = typeof item.minute === 'number' ? item.minute : undefined;
        return datedDueOf(item, hour, minute);
    },
    leadTimesOf: () => atTheMomentItself,
    bannerBodyTextOf: (item) => `Time for ${item.label}!`,
};

const quarterlyCadenceRules: ScreenRules = {
    ...datedCadenceRules,
    pushBackSourceCode: 'quarterlydelay',
    waitsUntilNearDays: 60,
    bannerTitleTextOf: () => 'Quarterly',
    quarterlyStepOf: (item) => quarterlyStepCodeOf(item.intervalDays),
    repeatIntervalCount: 3,
    allowedOptionCaseCodes: ['holidays', 'timezone'],
    allowedOptionCaseCodesWhenDayStep: ['holidays', 'timezone'],
    exclusiveGroupBits: undefined,
};

const yearlyCadenceRules: ScreenRules = {
    ...datedCadenceRules,
    repeatUnitCode: 'year',
    repeatIntervalCount: 1,
    pushBackSourceCode: 'yearlydelay',
    waitsUntilNearDays: 60,
    bannerTitleTextOf: () => 'Yearly',
    allowedOptionCaseCodes: ['holidays', 'timezone'],
    exclusiveGroupBits: undefined,
};

// The alert at an Appointment's own time has Done, OK and the delays; a
// reminder-before alert has OK alone. An Appointment can be snoozed, from its
// alert and from its row (Patrick, #161-new).
const appointmentsCadenceRules: ScreenRules = {
    tickLastsCode: 'untilDeleted',
    // Not asked; it stays until it is deleted.
    unansweredWarningLastsCode: 'untilDealtWith',
    canBeDoneBit: true,
    canBePushedBackBit: true,
    pushBackSourceCode: 'appointmentssnooze',
    // The same 1 to 60 minutes as Daily (#161-new).
    asksShortSnoozeMinutesBit: true,
    doneActionCode: 'endItem',
    dateWriteCode: 'required',
    // An Appointment must have a time (Patrick, #161-new).
    timeWriteCode: 'alwaysPendingDate',
    allowedOptionCaseCodes: ['holidays', 'timezone'],
    keepsLeadChipsBit: true,
    standsForGroupBit: false,
    bannerButtonsCode: 'appointmentactions',
    beforeBannerButtonsCode: 'appointmentsok',
    idOf: (item) => item.id,
    nameOf: (item) => item.label,
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: (item) => item.snoozedUntil,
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
                    item.hour ?? 12,
                    item.minute ?? 0,
                    0,
                    0,
                ).getTime(),
            };
        }
        return { hasDueTimeBit: false };
    },
    // The set time itself, then any reminders-before chips. An empty chip
    // list still speaks at the appointment (#74-new; reverses #52-new).
    leadTimesOf: (item) => [...atTheMomentItself, ...leadTimesFromReminders(item)],
    bannerTitleTextOf: (item) => `📋 Reminder: ${item.label}`,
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
            item.hour ?? 12,
            item.minute ?? 0,
        );
    },
};

/** The seed year for a Birthday saved with no year. A leap year. */
const BIRTHDAY_SEED_YEAR = 2000;

// The alert at the birthday itself has Done, OK and the delays, by minutes
// only; a reminder-before alert has OK alone, as on Appointments. The row's
// Snooze waits for the alert at the birthday itself (piece 6, #149-new).
const birthdaysCadenceRules: ScreenRules = {
    tickLastsCode: 'aWeek',
    unansweredWarningLastsCode: 'aWeek',
    repeatUnitCode: 'year',
    repeatIntervalCount: 1,
    canBeDoneBit: true,
    canBePushedBackBit: true,
    pushBackSourceCode: 'birthdayssnooze',
    // The same choices as Appointments (170-new).
    asksShortSnoozeMinutesBit: true,
    // By minutes, to later the same day, never by days (#149-new). Over
    // midnight it is not saved, and the birthday is missed (169-new).
    snoozeStaysInItsDayBit: true,
    doneActionCode: 'advanceDate',
    dateWriteCode: 'required',
    timeWriteCode: 'ifTimeSet',
    // Holidays came off Birthdays: a birthday stays on its date (174-new).
    allowedOptionCaseCodes: ['timezone'],
    keepsLeadChipsBit: true,
    keepsBirthYearBit: true,
    dateLabelText: 'Birthdate',
    standsForGroupBit: false,
    asksWhenMissedBit: true,
    waitsUntilNearDays: 60,
    bannerButtonsCode: 'appointmentactions',
    beforeBannerButtonsCode: 'appointmentsok',
    shiftedBannerButtonsCode: 'shifteddayactions',
    idOf: (item) => item.id,
    nameOf: (item) => birthdayRowName(item, new Date().getFullYear()),
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: (item) => item.snoozedUntil,
    // The saved year is the seed, as saved; the calendar code walks on from
    // it to the next birthday after whatever moment it is asked about, so a
    // past day still finds its own. Done moves the saved year on. With no
    // saved year, a leap year seeds it, so a 29 February keeps its day.
    dueOf: (item) => {
        if (typeof item.month !== 'number' || typeof item.day !== 'number') {
            return { hasDueTimeBit: false };
        }
        const year = typeof item.year === 'number' ? item.year : BIRTHDAY_SEED_YEAR;
        return datedDueOf({ ...item, year }, item.hour ?? 12, item.minute ?? 0);
    },
    // The set time itself, then any reminders-before chips. An empty chip
    // list still speaks at the birthday.
    leadTimesOf: (item) => [...atTheMomentItself, ...leadTimesFromReminders(item)],
    bannerTitleTextOf: (item) => `📋 Reminder: ${item.label}`,
    bannerBodyTextOf: (item) => birthdayReminderLine(item, new Date().getFullYear()),
};

const bucketlistCadenceRules: ScreenRules = {
    tickLastsCode: 'untilDeleted',
    // It has no day.
    unansweredWarningLastsCode: 'never',
    canBeDoneBit: true,
    canBePushedBackBit: false,
    leftOffCalendarBit: true,
    hasNoDayBit: true,
    doneActionCode: 'endItem',
    dateWriteCode: 'none',
    timeWriteCode: 'none',
    allowedOptionCaseCodes: [],
    keepsLeadChipsBit: false,
    standsForGroupBit: false,
    idOf: (item) => item.id,
    nameOf: (item) => item.label,
    isDoneOf: (item) => !!item.completed,
    pushedBackStampOf: () => undefined,
    dueOf: () => ({ hasDueTimeBit: false }),
    leadTimesOf: () => [],
    bannerTitleTextOf: (item) => `📋 Reminder: ${item.label}`,
    bannerBodyTextOf: () => '',
};

const rulesByKind: Record<ReminderItem['kind'], ScreenRules> = {
    daily: dailyCadenceRules,
    weekly: weeklyCadenceRules,
    monthly: datedCadenceRules,
    quarterly: quarterlyCadenceRules,
    yearly: yearlyCadenceRules,
    appointments: appointmentsCadenceRules,
    birthdays: birthdaysCadenceRules,
    bucketlist: bucketlistCadenceRules,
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
    const step = rules.quarterlyStepOf?.(saved) ?? 'none';
    let out = keepAnswersForKind(keepOptionsForCodes(saved, allowedOptionCaseCodesOf(candidate.kind, step)));
    if (exclusiveGroupBitsOf(candidate.kind, step)) {
        out = applyExclusiveGroupToItem(out, optionsFromItem(out));
    }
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
 * Turn the one saved list into shaped items, in the order given.
 *
 * The time is no longer read (#154-new). It stays a parameter only so the
 * callers that still hand one need not change.
 */
export function translateReminderItems(items: ReminderItem[], _now?: number): ShapedItem[] {
    return items.map(translateReminderItem);
}

/**
 * Carry the Options fields the engine already knows how to read.
 *
 * The kind's row decides which fields are allowed. A named zone is written
 * only as a complete pair. An incomplete pair is rejected: the item keeps
 * floating with the phone rather than silently producing no reminder.
 * Holidays are absent when unused; when on, the move, the ticked list, the
 * custom days, and the app's typed dates go across together. A
 * complete second Thursday or Wednesday after the 6th becomes the engine's
 * weekday entry; a half-entered pair is left off. Those two are one
 * exclusive group on the table: only one can be true. If both saved
 * fields are complete, neither weekday pattern is written. Birthdays
 * are not on that group. A numbered-day weekday keeps only the first
 * occurrence after that day. Then or Next Day is the table's missing-day
 * button set, not a saved preference.
 */
function withSavedOptions(
    rules: ScreenRules,
    saved: ReminderItem,
    shaped: ShapedItem,
): ShapedItem {
    let out = shaped;
    const allowed = new Set<OptionCaseCode>(rules.allowedOptionCaseCodes);
    if (
        allowed.has('timezone')
        && saved.floatsWithPhone === false
        && saved.dueTimeZoneText
    ) {
        out = {
            ...out,
            floatsWithPhoneBit: false,
            dueTimeZoneText: saved.dueTimeZoneText,
        };
    }
    if (
        allowed.has('holidays')
        && (saved.holidayMove === 'before' || saved.holidayMove === 'after')
    ) {
        // Holidays is on. The reminder's own ticked list, saved even when
        // empty; with no list saved, it was saved before the redesign and
        // moves for the 11 federal holidays, so it keeps behaving the same
        // (Patrick, 176-new and 179-new). The typed dates are the app's one
        // copy, handed to every reminder.
        const chosen = Array.isArray(saved.holidayIds)
            ? saved.holidayIds.filter((id): id is string => typeof id === 'string')
            : [...FEDERAL_HOLIDAY_IDS];
        const custom = Array.isArray(saved.customHolidays)
            ? saved.customHolidays.map((one) => ({
                nameText: one.name,
                month: one.month,
                day: one.day,
                ...(one.year !== undefined ? { year: one.year } : {}),
            }))
            : [];
        out = {
            ...out,
            holidayMoveCode: saved.holidayMove,
            chosenHolidayIdList: chosen,
            ...(custom.length > 0 ? { customHolidayDayList: custom } : {}),
        };
        const entered = enteredHolidayDates();
        if (entered.length > 0) {
            out = { ...out, enteredHolidayDateList: [...entered] };
        }
    }
    if (rules.exclusiveGroupBits && rules.exclusiveGroupBits.length > 0) {
        out = withMonthlyRepeat(rules, saved, out);
    }
    return out;
}

function withMonthlyRepeat(
    rules: ScreenRules,
    saved: ReminderItem,
    shaped: ShapedItem,
): ShapedItem {
    if (
        shaped.quarterlyStepCode !== undefined
        && quarterlyStepDaysOf(shaped.quarterlyStepCode) !== undefined
    ) {
        return shaped;
    }
    const group = rules.exclusiveGroupBits ?? [];
    const thursday = group.includes('secondThursday') && secondThursdayComplete(saved);
    const wednesday = group.includes('wednesdayAfter') && wednesdayAfterComplete(saved);
    const unit = rules.repeatUnitCode;
    const interval =
        unit === 'year' || rules.quarterlyStepOf === undefined ? 1
        : (typeof saved.intervalMonths === 'number' ? saved.intervalMonths : 3);
    if (thursday && wednesday) {
        // Both complete is not a case the group allows. Write neither.
    } else if (thursday && saved.ordinalWeekday != null && saved.weekdayOrdinal != null) {
        return {
            ...shaped,
            repeatUnitCode: 'month',
            repeatIntervalCount: unit === 'year' ? 12 : interval,
            repeatWeekdayList: [{
                weekdayNumber: saved.ordinalWeekday,
                weekdayOrdinalCount: saved.weekdayOrdinal,
            }],
        };
    } else if (wednesday && saved.afterWeekday != null) {
        return {
            ...shaped,
            repeatUnitCode: 'month',
            repeatIntervalCount: unit === 'year' ? 12 : interval,
            repeatWeekdayList: [{ weekdayNumber: saved.afterWeekday }],
            repeatAfterDayCount: typeof saved.afterDayCount === 'number' ? saved.afterDayCount : 6,
        };
    }
    if (unit === 'year') {
        return { ...shaped, repeatUnitCode: 'year', repeatIntervalCount: 1 };
    }
    return { ...shaped, repeatUnitCode: 'month', repeatIntervalCount: interval };
}

/** The unit this saved kind repeats in, from the translator's table. */
export function repeatUnitCodeOf(kind: ReminderItem['kind']): RepeatUnitCode | undefined {
    return rulesByKind[kind].repeatUnitCode;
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
    return rulesByKind[item.kind].nameOf(item);
}

/** The date line on New and Edit, or Due Date when the table leaves it off. */
export function dateLabelTextOf(kind: ReminderItem['kind']): string {
    return rulesByKind[kind].dateLabelText ?? 'Due Date';
}

/** How many days ahead the date may be, from the translator's table. */
export function waitsUntilNearDaysOf(kind: ReminderItem['kind']): number | undefined {
    return rulesByKind[kind].waitsUntilNearDays;
}

const ALL_WHEN_MISSED: readonly WhenMissedCode[] = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'];

/**
 * The answers "If it is missed" offers on this kind, in the form's order, or
 * none when it is not asked (#160-new).
 */
export function whenMissedChoicesOf(kind: ReminderItem['kind']): readonly WhenMissedCode[] {
    return rulesByKind[kind].asksWhenMissedBit === true ? ALL_WHEN_MISSED : [];
}

/** True when this kind asks "If it is missed" (#160-new). */
export function asksWhenMissedOf(kind: ReminderItem['kind']): boolean {
    return whenMissedChoicesOf(kind).length > 0;
}

/**
 * The saved answer, when it is one this reminder is asked: a choice its kind
 * offers, on a reminder with a time. Otherwise nothing.
 */
function whenMissedKept(item: ReminderItem): WhenMissedCode | undefined {
    const answer = item.whenMissed;
    if (answer === undefined || !whenMissedChoicesOf(item.kind).includes(answer)) return undefined;
    return rulesByKind[item.kind].dueOf(item).hasDueTimeBit ? answer : undefined;
}

/**
 * How "If it is missed" reads for the engine. A saved answer where it is
 * asked; where it is asked and nothing is chosen, Drop it (Patrick,
 * 176-new). Where it is not asked, nothing, so the kind keeps its own
 * length: Appointments, Bucket List, and a reminder with no time.
 */
function whenMissedRead(item: ReminderItem): WhenMissedCode | undefined {
    const kept = whenMissedKept(item);
    if (kept !== undefined) return kept;
    if (!asksWhenMissedOf(item.kind)) return undefined;
    return rulesByKind[item.kind].dueOf(item).hasDueTimeBit ? 'drop' : undefined;
}

/** True when this kind asks Fixed or flexible (#157-new). */
export function asksWeeklyTimingOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].asksWeeklyTimingBit === true;
}

/** A Weekly's timing as it reads: an unanswered one is fixed. */
export function weeklyTimingOf(item: ReminderItem): WeeklyTimingCode {
    return item.weeklyTiming === 'flexible' ? 'flexible' : 'fixed';
}

/**
 * The moment a flexible Weekly counts its week from, or nothing (#157-new).
 *
 * That is its latest Done: the Done time while the tick shows, or the one
 * kept once the tick was cleared. A Done from before the day or time was
 * last set belongs to the old schedule and is not counted.
 */
export function flexibleCountsFrom(item: ReminderItem): number | undefined {
    if (!asksWeeklyTimingOf(item.kind) || weeklyTimingOf(item) !== 'flexible') return undefined;
    const stamps = [item.doneAt, item.flexibleFrom].filter(
        (one): one is number => typeof one === 'number',
    );
    if (stamps.length === 0) return undefined;
    const latest = Math.max(...stamps);
    if (typeof item.timeSetAt === 'number' && latest < item.timeSetAt) return undefined;
    return latest;
}

/**
 * Keep only the answers this reminder is asked, and only real answers
 * (#157-new, #160-new). A flexible Weekly's kept Done goes when it is no
 * longer flexible. The yes or no of the old "If missed, does it still need
 * doing?" is not carried over; it is dropped, and the reminder reads as
 * unanswered (Patrick, #160-new).
 */
export function keepAnswersForKind(item: ReminderItem): ReminderItem {
    const out: ReminderItem & { stillNeedsDoing?: unknown } = { ...item };
    delete out.stillNeedsDoing;
    if (whenMissedKept(out) === undefined) {
        delete out.whenMissed;
    }
    if (
        !asksWeeklyTimingOf(out.kind)
        || (out.weeklyTiming !== 'fixed' && out.weeklyTiming !== 'flexible')
    ) {
        delete out.weeklyTiming;
    }
    if (out.weeklyTiming !== 'flexible' || typeof out.flexibleFrom !== 'number') {
        delete out.flexibleFrom;
    }
    return out;
}

/** True when this kind writes a Quarterly step. */
export function hasQuarterlyStepOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].quarterlyStepOf !== undefined;
}

/** The Options cases allowed by this saved kind's table row. */
export function allowedOptionCaseCodesOf(
    kind: ReminderItem['kind'],
    quarterlyStep: QuarterlyStepCode = 'none',
): readonly OptionCaseCode[] {
    const rules = rulesByKind[kind];
    if (
        rules.allowedOptionCaseCodesWhenDayStep !== undefined
        && quarterlyStepDaysOf(quarterlyStep) !== undefined
    ) {
        return rules.allowedOptionCaseCodesWhenDayStep;
    }
    return rules.allowedOptionCaseCodes;
}

/** The exclusive group for this saved kind, if it has one. */
export function exclusiveGroupBitsOf(
    kind: ReminderItem['kind'],
    quarterlyStep: QuarterlyStepCode = 'none',
): readonly OptionCaseCode[] | undefined {
    const group = rulesByKind[kind].exclusiveGroupBits;
    if (!group || group.length === 0) return undefined;
    const allowed = new Set(allowedOptionCaseCodesOf(kind, quarterlyStep));
    const live = group.filter((code) => allowed.has(code));
    return live.length > 0 ? live : undefined;
}
