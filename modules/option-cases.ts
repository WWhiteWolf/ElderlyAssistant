import type { ReminderItem, ReminderKind, SavedCustomHoliday } from './reminder-types';
import type { OptionCaseCode } from '../scheduler/inputshape.ts';
import { FEDERAL_HOLIDAY_IDS, holidayById } from '../scheduler/holidays.ts';
import {
    keepListedOptionsForCodes,
    listedOption,
    listedSummaryLine,
    type OptionValues,
} from './options/all-options.ts';

/** One option as the Options sheet shows it: its name and its words. */
export type OptionCase = {
    id: OptionCaseCode;
    icon: string;
    name: string;
    body: string;
    /** The case's own explanation, opened from its "More about" link. */
    more: string;
};

export type HolidayMove = 'before' | 'after';

// The values the Options case pages hold, for the options not yet moved
// into folders of their own; the moved ones are in the one value store,
// `OptionValues` in `modules/options/all-options.ts`. Notes is a field on
// New and Edit, not an Options case. Then and Next Day are the missing-day
// banner, not an Options case.
export type OptionSettings = {
    holidayMove?: HolidayMove;
    // Holidays, chosen per reminder (176-new). The ticked list is saved
    // even when empty, once the new Options page writes it.
    holidayState?: string;
    holidayIds?: string[];
    customHolidays?: SavedCustomHoliday[];
    shadeCalendar: boolean;
};

export function emptyOptionSettings(): OptionSettings {
    return {
        shadeCalendar: false,
    };
}

// The words below are drafts until Patrick approves them; they are gathered
// in `docs/guide-changes.md` (Options build sheet, Step 3).

/** The Options sheet's own Guide: Options in general, and which kinds have which. */
export const OPTIONS_GUIDE_TEXT = [
    'Options change how one reminder behaves. Nothing here is on until you turn it on, and what you choose belongs to this reminder only.',
    'Each kind of reminder shows only the options that work for it:',
    '• Holidays: Monthly, Quarterly, Yearly, and Appointments.',
    '• Time zone: every kind except Bucket List.',
    '• Flexible: Weekly.',
    '• If it is missed: Daily (once it has a time), Weekly, Monthly, Quarterly, Yearly, and Birthdays.',
    '• Same Day Nth Week and Day of First Full Week: Monthly.',
    'Tap an option to set it. Each one has its own "More about" link that explains it in full.',
].join('\n\n');

/**
 * The words of the options not yet moved into folders of their own. A moved
 * option's words are in its `meaning.ts`.
 */
export const OPTION_CASES: OptionCase[] = [
    {
        id: 'holidays',
        icon: '🎉',
        name: 'Holidays',
        body: 'Moves this reminder off the holidays you tick: to the day before, or to the day after if you choose Day after.',
        more: [
            'Tick the holidays this reminder should step around. When it falls on one, it moves to the day before. Choose Day after for things like trash pickup, which come the day after a holiday instead. If the move would land on another holiday you ticked, it goes the other way.',
            'Pick your state to see its own holidays. Select all ticks a whole list, and any one can still be unticked.',
            'Six holidays follow the moon: Ramadan, Eid al-Fitr, Eid al-Adha, Diwali, Holi, and Lunar New Year. You type their dates in. Any date showing question marks is one the app does not know; tap it to type the date. A date is typed once, and every reminder with that holiday ticked uses it. At the start of each year a notice asks for the new dates. Until a date is in, that holiday moves no reminder.',
            'You can also add up to three days of your own, each with a name and a date. On a Monthly, Quarterly, or Yearly reminder they come every year; on an Appointment, once.',
        ].join('\n\n'),
    },
];

/** One case's words: from the option list first, then the ones written here. */
function caseOf(id: OptionCaseCode): OptionCase | undefined {
    const listed = listedOption(id);
    if (listed) return { id, ...listed.words };
    return OPTION_CASES.find((one) => one.id === id);
}

