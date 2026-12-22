// What a tap on Done, Un-check, Skip or a push-back does to a reminder.
//
// A row, a missed line, the Snooze pop-up and an alert all come here. Each
// tap says which time it is for, its `due`: the time the row was showing, the
// missed line's day, or the time the alert was sent for. `tapTakenOn` says
// whether that time is still there to act on, so a second tap, or an old
// alert, changes nothing. Each tap translates its reminder once and hands that to
// every question it asks. Nothing here touches storage or the phone.

import { sameCalendarDay, savedDayOf } from '../constants/dates.ts';
import { daysGoneBySince, missablesDueOnDays } from '../scheduler/miss-candidates.ts';
import {
    shapedOnDailyToday,
    tapTakenOn,
    waitOf,
    withMissedDays,
    withSkip,
    withWait,
    withoutMissedDays,
    withoutSpentMissedDays,
    withoutWait,
    type PushBack,
    type TapPlace,
} from '../scheduler/shown-on-date.ts';
import type { ShapedItem } from '../scheduler/inputshape.ts';
import { setTimeOf } from '../scheduler/leadmoments.ts';
import { fireIsLive } from '../scheduler/tree.ts';
import { doneActionCodeOf, translateReminderItem } from '../scheduler/translators/translate.ts';
import { advanceDatedItem } from './advance-dated-item.ts';
import { withoutTick, type DoneTick } from './done-tick.ts';
import type { ReminderItem } from './reminder-types.ts';

/** The reminder after a tap that was taken, and the time the tap was for. */
export interface Tapped {
    item: ReminderItem;
    /** Nothing for a listing with no time. */
    fire: number | null;
}

/**
 * The reminder after Done on the time `due` names, or nothing when the tap is
 * not taken.
 *
 * Done marks the one it was tapped on. A late Done is
 * taken, not missed: the missed day comes off the record. A Done on a time
 * whose next one's due date has come, or older than a Done already saved,
 * puts up no tick and leaves the newer time, and its snooze, as they were. On
 * a dated kind it still moves the date past the old time, so that one is done.
 */
export function doneTapped(item: ReminderItem, due: number | null, now: number, tap: TapPlace): Tapped | null {
    const shaped = translateReminderItem(item);
    const taken = tapTakenOn(shaped, 'done', due, now, tap);
    if (taken === null) return null;
    const { fire } = taken;
    const missTakenBack = fire === null ? item : withoutMissedDays(item, [fire]);
    return {
        item: doneTakesThisTime(item, shaped, fire, now)
            ? markedDone(missTakenBack, shaped, fire, now)
            : withDateMovedPast(missTakenBack, shaped, fire),
        fire,
    };
}

/**
 * The reminder with its Done taken back at `now`: this one was not done. The
 * tick comes off with everything Done saved with it, a dated kind gets back
 * the date Done moved it from, and a snooze that was waiting is waiting again,
 * with its own tap time.
 *
 * The time Done was tapped comes off too, where it is still the last tap, so
 * a Done taken back no longer counts as one. A missed line that Done let go
 * does not come back, by ruling: the person has already seen that miss, so
 * its day comes off the record first, while the Done still says it is let go.
 */
export function unchecked(item: ReminderItem, now: number): ReminderItem {
    const { doneOrSnoozedAt: lastTap, ...plain } = withoutTick<ReminderItem>(withoutSpentMissedDays(item, now));
    const doneWasLastTap = lastTap !== undefined && lastTap === item.doneAt;
    const { priorYear: year, priorMonth: month, priorDay: day } = item;
    const movedBit = doneActionCodeOf(item.kind) === 'advanceDate'
        && year !== undefined && month !== undefined && day !== undefined;
    return {
        ...plain,
        ...(lastTap === undefined || doneWasLastTap ? {} : { doneOrSnoozedAt: lastTap }),
        ...(movedBit ? { year, month, day } : {}),
        ...item.priorSnooze,
    };
}

/** The reminder after an Un-check tap, and the days the tap listed as missed. */
export interface Unchecked {
    item: ReminderItem;
    /** A moment on each day listed, oldest first. None when its day has not gone by. */
    missedDays: number[];
}

/**
 * The reminder after Un-check tapped at `now`. Un-checked after its day, it
 * is listed as missed and treated as any miss, by ruling.
 *
 * The morning roll passed that day as done and does not look at it again, so
 * the roll's own question is asked here, of the reminder as un-checked: each
 * day from the day of the time Done marked through yesterday, seen from the
 * morning after. A day the tree calls missed goes on the record, as the roll
 * writes it, and comes off again when its warning does not show, as there.
 * The days listed are handed back either way, for the notice and the logs.
 * Today and the days ahead are the roll's to judge. A Done on a listing with
 * no time marked none, and nothing is listed.
 */
