import type { ReminderItem, ReminderKind, SavedCustomHoliday } from './reminder-types';
import type { OptionCaseCode, WhenMissedCode } from '../scheduler/inputshape.ts';
import { FEDERAL_HOLIDAY_IDS, holidayById } from '../scheduler/holidays.ts';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Everything the Options sheet can show: the kind table's cases, and the two
 * questions that moved off the form into Options (Patrick, 174-new). The two
 * are not engine options, so they stay out of `OptionCaseCode`.
 */
export type SheetCaseId = OptionCaseCode | 'flexible' | 'whenMissed';

export type OptionCase = {
    id: SheetCaseId;
    icon: string;
    name: string;
    body: string;
    /** The case's own explanation, opened from its "More about" link. */
    more: string;
};

export type HolidayMove = 'before' | 'after';

// The values the Options case pages hold. Weekly's + OPT writes the
// cases that apply onto the item. Daily's every-day item gets only
// time zone. Notes is a field on New and Edit, not
// an Options case. Then and Next Day are the missing-day banner, not
// an Options case.
export type OptionSettings = {
    holidayMove?: HolidayMove;
    // Holidays, chosen per reminder (176-new). The ticked list is saved
    // even when empty, once the new Options page writes it.
    holidayState?: string;
    holidayIds?: string[];
    customHolidays?: SavedCustomHoliday[];
    floatsWithPhone: boolean;
    dueTimeZoneText?: string;
    shadeCalendar: boolean;
    weekdayOrdinal?: number;
    ordinalWeekday?: number;
    afterWeekday?: number;
    afterDayCount: number;
};

