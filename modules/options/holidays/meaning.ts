// Holidays: what it means (Options made plug-in, Step 4).
//
// Moves a reminder off the holidays ticked for it: to the day before, or to
// the day after when Day after is chosen. Nothing is on until the person
// opts in. The lists, and how each year's dates are worked out, are in
// `holiday-lists.ts`, with the app's one copy of the typed moon-holiday
// dates. Its entry in the engine is the move, `holiday-move.ts`, which
// `scheduler/leadmoments.ts` calls.

import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import {
    FEDERAL_HOLIDAY_IDS,
    enteredHolidayDates,
    holidayById,
    holidaysWithTypedDate,
    tickedHolidaysWithoutDate,
} from './holiday-lists.ts';
import { isRealDay } from '../../../constants/dates.ts';
import { namesInWords } from '../../../constants/words.ts';
import type { OfferingKind, OptionMeaning, OptionWords, SaveStop } from '../option-shape.ts';

/** Which way a reminder moves off a ticked holiday. */
export type HolidayMove = 'before' | 'after';

/**
 * A day of the person's own on a reminder's Holidays. Months count from 0.
 * A year makes it once only, as on an Appointment; without one it comes
 * every year. `ownDayOn` decides which, with nobody asked.
 */
export interface SavedCustomHoliday {
    name: string;
    month: number;
    day: number;
    year?: number;
}

/**
 * A day of the person's own, named and on a date. On a reminder that comes
 * once it keeps its year, so it too comes once; on one that repeats, it comes
 * every year.
 */
export function ownDayOn(name: string, date: Date, comesOnce: boolean): SavedCustomHoliday {
    const day = { name, month: date.getMonth(), day: date.getDate() };
    return comesOnce ? { ...day, year: date.getFullYear() } : day;
}

/**
 * The fields Holidays owns on a saved reminder. `ReminderItem` takes them
 * from here. A present `holidayMove` means Holidays is on, and `after` is Day
 * after. Then the state picked, the holidays ticked by id in
 * `holiday-lists.ts`, and up to three days of the person's own. A
 * reminder set up on the Options page always saves its ticked list, even an
 * empty one; a reminder with a move and no list was saved before the
 * redesign and moves for the 11 federal holidays (176-new).
 */
export type HolidaysSavedFields = {
    holidayMove?: HolidayMove;
    holidayState?: string;
    holidayIds?: string[];
    customHolidays?: SavedCustomHoliday[];
};

/** What the Edit page holds: the same four, as the page sets them. */
export type HolidaysValue = HolidaysSavedFields;

/** The most days of the person's own one reminder can have. */
export const MOST_OWN_DAYS = 3;

function isMove(value: unknown): value is HolidayMove {
    return value === 'before' || value === 'after';
}

function isText(value: unknown): value is string {
    return typeof value === 'string';
}

function isWholeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value);
}

/**
 * True when Holidays is on: a move is chosen. TypeScript then knows the move
 * is there, so everything that asks whether Holidays is on asks here.
 */
export function holidaysAreOn<Fields extends HolidaysSavedFields>(
    fields: Fields,
): fields is Fields & { holidayMove: HolidayMove } {
    return isMove(fields.holidayMove);
}

/**
 * The holidays ticked, in a value Holidays holds: what the page holds, or a
 * saved reminder once Holidays has read it. A list, once there is one, is the
 * reminder's own, even empty. With Holidays on and no list, the reminder was
 * saved before the redesign and moves for the 11 federal holidays, so they
 * count as ticked (Patrick, 176-new). The one place this rule is written: the
 * page, the quick list, Save's check, the engine and the New Year notice all
 * ask here.
 */
export function tickedHolidayIds(value: HolidaysValue): string[] {
    if (value.holidayIds !== undefined) return [...value.holidayIds];
    return holidaysAreOn(value) ? [...FEDERAL_HOLIDAY_IDS] : [];
}

/**
 * The holidays a saved reminder has ticked while Holidays is on, nothing
 * while it is off. The reminder is read by Holidays first, so a saved choice
 * of the wrong shape counts as Restore keeps it.
 */
export function tickedHolidayIdsOfSaved(item: ReminderItem): string[] {
    const value = read(item);
    return holidaysAreOn(value) ? tickedHolidayIds(value) : [];
}

/** A day of the person's own that can be read: a name, a real month and day, and a year if any. */
function realCustomHoliday(value: unknown): SavedCustomHoliday | undefined {
    if (!value || typeof value !== 'object') return undefined;
    const one = value as Partial<SavedCustomHoliday>;
    if (typeof one.name !== 'string' || typeof one.month !== 'number' || typeof one.day !== 'number') {
        return undefined;
    }
    if (one.year !== undefined && !isWholeNumber(one.year)) return undefined;
    // 2000 is a leap year, so 29 February is allowed when no year is set.
    if (!isRealDay(one.year ?? 2000, one.month, one.day)) return undefined;
    return one.year !== undefined
        ? { name: one.name, month: one.month, day: one.day, year: one.year }
        : { name: one.name, month: one.month, day: one.day };
}

