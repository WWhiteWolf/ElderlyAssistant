// Roll a dated item to its next month. A 31st stays the 31st.

import { NO_TIME_HOUR, NO_TIME_MINUTE, dayThatExists } from '../constants/dates.ts';
import { quarterlyStepDaysOf } from '../scheduler/inputshape.ts';
import { withoutWait } from '../scheduler/shown-on-date.ts';
import {
    keepsBirthYearOf,
    quarterlyStepOfItem,
    repeatIntervalCountOf,
    repeatUnitCodeOf,
} from '../scheduler/translators/translate.ts';
import type { ReminderItem } from './reminder-types.ts';

// How far one step goes when there is no day step, as the kinds' table says:
// its unit, a month or a year, and how many of them. Only a kind whose Done
// moves the date is moved, and each of those steps by months or years.
function tableStepOf(kind: ReminderItem['kind']): { years: number; months: number } {
    const unit = repeatUnitCodeOf(kind);
    const count = repeatIntervalCountOf(kind);
    if (count !== undefined && unit === 'year') return { years: count, months: 0 };
    if (count !== undefined && unit === 'month') return { years: 0, months: count };
    throw new Error('Only a kind that steps by months or years has its date moved.');
}

// A 31st stays the 31st. A shorter month still uses the last day that
// exists for that month only.
export function advanceDatedItem(item: ReminderItem, nowMs: number = Date.now()): ReminderItem {
    const hour = typeof item.hour === 'number' ? item.hour : NO_TIME_HOUR;
    const minute = typeof item.minute === 'number' ? item.minute : NO_TIME_MINUTE;
    const anchorDay = typeof item.day === 'number' ? item.day : 1;
    let year = typeof item.year === 'number' ? item.year : new Date(nowMs).getFullYear();
    let month = typeof item.month === 'number' ? item.month : 0;
    const civilClock = (y: number, m: number, day: number) =>
        new Date(y, m, dayThatExists(y, m, day), hour, minute, 0, 0);
    let d = civilClock(year, month, anchorDay);
    const now = new Date(nowMs);
    const dayStep = quarterlyStepDaysOf(quarterlyStepOfItem(item)) ?? 0;
    const tableStep = dayStep > 0 ? undefined : tableStepOf(item.kind);
    do {
        if (tableStep === undefined) {
            d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayStep, hour, minute, 0, 0);
            year = d.getFullYear();
            month = d.getMonth();
        } else {
            // The first of the month the step lands in; the calendar carries
            // the year over.
            const landed = new Date(year + tableStep.years, month + tableStep.months, 1);
            year = landed.getFullYear();
            month = landed.getMonth();
            d = civilClock(year, month, anchorDay);
        }
    } while (d <= now);
    const recoveredBirthYear =
        keepsBirthYearOf(item.kind)
            ? (typeof item.birthYear === 'number'
                ? item.birthYear
                : (typeof item.year === 'number' && item.year < new Date(nowMs).getFullYear()
                    ? item.year
                    : undefined))
            : undefined;
    const rest = withoutWait(item);
    const next = dayStep > 0
        ? { ...rest, year: d.getFullYear(), month: d.getMonth(), day: d.getDate() }
        : { ...rest, year: d.getFullYear(), month: d.getMonth(), day: anchorDay };
    if (typeof recoveredBirthYear === 'number') {
        return { ...next, birthYear: recoveredBirthYear };
    }
    return next;
}
