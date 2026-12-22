// Whether an item would have shown on Daily on a given day.
//
// Daily already asks this of today. Miss-telling asks it of the days that
// rolled over unopened, so the same question has to take a date rather than
// reading the clock. A wait that moves a reminder from another page onto
// another day is answered here too: that day shows, and the day it left
// does not. Nothing here touches storage or the phone.

//
// Each answer here asks the decision tree in tree.ts (#151-new). Each one
// translates the saved item once, at the real time, and hands that down;
// stage one there writes the word from it, and the tree gives the answer
// (#154-new).

import type { ClockTimes } from './leadmoments.ts';
import { alertFireOf, alertWordOf, comingUpWordOf, controlWordOn, decide, dayFireOf, fireDealtWith, fireDone, fireIsLive, reminderFactsOf, rowFireOf, snoozeStandingOf, tickShowsAt, type Snooze, type TapPlace } from './tree.ts';
import { asksShortSnoozeMinutesOf, translateReminderItem } from './translators/translate.ts';
import { dailyListSnoozeChoices, pushBackChoicesOf, type PushBackChoice } from './banneractions.ts';
import { comingUpWordsOf, missedLinesOf, snoozedTillWordsOf, type MissedLine } from './missed-lines.ts';
import type { PushBackWordCode, ShapedItem } from './inputshape.ts';
import type { ReminderItem, SavedSnooze } from '../modules/reminder-types.ts';
import { civilDayOf, noonOfDay, sameCalendarDay, timeOfDayOf, type CivilDay } from '../constants/dates.ts';

export type { TapPlace } from './tree.ts';

/**
 * True when this item is on Daily today.
 *
 * It is whether the item belongs on Daily today, and one more thing: a
 * reminder from another page that was due today stays until the day ends,
 * whatever is
 * done with it (Patrick, #147-new). Marked done today, it stays with the
 * word Done, when it was on Daily as Done was tapped. Snoozed to another
 * day, it stays with the snoozed line. Skipped, it already stays. Done
 * ahead of its day, from its own page, does not bring it onto Daily. The
 * tree's showsOnDaily answers it.
 */
export function onDailyToday(item: ReminderItem, now: number): boolean {
    return shapedOnDailyToday(translateReminderItem(item), now);
}

/** The same question of a reminder already translated. Done asks it of the reminder as it was tapped. */
export function shapedOnDailyToday(shaped: ShapedItem, now: number): boolean {
    return decide(controlWordOn(shaped, new Date(now), now)).showsOnDaily;
}

/** The alert a Snooze is about. Daily has no day to leave, so no fire. */
export interface AlertInFront {
    fire: number | null;
    // Its Snooze choices, by minutes, are taken: it is today's alert. A
    // Delay, by days, needs only the alert (Patrick).
    takesSnooze: boolean;
}

/**
 * The alert there is to snooze right now, or nothing.
 *
 * Snooze waits for the alert (Patrick, 2026-12-04). Before it comes there is
 * nothing to snooze, and a coming reminder is moved by changing its time.
 * Each alert gets one Snooze. While that one waits there is nothing to
 * snooze, and once it fires again, that alert can be snoozed. Once the
 * reminder is done or skipped, Snooze does nothing to it. The tree's
 * hasSnoozeButton answers it; stage one finds the alert and its fire.
 *
 * The row's button, the list's Snooze and the alert's delay all ask this.
 */
export function alertInFront(item: ReminderItem, now: number, tap: TapPlace): AlertInFront | null {
    return shapedAlertInFront(translateReminderItem(item), now, tap);
}

function shapedAlertInFront(shaped: ShapedItem, now: number, tap: TapPlace): AlertInFront | null {
    const asked = alertWordOf(shaped, now, tap);
    const answer = decide(asked.word);
    return answer.hasSnoozeButton ? { fire: asked.fire, takesSnooze: answer.takesSnooze } : null;
}

/**
 * True when a push of this word to `destination`, tapped at `now`, is taken
 * on this alert. A Delay, by days, stands. A Snooze, by minutes, is taken only
 * on today's alert and lands later the same day: at midnight a snooze is
 * gone, and the missed line stays (Patrick).
 */
function pushTakes(alert: AlertInFront, wordCode: PushBackWordCode, destination: number, now: number): boolean {
    if (wordCode === 'delay') return true;
    return alert.takesSnooze && sameCalendarDay(now, destination);
}

