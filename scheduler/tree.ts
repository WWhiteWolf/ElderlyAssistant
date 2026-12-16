// The decision tree (build sheet: docs-ref/build-sheets/build-sheet-decision-tree.md,
// design: "The decision tree" in docs/reminder-shape.md).
//
// One place says, for one reminder on one due day at one moment:
//   - whether it shows on Daily,
//   - whether the usual alert is set, and whether the snooze alert is set,
//   - whether it is called missed,
//   - whether it has a Snooze button,
//   - whether the snoozed line shows under its row,
//   - whether it carries the not-done warning,
//   - whether the "Coming up" line shows for an early reminder not answered,
//   - and whether its Done tick shows.
// Daily, the alerts, the missed notice and the Snooze button all ask it, so
// they cannot disagree.
//
// It works in two stages. Stage one writes the control word: plain yes-or-no
// facts about the reminder, the due day, and the moment, from the translated
// reminder and the calendar in leadmoments.ts. It decides nothing. Stage two
// reads the word and gives the answer.
//
// One source translates (#154-new). The tree reads only what the translator
// hands it, never the saved reminder, and never translates for itself. Each
// way in translates once, at the real time, and hands the result down.
//
// Stage two only reads facts. It does not touch the calendar, the phone, or
// the saved list. The saves for Done, Skip and Snooze stay where they are;
// the tree reads what they store, and the clean-up after them asks the tree
// what has run its time.

import {
    baseMoment,
    fireAfter,
    fireBefore,
    fireOnCalendarDay,
    leadMomentsAsTheyCame,
    occursOn,
    savedCycleFire,
    weeklyDoneCovers,
    weeklyHoldsUntilAfter,
} from './leadmoments.ts';
import { pushBackActionsOf } from './banneractions.ts';
import { belongsToThisSchedule, type HowLongCode, type LeadTime, type ShapedItem, type WhenMissedCode } from './inputshape.ts';
import type { ClockTimes } from './leadmoments.ts';
import type { ReminderKind } from '../modules/reminder-types.ts';
import { dayThatExists, daysLater, isSameDate, noonOfDay, noonOn, sameCalendarDay, startOfDay, startOfDayAhead } from '../constants/dates.ts';

// ---------------------------------------------------------------------------
// The control word
// ---------------------------------------------------------------------------

/** The answer to "If it is missed" as the tree reads it: one of the four,
 *  or unanswered where it is not asked (#160-new, 179-new). */
export type WhenMissed = WhenMissedCode | 'unanswered';

/** What the reminder is, from the translator's table and the saved answer to
 *  "If it is missed" (piece 4b, #160-new): these facts, and its missed-line
 *  length or its having no day. */
export interface ReminderFactsFields {
    // The kind is here only so the check's table can name each row. No
    // branch reads it: every decision stands on the facts below.
    kind: ReminderKind;
    // Daily lives on the Daily page. Its row there is its own page, so it
    // keeps its place on its day, done or not, and every day is its day.
    livesOnDaily: boolean;
    // How long the Done tick on its own page lasts.
    tickLasts: HowLong;
    canBeSnoozed: boolean;
    // Its choices include a Delay, by days, which stands past midnight; a
    // Snooze, by minutes, ends at midnight (Patrick).
    canBeDelayed: boolean;
    repeats: boolean;
    hasTime: boolean;
    waitsUntilNear: boolean;
    whenMissed: WhenMissed;
}

export type ReminderFacts = ReminderFactsFields & MissedLineFacts;

/** How long its missed line lasts, or that it has no day and is never missed. */
export type MissedLineFacts =
    | {
        hasNoDay: false;
        // How long the kind's missed line lasts, from the kinds' table: the
        // length for the answer "The missed line stays a short while", and
        // where "If it is missed" is not asked (Patrick, 179-new and 181-new).
        missedLineLasts: HowLong;
    }
    | {
        // It has no day: it never comes due and is never missed. Bucket List.
        hasNoDay: true;
    };

/** Where the due day sits against today. */
export type DayPlace = 'past' | 'today' | 'ahead';

/** What is true of this due day. */
export interface DayFacts {
    // A day it normally falls on, holiday moves included.
    fallsOnThisDay: boolean;
    // The day a snooze moved it to. A snooze to a later time the same day
    // moves it to this day without leaving it.
    snoozedToThisDay: boolean;
    // The day a snooze moved it away from, to another day.
    snoozedAwayFromThisDay: boolean;
    // Done covers this day.
    doneCoversThisDay: boolean;
    // That Done was tapped today. Only with Done.
    doneTappedToday: boolean;
    // That Done was tapped while the reminder was on Daily (doneOnDaily).
    // A Daily's own Done always is. Only with Done.
    doneWhileOnDaily: boolean;
    // Skip covers this day.
    skipCoversThisDay: boolean;
    place: DayPlace;
    // For a past day: its time had already gone by when the day and time were
    // saved, so it never spoke.
    goneByWhenSaved: boolean;
    // For a past day: today is no more than three days after it.
    pastAtMostThreeDays: boolean;
    // For a past day: today is no more than seven days after it.
    pastAtMostAWeek: boolean;
    // For a past day on a repeating reminder: its next one has come due. A
    // snooze that ran into the next one's day gave way at the start of that
    // day, and the next one has come due from then (piece 5c).
    nextOneHasComeDue: boolean;
    // For a past day: it is on the reminder's saved missed days. The morning
    // roll writes it when the tree calls the day missed; deleting its line
    // takes it off (piece 5a).
    missedOnRecord: boolean;
    // For a past day: Done or Snooze was tapped after the day ended, so a
    // new one has been marked Done or snoozed (piece 5a).
    doneOrSnoozedSince: boolean;
    // Near enough to set an alert. Always yes on a kind that does not wait,
    // and on a day that is today or past.
    nearEnoughToAlert: boolean;
}

/** What is true at this moment. Read for the Snooze button, the snoozed
 *  line and the "Coming up" line only. */
export interface MomentFacts {
    alertHasCome: boolean;
    snoozeWaiting: boolean;
    // An early reminder for this day has gone off, and no OK was
    // tapped on it (piece 6). Only the latest one gone off counts; the next
    // in line takes its place.
    earlyReminderUnanswered: boolean;
}

export interface ControlWord {
    reminder: ReminderFacts;
    day: DayFacts;
    moment: MomentFacts;
}

