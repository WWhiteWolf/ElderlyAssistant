// Save writes the item from the translator's table.
//
// The visible form still decides which rows to show. This function only
// decides which saved fields belong. It does not import React.
//
// Whether the form holds a change Save has not kept is asked here too, of
// what Save would write, so leaving the form and Save cannot disagree.

import {
    dateWriteCodeOf,
    hasQuarterlyStepOf,
    keepsLeadChipsOf,
    keepsBirthYearOf,
    optionsOfferedFor,
    timeWriteCodeOf,
    translateReminderItem,
    weekdayComesOnOf,
    weekdayPickedOf,
} from '../scheduler/translators/translate.ts';
import { appNow } from '../constants/app-clock.ts';
import { NO_TIME_HOUR, NO_TIME_MINUTE, daysInMonth, type TimeOfDay } from '../constants/dates.ts';
import { quarterlyStepDaysOf } from '../scheduler/inputshape.ts';
import type { QuarterlyStepCode } from '../scheduler/inputshape.ts';
import { nextBirthdayYear } from './birth-year.ts';
import {
    keepOfferedOptions,
    listedScheduleChanged,
    writeOptionValues,
    type OptionValues,
} from './options/all-options.ts';
import type { LeadReminder, ReminderItem, ReminderKind } from './reminder-types.ts';

/** The day of the month the series is for, not the last day of a short month on the picker. */
function seriesDayOf(pending: Date, existingDay: number | undefined): number {
    const last = daysInMonth(pending.getFullYear(), pending.getMonth());
    const pendingDay = pending.getDate();
    if (typeof existingDay === 'number' && existingDay > last && pendingDay === last) {
        return existingDay;
    }
    return pendingDay;
}

function writePendingDate(
    next: ReminderItem,
    pending: Date,
    existingDay: number | undefined,
    datePicked: boolean,
): void {
    next.year = pending.getFullYear();
    next.month = pending.getMonth();
    // A date set on this visit means the day it shows: April 30 picked for a
    // reminder on the 31st is the 30th (Patrick, finding 118). Left alone,
    // the series' own day stands when the picker could only show a short
    // month's last day.
    next.day = datePicked ? pending.getDate() : seriesDayOf(pending, existingDay);
}

/**
 * The weekday the Edit page shows for a reminder saved by its weekday: the day
 * it now comes on, so a flexible Weekly's is the weekday of the Done it counts
 * from (Patrick). A Weekly the engine is handed no weekday for, one with no
 * time, shows the weekday picked. The page fills its day from this, and Save
 * compares the day picked with it.
 */
export function weekdayShownOf(item: ReminderItem): number | undefined {
    return weekdayComesOnOf(translateReminderItem(item)) ?? weekdayPickedOf(item);
}

/** The saved fields that are the schedule, beside the day, which `sameDay` compares. */
const SCHEDULE_FIELDS = [
    'kind', 'year', 'month', 'hour', 'minute', 'intervalDays',
] as const;

/**
 * True when a Save left the day as it was. A reminder saved by its weekday
 * keeps its schedule while the day picked is the one the Edit page showed,
 * and starts it again only when a different day is picked (Patrick). Any
 * other day is compared as saved.
 */
function sameDay(before: ReminderItem, after: ReminderItem): boolean {
    if (dateWriteCodeOf(after.kind) === 'weekday') return weekdayShownOf(before) === after.day;
    return before.day === after.day;
}

/**
 * True when a Save left the schedule as it was: the day, as the Edit page
 * showed it, and the time, and every option that says it is part of the
 * schedule, as Flexible and the Monthly pair do. The options are compared as
 * the engine reads them, each by what its kind offers it, so a reminder saved
 * unchanged is no new schedule.
 */
function sameSchedule(before: ReminderItem | null, after: ReminderItem): before is ReminderItem {
    return before !== null
        && SCHEDULE_FIELDS.every((field) => before[field] === after[field])
        && sameDay(before, after)
        && !listedScheduleChanged(
            { item: before, offered: optionsOfferedFor(before) },
            { item: after, offered: optionsOfferedFor(after) },
        );
}

/**
 * The reminder as a Save that goes on with its schedule writes it. A weekday
 * picked is the day the Edit page showed, which on a flexible Weekly is the
 * weekday of the Done it counts from. The schedule still runs from the day it
 * was set on, so that day stays saved and the Done goes on moving it, as a
 * Monthly's date left alone keeps the series' own day. The day shown is saved
 * when the schedule starts again (Patrick).
 */
function withDayOfItsSchedule(next: ReminderItem, before: ReminderItem): ReminderItem {
    if (dateWriteCodeOf(next.kind) !== 'weekday') return next;
    return { ...next, day: before.day };
}

/**
 * The early reminders as Save writes them: one already on the reminder stays as
 * it was saved, and a new one carries when it was put on.
 */
function savedLeads(picked: LeadReminder[], before: LeadReminder[], now: number): LeadReminder[] {
    return picked.map((one) => before.find((had) => had.id === one.id) ?? { ...one, setAt: now });
}

export type AssembleFormParts = {
    existing: ReminderItem | null;
    id: string;
    name: string;
    editKind: ReminderKind;
    pendingDay: number;
    /** The form's time of day, apart from any day, as the picker holds it. */
    pendingTime: TimeOfDay | null;
    /** The form's picked day. Its clock time means nothing; the time above is the time. */
    pendingDate: Date;
    /**
     * True when the date was set on this visit, by the spinners or by typing:
     * the saved day is then the day the form shows. Left out or false, the
     * date was left as the page opened it, and a series day the picker could
     * not show, the 31st in a 30-day month, is kept.
     */
    datePicked?: boolean;
    timeSet: boolean;
    reminders: LeadReminder[];
    quarterlyStep: QuarterlyStepCode;
    /** The one value store: each option's value, under its name. */
    optionValues: OptionValues;
    note: string;
    nowMs?: number;
};

