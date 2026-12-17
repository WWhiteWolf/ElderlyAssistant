// The New Year notice (Options build sheet, Step 6).
//
// A typed holiday date counts for its own year only, so on the first opening
// in January every ticked holiday whose date is the person's to type shows
// question marks again. Save will not take a ticked holiday without its date
// (Patrick, 182-new), so in practice January is the only time this notice has
// anything to say, apart from typed dates that could not be read, below.
//
// It comes at an opening, after the health notice, whenever a holiday ticked
// on some reminder shows question marks for this year, and names only those.
// "Later" puts it off until the first opening on a later day (Patrick,
// 181-new), so the day Later was tapped is stored.
//
// When some typed dates could not be read, it says so, the log's way
// (Patrick): it asks for the ticked holidays left without a date in its own
// words, and when none is left without one it says only that the dates could
// not be read, once. The mark that says so is kept among the typed dates
// (`holiday-dates.ts`) and is taken off once nothing is left to ask for.
//
// This file is plain TypeScript, so Node tests it. The pop-up itself is
// `new-year-notice.ts`.
//
// Unlike the other files in Holidays' folder, this one asks the kinds' table
// which kinds offer Holidays. That is safe because nothing the engine or the
// translator uses reaches this file, so the two can never wait on each
// other as the app starts.

import type { ReminderItem } from '../../reminder-types.ts';
import { tickedHolidayIdsOfSaved } from './meaning.ts';
import type { EnteredHolidayDate } from '../../../scheduler/inputshape.ts';
import type { LostDatesMark } from './holiday-dates.ts';
import { HOLIDAYS, tickedHolidaysWithoutDate, type Holiday } from './holiday-lists.ts';
import { allowedOptionIdsOf } from '../../../scheduler/translators/translate.ts';

/**
 * The holidays a reminder has ticked, where its kind has Holidays and
 * Holidays is on, read by Holidays' own rule. A reminder saved before the
 * redesign has no list and moves for the 11 federal holidays, whose dates
 * are always set, so they never have anything to ask for.
 */
export function tickedHolidaysOf(item: ReminderItem): string[] {
    return allowedOptionIdsOf(item.kind).includes('holidays') ? tickedHolidayIdsOfSaved(item) : [];
}

/**
 * The ticked holidays left without this year's date, in the lists' own
 * order, each once however many reminders tick it. The notice names them,
 * and the page of date boxes lists them.
 */
export function newYearNoticeHolidays(parts: {
    items: readonly ReminderItem[];
    year: number;
    enteredList: readonly EnteredHolidayDate[];
}): Holiday[] {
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

/** The notice's title, and its title when some typed dates could not be read. */
export const NEW_YEAR_TITLE = 'New Year';
export const LOST_DATES_TITLE = 'Holiday Dates';

/** The words when some typed dates could not be read. */
export const LOST_DATES_TEXT = 'Some holiday dates you typed could not be read.';

/** Those words, asking again for the holidays left without a date. */
export function lostDatesAskText(names: readonly string[]): string {
    return `${LOST_DATES_TEXT} Please enter the dates again for: ${names.join(', ')}.`;
}

/**
 * What the notice does at this opening. `markAfter` is what becomes of the
 * mark once the notice has been answered: put in that state, taken off when
 * null, or left as it is when not given.
 */
export type NewYearNoticeStep =
    /** Nothing to say. */
    | { stepCode: 'quiet'; markAfter?: null }
    /** Name the holidays left without a date: Later, or Enter dates. */
    | { stepCode: 'ask'; holidays: Holiday[]; title: string; text: string; markAfter?: LostDatesMark }
    /** Say only that dates could not be read: OK. */
    | { stepCode: 'tell'; title: string; text: string; markAfter: null };

/**
 * The notice at this opening. Nothing when Later was tapped earlier today.
 * Without the mark, it asks for the holidays left without a date, if any.
 * With it, it asks for them in the words for dates that could not be read and
 * marks that said; with none left, it says only that, once, and the mark comes
 * off, quietly when it was said before.
 */
export function newYearNoticeStep(parts: {
    items: readonly ReminderItem[];
    year: number;
    enteredList: readonly EnteredHolidayDate[];
    lostMark: LostDatesMark | null;
    todayKey: string;
    laterDayKey: string | null;
}): NewYearNoticeStep {
    if (parts.laterDayKey === parts.todayKey) return { stepCode: 'quiet' };
    const holidays = newYearNoticeHolidays(parts);
    const names = holidays.map((one) => one.nameText);
    if (parts.lostMark === null) {
        return holidays.length === 0
            ? { stepCode: 'quiet' }
            : { stepCode: 'ask', holidays, title: NEW_YEAR_TITLE, text: newYearNoticeText(names) };
    }
    if (holidays.length > 0) {
        return {
            stepCode: 'ask',
            holidays,
            title: LOST_DATES_TITLE,
            text: lostDatesAskText(names),
            ...(parts.lostMark.saidBit ? {} : { markAfter: { lostBit: true, saidBit: true } }),
        };
    }
    return parts.lostMark.saidBit
        ? { stepCode: 'quiet', markAfter: null }
        : { stepCode: 'tell', title: LOST_DATES_TITLE, text: LOST_DATES_TEXT, markAfter: null };
}
