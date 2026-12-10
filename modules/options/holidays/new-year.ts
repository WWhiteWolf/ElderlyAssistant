// The New Year notice (Options build sheet, Step 6).
//
// A typed holiday date counts for its own year only, so on the first opening
// in January every ticked holiday whose date is the person's to type shows
// question marks again. Save will not take a ticked holiday without its date
// (Patrick, 182-new), so in practice January is the only time this notice has
// anything to say.
//
// It comes at an opening, after the health notice, whenever a holiday ticked
// on some reminder shows question marks for this year, and names only those.
// "Later" puts it off until the first opening on a later day (Patrick,
// 181-new), so the day Later was tapped is stored.
//
// This file is plain TypeScript, so Node tests it. The pop-up itself is
// `new-year-notice.ts`.
//
// Unlike the other files in Holidays' folder, this one asks the kinds' table
// which kinds offer Holidays. That is safe because nothing the engine or the
// translator uses reaches this file, so the two can never wait on each
// other as the app starts.

import type { ReminderItem } from '../../reminder-types.ts';
import { holidaysAreOn, tickedHolidayIds } from './meaning.ts';
import { quarterlyStepCodeOf } from '../../../scheduler/inputshape.ts';
import type { EnteredHolidayDate } from '../../../scheduler/inputshape.ts';
import { HOLIDAYS, tickedHolidaysWithoutDate, type Holiday } from './holiday-lists.ts';
import { allowedOptionCaseCodesOf } from '../../../scheduler/translators/translate.ts';

/** Where the day Later was tapped is kept. */
export const NEW_YEAR_LATER_KEY = 'new_year_later_day';

/** A day on the phone's own calendar, written as year-month-day. */
export function dayKeyOf(when: Date): string {
    const month = String(when.getMonth() + 1).padStart(2, '0');
    const day = String(when.getDate()).padStart(2, '0');
    return `${when.getFullYear()}-${month}-${day}`;
}

/**
 * The holidays a reminder has ticked, where its kind has Holidays and
 * Holidays is on, by Holidays' own rule. A reminder saved before the
 * redesign has no list and moves for the 11 federal holidays, whose dates
 * are always set, so they never have anything to ask for.
 */
export function tickedHolidaysOf(item: ReminderItem): string[] {
    const allowed = allowedOptionCaseCodesOf(item.kind, quarterlyStepCodeOf(item.intervalDays));
    if (!allowed.includes('holidays') || !holidaysAreOn(item)) return [];
    return tickedHolidayIds(item);
}

/**
 * The holidays the notice names at this opening, in the lists' own order,
 * each once however many reminders tick it. Empty when there is nothing to
 * ask for, or when Later was tapped earlier today.
 */
export function newYearNoticeHolidays(parts: {
    items: readonly ReminderItem[];
    year: number;
    enteredList: readonly EnteredHolidayDate[];
    todayKey: string;
    laterDayKey: string | null;
}): Holiday[] {
    if (parts.laterDayKey === parts.todayKey) return [];
    const ticked = new Set<string>();
    for (const item of parts.items) {
        for (const id of tickedHolidaysOf(item)) ticked.add(id);
    }
    const missing = new Set(
        tickedHolidaysWithoutDate([...ticked], parts.year, parts.enteredList)
            .map((one) => one.holidayIdText),
    );
    return HOLIDAYS.filter((one) => missing.has(one.holidayIdText));
}

/** The notice's words, naming the holidays. */
export function newYearNoticeText(names: readonly string[]): string {
    return `It's a new year. Please enter this year's dates for: ${names.join(', ')}.`;
}