/**
 * Read: the Holidays choices on a saved reminder, in a shape the page and the
 * engine can read. A move of either side; a state as text; the ticked ids as
 * text with no repeats; and up to three real days of the person's own. A
 * field of the wrong shape is dropped rather than guessed at. This is also
 * "keep valid": one rule for the sheet, Save, Restore, the quick list and the
 * engine.
 */
function read(item: ReminderItem): HolidaysValue {
    const value: HolidaysValue = {};
    if (isMove(item.holidayMove)) value.holidayMove = item.holidayMove;
    if (isText(item.holidayState) && item.holidayState.length > 0) value.holidayState = item.holidayState;
    if (Array.isArray(item.holidayIds)) value.holidayIds = [...new Set(item.holidayIds.filter(isText))];
    if (Array.isArray(item.customHolidays)) {
        value.customHolidays = item.customHolidays
            .map(realCustomHoliday)
            .filter((one): one is SavedCustomHoliday => one !== undefined)
            .slice(0, MOST_OWN_DAYS);
    }
    return value;
}

/** Write: each of the four that has a value is set, and each without is taken off. */
function write(item: ReminderItem, value: HolidaysValue): ReminderItem {
    const out = { ...item };
    if (value.holidayMove !== undefined) out.holidayMove = value.holidayMove;
    else delete out.holidayMove;
    if (value.holidayState !== undefined) out.holidayState = value.holidayState;
    else delete out.holidayState;
    if (value.holidayIds !== undefined) out.holidayIds = [...value.holidayIds];
    else delete out.holidayIds;
    if (value.customHolidays !== undefined) out.customHolidays = value.customHolidays.map((one) => ({ ...one }));
    else delete out.customHolidays;
    return out;
}

/** What the Holidays page changes in one tap. */
export type HolidayChange = {
    holidayIds?: string[];
    customHolidays?: SavedCustomHoliday[];
    dayAfter?: boolean;
    /** A new state: the old state's own days come unticked with it. */
    holidayState?: string;
};

/**
 * Apply one change from the Holidays page. Holidays is on while anything is
 * ticked, a day of the person's own is set, or Day after is chosen; nothing
 * is on until the person opts in (Patrick, 176-new). Once the page has been
 * used, the ticked list is saved even when empty.
 */
export function withHolidayChange(value: HolidaysValue, change: HolidayChange): HolidaysValue {
    let ids = change.holidayIds ?? tickedHolidayIds(value);
    let state = value.holidayState;
    if (change.holidayState !== undefined && change.holidayState !== state) {
        state = change.holidayState;
        ids = ids.filter((id) => {
            const placeCode = holidayById(id)?.placeCode;
            return placeCode === undefined || placeCode === state;
        });
    }
    const custom = change.customHolidays ?? value.customHolidays ?? [];
    const dayAfter = change.dayAfter ?? value.holidayMove === 'after';
    const anyChosen = ids.length > 0 || custom.length > 0;
    const holidayMove: HolidayMove | undefined = dayAfter ? 'after' : anyChosen ? 'before' : undefined;
    return {
        ...value,
        holidayMove,
        holidayIds: ids,
        customHolidays: custom,
        ...(state !== undefined ? { holidayState: state } : {}),
    };
}

/** What Holidays hands the engine for one reminder's move. */
type EngineChoice = Pick<ShapedItem, 'holidayMoveCode' | 'chosenHolidayIdList' | 'customHolidayDayList'>;

/**
 * What Holidays hands the engine for one reminder's move, or nothing while it
 * is off: the side, the holidays ticked, and the person's own days. The one
 * list: the engine is handed it, and the schedule rule compares it.
 */
function engineChoiceOf(value: HolidaysValue): EngineChoice | null {
    if (!holidaysAreOn(value)) return null;
    const custom = (value.customHolidays ?? []).map((one) => ({
        nameText: one.name,
        month: one.month,
        day: one.day,
        ...(one.year !== undefined ? { year: one.year } : {}),
    }));
    return {
        holidayMoveCode: value.holidayMove,
        chosenHolidayIdList: tickedHolidayIds(value),
        ...(custom.length > 0 ? { customHolidayDayList: custom } : {}),
    };
}

/**
 * What moves the reminder, as one text, read from what the engine is handed.
 * The order of the lists moves nothing, and the engine finds a day of the
 * person's own by its date alone, so its name moves nothing either.
 */
function whatMoves(value: HolidaysValue): string {
    const choice = engineChoiceOf(value);
    if (choice === null) return '';
    const ticked = [...new Set(choice.chosenHolidayIdList)].sort();
    const ownDates = [...new Set((choice.customHolidayDayList ?? [])
        .map((one) => `${one.year ?? 'every year'} ${one.month} ${one.day}`))].sort();
    return JSON.stringify([choice.holidayMoveCode, ticked, ownDates]);
}