export function uncheckTapped(item: ReminderItem, now: number): Unchecked {
    const after = unchecked(item, now);
    if (item.doneFor === undefined) return { item: after, missedDays: [] };
    const goneBy = daysGoneBySince(item.doneFor, new Date(now));
    const missedDays = missablesDueOnDays([after], goneBy).flatMap((one) => one.missedDays);
    return { item: withoutSpentMissedDays(withMissedDays(after, missedDays), now), missedDays };
}

/**
 * The reminder after Skip on the time `due` names, or nothing when the tap is
 * not taken. As with Done, a Skip on a time whose next one's due date has come
 * takes back the miss and leaves the newer time as it was: its own Skip, and
 * its snooze. Every time of the schedule has a set time behind it; a time
 * with none is not one to skip.
 */
export function skipTapped(item: ReminderItem, due: number | null, now: number, tap: TapPlace): Tapped | null {
    const shaped = translateReminderItem(item);
    const taken = tapTakenOn(shaped, 'skip', due, now, tap);
    if (taken === null || taken.fire === null) return null;
    const { fire } = taken;
    if (!fireIsLive(shaped, fire, now)) return { item: withoutMissedDays(item, [fire]), fire };
    const setTime = setTimeOf(shaped, fire);
    if (setTime === null) return null;
    return { item: withSkip(item, fire, setTime, now), fire };
}

/**
 * The reminder after a Snooze or Delay on the time `due` names, or nothing
 * when the tap is not taken: that time is dealt with, its next one's due date
 * has come, or there is no alert to push back any more.
 */
export function pushBackTapped(
    item: ReminderItem,
    due: number | null,
    push: PushBack,
    now: number,
    tap: TapPlace,
): ReminderItem | null {
    const shaped = translateReminderItem(item);
    const taken = tapTakenOn(shaped, 'pushBack', due, now, tap);
    if (taken === null || taken.fire === null || !fireIsLive(shaped, taken.fire, now)) return null;
    const waited = withWait(item, shaped, push.stampAt(now, item), push.wordCode, now, tap);
    return waited === item ? null : waited;
}

/**
 * True when Done saves its tick on this time. Not when the time's next one
 * has reached its due date, nor when a Done already saved marks a later time: then the
 * newer one stays as it is. A dated kind's later Done has moved its date past
 * every earlier time, so there is no older one left to ask about.
 */
function doneTakesThisTime(one: ReminderItem, shaped: ShapedItem, fire: number | null, now: number): boolean {
    if (fire === null || shaped.doneActionCode === 'endItem') return true;
    if (!fireIsLive(shaped, fire, now)) return false;
    if (shaped.doneActionCode === 'advanceDate') return true;
    const saved = one.completed ? one.doneFor : undefined;
    return saved === undefined || saved <= fire || sameCalendarDay(saved, fire);
}

/** The item with its saved date moved past this time, on a kind whose Done moves it. */
function withDateMovedPast(one: ReminderItem, shaped: ShapedItem, fire: number | null): ReminderItem {
    return fire === null || shaped.doneActionCode !== 'advanceDate' ? one : advanceDatedItem(one, shaped, fire);
}

/**
 * The item with Done applied. Every kind saves when Done was tapped and the
 * time it marked, so the tree reads which one Done was for rather than
 * guessing. Nothing wipes the ticks: the tree counts the tick's length from
 * the time marked. The tap time is also kept apart from the tick: a missed
 * line held until the next one comes goes once the new one is marked Done. A
 * dated kind's date moves on, with the old one kept for Un-check, and so is a
 * snooze that was waiting. Done also
 * saves whether the reminder was on Daily when it was tapped, because it takes
 * a snooze off and moves a date on, and either one hides which day it was
 * showing on (Patrick, #148-new).
 */
function markedDone(one: ReminderItem, shaped: ShapedItem, fire: number | null, now: number): ReminderItem {
    const rest: ReminderItem = withoutTick<ReminderItem>(withoutWait(one));
    const moved = withDateMovedPast(rest, shaped, fire);
    const was = savedDayOf(one);
    const prior = moved !== rest && was !== null
        ? { priorYear: was.year, priorMonth: was.month, priorDay: was.day }
        : {};
    const waited = waitOf(one);
    const tick: DoneTick = {
        completed: true,
        doneAt: now,
        ...(fire === null ? {} : { doneFor: fire }),
        ...(shapedOnDailyToday(shaped, now) ? { doneOnDaily: true } : {}),
        ...prior,
        ...(waited === undefined ? {} : { priorSnooze: waited }),
    };
    return { ...moved, ...tick, doneOrSnoozedAt: now };
}
