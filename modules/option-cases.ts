import type { ReminderItem, SavedCustomHoliday } from './reminder-types';
import type { OptionCaseCode } from '../scheduler/inputshape.ts';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type OptionCase = {
    id: OptionCaseCode;
    icon: string;
    name: string;
    body: string;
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

export const OPTION_CASES: OptionCase[] = [
    {
        id: 'holidays',
        icon: '🎉',
        name: 'Holidays',
        body: 'Moves the reminder to the day before or the day after a holiday.',
    },
    {
        id: 'timezone',
        icon: '🌐',
        name: 'Time zone',
        body: 'A named zone for when the reminder should fire, rather than only the phone’s current zone.',
    },
    {
        id: 'secondThursday',
        icon: '📆',
        name: 'Same Day Nth Week',
        body: 'The same day of one particular week of each month. You pick the weekday and which week: 1st, 2nd, 3rd, 4th, or Last.',
    },
    {
        id: 'wednesdayAfter',
        icon: '📅',
        name: 'Day of First Full Week',
        body: 'A particular day in the first full week of each month. You pick the weekday and the day.',
    },
];

function casesFor(ids: readonly OptionCaseCode[]): OptionCase[] {
    return ids.map((id) => OPTION_CASES.find((one) => one.id === id)).filter(
        (one): one is OptionCase => one != null,
    );
}

/** Turn the kind table's allowed codes into their visible Options rows. */
export function optionCasesForCodes(codes: readonly OptionCaseCode[]): OptionCase[] {
    return casesFor(codes);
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
            rows.push({
                id: one.id,
                icon: one.icon,
                name: one.name,
                value: settings.holidayMove === 'before' ? 'Day before' : 'Day after',
            });
        }
    }
    if (!settings.floatsWithPhone) {
        const one = named('timezone');
        if (one) {
            const zone = settings.dueTimeZoneText ?? phoneTimeZone();
            rows.push({
                id: one.id,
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
                id: one.id,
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
                id: one.id,
                icon: one.icon,
                name: one.name,
                value: `${DAY_NAMES[settings.afterWeekday]} after ${settings.afterDayCount}`,
            });
        }
    }
    return rows;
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