/** Turn the options a reminder is offered into their rows on the sheet, in order. */
export function optionCasesForCodes(codes: readonly OptionCaseCode[]): OptionCase[] {
    return codes.map(caseOf).filter((one): one is OptionCase => one != null);
}

// ---- Holidays on the sheet ----

/**
 * The holidays ticked on the sheet. A reminder saved before the redesign
 * with Holidays on and no list moves for the 11 federal holidays, so they
 * show ticked (Patrick, 176-new).
 */
export function tickedHolidayIds(settings: OptionSettings): string[] {
    if (settings.holidayIds !== undefined) return [...settings.holidayIds];
    return settings.holidayMove ? [...FEDERAL_HOLIDAY_IDS] : [];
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
export function withHolidayChange(settings: OptionSettings, change: HolidayChange): OptionSettings {
    let ids = change.holidayIds ?? tickedHolidayIds(settings);
    let state = settings.holidayState;
    if (change.holidayState !== undefined && change.holidayState !== state) {
        state = change.holidayState;
        ids = ids.filter((id) => {
            const placeCode = holidayById(id)?.placeCode;
            return placeCode === undefined || placeCode === state;
        });
    }
    const custom = change.customHolidays ?? settings.customHolidays ?? [];
    const dayAfter = change.dayAfter ?? settings.holidayMove === 'after';
    const anyChosen = ids.length > 0 || custom.length > 0;
    const holidayMove: HolidayMove | undefined = dayAfter ? 'after' : anyChosen ? 'before' : undefined;
    return {
        ...settings,
        holidayMove,
        holidayIds: ids,
        customHolidays: custom,
        ...(state !== undefined ? { holidayState: state } : {}),
    };
}

export type AppliedOption = {
    id: OptionCaseCode;
    icon: string;
    name: string;
    value: string;
};

export function appliedOptionRows(settings: OptionSettings): AppliedOption[] {
    const rows: AppliedOption[] = [];
    const named = (id: OptionCaseCode) => OPTION_CASES.find((one) => one.id === id);
    if (settings.holidayMove) {
        const one = named('holidays');
        if (one) {
            const count = tickedHolidayIds(settings).length + (settings.customHolidays?.length ?? 0);
            const side = settings.holidayMove === 'before' ? 'Day before' : 'Day after';
            rows.push({
                id: 'holidays',
                icon: one.icon,
                name: one.name,
                value: `${side} · ${count} ${count === 1 ? 'day' : 'days'}`,
            });
        }
    }
    return rows;
}

/**
 * The options chosen on one reminder, one line each: the quick list Edit
 * shows, and Scheduled Reminders' details (Options build sheet, Steps 4 and
 * 5). Only what was opted into is listed. The lines come in the order the
 * sheet shows the cases. Each case asks the option list first.
 */
export function chosenOptionLines(parts: {
    settings: OptionSettings;
    values: OptionValues;
    cases: readonly OptionCase[];
    kind: ReminderKind;
}): string[] {
    const rows = appliedOptionRows(parts.settings);
    const lines: string[] = [];
    for (const { id } of parts.cases) {
        const listed = listedOption(id);
        if (listed) {
            const line = listedSummaryLine(listed, parts.values, parts.kind);
            if (line !== undefined) lines.push(line);
            continue;
        }
        const row = rows.find((one) => one.id === id);
        if (row) lines.push(`${row.name}: ${row.value}`);
    }
    return lines;
}

export function optionsFromItem(item: ReminderItem): OptionSettings {
    return {
        ...emptyOptionSettings(),
        holidayMove: item.holidayMove,
        ...(item.holidayState !== undefined ? { holidayState: item.holidayState } : {}),
        ...(item.holidayIds !== undefined ? { holidayIds: [...item.holidayIds] } : {}),
        ...(item.customHolidays !== undefined
            ? { customHolidays: item.customHolidays.map((one) => ({ ...one })) }
            : {}),
        shadeCalendar: !!item.shadeCalendar,
    };
}

export function applyConnectedOptions(item: ReminderItem, settings: OptionSettings): ReminderItem {
    const out = { ...item };
    if (settings.holidayMove) out.holidayMove = settings.holidayMove;
    else delete out.holidayMove;
    if (settings.holidayState !== undefined) out.holidayState = settings.holidayState;
    else delete out.holidayState;
    if (settings.holidayIds !== undefined) out.holidayIds = [...settings.holidayIds];
    else delete out.holidayIds;
    if (settings.customHolidays !== undefined) {
        out.customHolidays = settings.customHolidays.map((one) => ({ ...one }));
    } else {
        delete out.customHolidays;
    }
    delete (out as { afterSetDay?: boolean }).afterSetDay;
    delete out.floatDay;
    delete out.shiftedChoice;
    return out;
}

/**
 * Strip every live Options field the kind table does not allow. The option
 * list keeps its own options first; the lines below are for the rest.
 */
export function keepOptionsForCodes(
    item: ReminderItem,
    allowedCodes: readonly OptionCaseCode[],
): ReminderItem {
    const ids = new Set<OptionCaseCode>(allowedCodes);
    const out = keepListedOptionsForCodes(item, allowedCodes);
    delete out.floatDay;
    delete out.shiftedChoice;
    if (
        !ids.has('holidays')
        || (out.holidayMove !== 'before' && out.holidayMove !== 'after')
    ) {
        delete out.holidayMove;
    }
    if (ids.has('holidays')) {
        keepHolidayChoices(out);
    } else {
        delete out.holidayState;
        delete out.holidayIds;
        delete out.customHolidays;
    }
    delete (out as { afterSetDay?: boolean }).afterSetDay;
    // The calendar page replaced the shading row, but the saved field stays.
    return out;
}

const MOST_CUSTOM_HOLIDAYS = 3;

function isWholeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value);
}

