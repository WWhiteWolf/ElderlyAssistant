// What a tap on Done, Skip or a push-back does to a reminder.
//
// A row, a missed line, the Snooze pop-up and an alert all come here. Each
// tap says which time it is for, its `due`: the time the row was showing, the
// missed line's day, or the time the alert was sent for. `tapTakenOn` says
// whether that time is still there to act on, so a second tap, or an old
// alert, changes nothing. Nothing here touches storage or the phone.

import { sameCalendarDay } from '../constants/dates.ts';
import {
    fireIsLive,
    tapTakenOn,
    withDoneOnDaily,
    withSkip,
    withWait,
    withoutMissedDays,
    withoutWait,
    type PushBack,
    type TapPlace,
} from '../scheduler/shown-on-date.ts';
import { doneActionCodeOf } from '../scheduler/translators/translate.ts';
import { advanceDatedItem } from './advance-dated-item.ts';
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
 * whose next one has already come due, or older than a Done already saved,
 * only does that, and leaves the newer time as it was.
 */
export function doneTapped(item: ReminderItem, due: number | null, now: number, tap: TapPlace): Tapped | null {
    const taken = tapTakenOn(item, 'done', due, now, tap);
    if (taken === null) return null;
    const { fire } = taken;
    const missTakenBack = fire === null ? item : withoutMissedDays(item, [fire]);
    if (!doneTakesThisTime(item, fire, now)) return { item: missTakenBack, fire };
    return { item: withDoneOnDaily(missTakenBack, markedDone(missTakenBack, fire, now), now), fire };
}

/** The reminder after Skip on the time `due` names, or nothing when the tap is not taken. */
export function skipTapped(item: ReminderItem, due: number | null, now: number, tap: TapPlace): Tapped | null {
    const taken = tapTakenOn(item, 'skip', due, now, tap);
    if (taken === null || taken.fire === null) return null;
    return { item: withSkip(item, taken.fire), fire: taken.fire };
}

/**
 * The reminder after a Snooze or Delay on the time `due` names, or nothing
 * when the tap is not taken: that time is dealt with, or there is no alert to
 * push back any more.
 */
export function pushBackTapped(
    item: ReminderItem,
    due: number | null,
    push: PushBack,
    now: number,
    tap: TapPlace,
): ReminderItem | null {
    if (tapTakenOn(item, 'pushBack', due, now, tap) === null) return null;
    const waited = withWait(item, push.stampAt(now, item), push.wordCode, now, tap);
    return waited === item ? null : waited;
}

/**
 * True when Done saves its tick on this time. Not when the time's next one
 * has come due, nor when a Done already saved marks a later time: then the
 * newer one stays as it is, and only the miss is taken back.
 */
function doneTakesThisTime(one: ReminderItem, fire: number | null, now: number): boolean {
    if (fire === null) return true;
    if (doneActionCodeOf(one.kind) !== 'thisCycle') return true;
    if (!fireIsLive(one, fire, now)) return false;
    const saved = one.completed ? one.doneFor ?? one.doneAt : undefined;
    return saved === undefined || saved <= fire || sameCalendarDay(saved, fire);
}

/** The item with Done applied, by its kind's Done word. */
function markedDone(one: ReminderItem, fire: number | null, now: number): ReminderItem {
    const doneActionCode = doneActionCodeOf(one.kind);
    if (doneActionCode === 'advanceDate') {
        const prior =
            typeof one.year === 'number'
            && typeof one.month === 'number'
            && typeof one.day === 'number'
                ? { priorYear: one.year, priorMonth: one.month, priorDay: one.day }
                : {};
        return { ...advanceDatedItem({ ...one, ...prior }, now), completed: true, doneAt: now, doneOrSnoozedAt: now };
    }
    // Every kind saves the Done time. Nothing wipes the ticks: the tree
    // reads this time to say how long the tick shows. On a
    // Weekly it also says which fire the Done covers, and a visitor done
    // today stays on Daily. The tap time is also kept apart from
    // the tick: a missed line held until the next one comes goes once the
    // new one is marked Done. The time it marked is kept, so the
    // tree reads which one Done was for rather than guessing.
    const marked = fire === null ? {} : { doneFor: fire };
    return { ...withoutWait(one), completed: true, doneAt: now, ...marked, doneOrSnoozedAt: now };
}
