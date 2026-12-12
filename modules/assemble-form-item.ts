// Save writes the item from the translator's table.
//
// The visible form still decides which rows to show. This function only
// decides which saved fields belong. It does not import React.

import {
    dateWriteCodeOf,
    dropRetiredFields,
    hasQuarterlyStepOf,
    keepsLeadChipsOf,
    keepsBirthYearOf,
    optionsOfferedFor,
    timeWriteCodeOf,
} from '../scheduler/translators/translate.ts';
import { NO_TIME_HOUR, NO_TIME_MINUTE, daysInMonth } from '../constants/dates.ts';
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

function hourMinuteOf(saved: { hour?: number | null; minute?: number | null }): { hour?: number; minute?: number } {
    if (typeof saved.hour === 'number' && typeof saved.minute === 'number') {
        return { hour: saved.hour, minute: saved.minute };
    }
    return {};
}

/** The day of the month the series is for, not the last day of a short month on the picker. */
function seriesDayOf(pending: Date, existingDay: number | undefined): number {
    const last = daysInMonth(pending.getFullYear(), pending.getMonth());
    const pendingDay = pending.getDate();
    if (typeof existingDay === 'number' && existingDay > last && pendingDay === last) {
        return existingDay;
    }
    return pendingDay;
}

function writePendingDate(next: ReminderItem, pending: Date, existingDay: number | undefined): void {
    next.year = pending.getFullYear();
    next.month = pending.getMonth();
    next.day = seriesDayOf(pending, existingDay);
}

const SCHEDULE_FIELDS = [
    'kind', 'year', 'month', 'day', 'hour', 'minute', 'intervalMonths', 'intervalDays',
] as const;

/**
 * True when a Save left the schedule as it was: the day and time, and every
 * option that says it is part of the schedule, as Flexible and the Monthly
 * pair do. The options are compared as the engine reads them, each by what
 * its kind offers it, so a reminder saved unchanged is no new schedule.
 */
function sameSchedule(before: ReminderItem | null, after: ReminderItem): boolean {
    return before !== null
        && SCHEDULE_FIELDS.every((field) => before[field] === after[field])
        && !listedScheduleChanged(
            { item: before, offered: optionsOfferedFor(before) },
            { item: after, offered: optionsOfferedFor(after) },
        );
}

export type AssembleFormParts = {
    existing: ReminderItem | null;
    id: string;
    name: string;
    editKind: ReminderKind;
    pendingDay: number;
    pendingTime: Date | null;
    pendingDate: Date;
    timeSet: boolean;
    reminders: LeadReminder[];
    intervalMonths: number;
    quarterlyStep: QuarterlyStepCode;
    /** The one value store: each option's value, under its name. */
    optionValues: OptionValues;
    note: string;
    nowMs?: number;
};

export function assembleFormItem(parts: AssembleFormParts): ReminderItem {
    const kind = parts.editKind;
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
    } else if (dateCode === 'calendar') {
        writePendingDate(next, parts.pendingDate, parts.existing?.day);
    } else if (dateCode === 'today') {
        const now = new Date();
        next.year = now.getFullYear();
        next.month = now.getMonth();
        next.day = now.getDate();
    } else if (dateCode === 'required') {
        writePendingDate(next, parts.pendingDate, parts.existing?.day);
    }

    const timeCode = timeWriteCodeOf(kind);
    if (timeCode === 'none') {
        delete next.hour;
        delete next.minute;
    } else if (timeCode === 'ifPendingTime') {
        if (parts.pendingTime) {
            next = {
                ...next,
                ...hourMinuteOf({
                    hour: parts.pendingTime.getHours(),
                    minute: parts.pendingTime.getMinutes(),
                }),
            };
        } else {
            delete next.hour;
            delete next.minute;
        }
    } else if (timeCode === 'alwaysPendingTime') {
        const t = parts.pendingTime ?? new Date(new Date().setHours(NO_TIME_HOUR, NO_TIME_MINUTE, 0, 0));
        next.hour = t.getHours();
        next.minute = t.getMinutes();
    } else if (timeCode === 'alwaysPendingDate') {
        next.hour = parts.pendingDate.getHours();
        next.minute = parts.pendingDate.getMinutes();
    } else if (parts.timeSet) {
        next = {
            ...next,
            ...hourMinuteOf({
                hour: parts.pendingDate.getHours(),
                minute: parts.pendingDate.getMinutes(),
            }),
        };
    } else {
        delete next.hour;
        delete next.minute;
    }

    if (keepsLeadChipsOf(kind)) {
        if (timeCode === 'ifTimeSet' && !parts.timeSet) {
            next.reminders = parts.reminders.filter((one) => one.kind === 'clock');
        } else {
            next.reminders = parts.reminders;
        }
    } else {
        delete next.reminders;
    }

    if (hasQuarterlyStepOf(kind)) {
        const days = quarterlyStepDaysOf(parts.quarterlyStep);
        if (days !== undefined) {
            next.intervalDays = days;
            delete next.intervalMonths;
        } else {
            next.intervalMonths = 3;
            delete next.intervalDays;
        }
    } else {
        delete next.intervalMonths;
        delete next.intervalDays;
    }

    if (keepsBirthYearOf(kind)) {
        next.birthYear = parts.pendingDate.getFullYear();
        if (typeof next.month === 'number' && typeof next.day === 'number') {
            next.year = nextBirthdayYear(
                next.month,
                next.day,
                next.hour ?? NO_TIME_HOUR,
                next.minute ?? NO_TIME_MINUTE,
                parts.nowMs ?? Date.now(),
                !!parts.existing?.completed,
            );
        }
    } else {
        delete next.birthYear;
    }

    // Every option is written. A new day, time, or timing then starts the
    // schedule again; the comparison keeps both reminders as the engine reads
    // them itself. It comes before the options are kept, so each option drops
    // what belonged to the old schedule, as Flexible drops an older Done and
    // counts from the day picked. Then each option this reminder is not
    // offered is taken off: by its kind, or by its own condition, such as If
    // it is missed asking only a reminder with a time. Two options complete
    // that shut each other out are both taken off there too.
    next = writeOptionValues(next, parts.optionValues);
    if (!sameSchedule(parts.existing, next)) next.timeSetAt = parts.nowMs ?? Date.now();
    next = keepOfferedOptions(next, optionsOfferedFor(next));
    next = dropRetiredFields(next);

    const trimmedNote = parts.note.trim();
    if (trimmedNote) next.notes = trimmedNote;
    else delete next.notes;
    return next;
}
