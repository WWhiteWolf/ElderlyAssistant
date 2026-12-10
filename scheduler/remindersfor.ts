// The join: saved reminders become the reminders the phone should hold.
//
// Each reminder asks the decision tree (scheduler/tree.ts) whether its alert
// is set. This file is the alert loop: it lists the coming due days in
// calendar order and asks the tree about each. Skipped, done, or left by a
// snooze is no alert, and the loop goes on. The first yes is the one alert
// set; depth stays one. The question is about the due day. An early
// reminder that sounds the day before is worked out afterwards, from the
// lead times. A snooze alert is asked about on its own day, so a short
// snooze and the next usual alert both stand.
//
// The tree's answers took the place of isStillWanted (#153-new). Done,
// Skip, a snooze, a missing time and a kind that waits are all facts the
// tree reads.
//
// Nothing here goes by page. A push-back's source name stays tied to the
// current source of the saved kind, so a tapped banner still finds its page.
// That is output naming, not a second judgment.
//
// `now` is handed in rather than read from the clock. The file reads nothing,
// writes nothing, and knows nothing about the phone, so Node can check it.

import { baseAfter, baseMoment, leadMomentsOf } from './leadmoments.ts';
import type { ClockTimes } from './leadmoments.ts';
import { armDepthFor } from './armdepth.ts';
import type { ShapedItem } from './inputshape.ts';
import { answerOn } from './tree.ts';
import { translateReminderItem } from './translators/translate.ts';
import { makeKey } from './types.ts';
import type { WantedReminder } from './types.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';
import { noonOn } from '../constants/dates.ts';

/** How many due days the loop asks about at most, to guard against a fault. */
const MOST_STEPS = 10;

/**
 * Every reminder these saved items call for, in the order the items were
 * given. The snooze alert first, then the usual alert.
 */
export function remindersFor(
    saved: ReminderItem[],
    now: number,
    clockTimes: ClockTimes,
): WantedReminder[] {
    const wanted: WantedReminder[] = [];
    for (const item of saved) {
        // Translated once, and every day the loop asks about reads it.
        const shaped = translateReminderItem(item);

        // The snooze alert, asked on its own day. A promised snooze stands
        // even when the time was cleared.
        const waitedTo = shaped.pushedBackToStamp;
        if (waitedTo !== undefined && waitedTo > now && answerOn(shaped, waitedTo, now).setsSnoozeAlert) {
            wanted.push(pushBackReminder(shaped, waitedTo));
        }

        if (shaped.repeatUnitCode === undefined) {
            wanted.push(...oneOffAlert(shaped, now, clockTimes));
        } else {
            wanted.push(...repeatingAlert(shaped, now, clockTimes));
        }
    }
    return wanted;
}

/**
 * A one-off has one due day. Depth is one reminder, including among an
 * appointment's several lead times: the soonest still ahead stands. When it
 * has fired, the next run arms the next.
 */
function oneOffAlert(shaped: ShapedItem, now: number, clockTimes: ClockTimes): WantedReminder[] {
    const base = baseMoment(shaped, now);
    if (base === null) return [];
    // The saved date is the due day, as the tree reads it.
    const saved = shaped.savedDate;
    const day = saved !== undefined
        ? noonOn(saved.yearNumber, saved.monthNumber, saved.dayNumber)
        : base.moment;
    if (!answerOn(shaped, day, now).setsUsualAlert) return [];
    const leads: { at: number; part: string }[] = [];
    shaped.leadTimeList.forEach((lead, index) => {
        const at = leadMomentsOf(shaped, base.moment, clockTimes)[index];
        if (at > now) leads.push({ at, part: lead.leadPartText ?? 'base' });
    });
    leads.sort((a, b) => a.at - b.at);
    return leads.slice(0, armDepthFor()).map((one) => baseReminder(shaped, one.at, one.part));
}

/**
 * The alert loop. The coming due days in calendar order; the first the tree
 * sets the usual alert on is armed, from its lead times still ahead. A due
 * fire whose leads have all passed arms nothing that run.
 */
function repeatingAlert(shaped: ShapedItem, now: number, clockTimes: ClockTimes): WantedReminder[] {
    let due = baseAfter(shaped, now);
    for (let step = 0; step < MOST_STEPS && due !== null; step++) {
        if (answerOn(shaped, due.moment, now).setsUsualAlert) {
            const shifted = due.shiftedForMissingDayBit;
            // Each fire keeps whether it is a reminder-before, so a Birthday's
            // early alert carries OK alone (piece 6).
            return leadMomentsOf(shaped, due.moment, clockTimes)
                .map((at, index) => ({ at, before: isBeforeLead(shaped.leadTimeList[index]?.leadPartText) }))
                .filter((one) => one.at > now)
                .sort((a, b) => a.at - b.at)
                .slice(0, armDepthFor())
                .map((one) => baseReminder(shaped, one.at, undefined, shifted, one.before));
        }
        due = baseAfter(shaped, due.moment);
    }
    return [];
}

/** True when a lead is a reminder-before; the moment itself has no part, or `base`. */
function isBeforeLead(partText: string | undefined): boolean {
    return partText !== undefined && partText !== 'base';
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
    beforeBit?: boolean,
): WantedReminder {
    const source = item.sourceScreenCode;
    // A repeating item is named for the day it falls on. A one-off with one
    // moment uses `base`. An appointment with several lead times uses each
    // reminder's own id.
    const part = partText
        ?? (item.repeatUnitCode === undefined ? 'base' : dayStamp(at));
    // A reminder-before alert carries its own set where the kind names one;
    // `base` is the moment itself (#161-new). A repeating kind names its
    // fires by day, so it says itself whether this one is before (piece 6).
    const isBefore = beforeBit ?? isBeforeLead(partText);
    const usualSet = isBefore && item.beforeBannerButtonsCode !== undefined
        ? item.beforeBannerButtonsCode
        : item.bannerButtonsCode;
    return {
        key: makeKey(source, item.itemIdText, part),
        source,
        itemId: item.itemIdText,
        label: item.itemNameText,
        title: item.bannerTitleText ?? '',
        body: item.bannerBodyText ?? '',
        categoryIdentifier: shiftedForMissingDayBit && item.shiftedBannerButtonsCode
            ? item.shiftedBannerButtonsCode
            : usualSet,
        trigger: { kind: 'date', at },
        ...(shiftedForMissingDayBit ? { shiftedForMissingDayBit: true } : {}),
    };
}

/**
 * The day a moment falls on, written as 20260826: the name of a repeating
 * item's alert for that day.
 *
 * Named by its own day, an alert keeps its name until it fires, and the
 * reconcile leaves it alone. A name such as "the first of the next three"
 * would point at a different day tomorrow, and every run would take the
 * alerts down and put them back.
 *
 * It is built from the date's own parts, because a written-out date comes in
 * the phone's own region form.
 */
function dayStamp(at: number): string {
    const when = new Date(at);
    const month = String(when.getMonth() + 1).padStart(2, '0');
    const day = String(when.getDate()).padStart(2, '0');
    return `${when.getFullYear()}${month}${day}`;
}