export function phoneTimeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function emptyOptionSettings(): OptionSettings {
    return {
        floatsWithPhone: true,
        shadeCalendar: false,
        afterDayCount: 6,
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

/** The question "If it is missed" asks, in Patrick's words (171-new). */
export const WHEN_MISSED_LABEL = 'Choose how long a Missed & Done message should persist afterwards.';

/** The words of each answer to "If it is missed" (Patrick, #160-new and 179-new). */
export function whenMissedWordsOf(code: WhenMissedCode, kind: ReminderKind): string {
    switch (code) {
        case 'holdUntilDeleted':
            return 'Hold it until I delete it.';
        case 'holdUntilNext':
            return 'Hold it until the next one comes, then let it go.';
        case 'holdAWhile':
            return kind === 'weekly'
                ? 'The missed line stays a short while: 3 days.'
                : 'The missed line stays a short while: a week.';
        case 'drop':
            return 'Drop it.';
    }
}

/**
 * The answers the sheet offers, longest first. A Daily keeps no short
 * while, so it is not offered there (Patrick to confirm, 180-new).
 */
export function whenMissedAnswersOf(
    kind: ReminderKind,
    offered: readonly WhenMissedCode[],
): WhenMissedCode[] {
    const order: WhenMissedCode[] = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'];
    return order.filter((code) => offered.includes(code) && !(kind === 'daily' && code === 'holdAWhile'));
}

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
    {
        id: 'timezone',
        icon: '🌐',
        name: 'Time zone',
        body: 'Keeps this reminder on the time zone it was set in. Left alone, it follows the phone.',
        more: [
            'When you travel, a reminder normally follows the phone: 8 in the morning stays 8 in the morning wherever you are.',
            'Keep this zone holds the reminder to the zone shown. A call set for 3 o\'clock New York time still comes at 3 o\'clock New York time when you are in Chicago, which is 2 o\'clock there.',
        ].join('\n\n'),
    },
    {
        id: 'flexible',
        icon: '🔄',
        name: 'Flexible',
        body: 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.',
        more: [
            'A weekly reminder normally stays on its weekday. Trash day is Tuesday whether or not last week\'s was done on time.',
            'A Flexible one comes a week after it was last marked done. If the laundry set for Monday is done on Thursday, the next one comes the following Thursday.',
        ].join('\n\n'),
    },
    {
        id: 'whenMissed',
        icon: '⏳',
        name: 'If it is missed',
        body: WHEN_MISSED_LABEL,
        more: [
            'When a reminder goes by without being marked done, the app tells you the next time it opens. These answers say what happens after that.',
            'Hold it until I delete it: the missed line stays until the reminder is done or deleted.',
            'Hold it until the next one comes, then let it go: the missed line stays until the next one is due.',
            'The missed line stays a short while: 3 days on Weekly, and a week on Monthly, Quarterly, Yearly, and Birthdays.',
            'Drop it: the opening message names it, and then it is gone. With nothing chosen, a missed reminder is dropped.',
        ].join('\n\n'),
    },
    {
        id: 'secondThursday',
        icon: '📆',
        name: 'Same Day Nth Week',
        body: 'The same day of one particular week of each month. You pick the weekday and which week: 1st, 2nd, 3rd, 4th, or Last.',
        more: 'For a reminder that comes on, say, the second Thursday of every month, whatever the date. Pick the week and the weekday. It cannot be used together with Day of First Full Week.',
    },
    {
        id: 'wednesdayAfter',
        icon: '📅',
        name: 'Day of First Full Week',
        body: 'A particular day in the first full week of each month. You pick the weekday and the day.',
        more: 'For a reminder that comes on a set weekday a number of days into the month, such as the Wednesday after the 6th. Pick the weekday and the day. It cannot be used together with Same Day Nth Week.',
    },
];

function casesFor(ids: readonly SheetCaseId[]): OptionCase[] {
    return ids.map((id) => OPTION_CASES.find((one) => one.id === id)).filter(
        (one): one is OptionCase => one != null,
    );
}

/** Turn the kind table's allowed codes into their visible Options rows. */
export function optionCasesForCodes(codes: readonly OptionCaseCode[]): OptionCase[] {
    return casesFor(codes);
}

/**
 * Every case the sheet shows for a reminder: the kind's own, then Flexible
 * where the kind asks it, then "If it is missed" where it is asked.
 */
export function sheetCasesFor(
    codes: readonly OptionCaseCode[],
    asksTiming: boolean,
    asksMissed: boolean,
): OptionCase[] {
    return casesFor([
        ...codes,
        ...(asksTiming ? ['flexible' as const] : []),
        ...(asksMissed ? ['whenMissed' as const] : []),
    ]);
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
    const named = (id: SheetCaseId) => OPTION_CASES.find((one) => one.id === id);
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
    if (!settings.floatsWithPhone) {
        const one = named('timezone');
        if (one) {
            const zone = settings.dueTimeZoneText ?? phoneTimeZone();
            rows.push({
                id: 'timezone',
                icon: one.icon,
                name: one.name,
                value: `Keep this zone · ${zone}`,
            });
        }
    }
    if (settings.weekdayOrdinal != null && settings.ordinalWeekday != null) {
        const one = named('secondThursday');
        if (one) {
            const ordinal =
                settings.weekdayOrdinal === -1 ? 'Last'
                : settings.weekdayOrdinal === 1 ? '1st'
                : settings.weekdayOrdinal === 2 ? '2nd'
                : settings.weekdayOrdinal === 3 ? '3rd'
                : settings.weekdayOrdinal === 4 ? '4th'
                : String(settings.weekdayOrdinal);
            rows.push({
                id: 'secondThursday',
                icon: one.icon,
                name: one.name,
                value: `${ordinal} ${DAY_NAMES[settings.ordinalWeekday]}`,
            });
        }
    }
    if (settings.afterWeekday != null) {
        const one = named('wednesdayAfter');
        if (one) {
            rows.push({
                id: 'wednesdayAfter',
                icon: one.icon,
                name: one.name,
                value: `${DAY_NAMES[settings.afterWeekday]} after ${settings.afterDayCount}`,
            });
        }
    }
    return rows;
}

/**
 * The options chosen on one reminder, one line each: the quick list Edit
 * shows, and Scheduled Reminders' details (Options build sheet, Steps 4 and
 * 5). Only what was opted into is listed; Fixed and Drop it are what a
 * reminder is when nothing is chosen.
 */
export function chosenOptionLines(parts: {
    settings: OptionSettings;
    cases: readonly OptionCase[];
    kind: ReminderKind;
    weeklyTiming?: 'fixed' | 'flexible';
    whenMissed?: WhenMissedCode;
}): string[] {
    const shown = new Set(parts.cases.map((one) => one.id));
    const lines = appliedOptionRows(parts.settings)
        .filter((row) => shown.has(row.id))
        .map((row) => `${row.name}: ${row.value}`);
    if (shown.has('flexible') && parts.weeklyTiming === 'flexible') {
        lines.push('Flexible');
    }
    if (shown.has('whenMissed') && parts.whenMissed !== undefined && parts.whenMissed !== 'drop') {
        lines.push(`If it is missed: ${whenMissedWordsOf(parts.whenMissed, parts.kind).replace(/\.$/, '')}`);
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
        floatsWithPhone: item.floatsWithPhone !== false,
        dueTimeZoneText: item.dueTimeZoneText,
        shadeCalendar: !!item.shadeCalendar,
        weekdayOrdinal: item.weekdayOrdinal,
        ordinalWeekday: item.ordinalWeekday,
        afterWeekday: item.afterWeekday,
        afterDayCount: typeof item.afterDayCount === 'number' ? item.afterDayCount : 6,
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
    if (!settings.floatsWithPhone) {
        out.floatsWithPhone = false;
        out.dueTimeZoneText = settings.dueTimeZoneText;
    } else {
        delete out.floatsWithPhone;
        delete out.dueTimeZoneText;
    }
    delete out.floatDay;
    delete out.shiftedChoice;
    if (settings.weekdayOrdinal != null && settings.ordinalWeekday != null) {
        out.weekdayOrdinal = settings.weekdayOrdinal;
        out.ordinalWeekday = settings.ordinalWeekday;
    } else {
        delete out.weekdayOrdinal;
        delete out.ordinalWeekday;
    }
    if (settings.afterWeekday != null) {
        out.afterWeekday = settings.afterWeekday;
        out.afterDayCount = settings.afterDayCount;
    } else {
        delete out.afterWeekday;
        delete out.afterDayCount;
    }
    return out;
}

export function secondThursdayComplete(s: {
    weekdayOrdinal?: number;
    ordinalWeekday?: number;
}): boolean {
    return s.weekdayOrdinal != null && s.ordinalWeekday != null;
}

export function wednesdayAfterComplete(s: { afterWeekday?: number }): boolean {
    return s.afterWeekday != null;
}

/** True when one weekday bit of the exclusive group is complete. */
export function weekdayPatternComplete(s: {
    weekdayOrdinal?: number;
    ordinalWeekday?: number;
    afterWeekday?: number;
}): boolean {
    return secondThursdayComplete(s) || wednesdayAfterComplete(s);
}

function namedBitComplete(settings: OptionSettings, name: OptionCaseCode): boolean {
    if (name === 'secondThursday') return secondThursdayComplete(settings);
    if (name === 'wednesdayAfter') return wednesdayAfterComplete(settings);
    return false;
}

function namedBitChanged(prev: OptionSettings, next: OptionSettings, name: OptionCaseCode): boolean {
    if (name === 'secondThursday') {
        return next.weekdayOrdinal !== prev.weekdayOrdinal
            || next.ordinalWeekday !== prev.ordinalWeekday;
    }
    if (name === 'wednesdayAfter') {
        return next.afterWeekday !== prev.afterWeekday
            || next.afterDayCount !== prev.afterDayCount;
    }
    return false;
}

function clearNamedBit(settings: OptionSettings, name: OptionCaseCode): OptionSettings {
    if (name === 'secondThursday') {
        return { ...settings, weekdayOrdinal: undefined, ordinalWeekday: undefined };
    }
    if (name === 'wednesdayAfter') {
        return { ...settings, afterWeekday: undefined, afterDayCount: 6 };
    }
    return settings;
}

/** Turn the weekday-pattern group off. */
export function clearExclusiveGroupFields(settings: OptionSettings): OptionSettings {
    return {
        ...settings,
        weekdayOrdinal: undefined,
        ordinalWeekday: undefined,
        afterWeekday: undefined,
        afterDayCount: 6,
    };
}

/**
 * When one name on the table's list becomes complete, clear the others.
 * The list is exclusiveGroupBitsOf of the kind.
 */
export function withExclusiveGroup(
    prev: OptionSettings,
    next: OptionSettings,
    group: readonly OptionCaseCode[] | undefined,
): OptionSettings {
    if (!group || group.length === 0) return next;
    let out = next;
    for (const name of group) {
        if (namedBitComplete(next, name) && namedBitChanged(prev, next, name)) {
            for (const other of group) {
                if (other !== name) out = clearNamedBit(out, other);
            }
            return out;
        }
    }
    return out;
}

/**
 * Write only the one complete exclusive bit. Both complete is neither.
 * The calendar date is the cycle anchor and is independent of this group.
 */
export function applyExclusiveGroupToItem(
    item: ReminderItem,
    settings: OptionSettings,
): ReminderItem {
    const out = { ...item };
    const thursday = secondThursdayComplete(settings);
    const wednesday = wednesdayAfterComplete(settings);
    if (thursday && !wednesday) {
        delete out.afterWeekday;
        delete out.afterDayCount;
        return out;
    }
    if (wednesday && !thursday) {
        delete out.weekdayOrdinal;
        delete out.ordinalWeekday;
        return out;
    }
    delete out.weekdayOrdinal;
    delete out.ordinalWeekday;
    delete out.afterWeekday;
    delete out.afterDayCount;
    return out;
}

/** Strip every live Options field the kind table does not allow. */
export function keepOptionsForCodes(
    item: ReminderItem,
    allowedCodes: readonly OptionCaseCode[],
): ReminderItem {
    const ids = new Set<OptionCaseCode>(allowedCodes);
    const out = { ...item };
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
    if (
        !ids.has('timezone')
        || out.floatsWithPhone !== false
        || typeof out.dueTimeZoneText !== 'string'
        || out.dueTimeZoneText.length === 0
    ) {
        delete out.floatsWithPhone;
        delete out.dueTimeZoneText;
    }
    // The calendar page replaced the shading row, but the saved field stays.
    if (!ids.has('secondThursday')) {
        delete out.weekdayOrdinal;
        delete out.ordinalWeekday;
    }
    if (!ids.has('wednesdayAfter')) {
        delete out.afterWeekday;
        delete out.afterDayCount;
    }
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
