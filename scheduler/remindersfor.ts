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
// Nothing here goes by page. An alert carries the source word the
// translator set, the kind's or its pushed-back one; that is output naming,
// not a second judgment.
//
// `now` is handed in rather than read from the clock. The file reads nothing,
// writes nothing, and knows nothing about the phone, so Node can check it.

import { baseAfter, baseMoment, leadMomentsOf } from './leadmoments.ts';
import type { BaseMoment, ClockTimes } from './leadmoments.ts';
import { armDepthFor } from './armdepth.ts';
import { EARLY_REMINDER_BUTTONS_CODE } from './banneractions.ts';
import type { BannerButtonsCode } from './banneractions.ts';
import type { LeadTime, ReminderSourceCode, ShapedItem } from './inputshape.ts';
import { alertFireOf, answerOn } from './tree.ts';
import { translateReminderItem } from './translators/translate.ts';
import { makeKey } from './types.ts';
import type { WantedReminder } from './types.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';
import { dayKeyOf, noonOn } from '../constants/dates.ts';

/**
 * The key's third part for an alert at one moment of its own: a one-off's
 * moment itself, and a snooze or delay. The alerts on the phone carry it.
 */
const ONE_MOMENT_PART = 'base';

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

        // The snooze alert, asked on its own day. The tree says whether the
        // snooze still stands.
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
 * A one-off has one due day, asked about at its saved date. When it has
 * fired, the next run arms the next of its lead times.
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
    return alertsForDue(shaped, base, now, clockTimes);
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
            return alertsForDue(shaped, due, now, clockTimes);
        }
        due = baseAfter(shaped, due.moment);
    }
    return [];
}

/**
 * The alerts for one due fire, one-off or repeating alike: its lead times
 * still ahead, the soonest first, as many as the arm depth. Depth is one, so
 * among an appointment's several lead times the soonest still ahead stands.
 */
function alertsForDue(
    shaped: ShapedItem,
    due: BaseMoment,
    now: number,
    clockTimes: ClockTimes,
): WantedReminder[] {
    return leadMomentsOf(shaped, due.moment, clockTimes)
        .filter((one) => one.at > now)
        .sort((a, b) => a.at - b.at)
        .slice(0, armDepthFor())
        .map((one) => usualAlert(shaped, one.lead, one.at, due));
}

/** One alert of the due fire, saying whether it is an early reminder. */
function usualAlert(shaped: ShapedItem, lead: LeadTime, at: number, due: BaseMoment): WantedReminder {
    const shiftedBit = due.shiftedForMissingDayBit;
    const earlyBit = lead.leadIsEarlyBit;
    const buttons = alertButtonsOf(shaped, earlyBit, shiftedBit);
    // An early one is for the time it is ahead of, never one before it left undone.
    const dueAt = earlyBit ? due.moment : alertFireOf(shaped, at);
    return {
        ...alertOf(shaped, shaped.sourceScreenCode, keyPartOf(shaped, lead, at), at, dueAt, buttons),
        ...(shiftedBit ? { shiftedForMissingDayBit: true } : {}),
        ...(earlyBit ? { earlyReminderBit: true } : {}),
    };
}

/**
 * The button set one alert of a due fire carries. An early reminder carries
 * OK alone, on every kind, first, so nothing about its due fire changes it.
 * The alert at the moment itself carries the kind's missing-day set when its
 * day was moved and the kind names one, and the kind's own set otherwise.
 */
export function alertButtonsOf(
    shaped: Pick<ShapedItem, 'bannerButtonsCode' | 'shiftedBannerButtonsCode'>,
    earlyBit: boolean,
    shiftedBit: boolean,
): BannerButtonsCode | undefined {
    if (earlyBit) return EARLY_REMINDER_BUTTONS_CODE;
    if (shiftedBit && shaped.shiftedBannerButtonsCode !== undefined) return shaped.shiftedBannerButtonsCode;
    return shaped.bannerButtonsCode;
}

/** The alert at the moment a snooze or delay was set to. */
function pushBackReminder(item: ShapedItem, at: number): WantedReminder {
    const source = item.pushBackSourceCode;
    if (source === undefined) {
        throw new Error('A pushed-back item must name its reminder source');
    }
    return alertOf(item, source, ONE_MOMENT_PART, at, alertFireOf(item, at), item.bannerButtonsCode);
}

/** What every alert of an item carries: its name, its words, its buttons, its moment and the time it is for. */
function alertOf(
    item: ShapedItem,
    source: ReminderSourceCode,
    part: string,
    at: number,
    dueAt: number | null,
    buttons: BannerButtonsCode | undefined,
): WantedReminder {
    return {
        key: makeKey(source, item.itemIdText, part),
        source,
        itemId: item.itemIdText,
        label: item.itemNameText,
        title: item.bannerTitleText ?? '',
        body: item.bannerBodyText ?? '',
        categoryIdentifier: buttons,
        trigger: { kind: 'date', at },
        dueAt,
    };
}

/**
 * The third part of an alert's key. A one-off is named by its chip, or
 * `base` for the moment itself, so two leads on one appointment never share
 * a name. A repeating item is named for the day it falls on.
 */
function keyPartOf(shaped: ShapedItem, lead: LeadTime, at: number): string {
    if (shaped.repeatUnitCode !== undefined) return dayStamp(at);
    return lead.leadPartText ?? ONE_MOMENT_PART;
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
 * It is the app's fixed day form without its dashes. The alerts already on
 * the phone carry names in this form, so changing it would take every one
 * down and put it back once.
 */
function dayStamp(at: number): string {
    return dayKeyOf(new Date(at)).replaceAll('-', '');
}