/** The one answer. */
export interface TreeAnswer {
    // Its own day or a snooze's new day, not left by a snooze, and not done
    // unless it lives on Daily. The missed notice and the calendar ask this
    // of any day; Daily's list builds on it.
    belongsOnDaily: boolean;
    // On today's Daily: what belongs there, and a visitor that stays the day
    // whatever is done with it. On a past day, while its warning is up.
    showsOnDaily: boolean;
    setsUsualAlert: boolean;
    setsSnoozeAlert: boolean;
    calledMissed: boolean;
    hasSnoozeButton: boolean;
    // Its Snooze choices, by minutes, are taken: the button is there and the
    // alert is today's. A Delay, by days, needs only the button (Patrick).
    takesSnooze: boolean;
    // The line under a row that says where a waiting snooze will speak:
    // "Snoozed till" today, "Snoozed to" another day (#155-new).
    showsSnoozedLine: boolean;
    carriesNotDoneWarning: boolean;
    // The bold red "Coming up" line under the row, for an early
    // reminder that went off without an OK (Patrick, #159-new; 167-new).
    showsComingUpLine: boolean;
    tickShows: boolean;
}

// ---------------------------------------------------------------------------
// Stage two: the tree
// ---------------------------------------------------------------------------

/** Ask the tree about one word. Every word reaches an answer. */
export function decide(word: ControlWord): TreeAnswer {
    const r = word.reminder;
    const d = word.day;
    const m = word.moment;
    const warning = carriesNotDoneWarning(r, d);
    return {
        belongsOnDaily: belongsOnDaily(r, d),
        showsOnDaily: showsOnDaily(r, d, warning),
        setsUsualAlert: setsUsualAlert(r, d),
        setsSnoozeAlert: setsSnoozeAlert(r, d),
        calledMissed: calledMissed(r, d),
        hasSnoozeButton: hasSnoozeButton(r, d, m),
        takesSnooze: takesSnooze(r, d, m),
        showsSnoozedLine: showsSnoozedLine(r, m),
        carriesNotDoneWarning: warning,
        showsComingUpLine: showsComingUpLine(r, d, m),
        tickShows: tickShows(r, d),
    };
}

/** True when this day is the reminder's: its own day, or a snooze's new day. */
function isItsDay(d: DayFacts): boolean {
    return d.fallsOnThisDay || d.snoozedToThisDay;
}

/** Done or Skip has dealt with this day. */
function dealtWith(d: DayFacts): boolean {
    return d.doneCoversThisDay || d.skipCoversThisDay;
}

// A day past without Done carries a bold red warning, for the length its
// answer to "If it is missed" sets. Snooze, Done or Skip takes it away. A listing with no time is not
// a reminder and does not fire, so it carries none (Patrick, #151-new).
// Only a day on the saved missed days carries it: the morning roll wrote it
// there from calledMissed, on its day, so the record says it was its day, and
// a missed line deleted is gone (piece 5a).
function carriesNotDoneWarning(r: ReminderFacts, d: DayFacts): boolean {
    if (!r.hasTime) return false;
    if (d.place !== 'past') return false;
    if (!d.missedOnRecord) return false;
    if (d.snoozedAwayFromThisDay) return false;
    if (dealtWith(d)) return false;
    return lastsTill(warningLasts(r), d);
}

// The missed notice. A skipped day is not missed. A snooze to a later time
// the same day, not done, is still missed. A snooze to another day is not
// missed on the day it left. No time means no miss, and neither does a time
// that had gone by when it was saved.
function calledMissed(r: ReminderFacts, d: DayFacts): boolean {
    if (!r.hasTime) return false;
    if (d.place !== 'past') return false;
    if (!isItsDay(d)) return false;
    if (d.goneByWhenSaved) return false;
    if (d.snoozedAwayFromThisDay) return false;
    return !dealtWith(d);
}

// The usual alert, on a day it normally falls on. Where a snooze moved it
// away from is quiet. Done and Skip quiet the day. A kind that waits sets
// nothing until the day is near. A snooze never speaks for the next one's
// day: the new one wins (Patrick, #155-new; piece 5c).
function setsUsualAlert(r: ReminderFacts, d: DayFacts): boolean {
    if (!r.hasTime) return false;
    if (r.waitsUntilNear && !d.nearEnoughToAlert) return false;
    if (!d.fallsOnThisDay) return false;
    if (d.place === 'past') return false;
    if (d.snoozedAwayFromThisDay) return false;
    return !dealtWith(d);
}

// The snooze alert, on the day the snooze moved it to. Done or Skip
// cancels it.
function setsSnoozeAlert(r: ReminderFacts, d: DayFacts): boolean {
    if (!r.canBeSnoozed) return false;
    if (!d.snoozedToThisDay) return false;
    if (d.place === 'past') return false;
    return !dealtWith(d);
}

// Snooze waits for the alert. Each alert gets one Snooze; while it waits
// there is no button, and it comes back when the snooze fires. No Snooze
// once done or after a Skip. The day asked is the live firing's, so an
// undone reminder keeps its button while it hangs, until the next one's due
// date (#151-new, in place of the test of the next being nearer). Once its
// day is past, a snooze by minutes is gone at midnight, so the button stays
// only where a Delay, by days, can be chosen, and only as long as its missed
// line would, by the answer to "If it is missed" (Patrick).
function hasSnoozeButton(r: ReminderFacts, d: DayFacts, m: MomentFacts): boolean {
    if (!r.canBeSnoozed) return false;
    if (!r.hasTime) return false;
    if (!isItsDay(d)) return false;
    if (d.snoozedAwayFromThisDay) return false;
    if (dealtWith(d)) return false;
    if (d.place === 'past' && !(r.canBeDelayed && lastsTill(warningLasts(r), d))) return false;
    if (!m.alertHasCome) return false;
    return !m.snoozeWaiting;
}

// A Snooze, by minutes, is taken only on today's alert: at midnight a snooze
// is gone (Patrick). A Delay, by days, needs only the button.
function takesSnooze(r: ReminderFacts, d: DayFacts, m: MomentFacts): boolean {
    if (d.place === 'past') return false;
    return hasSnoozeButton(r, d, m);
}

// The snoozed line shows while a snooze waits on a reminder that can be
// snoozed. The moment fact already says whether the snooze still speaks:
// when the usual day comes round under a long delay, the new alert takes
// over and the snooze waits no longer (#155-new).
function showsSnoozedLine(r: ReminderFacts, m: MomentFacts): boolean {
    if (!r.canBeSnoozed) return false;
    return m.snoozeWaiting;
}

