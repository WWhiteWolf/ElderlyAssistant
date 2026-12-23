// The lines a reminder's row shows that are made from the reminder itself:
// the line under its name that says when it is, its name with its time in
// front on the calendar's day list, and its whole label on Daily, with a
// visitor's from-line. Each asks the kinds' table and the options, never the kind's name.

import { appNow } from '../constants/app-clock.ts';
import { DAY_NAMES, fullDateText, savedDayOf, timeOfDayText } from '../constants/dates.ts';
import { pageLabelFor } from '../constants/page-names.ts';
import { rowDateOf } from '../scheduler/shown-on-date.ts';
import {
    dateWriteCodeOf,
    dayListNameOf,
    livesOnDailyOf,
    noFromLineOnDailyOf,
    optionsOfferedFor,
    translateReminderItem,
    weekdayComesOnOf,
} from '../scheduler/translators/translate.ts';
import { pickedDayTextOf } from './options/all-options.ts';
import type { ReminderItem } from './reminder-types.ts';

/**
 * The line under a row's name that says when it is: the day an option picks,
 * as "2nd Thu"; a weekly reminder's weekday, the one the engine has it come
 * on, so a flexible Weekly's is the day it now comes on (Patrick); or the
 * date of a reminder with a picked date. With an earlier one left undone,
 * the date is the one its Done marks. The time follows when it has one.
 */
export function formatItemWhen(item: ReminderItem, now: number = appNow()): string {
    const time = timeOfDayText(item);
    const pickedDay = pickedDayTextOf(item, optionsOfferedFor(item));
    if (pickedDay !== undefined) return withDotAndTime(pickedDay, time);
    const shaped = translateReminderItem(item);
    const weekday = weekdayComesOnOf(shaped);
    if (weekday !== undefined) {
        const day = DAY_NAMES[weekday];
        return time ? `${day} ${time}` : day;
    }
    const saved = savedDayOf(item);
    if (dateWriteCodeOf(item.kind) === 'pickedDate' && saved !== null) {
        const { year, month, day } = rowDateOf(shaped, now) ?? saved;
        return withDotAndTime(fullDateText(year, month, day), time);
    }
    return time;
}

/** A day, then a dot and the time when there is one: "2nd Thu · 9:00 AM". */
function withDotAndTime(day: string, time: string): string {
    return time === '' ? day : `${day} · ${time}`;
}

/** The name on Daily and the calendar's day list, with its time in front when it has one: "9:00 AM Walk". */
export function dayListNameWithTime(item: ReminderItem): string {
    const name = dayListNameOf(item);
    const time = timeOfDayText(item);
    return time === '' ? name : `${time} ${name}`;
}

/**
 * The from-line on Daily: "from Weekly", naming a visitor's own page. A
 * reminder that lives on Daily has none, and neither does a kind the table
 * marks as carrying none.
 */
function fromLineOf(item: ReminderItem): string {
    if (livesOnDailyOf(item.kind) || noFromLineOnDailyOf(item.kind)) return '';
    return `from ${pageLabelFor(item.kind)}`;
}

/** A row on Daily: the time, the name, and a visitor's from-line (piece 7): "9:00 AM Trash from Weekly". */
export function dailyRowLabel(item: ReminderItem): string {
    const from = fromLineOf(item);
    const name = dayListNameWithTime(item);
    return from === '' ? name : `${name} ${from}`;
}