/** A Snooze or Delay to save: its word, and where it moves the reminder from the tap. */
export interface PushBack {
    wordCode: PushBackWordCode;
    stampAt: (from: number, item: ReminderItem) => number;
}

/** One choice in the Snooze pop-up. Every choice is a push-back the save takes. */
export type { PushBackChoice } from './banneractions.ts';

/**
 * The choices the Snooze pop-up offers at `now`, each one a choice the save
 * takes: on a past day only a Delay, and no Snooze that would run past
 * midnight. Daily and Birthdays ask 1, 5 and 10 minutes first (#161-new,
 * piece 7); the table says which. Nothing when there is no alert to push back.
 */
export function pushBackChoicesNow(item: ReminderItem, now: number): PushBackChoice[] {
    const shaped = translateReminderItem(item);
    const alert = shapedAlertInFront(shaped, now, 'list');
    if (alert === null || shaped.bannerButtonsCode === undefined) return [];
    const own = pushBackChoicesOf(shaped.bannerButtonsCode, item);
    const offered = asksShortSnoozeMinutesOf(item.kind) ? dailyListSnoozeChoices(own) : own;
    return offered.filter((choice) => pushTakes(alert, choice.wordCode, choice.stampAt(now), now));
}

/**
 * The due moment the "Coming up" line names, or nothing when the line does not
 * show (piece 6). It shows on Appointments and Birthdays, the kinds with
 * early reminders, while the latest one that went off has no OK: until
 * OK is tapped, the next one in line goes off, or the day itself arrives
 * (Patrick, #159-new; settled 167-new). The tree's showsComingUpLine answers
 * it. The words are the row's: "Coming up Sat Dec 12, 2:00 PM".
 */
export function comingUpOf(item: ReminderItem, now: number, clockTimes: ClockTimes): number | null {
    const asked = comingUpWordOf(translateReminderItem(item), now, clockTimes);
    return decide(asked.word).showsComingUpLine ? asked.due : null;
}

/**
 * The saved item with the OK on an early reminder written down (piece 6).
 * Whether the alert is an early reminder is asked by the door,
 * `recordEarlyOk`. An OK on an older one, tapped after a newer one's, leaves
 * the newer one's as it was. `due` is the time the alert was about, saved with
 * it, so the OK counts for no other time.
 */
export function withEarlyOk(item: ReminderItem, firedAt: number, due: number): ReminderItem {
    if (item.okedEarlyAt !== undefined && item.okedEarlyAt > firedAt) return item;
    return { ...item, okedEarlyAt: firedAt, okedEarlyFor: due };
}

/**
 * True when the row carries the snoozed line: a snooze is waiting and still
 * speaks. The tree's showsSnoozedLine answers it, from the same moment facts
 * as the Snooze button (#155-new). The words of the line are the row's.
 */
export function snoozedLineShows(item: ReminderItem, now: number): boolean {
    return decide(alertWordOf(translateReminderItem(item), now, 'list').word).showsSnoozedLine;
}

/**
 * The saved item with this Snooze written on it, or the item as it was when
 * there is no alert to snooze. The list and the alert both save through here.
 *
 * Where it is snoozed to is where it shows and fires, and nowhere else. A
 * fire on another day is written down as left, so that day stays quiet. The
 * word is the choice's: a Snooze, by minutes, or a Delay, by days. `shaped` is
 * the item as the tap has already translated it.
 */
export function withWait(
    item: ReminderItem,
    shaped: ShapedItem,
    destination: number,
    wordCode: PushBackWordCode,
    now: number,
    tap: TapPlace,
): ReminderItem {
    const alert = shapedAlertInFront(shaped, now, tap);
    if (alert === null) return item;
    // A Snooze from yesterday's alert, or one that would run past midnight, is
    // not saved: it never sounds, and the missed line stays (Patrick).
    if (!pushTakes(alert, wordCode, destination, now)) return item;
    const left = alert.fire === null || sameCalendarDay(alert.fire, destination) ? undefined : alert.fire;
    // A snooze that has already given way to the new one's day would never
    // sound, so it is not saved: a Delay tapped on last night's Daily after
    // midnight leaves its missed line as it was. The tree judges it as it
    // judges a saved one.
    const snooze: Snooze = { toStamp: destination, tappedAtStamp: now, ...(left !== undefined ? { leftStamp: left } : {}) };
    const standing = snoozeStandingOf(shaped, now, snooze);
    if (standing !== null && (standing.gaveWay || standing.over)) return item;
    // The tap time is kept: a missed line held until the next one comes goes
    // once the new one is snoozed (piece 5a).
    const waited = { ...withoutWait(item), snoozedUntil: destination, doneOrSnoozedAt: now };
    return left === undefined ? waited : { ...waited, leftCycleStamp: left };
}