// An early reminder that went off without an OK shows as a missed one
// does, until OK is tapped, the next early reminder takes its place, or the
// day itself arrives (Patrick, #159-new; settled 167-new). One rule for every
// early reminder: the moment fact says one went off unanswered. Done
// or Skip ahead deals with the day, and a day a snooze left is not its day.
function showsComingUpLine(r: ReminderFacts, d: DayFacts, m: MomentFacts): boolean {
    if (!r.hasTime) return false;
    if (d.place === 'past') return false;
    if (!isItsDay(d)) return false;
    if (d.snoozedAwayFromThisDay) return false;
    if (dealtWith(d)) return false;
    return m.earlyReminderUnanswered;
}

// Its day by its own schedule or a snooze. The day a snooze left is quiet.
// Done takes it off, except on a reminder that lives on Daily, which keeps
// its place. A reminder that lives on Daily has every day for its day, with
// or without a time. The calendar finds no day for one with no time, because
// it works from the alert time (Patrick, #152-new).
function belongsOnDaily(r: ReminderFacts, d: DayFacts): boolean {
    if (d.snoozedAwayFromThisDay) return false;
    if (r.livesOnDaily) return true;
    if (!isItsDay(d)) return false;
    return !d.doneCoversThisDay;
}

// Daily's list. A reminder due today stays the day, whatever is done with
// it: Skipped, the snoozed line, or Done. Done keeps it there only when it
// was tapped today while it was on Daily; Done ahead does not bring it. Done
// may already have moved a dated one's date, so that test comes first. A
// past day shows while its warning is up.
function showsOnDaily(r: ReminderFacts, d: DayFacts, warning: boolean): boolean {
    if (d.place === 'ahead') return false;
    if (d.doneCoversThisDay && d.doneWhileOnDaily && d.doneTappedToday) return true;
    if (d.place === 'past') return warning;
    if (belongsOnDaily(r, d)) return true;
    return d.snoozedAwayFromThisDay && !d.doneCoversThisDay;
}

// The Done tick on its own page lasts as long as its fact says. It does not
// follow the answer to "If it is missed" (Patrick, #159-new).
// Daily: that day. Appointments and Bucket List: until deleted.
function tickShows(r: ReminderFacts, d: DayFacts): boolean {
    if (!d.doneCoversThisDay) return false;
    // That day is the day Done marked, and it is today. A late Done tapped
    // after midnight marks last night's, so today's row has no tick (piece 5b).
    if (r.tickLasts === 'thatDay') return d.doneTappedToday && d.place !== 'past';
    return lastsTill(r.tickLasts, d);
}

// ---------------------------------------------------------------------------
// How long: the warning by the answer, the tick by its fact.
// ---------------------------------------------------------------------------

export type HowLong = HowLongCode;

/** How long the not-done warning lasts after the day. The answer to "If it
 *  is missed" decides, not the kind (Patrick, #159-new). Where it is not
 *  asked, the kind keeps its own length (Patrick, #160-new). One of If it
 *  is missed's spots; its entry is `reminderFactsOf`. */
export function warningLasts(r: ReminderFacts): HowLong {
    // Nothing with no day is ever missed.
    if (r.hasNoDay) return 'never';
    switch (r.whenMissed) {
        case 'holdUntilDeleted':
            return 'untilDeleted';
        case 'holdUntilNext':
            // It stays as a line beside the new one, and goes once the new
            // one is marked Done or snoozed (Patrick, #160-new; piece 5a).
            return 'untilNewOneDoneOrSnoozed';
        case 'drop':
            // The opening message names it, and then it is gone: no missed
            // line on any kind (Patrick, 179-new).
            return 'never';
        case 'holdAWhile':
        case 'unanswered':
            // The kind's own missed-line length, from the kinds' table: the
            // short while where that is the answer (Patrick, 179-new and
            // 181-new), and the length where the question is not asked.
            return r.missedLineLasts;
    }
}

/** Whether a length measured from the due day still holds. A day today or
 *  ahead has not started counting. When the next one comes due, the new one
 *  takes over. */
function lastsTill(lasts: HowLong, d: DayFacts): boolean {
    if (lasts === 'never') return false;
    if (lasts === 'thatDay') return d.place !== 'past';
    if (d.place !== 'past') return true;
    switch (lasts) {
        case 'untilDealtWith':
        case 'untilDeleted':
            return true;
        case 'threeDays':
            return d.pastAtMostThreeDays && !d.nextOneHasComeDue;
        case 'threeDaysPastTheNext':
            return d.pastAtMostThreeDays;
        case 'aWeek':
            return d.pastAtMostAWeek && !d.nextOneHasComeDue;
        case 'untilNextComesDue':
            return !d.nextOneHasComeDue;
        case 'untilNewOneDoneOrSnoozed':
            return !d.doneOrSnoozedSince;
    }
}

// ---------------------------------------------------------------------------
// Words that cannot happen
// ---------------------------------------------------------------------------
// Stage one never writes these. The check lists them so they are seen.

/** Why the reminder's facts cannot happen, or null. Its If it is missed
 *  lines are one of that option's spots; its entry is `reminderFactsOf`. */
export function reminderImpossible(r: ReminderFacts): string | null {
    if (r.canBeDelayed && !r.canBeSnoozed) return 'a Delay is one of the ways it is pushed back';
    if (r.whenMissed === 'unanswered') return null;
    if (!r.repeats) return 'only a reminder that repeats is asked if it is missed';
    if (!r.hasTime) return 'a reminder with no time is not asked if it is missed';
    return null;
}