/**
 * How a day of the person's own comes, by the kinds offering Holidays: "On
 * Monthly, Quarterly, and Yearly reminders they come every year; on
 * Appointments, once" (Patrick approved the words). It comes as its reminder
 * does, as `ownDayOn` saves it. With no kinds, nothing.
 */
function ownDaysComeSentence(offering: readonly OfferingKind[]): string | undefined {
    const namesWhere = (comesOnce: boolean) =>
        namesInWords(offering.filter((one) => one.comesOnce === comesOnce).map((one) => one.name), 'and');
    const everyYear = namesWhere(false);
    const once = namesWhere(true);
    const halves = [
        ...(everyYear === '' ? [] : [`on ${everyYear} reminders they come every year`]),
        ...(once === '' ? [] : [`on ${once}, once`]),
    ];
    if (halves.length === 0) return undefined;
    const sentence = halves.join('; ');
    return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

const WORDS: OptionWords = {
    icon: '🎉',
    name: 'Holidays',
    body: 'Moves this reminder off the holidays you tick: to the day before, or to the day after if you choose Day after.',
    more: (offering) => {
        const ownDays = [`You can also add up to ${MOST_OWN_DAYS} days of your own, each with a name and a date.`, ownDaysComeSentence(offering)];
        return [
            'Tick the holidays this reminder should step around. When it falls on one, it moves to the day before. Choose Day after for things like trash pickup, which come the day after a holiday instead. If the move would land on another holiday you ticked, it goes the other way.',
            'Pick your state to see its own holidays. Select all ticks a whole list, and any one can still be unticked.',
            `These holidays follow the moon: ${namesInWords(holidaysWithTypedDate().map((one) => one.nameText), 'and')}. You type their dates in. Any date showing question marks is one the app does not know; tap it to type the date. A date is typed once, and every reminder with that holiday ticked uses it. At the start of each year a notice asks for the new dates. Until a date is in, that holiday moves no reminder.`,
            ownDays.filter((sentence) => sentence !== undefined).join(' '),
        ].join('\n\n');
    },
    guide: 'Monthly, Quarterly, Yearly, and Appointments.',
};

export const holidaysOption: OptionMeaning<'holidays', HolidaysValue> = {
    id: 'holidays',
    words: WORDS,
    savedFields: ['holidayMove', 'holidayState', 'holidayIds', 'customHolidays'],
    // The name of a day of the person's own is theirs, so `customHolidays`
    // is not here.
    appsOwnText: ['holidayMove', 'holidayState', 'holidayIds'],
    read,
    write,

    empty() {
        return {};
    },

    keepValid(item) {
        return write(item, read(item));
    },

    summary(value) {
        if (!holidaysAreOn(value)) return undefined;
        const count = tickedHolidayIds(value).length + (value.customHolidays?.length ?? 0);
        const side = value.holidayMove === 'before' ? 'Day before' : 'Day after';
        return `${WORDS.name}: ${side} · ${count} ${count === 1 ? 'day' : 'days'}`;
    },

    // Holidays is part of the schedule: a change on Edit to what moves the
    // reminder starts it again, as a new day or time does, so a Skip, a
    // snooze or an OK from before belongs to the old schedule (Patrick). A
    // date typed for a holiday is not a Save, and a Skip moves with it.
    changesSchedule(before, after) {
        return whatMoves(before) !== whatMoves(after);
    },

    // A ticked holiday showing question marks for the year stops Save until
    // its date is picked or it is unticked (Patrick, 182-new). While the typed
    // dates cannot be read, which holidays lack one is not known, so nothing
    // stops Save.
    stopsSave(value, { year }): SaveStop | undefined {
        if (!holidaysAreOn(value)) return undefined;
        const typed = enteredHolidayDates();
        if (!typed.knownBit) return undefined;
        const missing = tickedHolidaysWithoutDate(tickedHolidayIds(value), year, typed.dates);
        if (missing.length === 0) return undefined;
        const listed = namesInWords(missing.map((one) => one.nameText), 'and');
        const one = missing.length === 1;
        return {
            title: 'Holiday Date Needed',
            message: one
                ? `${listed} has no date for ${year} yet. Pick its date on the Holidays page, or untick it, then save.`
                : `${listed} have no dates for ${year} yet. Pick their dates on the Holidays page, or untick them, then save.`,
            fixLabel: one ? 'Pick the Date' : 'Pick the Dates',
        };
    },

    // When on, the move, the ticked list, the days of the person's own, and
    // the app's typed dates go across together. The typed dates are the
    // app's one copy, handed to every reminder. While they cannot be read,
    // none goes across: the alerts are set again once they can be.
    toEngine(saved, shaped): ShapedItem {
        const choice = engineChoiceOf(read(saved));
        if (choice === null) return shaped;
        const typed = enteredHolidayDates();
        return {
            ...shaped,
            ...choice,
            ...(typed.knownBit && typed.dates.length > 0 ? { enteredHolidayDateList: [...typed.dates] } : {}),
        };
    },
};