/**
 * The wait saved on this item, with the time it was tapped, or nothing. Done
 * sets it aside as it takes it off, so Un-check can put it back.
 */
export function waitOf(item: ReminderItem): SavedSnooze | undefined {
    const { snoozedUntil, leftCycleStamp, doneOrSnoozedAt } = item;
    if (snoozedUntil === undefined) return undefined;
    return {
        snoozedUntil,
        ...(leftCycleStamp === undefined ? {} : { leftCycleStamp }),
        ...(doneOrSnoozedAt === undefined ? {} : { doneOrSnoozedAt }),
    };
}

/** The saved item with its wait taken off, destination and left fire together. */
export function withoutWait<T extends { snoozedUntil?: number; leftCycleStamp?: number }>(item: T): Omit<T, 'snoozedUntil' | 'leftCycleStamp'> {
    const { snoozedUntil: _snoozedUntil, leftCycleStamp: _leftCycleStamp, ...rest } = item;
    void _snoozedUntil;
    void _leftCycleStamp;
    return rest;
}

/**
 * True when this time was skipped and is not yet done.
 *
 * Skip finishes this time (Patrick, #147-new). The row says Skipped where a
 * snoozed time shows, on the day that was skipped only, every kind alike
 * (Patrick, #148-new). Then it goes back to its usual day. Done is still
 * there, and takes the place of Skipped with the tick: the tree does not
 * call a day skipped once Done covers it.
 */
export function skippedThisTimeOf(item: ReminderItem, now: number): boolean {
    return skippedOnDate(item, new Date(now));
}

/**
 * True when a Skip was for this item's fire on that calendar day.
 *
 * A skipped reminder is not called missed (Patrick, #147-new). The fire is
 * the one the Skip covered, holiday move included.
 */
export function skippedOnDate(item: ReminderItem, when: Date): boolean {
    return controlWordOn(translateReminderItem(item), when, when.getTime()).day.skipCoversThisDay;
}

/**
 * True when Done covers this item's time on that calendar day: the word Done
 * on a visitor on Daily, and an alert already answered. The tree's day facts
 * answer it, from the saved Done time (#156-new).
 */
export function doneOnDate(item: ReminderItem, when: Date): boolean {
    return controlWordOn(translateReminderItem(item), when, when.getTime()).day.doneCoversThisDay;
}

/**
 * True when the Done tick shows on the item's own page at `now`.
 *
 * Nothing wipes the ticks (Patrick, #155-new). The tick lasts its kind's own
 * length, from the kinds' table, counted from the day it was due: Daily that
 * day, Weekly three days, the dated kinds a week, Appointments and Bucket
 * List until deleted. The tree's tickShows answers it.
 */
export function tickShowsNow(item: ReminderItem, now: number): boolean {
    return tickShowsAt(translateReminderItem(item), now);
}

/**
 * The saved missed days whose warning still shows at `now`, oldest first
 * (piece 5a). Each is a missed line. A day leaves when the tree says its
 * warning is gone: Done or Skip took it, a snooze moved it, the answer to
 * "If it is missed" let it go, or the time or day it was missed on no longer
 * has a time. Deleting a line takes its day off the record instead.
 */
export function missedDaysShowing(item: ReminderItem, now: number): number[] {
    const days = item.missedDays;
    if (!Array.isArray(days) || days.length === 0) return [];
    return shapedMissedDaysShowing(translateReminderItem(item), now);
}

function shapedMissedDaysShowing(shaped: ShapedItem, now: number): number[] {
    const showing: number[] = [];
    for (const day of shaped.missedDayStampList ?? []) {
        if (decide(controlWordOn(shaped, new Date(day), now)).carriesNotDoneWarning) showing.push(day);
    }
    return showing.sort((a, b) => a - b);
}

/**
 * The item with these missed days added to its record, one per calendar day,
 * each kept as noon on that day, oldest first (piece 5a). The morning roll
 * writes through here.
 */
export function withMissedDays(item: ReminderItem, days: number[]): ReminderItem {
    if (days.length === 0) return item;
    const kept = Array.isArray(item.missedDays) ? item.missedDays.slice() : [];
    for (const day of days) {
        const noon = noonOfDay(day);
        if (!kept.some((one) => sameCalendarDay(one, noon))) kept.push(noon);
    }
    if (kept.length === (item.missedDays?.length ?? 0)) return item;
    return { ...item, missedDays: kept.sort((a, b) => a - b) };
}

