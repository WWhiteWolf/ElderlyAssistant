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

import { dayThatExistsOn, fullDateText, savedDayOf, timeOfDayOf, timeOfDayOrNoonOf, timeOn, twelveHourTime } from '../../constants/dates.ts';
import { PAGE_LABELS } from '../../constants/page-names.ts';
import type {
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
import type { BannerButtonsCode } from '../banneractions.ts';
import { quarterlyStepCodeOf, quarterlyStepDaysOf } from '../inputshape.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import {
    birthdayCellLine,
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
 * `ScreenRules` is these and the missed-line length, below.
 */
interface ScreenRulesFields {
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
    /**
     * What the empty Name box suggests on New and Edit. Left off, it is
     * "What needs to be done?".
     */
    namePlaceholderText?: string;
    /**
     * New and Edit leave plenty of room between Name, the time and Note
     * ("Daily's every-day New and Edit have plenty of room", the design's
     * New and Edit section). Left off, the form is at its usual spacing.
     */
    roomyEditFormBit?: true;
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
     * measures from the due date, so an early reminder can be armed.
     */
    waitsUntilNearDays?: number;
    /**
     * The reminder lives on Daily: its row there has buttons and opens Edit.
     * Left off, it is a visitor on Daily, with no buttons, and a tap opens its
     * own page (piece 7). Daily only.
     */
    livesOnDailyBit?: boolean;
    /**
     * As a visitor on Daily it carries no from-line. Left off, a visitor's
     * from-line names its page. Birthdays only.
     */
    noFromLineOnDailyBit?: boolean;
    /**
     * The Snooze pop-up from the row offers 1, 5 and 10 minutes first, then
     * the alert's own snoozes (piece 7). Daily and Birthdays.
     */
    asksShortSnoozeMinutesBit?: boolean;
    /**
     * The calendar page leaves it out (piece 7). Daily, which is every day,
     * and Bucket List, which has no day.
     */
    leftOffCalendarBit?: boolean;
    /** How long the Done tick on its own page lasts (#159-new). */
    tickLastsCode: HowLongCode;
    /** Which registered button set the banner carries. */
    bannerButtonsCode?: BannerButtonsCode;
    /**
     * Which registered button set a missing-day occurrence carries.
     *
     * Left off when this kind has no Then / Next Day banner.
     */
    shiftedBannerButtonsCode?: BannerButtonsCode;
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

    /** The name the rows show. Left off, the saved label. */
    nameOf?: (saved: ReminderItem) => string;
    /** The name on Daily and on the calendar's day list. Left off, the saved label. */
    dayListNameOf?: (saved: ReminderItem) => string;
    /** The name in a square of the calendar's month. Left off, the saved label. */
    monthCellNameOf?: (saved: ReminderItem) => string;
    dueOf: (saved: ReminderItem) => DueFields;
    leadTimesOf: (saved: ReminderItem) => LeadTime[];
    bannerTitleTextOf: (saved: ReminderItem) => string;
    bannerBodyTextOf: (saved: ReminderItem) => string;
}

/**
 * One kind's row: the rules above, and how long its missed line lasts. A
 * kind with a day states its length; a kind with no day is never missed, so
 * it states none.
 */
export type ScreenRules = ScreenRulesFields & (
    | {
        hasNoDayBit?: undefined;
        /**
         * How long the kind's missed line lasts. It is the length for the
         * answer "The missed line stays a short while" (Patrick, 179-new and
         * 181-new), and the length where "If it is missed" is not asked
         * (#160-new). The engine and the words of If it is missed both read it.
         */
        missedLineLastsCode: HowLongCode;
    }
    | {
        /** It has no day: it never comes due and is never missed (piece 7). Bucket List only. */
        hasNoDayBit: true;
        missedLineLastsCode?: undefined;
    }
);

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
        itemNameText: saved.label,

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

        ...(rules.livesOnDailyBit ? { livesOnDailyBit: true } : {}),
        tickLastsCode: rules.tickLastsCode,
        ...(rules.hasNoDayBit === true
            ? { hasNoDayBit: true as const }
            : { missedLineLastsCode: rules.missedLineLastsCode }),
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
        ...(typeof saved.skippedAt === 'number'
            ? { skippedAtStamp: saved.skippedAt }
            : {}),
        ...(typeof saved.doneAt === 'number'
            ? { doneAtStamp: saved.doneAt }
            : {}),
        ...(typeof saved.doneFor === 'number'
            ? { doneForStamp: saved.doneFor }
            : {}),
        ...(missedDays.length > 0 ? { missedDayStampList: missedDays } : {}),
        ...(typeof saved.doneOrSnoozedAt === 'number'
            ? { doneOrSnoozedAtStamp: saved.doneOrSnoozedAt }
            : {}),
        ...(typeof saved.okedEarlyAt === 'number'
            ? { okedEarlyAtStamp: saved.okedEarlyAt }
            : {}),
        ...(typeof saved.okedEarlyFor === 'number'
            ? { okedEarlyForStamp: saved.okedEarlyFor }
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
    { leadFormCode: 'offset', leadAmount: 0, leadUnitCode: 'minutes', leadIsEarlyBit: false },
];

/** A dated item's due fields: those of a Monthly, Quarterly, Yearly or
 *  Birthday, from its saved date and time. The day of the month stays the
 *  saved day, and with no time it comes at noon. With no saved date it has no
 *  time, as a Weekly with no day has none. */
function datedDueOf(item: ReminderItem): DueFields {
    const saved = savedDayOf(item);
    if (saved === null) return { hasDueTimeBit: false };
    const { hour: dueHour, minute: dueMinute } = timeOfDayOrNoonOf(item);
    return {
        hasDueTimeBit: true,
        dueMoment: timeOn(dayThatExistsOn(saved), dueHour, dueMinute),
        dueHour,
        dueMinute,
        dueMonthDay: saved.day,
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
        const named = {
            leadIsEarlyBit: true,
            leadPartText: reminder.id,
            ...(typeof reminder.setAt === 'number' ? { leadSetAtStamp: reminder.setAt } : {}),
        };
        if (reminder.kind === 'clock') {
            const timeOfDay = reminder.timeOfDay === 'evening' ? 'evening'
                : reminder.timeOfDay === 'midday' ? 'midday'
                    : 'morning';
            return {
                leadFormCode: 'clock' as const,
                leadDaysBefore: reminder.daysBefore ?? 0,
                leadNamedTimeCode: timeOfDay,
                ...named,
            };
        }
        return {
            leadFormCode: 'offset' as const,
            leadAmount: reminder.amount,
            leadUnitCode: reminder.unit,
            ...named,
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

/** The seed year for a Birthday saved with no year. A leap year. */
const BIRTHDAY_SEED_YEAR = 2000;

/**
 * The kinds' table: one row for each saved kind, each stating its own facts
 * in full. No row is made from another.
 */
const rulesByKind: Record<ReminderItem['kind'], ScreenRules> = {
    daily: {
        tickLastsCode: 'thatDay',
        // 3 days, past the next day's one (Patrick, 181-new).
        missedLineLastsCode: 'threeDaysPastTheNext',
        repeatUnitCode: 'day',
        repeatIntervalCount: 1,
        pushBackWordCode: 'snooze',
        livesOnDailyBit: true,
        asksShortSnoozeMinutesBit: true,
        leftOffCalendarBit: true,
        doneActionCode: 'thisCycle',
        dateWriteCode: 'none',
        timeWriteCode: 'ifPendingTime',
        allowedOptionIds: ['whenMissed'],
        namePlaceholderText: 'e.g. Breakfast, Morning Medication',
        roomyEditFormBit: true,
        keepsLeadChipsBit: false,
        bannerTitleTextOf: () => 'Daily Routine',
        bannerButtonsCode: 'routineactions',
        dueOf: (item) => {
            const time = timeOfDayOf(item);
            return time === null
                ? { hasDueTimeBit: false }
                : { hasDueTimeBit: true, dueHour: time.hour, dueMinute: time.minute };
        },
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    weekly: {
        tickLastsCode: 'threeDays',
        missedLineLastsCode: 'threeDays',
        repeatUnitCode: 'week',
        repeatIntervalCount: 1,
        pushBackWordCode: 'snooze',
        doneActionCode: 'thisCycle',
        dateWriteCode: 'weekday',
        timeWriteCode: 'alwaysPendingTime',
        // Weekly has no Holidays; it has Fixed or flexible (Patrick, #157-new,
        // in place of the #119-new Thanksgiving move).
        allowedOptionIds: ['flexible', 'whenMissed'],
        namePlaceholderText: 'e.g. Trash, Laundry',
        keepsLeadChipsBit: false,
        bannerTitleTextOf: () => 'Weekly Chore',
        bannerButtonsCode: 'weeklyactions',
        // The weekday picked. Flexible hands the engine the weekday of the
        // Done it counts from in its place (Patrick, #157-new).
        weekdayNumberOf: (item) => (typeof item.day === 'number' ? item.day : undefined),
        dueOf: (item) => {
            const time = timeOfDayOf(item);
            return typeof item.day === 'number' && time !== null
                ? { hasDueTimeBit: true, dueHour: time.hour, dueMinute: time.minute }
                : { hasDueTimeBit: false };
        },
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    monthly: {
        tickLastsCode: 'aWeek',
        missedLineLastsCode: 'aWeek',
        repeatUnitCode: 'month',
        repeatIntervalCount: 1,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'pickedDate',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'sameDayNthWeek', 'dayOfFirstFullWeek', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 30,
        bannerTitleTextOf: () => PAGE_LABELS.monthly,
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        dueOf: datedDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    quarterly: {
        tickLastsCode: 'aWeek',
        missedLineLastsCode: 'aWeek',
        repeatUnitCode: 'month',
        repeatIntervalCount: 3,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'pickedDate',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 60,
        bannerTitleTextOf: () => PAGE_LABELS.quarterly,
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        quarterlyStepOf: (item) => quarterlyStepCodeOf(item.intervalDays),
        dueOf: datedDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    yearly: {
        tickLastsCode: 'aWeek',
        missedLineLastsCode: 'aWeek',
        repeatUnitCode: 'year',
        repeatIntervalCount: 1,
        pushBackWordCode: 'delay',
        doneActionCode: 'advanceDate',
        dateWriteCode: 'pickedDate',
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays', 'whenMissed'],
        keepsLeadChipsBit: false,
        waitsUntilNearDays: 60,
        bannerTitleTextOf: () => PAGE_LABELS.yearly,
        bannerButtonsCode: 'cadenceactions',
        shiftedBannerButtonsCode: 'shifteddayactions',
        dueOf: datedDueOf,
        leadTimesOf: speaksAtTheMoment,
        bannerBodyTextOf: timeForSentence,
    },

    // The alert at an Appointment's own time has OK alone, to make it go away,
    // as its early reminders do. It has no Snooze: by its own time it is too late, and
    // the reminders before it are the ones that matter. Done does not delete
    // it; only Delete does (Patrick).
    appointments: {
        tickLastsCode: 'untilDeleted',
        // Not asked; it stays until it is deleted.
        missedLineLastsCode: 'untilDealtWith',
        doneActionCode: 'endItem',
        dateWriteCode: 'pickedDate',
        // An Appointment must have a time (Patrick, #161-new).
        timeWriteCode: 'alwaysPendingDate',
        allowedOptionIds: ['holidays'],
        keepsLeadChipsBit: true,
        bannerButtonsCode: 'okonly',
        dueOf: (item) => {
            const on = savedDayOf(item);
            if (on === null) return { hasDueTimeBit: false };
            const { hour, minute } = timeOfDayOrNoonOf(item);
            return { hasDueTimeBit: true, dueMoment: timeOn(dayThatExistsOn(on), hour, minute) };
        },
        leadTimesOf: speaksAtTheMomentAndChips,
        bannerTitleTextOf: reminderHeading,
        bannerBodyTextOf: (item) => {
            const on = savedDayOf(item);
            if (on === null) return '';
            const { hour, minute } = timeOfDayOrNoonOf(item);
            return dueSentence(on.year, on.month, on.day, hour, minute);
        },
    },

    // The alert at the birthday itself has Done, OK and the snoozes, by minutes
    // only, in every year: a 29 February birthday in a year without one has the
    // same buttons on the 28th, and Done moves it on a year (Patrick). The row's
    // Snooze waits for the alert at the birthday itself (piece 6, #149-new).
    birthdays: {
        tickLastsCode: 'aWeek',
        missedLineLastsCode: 'aWeek',
        repeatUnitCode: 'year',
        repeatIntervalCount: 1,
        pushBackWordCode: 'snooze',
        // The same choices as Daily: 1 to 60 minutes, never by days (#149-new).
        // A snooze ends at midnight, as on every kind (Patrick).
        asksShortSnoozeMinutesBit: true,
        doneActionCode: 'advanceDate',
        dateWriteCode: 'pickedDate',
        timeWriteCode: 'ifTimeSet',
        // Holidays came off Birthdays: a birthday stays on its date (174-new).
        allowedOptionIds: ['whenMissed'],
        keepsLeadChipsBit: true,
        keepsBirthYearBit: true,
        noFromLineOnDailyBit: true,
        dateLabelText: 'Birthdate',
        namePlaceholderText: 'e.g. someone’s name',
        waitsUntilNearDays: 60,
        bannerButtonsCode: 'birthdayactions',
        nameOf: birthdayRowName,
        dayListNameOf: birthdayReminderLine,
        monthCellNameOf: birthdayCellLine,
        // The saved year is the seed, as saved; the calendar code walks on from
        // it to the next birthday after whatever moment it is asked about, so a
        // past day still finds its own. Done moves the saved year on. With no
        // saved year, a leap year seeds it, so a 29 February keeps its day.
        dueOf: (item) => {
            if (typeof item.month !== 'number' || typeof item.day !== 'number') {
                return { hasDueTimeBit: false };
            }
            const year = typeof item.year === 'number' ? item.year : BIRTHDAY_SEED_YEAR;
            return datedDueOf({ ...item, year });
        },
        leadTimesOf: speaksAtTheMomentAndChips,
        bannerTitleTextOf: reminderHeading,
        bannerBodyTextOf: birthdayReminderLine,
    },

    // A list, not a reminder: nothing on it fires or is missed. It has a Done
    // because Patrick likes one there, and the tick stays until the line is
    // deleted.
    bucketlist: {
        tickLastsCode: 'untilDeleted',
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

/** Every kind, in the table's order. */
const TABLE_KINDS = Object.keys(rulesByKind) as ReminderKind[];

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
    let out = keepOfferedOptions(saved, optionsOfferedFor(saved));
    if (rules.keepsBirthYearBit) {
        out = withDerivedBirthdaySetting(out, nowMs, translateReminderItem);
    }
    return out;
}

/** A saved list checked one reminder at a time. */
export interface CheckedReminderList {
    /** Each reminder the app knows, sanitized from its kind's row. */
    kept: ReminderItem[];
    /** Each entry that is not a reminder the app knows, as it was saved. */
    leftOut: unknown[];
}

/**
 * Check a whole saved list one reminder at a time: each the app knows is kept
 * and sanitized, and each it does not is left out, so one unknown entry does
 * not cost the rest.
 */
export function sanitizeCurrentReminderItems(
    value: unknown[],
    nowMs: number = Date.now(),
): CheckedReminderList {
    const kept: ReminderItem[] = [];
    const leftOut: unknown[] = [];
    for (const one of value) {
        const sanitized = sanitizeCurrentReminderItem(one, nowMs);
        if (sanitized) kept.push(sanitized);
        else leftOut.push(one);
    }
    return { kept, leftOut };
}

/** Turn one saved item into the shape the engine reads. */
export function translateReminderItem(item: ReminderItem): ShapedItem {
    const rules = rulesByKind[item.kind];
    return withSavedOptions(item, translateOne(rules, item));
}

/**
 * The weekday picked for a reminder saved by its weekday, as the kinds' table
 * reads it: nothing for a kind with no weekday, or one with none saved.
 */
export function weekdayPickedOf(item: ReminderItem): number | undefined {
    return rulesByKind[item.kind].weekdayNumberOf?.(item);
}

/**
 * The weekday a reminder that repeats by the week comes on now, as the engine
 * is handed it: a flexible Weekly's is the weekday of the Done it counts from
 * (Patrick). Nothing for a reminder that does not repeat by the week, or for
 * a Weekly with no time, which the engine is handed no weekday for. The row's
 * line and the Edit page both ask it, so the two cannot disagree.
 */
export function weekdayComesOnOf(shaped: ShapedItem): number | undefined {
    if (shaped.repeatUnitCode !== 'week') return undefined;
    return shaped.repeatWeekdayList?.[0]?.weekdayNumber;
}

/**
 * Carry the Options fields the engine already knows how to read.
 *
 * The options handed across are those the reminder is offered, as
 * `optionsOfferedFor` says. Each option on the option list hands its own
 * part across through its file. Then or Next Day is the table's missing-day
 * button set, not a saved preference.
 */
function withSavedOptions(saved: ReminderItem, shaped: ShapedItem): ShapedItem {
    return listedOptionsToEngine(saved, shaped, optionsOfferedFor(saved));
}

/**
 * True when this saved kind comes once rather than repeating, as an
 * Appointment does: its row has no unit to repeat in.
 */
export function comesOnceOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].repeatUnitCode === undefined;
}

/**
 * What the kinds' table says about a kind, as an option is handed it, so no
 * option is ever told the kind itself. It is asked only for a kind that
 * offers options; a kind with no day has no missed-line length to hand one.
 */
export function kindFactsOf(kind: ReminderItem['kind']): KindFacts {
    const rules = rulesByKind[kind];
    if (rules.hasNoDayBit === true) {
        throw new Error('A kind with no day has no facts to hand an option.');
    }
    return { comesOnce: comesOnceOf(kind), missedLineLasts: rules.missedLineLastsCode };
}

/** What Done does for this saved kind, from the translator's table. */
export function doneActionCodeOf(kind: ReminderItem['kind']): DoneActionCode {
    return rulesByKind[kind].doneActionCode;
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

/** The name the rows show, from the table. */
export function itemNameOf(item: ReminderItem): string {
    return rulesByKind[item.kind].nameOf?.(item) ?? item.label;
}

/** The name on Daily and on the calendar's day list, from the table. */
export function dayListNameOf(item: ReminderItem): string {
    return rulesByKind[item.kind].dayListNameOf?.(item) ?? item.label;
}

/** The name in a square of the calendar's month, from the table. */
export function monthCellNameOf(item: ReminderItem): string {
    return rulesByKind[item.kind].monthCellNameOf?.(item) ?? item.label;
}

/** True when, as a visitor on Daily, the reminder carries no from-line. */
export function noFromLineOnDailyOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].noFromLineOnDailyBit === true;
}

/** Where the kind's row stands in the table: Daily first, Bucket List last. */
export function tableOrderOf(kind: ReminderItem['kind']): number {
    return TABLE_KINDS.indexOf(kind);
}

/** The date line on New and Edit, or Due Date when the table leaves it off. */
export function dateLabelTextOf(kind: ReminderItem['kind']): string {
    return rulesByKind[kind].dateLabelText ?? 'Due Date';
}

/** The empty Name box's suggestion on New and Edit, from the table. */
export function namePlaceholderTextOf(kind: ReminderItem['kind']): string {
    return rulesByKind[kind].namePlaceholderText ?? 'What needs to be done?';
}

/** True when New and Edit leave extra room between the form's parts. */
export function roomyEditFormOf(kind: ReminderItem['kind']): boolean {
    return rulesByKind[kind].roomyEditFormBit === true;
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
 * on a day step has the same options as one every three months.
 * `optionsOfferedFor` also applies each option's own condition.
 */
export function allowedOptionIdsOf(kind: ReminderItem['kind']): readonly OptionId[] {
    return rulesByKind[kind].allowedOptionIds;
}

/** The kinds whose row on the table allows this option, in the table's order. */
export function kindsOffering(optionId: OptionId): ReminderKind[] {
    return TABLE_KINDS.filter((kind) => allowedOptionIdsOf(kind).includes(optionId));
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
    TABLE_KINDS.flatMap((kind) => {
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