/** Why the day's facts cannot happen for this reminder, or null. */
export function dayImpossible(r: ReminderFacts, d: DayFacts): string | null {
    const snoozed = d.snoozedToThisDay || d.snoozedAwayFromThisDay;
    if (r.hasNoDay && (d.fallsOnThisDay || snoozed)) return 'it has no day';
    if (d.snoozedToThisDay && d.snoozedAwayFromThisDay) return 'a snooze that stays on this day has not left it';
    if (snoozed && !r.canBeSnoozed) return 'it cannot be snoozed';
    if (snoozed && !r.hasTime) return 'with no time there is no alert to snooze';
    if (d.doneCoversThisDay && d.skipCoversThisDay) return "Done takes Skip's place";
    if ((d.doneTappedToday || d.doneWhileOnDaily) && !d.doneCoversThisDay) return 'when Done was tapped needs a Done';
    if (d.place !== 'past' && (d.pastAtMostThreeDays || d.pastAtMostAWeek || d.nextOneHasComeDue)) {
        return 'only a past day can be days past';
    }
    if (d.place !== 'past' && (d.missedOnRecord || d.doneOrSnoozedSince)) {
        return 'only a past day is missed, or acted on since';
    }
    if (d.goneByWhenSaved && (d.place !== 'past' || !d.fallsOnThisDay)) {
        return 'only a past day of its own had gone by when it was saved';
    }
    if (d.goneByWhenSaved && d.snoozedToThisDay) return 'a snooze to this day spoke on it';
    if (d.missedOnRecord && !r.hasTime) return 'only a reminder with a time is missed';
    if (d.pastAtMostThreeDays && !d.pastAtMostAWeek) return 'three days past is within a week';
    if (d.nextOneHasComeDue && !r.repeats) return 'it does not repeat';
    if (!d.nearEnoughToAlert && (!r.waitsUntilNear || d.place !== 'ahead')) {
        return 'only a day ahead, on a kind that waits, can be not yet near';
    }
    return null;
}

/** Why the moment's facts cannot happen for this reminder, or null. */
export function momentImpossible(r: ReminderFacts, m: MomentFacts): string | null {
    if ((m.alertHasCome || m.snoozeWaiting) && !r.hasTime) return 'with no time there is no alert';
    if (m.snoozeWaiting && !r.canBeSnoozed) return 'it cannot be snoozed';
    if (m.snoozeWaiting && !m.alertHasCome) return 'a snooze waits only after its alert came';
    if (m.earlyReminderUnanswered && !r.hasTime) return 'with no time there is no alert';
    if (m.earlyReminderUnanswered && m.snoozeWaiting) return 'an early reminder comes before its day, when no snooze waits';
    return null;
}

// ---------------------------------------------------------------------------
// Stage one: the control word, from the translated reminder
// ---------------------------------------------------------------------------
// Each fact is read from the translated reminder or the calendar walkers in
// leadmoments.ts. Nothing here decides an answer.

const NO_MOMENT: MomentFacts = { alertHasCome: false, snoozeWaiting: false, earlyReminderUnanswered: false };

/** True when the saved year, month and day are that calendar day. */
function isSavedDateOf(shaped: ShapedItem, when: Date): boolean {
    const saved = shaped.savedDate;
    return saved !== undefined && isSameDate(saved.yearNumber, saved.monthNumber, saved.dayNumber, when);
}

/** What the reminder is, from the translator's table. */
export function reminderFactsOf(shaped: ShapedItem): ReminderFacts {
    return {
        kind: shaped.sourceScreenCode,
        livesOnDaily: shaped.livesOnDailyBit === true,
        tickLasts: shaped.tickLastsCode,
        ...(shaped.hasNoDayBit === true
            ? { hasNoDay: true as const }
            : { hasNoDay: false as const, missedLineLasts: shaped.missedLineLastsCode }),
        canBeSnoozed: shaped.pushBackSourceCode !== undefined,
        canBeDelayed: shaped.bannerButtonsCode !== undefined
            && pushBackActionsOf(shaped.bannerButtonsCode).some((action) => action.pushBackWordCode === 'delay'),
        repeats: shaped.repeatUnitCode !== undefined,
        hasTime: shaped.hasDueTimeBit,
        waitsUntilNear: shaped.waitsUntilNearDays !== undefined,
        // The saved answer (#160-new). The translator leaves it off where it
        // is not asked. If it is missed's entry in the engine (Options made
        // plug-in); the option itself is `modules/options/when-missed/`.
        whenMissed: shaped.whenMissedCode ?? 'unanswered',
    };
}

/**
 * What is true of one calendar day for this item, seen at `now`.
 *
 * Done covers the right day, so the alert loop can arm the next one:
 * - a Daily's tick covers the day Done was pressed, and no other;
 * - a Weekly Done covers the time it marked (piece 5b), and the day it was
 *   tapped while it was showing on Daily, while its tick is on;
 * - a dated Done (Monthly, Quarterly, Yearly, Birthdays) covers the days from
 *   the time it marked up to its new saved date, not that date, because Done
 *   already moved it. An earlier one left undone is still undone;
 * - a Done that ends the reminder covers every day.
 * Nothing wipes the ticks (#156-new). Done saves its time on every kind,
 * and "done today" is read from that time, never from the tick alone.
 */