/**
 * The item with these missed days taken off its record (piece 5a). Deleting a
 * missed line does this, and only this: the reminder stays, and its log keeps
 * the day as missed. A folded line takes every day in it.
 */
export function withoutMissedDays(item: ReminderItem, days: number[]): ReminderItem {
    if (!Array.isArray(item.missedDays) || days.length === 0) return item;
    const kept = item.missedDays.filter((one) => !days.some((gone) => sameCalendarDay(one, gone)));
    if (kept.length === item.missedDays.length) return item;
    if (kept.length > 0) return { ...item, missedDays: kept };
    const { missedDays: _missedDays, ...rest } = item;
    void _missedDays;
    return rest;
}

/**
 * The item with every saved missed day whose warning no longer shows taken
 * off its record (piece 5a). The tree decides, from the answer to "If it is
 * missed": a line held until deleted stays; one held until the next goes once
 * the new one is marked Done or snoozed; one held a short while goes after its
 * kind's own length; a dropped one, or one where nothing was chosen, never
 * shows. Where the question is not asked, the kind's own length stands. An
 * item with nothing to take off is handed back exactly as it was. The clean-up
 * asks this of every reminder, and Un-check of its own.
 */
export function withoutSpentMissedDays<T extends ReminderItem>(item: T, now: number): T {
    const days = item.missedDays;
    if (days === undefined) return item;
    const showing = missedDaysShowing(item, now);
    if (Array.isArray(days) && showing.length === days.length) return item;
    const { missedDays: _missedDays, ...rest } = item;
    void _missedDays;
    return (showing.length > 0 ? { ...rest, missedDays: showing } : rest) as T;
}

/**
 * The saved item with Skip on the time `fire` (piece 5b): its set time,
 * before any holiday move, and when Skip was tapped, which the engine reads;
 * any wait taken off; and the day's miss taken back, since a skipped time is
 * not missed (Patrick, 167-new). The alert and the page save this.
 */
export function withSkip(item: ReminderItem, fire: number, setTime: number, now: number): ReminderItem {
    return { ...withoutMissedDays(withoutWait(item), [fire]), skippedCycleStamp: setTime, skippedAt: now };
}

/** What a tap does to the reminder: Done, Skip, or a push-back, Snooze or Delay. */
export type TapEffect = 'done' | 'skip' | 'pushBack';

/**
 * The time of the live firing at `at`: the one an alert speaking then
 * belongs to, and the one the Snooze pop-up acts on.
 */
export function alertFireOfItem(item: ReminderItem, at: number): number | null {
    return alertFireOf(translateReminderItem(item), at);
}

/** The time a row's Done marks at `now`: the time the row shows (piece 5b). */
export function rowFireOfItem(item: ReminderItem, now: number): number | null {
    return rowFireOf(translateReminderItem(item), now);
}

/**
 * The date a row writes at `now`, on a reminder with a saved date: one whose
 * Done moves it, or one that comes once. It is the day of the time the row is
 * about, the one its Done marks. With an earlier one left undone, that is the
 * earlier one's day until the next one's due date, and the next one's from
 * then on (Patrick). A holiday move is part of that day: the row writes the
 * day it moved to, for that one time, and the next one's own day after it
 * (Patrick). Nothing on any other kind.
 */
export function rowDateOf(shaped: ShapedItem, now: number): CivilDay | null {
    if (shaped.doneActionCode !== 'advanceDate' && shaped.repeatUnitCode !== undefined) return null;
    const fire = rowFireOf(shaped, now);
    return fire === null ? null : civilDayOf(fire);
}

/** A tap that is taken, with the time it is for; nothing for a listing with no time. */
export interface TapTaken {
    fire: number | null;
}

/**
 * Whether a tap for the time `due` names is taken, or nothing when it is not.
 *
 * A tap says which time it is for, and this is the one question asked of it:
 * a Skip or a push-back is one the reminder can have; that time is still one of
 * the reminder's; and Done or Skip has not already dealt with it. So a second
 * tap changes nothing, and neither does an old alert for a time already dealt
 * with or for a day the reminder has been moved off. A row with no time, such
 * as one with no date, hands nothing, and its Done is taken once.
 *
 * On the list, Done is still there after a Skip and takes its place.
 * An alert for a skipped time is over. The tap translates the reminder once
 * and hands it to this and to everything it asks after.
 */
