// The join: shaped items become the reminders the phone should hold.
//
// The translator says what an item is. The two blocks say whether it is still
// wanted and how many occurrences to arm. A table number says how many days
// ahead a waiting kind looks, measured from the due date. Lead moments turn
// each lead time into a clock time. This file is the last step: it writes those
// answers as WantedReminder records, which is the shape the reconcile already
// speaks.
//
// Nothing here goes by page. A push-back's source name stays tied to the
// current source of the saved kind, so a tapped banner still finds its page.
// That is output naming, not a second judgment.
//
// `now` is handed in rather than read from the clock. The file reads nothing,
// writes nothing, and knows nothing about the phone, so Node can check it.

import { isStillWanted } from './stillwanted.ts';
import { baseMoment, momentsFor, weeklyDoneHoldsUntil } from './leadmoments.ts';
import type { ClockTimes } from './leadmoments.ts';
import { armDepthFor } from './armdepth.ts';
import type { ShapedItem } from './inputshape.ts';
import { quietedByWait } from './shown-on-date.ts';
import { makeKey } from './types.ts';
import type { WantedReminder } from './types.ts';
import { dayStamp, sameDay } from './readers/occurrences.ts';

/**
 * How near a waiting item's next fire must be, in calendar days.
 *
 * Who waits, and how many days, is on the table, not a list of kinds here.
 */
function isNearEnough(at: number, now: number, days: number): boolean {
    const limit = new Date(now);
    limit.setDate(limit.getDate() + days);
    return at <= limit.getTime();
}

/**
 * Every reminder these shaped items call for, in the order the items were
 * given. An item that is not wanted produces nothing. A short wait stands
 * beside the base occurrence. A wait that moves a reminder from another
 * page onto another day leaves the day it was on quiet, and speaks on the
 * chosen day for this time only.
 */
export function remindersFor(
    items: ShapedItem[],
    now: number,
    clockTimes: ClockTimes,
): WantedReminder[] {
    const wanted: WantedReminder[] = [];
    for (const item of items) {
        const answer = isStillWanted(item, now);
        if (!answer.wantsRemindersBit) {
            continue;
        }

        // A push-back first, as every old reader did, so a promised snooze is
        // not lost behind a missing due time.
        if (answer.pushedBackToMoment != null) {
            wanted.push(pushBackReminder(item, answer.pushedBackToMoment));
        }

        const skippedThisCycle = answer.skippedThisCycleBit;

        // Weekly Done keeps the next real fire on the phone while the mark
        // is on. Skip must not take that path: it has its own stamp.
        if (answer.dropsThisOccurrenceBit && item.repeatUnitCode === 'week' && !skippedThisCycle) {
            const hold = typeof item.doneAtStamp === 'number'
                ? weeklyDoneHoldsUntil(item, item.doneAtStamp)
                : null;
            if (hold !== null && hold > now) {
                wanted.push(baseReminder(item, hold));
            }
            continue;
        }

        if (item.repeatUnitCode === undefined) {
            // Depth is one reminder, including among an appointment's
            // several lead times. The soonest still ahead stands. When it
            // has fired, the next run arms the next.
            if (answer.dropsThisOccurrenceBit) {
                continue;
            }
            const leads: { at: number; part: string }[] = [];
            for (const lead of item.leadTimeList) {
                const ats = momentsFor({ ...item, leadTimeList: [lead] }, now, clockTimes);
                for (const at of ats) {
                    leads.push({ at, part: lead.leadPartText ?? 'base' });
                }
            }
            leads.sort((a, b) => a.at - b.at);
            for (const one of leads.slice(0, armDepthFor())) {
                wanted.push(baseReminder(item, one.at, one.part));
            }
            continue;
        }

        // Skip asks for the cycle after the skipped one, so the clock handed
        // to momentsFor is the skipped stamp rather than now. Daily Done asks
        // for tomorrow: today's notice is gone, and tomorrow is the one armed
        // date. Depth stays one.
        let from = now;
        if (skippedThisCycle && item.skippedCycleStamp !== undefined) {
            from = item.skippedCycleStamp;
        } else if (answer.dropsThisOccurrenceBit && item.repeatUnitCode === 'day') {
            from = startOfNextLocalDay(now);
        }
        let moments = momentsFor(item, from, clockTimes);
        if (answer.dropsThisOccurrenceBit && !skippedThisCycle) {
            const today = new Date(now);
            moments = moments.filter((at) => !sameDay(new Date(at), today));
        }
        moments = withoutQuietedDay(item, moments, answer.pushedBackToMoment);
        moments.sort((a, b) => a - b);
        moments = moments.slice(0, armDepthFor());

        const base = baseMoment(item, from);
        const shifted = base !== null && base.shiftedForMissingDayBit;
        for (const at of moments) {
            const nearDays = item.waitsUntilNearDays;
            if (nearDays !== undefined) {
                const due = base !== null ? base.moment : at;
                if (!isNearEnough(due, now, nearDays)) {
                    continue;
                }
            }
            wanted.push(baseReminder(item, at, undefined, shifted));
        }
    }
    return wanted;
}

/**
 * Drop the day a cross-day wait left, and the chosen day, from the base
 * occurrences. The push-back reminder already speaks for the chosen day.
 * A short wait passes the moments through unchanged.
 */
function withoutQuietedDay(
    item: ShapedItem,
    moments: number[],
    pushedBackTo: number | null,
): number[] {
    if (pushedBackTo == null) return moments;
    const quiet = quietedByWait(item);
    if (quiet === null) return moments;
    const left = new Date(quiet);
    const movedTo = new Date(pushedBackTo);
    return moments.filter((at) => {
        const when = new Date(at);
        return !sameDay(when, left) && !sameDay(when, movedTo);
    });
}

/** The first instant of the local calendar day after `now`. */
function startOfNextLocalDay(now: number): number {
    const day = new Date(now);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 0, 0, 0, 0).getTime();
}

function pushBackReminder(item: ShapedItem, at: number): WantedReminder {
    const source = item.pushBackSourceCode;
    if (source === undefined) {
        throw new Error('A pushed-back item must name its reminder source');
    }
    return {
        key: makeKey(source, item.itemIdText, 'base'),
        source,
        itemId: item.itemIdText,
        label: item.itemNameText,
        title: item.bannerTitleText ?? '',
        body: item.bannerBodyText ?? '',
        categoryIdentifier: item.bannerButtonsCode,
        trigger: { kind: 'date', at },
    };
}

function baseReminder(
    item: ShapedItem,
    at: number,
    partText?: string,
    shiftedForMissingDayBit?: boolean,
): WantedReminder {
    const source = item.sourceScreenCode;
    // A repeating item is named for the day it falls on. A one-off with one
    // moment uses `base`. An appointment with several lead times uses each
    // reminder's own id.
    const part = partText
        ?? (item.repeatUnitCode === undefined ? 'base' : dayStamp(at));
    return {
        key: makeKey(source, item.itemIdText, part),
        source,
        itemId: item.itemIdText,
        label: item.itemNameText,
        title: item.bannerTitleText ?? '',
        body: item.bannerBodyText ?? '',
        categoryIdentifier: shiftedForMissingDayBit && item.shiftedBannerButtonsCode
            ? item.shiftedBannerButtonsCode
            : item.bannerButtonsCode,
        trigger: { kind: 'date', at },
        ...(shiftedForMissingDayBit ? { shiftedForMissingDayBit: true } : {}),
    };
}