export function dayFactsOf(shaped: ShapedItem, day: Date, now: number): DayFacts {
    const stamp = day.getTime();
    const dayStart = startOfDay(stamp);
    const today = startOfDay(now);
    const place: DayPlace = dayStart < today ? 'past' : dayStart > today ? 'ahead' : 'today';
    const repeats = shaped.repeatUnitCode !== undefined;

    const fallsOnThisDay = repeats ? occursOn(shaped, day) : isSavedDateOf(shaped, day);

    // The saved snooze, as the tree judges it. One that runs into the next
    // one's day never speaks; once that day has started it is gone, and the
    // time it moved is missed (piece 5c). One that is over is gone too.
    const snooze = snoozeStandingOf(shaped, now);
    const stands = standingOnly(snooze);
    const snoozedToThisDay = stands !== null && !stands.overruns && sameCalendarDay(stands.toStamp, stamp);
    const snoozedAwayFromThisDay = !snoozedToThisDay && stands !== null
        && stands.leftStamp !== undefined && sameCalendarDay(stands.leftStamp, stamp);
    const gaveWayHere = snooze !== null && snooze.gaveWay && snooze.movedFire !== null
        && sameCalendarDay(snooze.movedFire, stamp);

    const ticked = shaped.isDoneBit;
    const weeklyDone = shaped.repeatUnitCode === 'week' && shaped.doneAtStamp !== undefined;
    // Done marks the one it was tapped on (#151-new). Tapped while it was
    // showing on Daily, from its own page or its alert, that day is covered
    // too, though a snooze had moved the fire there. A visitor has no
    // buttons on Daily.
    const weeklyCovered = weeklyDone && (coversDay(weeklyDoneFire(shaped), stamp)
        || (ticked && shaped.doneOnDailyBit && sameCalendarDay(shaped.doneAtStamp!, stamp)));
    const tickCovers = ticked && tickCoversDay(shaped, weeklyDone, dayStart, now);
    const doneCoversThisDay = tickCovers || weeklyCovered;
    const doneTappedToday = doneCoversThisDay && ticked
        && shaped.doneAtStamp !== undefined && sameCalendarDay(shaped.doneAtStamp, now);
    const doneWhileOnDaily = doneCoversThisDay && shaped.doneOnDailyBit;

    const skipCoversThisDay = !doneCoversThisDay && coversDay(skippedFire(shaped), stamp);

    const daysPast = place === 'past' ? Math.round((today - dayStart) / 86_400_000) : 0;
    const missedOnRecord = place === 'past'
        && (shaped.missedDayStampList ?? []).some((one) => sameCalendarDay(one, stamp));
    const fireThen = place === 'past' && fallsOnThisDay && !snoozedToThisDay ? dayFireOf(shaped, stamp) : null;
    const goneByWhenSaved = fireThen !== null && !belongsToThisSchedule(fireThen, shaped.timeSetAtStamp);
    const actedAt = shaped.doneOrSnoozedAtStamp;
    // The snooze that gave way was tapped before the new one's day; it does
    // not count as the new one snoozed.
    const actedFrom = Math.max(
        startOfDayAhead(dayStart, 1),
        gaveWayHere ? snooze?.givesWayAt ?? -Infinity : -Infinity,
    );
    const doneOrSnoozedSince = place === 'past' && actedAt !== undefined && actedAt >= actedFrom;
    let nextOneHasComeDue = false;
    if (place === 'past' && repeats) {
        const next = fireAfter(shaped, startOfDayAhead(dayStart, 1) - 1);
        nextOneHasComeDue = (next !== null && next <= now) || gaveWayHere;
    }

    let nearEnoughToAlert = true;
    const nearDays = shaped.waitsUntilNearDays;
    if (nearDays !== undefined && place === 'ahead') {
        nearEnoughToAlert = (fireOnCalendarDay(shaped, stamp) ?? dayStart) <= daysLater(now, nearDays);
    }

    return {
        fallsOnThisDay,
        snoozedToThisDay,
        snoozedAwayFromThisDay,
        doneCoversThisDay,
        doneTappedToday,
        doneWhileOnDaily,
        skipCoversThisDay,
        place,
        goneByWhenSaved,
        pastAtMostThreeDays: place === 'past' && daysPast <= 3,
        pastAtMostAWeek: place === 'past' && daysPast <= 7,
        nextOneHasComeDue,
        missedOnRecord,
        doneOrSnoozedSince,
        nearEnoughToAlert,
    };
}

/** Whether a tick still on the item covers the day that starts at `dayStart`. */
function tickCoversDay(
    shaped: ShapedItem,
    weeklyDone: boolean,
    dayStart: number,
    now: number,
): boolean {
    const doneAction = shaped.doneActionCode;
    if (doneAction === 'endItem') return true;
    if (doneAction === 'thisCycle') {
        // A Weekly's Done time says which fire it covers.
        if (weeklyDone) return false;
        if (shaped.repeatUnitCode !== 'day') return true;
        // A Daily's Done covers the day it marked: the alert's own day, or
        // the day it was pressed on its row (piece 5b).
        const marked = shaped.doneForStamp ?? shaped.doneAtStamp;
        return marked !== undefined && sameCalendarDay(marked, dayStart);
    }
    // Done moved the date on. The days from the one it marked to the new
    // date's own are covered. With no saved date to move, the tick covers the
    // days up to today.
    if (shaped.doneForStamp !== undefined && dayStart < startOfDay(shaped.doneForStamp)) return false;
    const saved = savedDateFire(shaped);
    if (saved === null) return dayStart <= startOfDay(now);
    return dayStart < startOfDay(saved);
}

/** The word for one translated item on one calendar day, seen at `now`. */
export function controlWordOn(shaped: ShapedItem, day: Date, now: number): ControlWord {
    return { reminder: reminderFactsOf(shaped), day: dayFactsOf(shaped, day, now), moment: NO_MOMENT };
}

/** The tree's answer for a translated item on the calendar day of `day`, seen at `now`. The alert loop asks this. */
export function answerOn(shaped: ShapedItem, day: number, now: number): TreeAnswer {
    return decide(controlWordOn(shaped, new Date(day), now));
}

/**
 * The day a Done tick is about, or nothing when there is no tick to place.
 *
 * Its length counts from this day, the day it was due, not the day Done was
 * pressed (Patrick, #156-new): the day of the time Done marked, on every kind
 * that comes round again. With no time to mark, it is the day Done was
 * pressed. Appointments and Bucket List are finished until deleted, so any
 * day will do.
 */
function doneDayOf(shaped: ShapedItem, now: number): number | null {
    if (!shaped.isDoneBit) return null;
    const doneAt = shaped.doneAtStamp;
    if (shaped.doneActionCode === 'endItem') return doneAt ?? now;
    if (doneAt === undefined) return null;
    return shaped.repeatUnitCode === 'week' ? weeklyDoneFire(shaped) : shaped.doneForStamp ?? doneAt;
}

/**
 * Whether the Done tick shows on the reminder's own page at `now`. The row's
 * ✓ asks this, and a tick that no longer shows is cleared with its notes.
 * The tree's tickShows answers it, for the day the Done was for.
 */
export function tickShowsAt(shaped: ShapedItem, now: number): boolean {
    const day = doneDayOf(shaped, now);
    if (day === null) return false;
    return decide(controlWordOn(shaped, new Date(day), now)).tickShows;
}

/** Where a tap was made: on a list, its missed lines and its Snooze pop-up included, or on an alert. */
export type TapPlace = 'list' | 'alert';

/**
 * The word for the alert in front right now, with the fire a Snooze would
 * leave.
 *
 * The day is the live firing's: the latest alert, its usual fire or a
 * snooze's when that spoke later. It stays the live firing until the next
 * one's due date. A Weekly marked done ahead is about the fire its Done covers.
 * The moment facts say whether that alert came and whether a snooze is
 * waiting.
 */