export function tapTakenOn(
    shaped: ShapedItem,
    effect: TapEffect,
    due: number | null,
    now: number,
    tap: TapPlace,
): TapTaken | null {
    const r = reminderFactsOf(shaped);
    if (effect === 'skip' && !(r.repeats && r.hasTime)) return null;
    if (effect === 'pushBack' && !r.canBeSnoozed) return null;
    if (due === null) return effect === 'done' && !shaped.isDoneBit ? { fire: null } : null;
    const fire = dayFireOf(shaped, due);
    if (fire === null) return null;
    if (fireDone(shaped, fire, now)) return null;
    const doneOverSkip = effect === 'done' && tap === 'list';
    return !doneOverSkip && fireDealtWith(shaped, fire, now) ? null : { fire };
}

/**
 * The missed day whose line carries Done and Snooze on the reminder's own
 * page, or nothing (Patrick, #163-new). That is a missed time still live:
 * its next one's due date has not come and nothing has dealt with it. The row
 * then waits for its next time. A missed Daily's line never has buttons
 * (#151-new), and neither does a reminder that does not repeat (#160-new).
 */
export function liveMissedDay(item: ReminderItem, now: number): number | null {
    return shapedLiveMissedDay(translateReminderItem(item), now);
}

function shapedLiveMissedDay(shaped: ShapedItem, now: number): number | null {
    if (shaped.livesOnDailyBit === true) return null;
    if (shaped.repeatUnitCode === undefined) return null;
    const days = shapedMissedDaysShowing(shaped, now);
    for (let i = days.length - 1; i >= 0; i--) {
        const fire = dayFireOf(shaped, days[i]);
        if (fire === null) continue;
        if (fireIsLive(shaped, fire, now) && !fireDealtWith(shaped, fire, now)) return days[i];
    }
    return null;
}

/** What one list row shows, all worked out at one moment. The list page draws from this. */
export interface RowShown {
    /** The alert has come and is there to snooze: the row's Snooze button. */
    canSnooze: boolean;
    /** The line under the name: Skipped, or where a waiting snooze will speak. */
    snoozeLine: string | null;
    /** The Done tick shows (#156-new). */
    ticked: boolean;
    /** The time the row's Done marks, handed back by the tap (piece 5b). */
    doneTime: number | null;
    /** The time the Snooze pop-up acts on, read as it is opened. */
    snoozeTime: number | null;
    /** Done covers today: the word Done on a visitor on Daily (#156-new). */
    doneToday: boolean;
    /** The missed lines the row shows, newest first, the oldest folded (piece 5a). */
    missedLines: MissedLine[];
    /** The missed day whose line carries Done and Snooze, or nothing (piece 5b). */
    liveMissedDay: number | null;
    /** The words of the "Coming up" line, or nothing (piece 6). */
    comingUpLine: string | null;
}

/**
 * Everything a list row shows at `now`, from one translation and one moment,
 * so the whole row agrees with itself. A tap hands back the time the row was
 * showing, so a second tap before the next look changes nothing. The tree
 * answers every question; the clock times are Settings' morning, midday and
 * evening, which place an early reminder with no time.
 */
export function rowShownAt(item: ReminderItem, now: number, clockTimes: ClockTimes): RowShown {
    const shaped = translateReminderItem(item);
    const alert = alertWordOf(shaped, now, 'list');
    const spoken = decide(alert.word);
    const today = controlWordOn(shaped, new Date(now), now).day;
    const coming = comingUpWordOf(shaped, now, clockTimes);
    const comingDue = decide(coming.word).showsComingUpLine ? coming.due : null;
    return {
        canSnooze: spoken.hasSnoozeButton,
        snoozeLine: today.skipCoversThisDay
            ? 'Skipped'
            : spoken.showsSnoozedLine && item.snoozedUntil != null
                ? snoozedTillWordsOf(item.snoozedUntil, now)
                : null,
        ticked: tickShowsAt(shaped, now),
        doneTime: rowFireOf(shaped, now),
        snoozeTime: alertFireOf(shaped, now),
        doneToday: today.doneCoversThisDay,
        missedLines: missedLinesOf(shapedMissedDaysShowing(shaped, now), now),
        liveMissedDay: shapedLiveMissedDay(shaped, now),
        comingUpLine: comingDue === null
            ? null
            : comingUpWordsOf(comingDue, timeOfDayOf(item) !== null, now),
    };
}