/** A custom day that can be read: a name, a real month and day, and a year if any. */
function realCustomHoliday(value: unknown): SavedCustomHoliday | undefined {
    if (!value || typeof value !== 'object') return undefined;
    const one = value as Partial<SavedCustomHoliday>;
    if (typeof one.name !== 'string' || !isWholeNumber(one.month) || !isWholeNumber(one.day)) {
        return undefined;
    }
    if (one.year !== undefined && !isWholeNumber(one.year)) return undefined;
    // 2000 is a leap year, so 29 February is allowed when no year is set.
    const year = one.year ?? 2000;
    const last = new Date(Date.UTC(year, one.month + 1, 0)).getUTCDate();
    if (one.month < 0 || one.month > 11 || one.day < 1 || one.day > last) return undefined;
    return one.year !== undefined
        ? { name: one.name, month: one.month, day: one.day, year: one.year }
        : { name: one.name, month: one.month, day: one.day };
}

/**
 * Keep the Holidays choices in a shape the engine can read: a state as
 * text, the ticked ids as text with no repeats, and up to three real custom
 * days. A field of the wrong shape is dropped rather than guessed at.
 */
function keepHolidayChoices(out: ReminderItem): void {
    if (typeof out.holidayState !== 'string' || out.holidayState.length === 0) {
        delete out.holidayState;
    }
    if (Array.isArray(out.holidayIds)) {
        out.holidayIds = [...new Set(out.holidayIds.filter((id) => typeof id === 'string'))];
    } else {
        delete out.holidayIds;
    }
    if (Array.isArray(out.customHolidays)) {
        out.customHolidays = out.customHolidays
            .map(realCustomHoliday)
            .filter((one): one is SavedCustomHoliday => one !== undefined)
            .slice(0, MOST_CUSTOM_HOLIDAYS);
    } else {
        delete out.customHolidays;
    }
}

/** The same strip, for the Options sheet's settings rather than a saved item. */
export function keepOptionSettingsForCodes(
    settings: OptionSettings,
    allowedCodes: readonly OptionCaseCode[],
): OptionSettings {
    const stub: ReminderItem = { id: '', kind: 'quarterly', label: '' };
    return optionsFromItem(keepOptionsForCodes(applyConnectedOptions(stub, settings), allowedCodes));
}