export function alertWordOf(shaped: ShapedItem, now: number, tap: TapPlace): { word: ControlWord; fire: number | null } {
    const reminder = reminderFactsOf(shaped);
    const asked = (dayStamp: number, moment: MomentFacts, fire: number | null) => ({
        word: { reminder, day: dayFactsOf(shaped, new Date(dayStamp), now), moment },
        fire,
    });

    // The saved snooze, as the tree judges it. One that gave way to the new
    // one's day is gone (piece 5c), and so is one that is over.
    const snooze = snoozeStandingOf(shaped, now);
    const stands = standingOnly(snooze);
    const waiting = stands !== null && stands.toStamp > now;
    // A time saved after its moment had gone by has not spoken yet. An alert
    // is its own proof that it came.
    const cameForThisSchedule = (fire: number) => tap === 'alert' || belongsToThisSchedule(fire, shaped.timeSetAtStamp);

    // Daily has no day to leave, so no fire. Every day is its day, and the
    // alert in front is today's: a snooze that moved an earlier day's time is
    // not today's alert come again.
    if (reminder.livesOnDaily) {
        const today = fireOnCalendarDay(shaped, now);
        const snoozedToday = stands !== null && stands.movedFire !== null && sameCalendarDay(stands.movedFire, now);
        const came = tap === 'alert'
            || snoozedToday
            || (today !== null && today <= now && cameForThisSchedule(today));
        return asked(now, { ...NO_MOMENT, alertHasCome: came, snoozeWaiting: waiting }, null);
    }

    // A Weekly mark covers its fire until the next one.
    if (shaped.repeatUnitCode === 'week' && shaped.doneAtStamp !== undefined) {
        const covered = weeklyDoneFire(shaped);
        const held = covered === null ? null : weeklyHoldsUntilAfter(shaped, covered);
        if (held !== null && held > now && covered !== null) return asked(covered, NO_MOMENT, covered);
    }

    const reached = fireBefore(shaped, now + 1);
    // The old one gave way at the start of the new one's day. Until the new
    // one speaks, there is no alert in front.
    const live = (fire: number) => fireIsLive(shaped, fire, now);
    const usual = reached !== null && live(reached) && cameForThisSchedule(reached) ? reached : null;

    // A waiting snooze always speaks before the next one's day starts, or it
    // has given way, so no usual alert comes round while it waits.
    if (stands !== null && waiting) {
        return asked(stands.toStamp, { ...NO_MOMENT, alertHasCome: true, snoozeWaiting: true }, null);
    }

    // A snooze that spoke after the usual alert is the alert in front, and a
    // Snooze from it leaves the time it moved.
    let fire = usual;
    let spokeAt = usual;
    if (stands !== null && (stands.movedFire === null || live(stands.movedFire)) && (spokeAt === null || stands.toStamp > spokeAt)) {
        fire = stands.movedFire;
        spokeAt = stands.toStamp;
    }
    if (spokeAt === null) return asked(now, NO_MOMENT, null);
    return asked(spokeAt, { ...NO_MOMENT, alertHasCome: true }, fire);
}

// ---------------------------------------------------------------------------
// Early reminders (piece 6)
// ---------------------------------------------------------------------------

/**
 * The word for the "Coming up" line, with the due moment it is about.
 *
 * The day is the next due one still ahead. The moment fact says whether the
 * latest early reminder for it has gone off without an OK. One that would have
 * gone off before the day and time were saved never spoke. One that never
 * sounded because it was put on after its moment, or because its Settings time
 * was changed to one already gone by, counts at the moment it has now, since
 * the line is its only warning; once it has sounded, a moment it never sounded
 * at does not count. The OK recorded answers the early reminder it was tapped
 * on: it was about this same due time, and it falls after the one before in
 * line, so the next one going off is not answered by it. One from before the
 * day and time were saved was for the old time, and one from before this early
 * reminder was put on was for another. The clock times are the Settings
 * morning, midday and evening, which place a clock early reminder.
 */
export function comingUpWordOf(
    shaped: ShapedItem,
    now: number,
    clockTimes: ClockTimes,
): { word: ControlWord; due: number | null } {
    const reminder = reminderFactsOf(shaped);
    const due = shaped.repeatUnitCode === undefined
        ? baseMoment(shaped, now)?.moment ?? null
        : fireAfter(shaped, now);
    if (due === null || due <= now) {
        return { word: { reminder, day: dayFactsOf(shaped, new Date(now), now), moment: NO_MOMENT }, due: null };
    }
    const came = leadMomentsAsTheyCame(shaped, due, clockTimes)
        .filter((one) => one.lead.leadIsEarlyBit && one.at < due && one.at <= now
            && belongsToThisSchedule(one.at, shaped.timeSetAtStamp));
    const counted = came
        .filter((one) => one.soundedBit
            || (one.currentBit && !came.some((other) => other.lead === one.lead && other.soundedBit)))
        .sort((a, b) => a.at - b.at);
    // An OK counts for an early reminder when it falls after both were set.
    const okCountsFor = (lead: LeadTime, oked: number) => belongsToThisSchedule(oked, shaped.timeSetAtStamp)
        && belongsToThisSchedule(oked, lead.leadSetAtStamp);
    const latestAt = counted.at(-1)?.at;
    let unanswered = false;
    if (latestAt !== undefined) {
        // Every early reminder at the latest moment needs the OK to count for it.
        const latest = counted.filter((one) => one.at === latestAt);
        const before = counted.filter((one) => one.at < latestAt).at(-1)?.at ?? -Infinity;
        const oked = shaped.okedEarlyAtStamp;
        unanswered = oked === undefined || shaped.okedEarlyForStamp !== due
            || oked <= before || latest.some((one) => !okCountsFor(one.lead, oked));
    }
    return {
        word: {
            reminder,
            day: dayFactsOf(shaped, new Date(due), now),
            moment: { ...NO_MOMENT, earlyReminderUnanswered: unanswered },
        },
        due,
    };
}

/** The fire a Skip was for, or nothing. A Skip from before the day or time was changed belongs to the old time. */
function skippedFire(shaped: ShapedItem): number | null {
    const stamp = shaped.skippedCycleStamp;
    if (stamp === undefined || shaped.repeatUnitCode === undefined) return null;
    if (!belongsToThisSchedule(stamp, shaped.timeSetAtStamp)) return null;
    if (shaped.repeatUnitCode === 'day') return stamp;
    if (shaped.repeatUnitCode === 'week') return weeklyDoneCovers(shaped, stamp);
    // The stamp is the set date. A holiday can move the fire a day or so
    // either way, so the fire nearest the stamp is the one skipped.
    const before = fireBefore(shaped, stamp + 1);
    const after = fireAfter(shaped, stamp);
    if (before === null) return after;
    if (after === null) return before;
    return stamp - before <= after - stamp ? before : after;
}