export function assembleFormItem(parts: AssembleFormParts): ReminderItem {
    const kind = parts.editKind;
    const now = parts.nowMs ?? appNow();
    const base: ReminderItem = parts.existing ?? {
        id: parts.id,
        kind,
        label: parts.name,
    };
    let next: ReminderItem = { ...base, id: parts.id, kind, label: parts.name };
    // Opened and saved: a filled-in time or date is the person's now (#161-new).
    delete next.timeSetToNoon;
    delete next.dateSetToToday;

    const dateCode = dateWriteCodeOf(kind);
    if (dateCode === 'none') {
        delete next.year;
        delete next.month;
        delete next.day;
    } else if (dateCode === 'weekday') {
        next.day = parts.pendingDay;
        delete next.year;
        delete next.month;
    } else if (dateCode === 'pickedDate') {
        writePendingDate(next, parts.pendingDate, parts.existing?.day, parts.datePicked === true);
    }

    const timeCode = timeWriteCodeOf(kind);
    if (timeCode === 'ifPendingTime') {
        if (parts.pendingTime) {
            next.hour = parts.pendingTime.hour;
            next.minute = parts.pendingTime.minute;
        } else {
            delete next.hour;
            delete next.minute;
        }
    } else if (timeCode === 'alwaysPendingTime' || timeCode === 'alwaysPendingDate') {
        // With no time picked, it is at the time of a reminder with no time.
        const t = parts.pendingTime;
        next.hour = t === null ? NO_TIME_HOUR : t.hour;
        next.minute = t === null ? NO_TIME_MINUTE : t.minute;
    } else if (parts.timeSet && parts.pendingTime !== null) {
        next.hour = parts.pendingTime.hour;
        next.minute = parts.pendingTime.minute;
    } else {
        delete next.hour;
        delete next.minute;
    }

    if (keepsLeadChipsOf(kind)) {
        const picked = timeCode === 'ifTimeSet' && !parts.timeSet
            ? parts.reminders.filter((one) => one.kind === 'clock')
            : parts.reminders;
        next.reminders = savedLeads(picked, parts.existing?.reminders ?? [], now);
    } else {
        delete next.reminders;
    }

    if (hasQuarterlyStepOf(kind)) {
        // With no step, the kinds' table's own step stands.
        const days = quarterlyStepDaysOf(parts.quarterlyStep);
        if (days !== undefined) {
            next.intervalDays = days;
        } else {
            delete next.intervalDays;
        }
    } else {
        delete next.intervalDays;
    }

    if (keepsBirthYearOf(kind)) {
        next.birthYear = parts.pendingDate.getFullYear();
        if (typeof next.month === 'number' && typeof next.day === 'number') {
            next.year = nextBirthdayYear(next, now, translateReminderItem);
        }
    } else {
        delete next.birthYear;
    }

    // Every option is written. A new day, time, or timing then starts the
    // schedule again; the comparison keeps both reminders as the engine reads
    // them itself. A Save that goes on with the schedule keeps the day it was
    // set on instead, as `withDayOfItsSchedule` says. It comes before the
    // options are kept, so each option drops what belonged to the old
    // schedule, as Flexible drops an older Done and counts from the day
    // picked. Then each option this reminder is not
    // offered is taken off: by its kind, or by its own condition, such as If
    // it is missed asking only a reminder with a time. Two options complete
    // that shut each other out are both taken off there too.
    next = writeOptionValues(next, parts.optionValues);
    if (sameSchedule(parts.existing, next)) next = withDayOfItsSchedule(next, parts.existing);
    else next.timeSetAt = now;
    next = keepOfferedOptions(next, optionsOfferedFor(next));

    const trimmedNote = parts.note.trim();
    if (trimmedNote) next.notes = trimmedNote;
    else delete next.notes;
    return next;
}

/**
 * True when two saved values say the same: a thing by its fields, in
 * whatever order they stand; a list in its own order; and a field holding
 * nothing the same as a field left off, which is how saving writes it.
 */
function sameSaved(one: unknown, other: unknown): boolean {
    if (Array.isArray(one) || Array.isArray(other)) {
        return Array.isArray(one) && Array.isArray(other)
            && one.length === other.length
            && one.every((each, at) => sameSaved(each, other[at]));
    }
    if (typeof one === 'object' && one !== null && typeof other === 'object' && other !== null) {
        const fields = one as Record<string, unknown>;
        const otherFields = other as Record<string, unknown>;
        return [...new Set([...Object.keys(fields), ...Object.keys(otherFields)])]
            .every((field) => sameSaved(fields[field], otherFields[field]));
    }
    return one === other;
}

/**
 * True when the form holds a change that Save has not kept: Save would now
 * write a different reminder from the one it would have written from the
 * form as the page opened it. Both are written as at one moment, so the
 * moment itself is no difference. A choice made and put back is no change,
 * since Save would write the same reminder again. Leaving the page asks
 * this, in `components/LeavingUnsaved.tsx`.
 */
export function formChangedSinceOpened(
    opened: AssembleFormParts,
    now: AssembleFormParts,
    nowMs: number = appNow(),
): boolean {
    return !sameSaved(assembleFormItem({ ...opened, nowMs }), assembleFormItem({ ...now, nowMs }));
}