// ---------------------------------------------------------------------------
// A snooze, judged once
// ---------------------------------------------------------------------------
// Every place that reads a snooze asks here: the tree's day and alert words,
// the alert loop, the Snooze save, the morning roll's misses, the late Done,
// and the clean-up that takes a spent snooze off. Nothing else judges one.
//
// A snooze belongs to the time it moved. The new one wins (Patrick, #155-new;
// piece 5c): at the start of the next due day, a snooze still waiting from
// the time before never goes off, whether it would speak later that day,
// earlier, or on a later day. The new one takes over at the start of its day,
// and the old one is missed. Every kind that repeats, Daily included. Once
// the next one has come due, the snooze belongs to nothing and comes off. A
// new day or time saved after a snooze was made, or the time taken off, takes
// the snooze away: it belonged to the old schedule.

/** A snooze: the moment it was snoozed to, the time it left when that is on
 *  another day, and when it was tapped. */
export interface Snooze {
    toStamp: number;
    leftStamp?: number;
    tappedAtStamp?: number;
}

/** A snooze as the tree judges it at one moment. */
export interface SnoozeStanding extends Snooze {
    // The time it moved, the one it belongs to. Nothing when it belongs to
    // no time: a new day or time was saved after it, or the reminder has no
    // time to move.
    movedFire: number | null;
    // Midnight starting the day the next one is due after that time, or
    // nothing when no next one comes.
    givesWayAt: number | null;
    // It would speak on or after that midnight, so it never sounds.
    overruns: boolean;
    // That midnight has come: it is gone, and the time it moved is missed.
    gaveWay: boolean;
    // It belongs to nothing now and comes off: the next one has come due, or
    // a new day or time was saved after it was made.
    over: boolean;
}

/** The snooze saved on this reminder, or nothing. Every Snooze saves its tap
 *  time, and Done takes a snooze off, so the last tap is the snooze's own. */
function savedSnoozeOf(shaped: ShapedItem): Snooze | null {
    const to = shaped.pushedBackToStamp;
    if (to === undefined) return null;
    return {
        toStamp: to,
        ...(shaped.leftCycleStamp !== undefined ? { leftStamp: shaped.leftCycleStamp } : {}),
        ...(shaped.doneOrSnoozedAtStamp !== undefined ? { tappedAtStamp: shaped.doneOrSnoozedAtStamp } : {}),
    };
}

/**
 * Where a snooze stands at `now`: the one saved on this reminder, or one the
 * Snooze save is about to write. Nothing when there is none.
 */
export function snoozeStandingOf(
    shaped: ShapedItem,
    now: number,
    snooze: Snooze | null = savedSnoozeOf(shaped),
): SnoozeStanding | null {
    if (snooze === null) return null;
    const setAfter = snooze.tappedAtStamp !== undefined
        && !belongsToThisSchedule(snooze.tappedAtStamp, shaped.timeSetAtStamp);
    if (setAfter) {
        return { ...snooze, movedFire: null, givesWayAt: null, overruns: false, gaveWay: false, over: true };
    }
    const movedFire = movedFireOf(shaped, snooze);
    const next = movedFire === null ? null : fireAfter(shaped, movedFire);
    const givesWayAt = next === null ? null : startOfDay(next);
    const overruns = givesWayAt !== null && snooze.toStamp >= givesWayAt;
    return {
        ...snooze,
        movedFire,
        givesWayAt,
        overruns,
        gaveWay: overruns && now >= givesWayAt!,
        over: next !== null && next <= now,
    };
}

/** The snooze while it still stands, or nothing: given way or over, it is gone. */
function standingOnly(snooze: SnoozeStanding | null): SnoozeStanding | null {
    return snooze !== null && !snooze.gaveWay && !snooze.over ? snooze : null;
}

/**
 * The time a snooze moved: the one it left, or, where none was written (a
 * snooze on its own day, or a Daily's), the alert in front when it was
 * tapped.
 */
function movedFireOf(shaped: ShapedItem, snooze: Snooze): number | null {
    if (snooze.leftStamp !== undefined) return snooze.leftStamp;
    const tapped = snooze.tappedAtStamp;
    if (tapped !== undefined && tapped <= snooze.toStamp) {
        const inFront = fireBefore(shaped, tapped + 1);
        if (inFront !== null) return inFront;
    }
    return fireOnCalendarDay(shaped, snooze.toStamp) ?? fireBefore(shaped, snooze.toStamp + 1);
}

function coversDay(fire: number | null, stamp: number): boolean {
    return fire !== null && sameCalendarDay(fire, stamp);
}

// ---------------------------------------------------------------------------
// Which time Done, Skip and the alert work on (piece 5b)
// ---------------------------------------------------------------------------
// Done marks the one it was tapped on (Patrick, #151-new). Nothing asks which
// time is nearer. These say which time that is, from the calendar in
// leadmoments.ts, and decide nothing else.

/** True when this reminder is a flexible Weekly. Flexible's entry in the
 *  engine (Options made plug-in); the option itself is
 *  `modules/options/flexible/`, and only a Weekly is offered it. */
function isFlexibleWeekly(shaped: ShapedItem): boolean {
    return shaped.countsFromDoneBit === true;
}

/**
 * The fire a Weekly Done covers, or nothing.
 *
 * A Done covers the time it marked. A flexible Weekly sets its next one a
 * week from the Done it counts from, so its calendar starts again from that
 * Done itself, and that Done covers its own day's time (Patrick, 2026-12-05).
 * A Done from before the schedule was set is not the one it counts from, so
 * it covers the time it marked, on the old schedule, as a fixed one's does.
 * A Done saved before piece 5b has no marked time and is read from when it
 * was tapped, as before.
 */
function weeklyDoneFire(shaped: ShapedItem): number | null {
    const doneAt = shaped.doneAtStamp;
    if (doneAt === undefined) return null;
    const countedFrom = isFlexibleWeekly(shaped) && shaped.countsFromDoneStamp === doneAt;
    if (!countedFrom && shaped.doneForStamp !== undefined) return shaped.doneForStamp;
    return weeklyDoneCovers(shaped, doneAt);
}

/** The time a waiting or spoken snooze belongs to, or nothing. A snooze from
 *  a time whose next one has since come due belongs to nothing now. */
function snoozedFireAt(shaped: ShapedItem, at: number): number | null {
    return standingOnly(snoozeStandingOf(shaped, at))?.movedFire ?? null;
}

/** The time of the saved date of a reminder that does not repeat, or that
 *  Done moves on: the one its row is about. */
function savedDateFire(shaped: ShapedItem): number | null {
    const saved = shaped.savedDate;
    return savedCycleFire(shaped)
        ?? (saved === undefined ? null : noonOn(
            saved.yearNumber,
            saved.monthNumber,
            dayThatExists(saved.yearNumber, saved.monthNumber, saved.dayNumber),
        ));
}

/**
 * The time an alert that speaks at `at` belongs to: the one its Done marks and
 * its Skip finishes. The alert carries it from when it is set. A banner
 * belongs to its own day, whatever time it is tapped. A
 * snooze's alert belongs to the time it moved. A Daily's is its day.
 */
export function alertFireOf(shaped: ShapedItem, at: number): number | null {
    if (shaped.repeatUnitCode === undefined) return savedDateFire(shaped);
    if (shaped.livesOnDailyBit === true) return dayFireOf(shaped, at);
    const snoozed = snoozedFireAt(shaped, at);
    if (snoozed !== null) return snoozed;
    const fire = fireBefore(shaped, at + 1) ?? fireAfter(shaped, at);
    if (shaped.doneActionCode !== 'advanceDate') return fire;
    // Done has dealt with everything before the saved date.
    const saved = savedDateFire(shaped);
    return fire !== null && saved !== null ? Math.max(fire, saved) : fire ?? saved;
}

/**
 * The time a row's Done marks at `now`: the time the row shows.
 *
 * On today's row, today's. A skipped one is still today's while the row says
 * Skipped, and Done takes its place. A snoozed one is the time it moved. Once
 * today's is done, Done is ahead of time and marks the next. A missed one has
 * its own line, which marks its own time, so the row waits for its next time.
 * A flexible Weekly's Done goes with the one that was active, the hanging one
 * if it is still live and has not been dealt with, because the next is set from Done. A time
 * from before the schedule was set never hangs: it was the old schedule's. A
 * Daily's is today. A dated kind's is today's, or else the live one, the latest
 * to come due; with none come due, its saved date's.
 */
export function rowFireOf(shaped: ShapedItem, now: number): number | null {
    if (shaped.repeatUnitCode === undefined) return savedDateFire(shaped);
    if (shaped.doneActionCode === 'advanceDate') {
        const saved = savedDateFire(shaped);
        if (saved === null) return null;
        return dayFireOf(shaped, now) ?? Math.max(saved, fireBefore(shaped, now) ?? saved);
    }
    if (shaped.livesOnDailyBit === true) return dayFireOf(shaped, now);
    const snoozed = snoozedFireAt(shaped, now);
    if (snoozed !== null && fireIsLive(shaped, snoozed, now)) return snoozed;
    if (isFlexibleWeekly(shaped)) {
        const hanging = fireBefore(shaped, now + 1);
        if (hanging !== null && fireIsLive(shaped, hanging, now) && belongsToThisSchedule(hanging, shaped.timeSetAtStamp)
            && !fireDealtWith(shaped, hanging, now)) return hanging;
    }
    let fire = fireAfter(shaped, startOfDay(now) - 1);
    if (fire !== null && sameCalendarDay(fire, now) && !fireDone(shaped, fire, now)) return fire;
    for (let step = 0; fire !== null && step < 10 && fireDealtWith(shaped, fire, now); step++) {
        fire = fireAfter(shaped, fire);
    }
    return fire;
}

/**
 * The time this reminder has on the calendar day of `day`, or nothing: the
 * fire on that day, holiday moves included. A missed line's Done marks this
 * one, not the next, and every tap's time is looked up here. A reminder that does not repeat has its saved date's time
 * and no other, and a dated kind that Done moves on has none before its saved
 * date. A flexible Weekly has none before the day of the Done it counts from,
 * since its calendar starts again there. A Daily has every day; with no time of
 * its own, its day is noon.
 */
export function dayFireOf(shaped: ShapedItem, day: number): number | null {
    if (shaped.repeatUnitCode === undefined || shaped.doneActionCode === 'advanceDate') {
        const saved = savedDateFire(shaped);
        if (saved === null || startOfDay(day) < startOfDay(saved)) return null;
        if (sameCalendarDay(saved, day)) return saved;
        if (shaped.repeatUnitCode === undefined) return null;
    }
    const countsFrom = shaped.countsFromDoneStamp;
    if (isFlexibleWeekly(shaped) && countsFrom !== undefined && startOfDay(day) < startOfDay(countsFrom)) return null;
    const fire = fireOnCalendarDay(shaped, day);
    return fire === null && shaped.livesOnDailyBit === true ? noonOfDay(day) : fire;
}

/**
 * True while this time is still the live one. It gives way at the start of its
 * next one's due date: from then on the row, its Done and its Snooze are the
 * new one's, and the old one is a missed line with no buttons (Patrick). A
 * Daily's gives way when its next one comes due, because every day is a due
 * date and last night's is often ticked off after midnight, unless its snooze
 * ran into the next one's day (piece 5c). A Done on a time that is no longer
 * live is a late Done: it takes back the miss, and the newer time stays as it
 * was.
 */
export function fireIsLive(shaped: ShapedItem, fire: number, now: number): boolean {
    if (shaped.repeatUnitCode === undefined) return true;
    const snooze = snoozeStandingOf(shaped, now);
    if (snooze !== null && snooze.gaveWay && snooze.movedFire !== null && sameCalendarDay(snooze.movedFire, fire)) return false;
    const next = fireAfter(shaped, fire);
    if (next === null) return true;
    return (shaped.livesOnDailyBit === true ? next : startOfDay(next)) > now;
}

/** True when Done or Skip has already dealt with this time. */
export function fireDealtWith(shaped: ShapedItem, fire: number, now: number): boolean {
    return dealtWith(dayFactsOf(shaped, new Date(fire), now));
}

/** True when Done has already dealt with this time. */
export function fireDone(shaped: ShapedItem, fire: number, now: number): boolean {
    return dayFactsOf(shaped, new Date(fire), now).doneCoversThisDay;
}
