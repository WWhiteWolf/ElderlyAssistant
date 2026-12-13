// Done's move of the saved date, on the kinds whose Done moves it: Monthly,
// Quarterly, Yearly and Birthdays.

import { civilDayOf } from '../constants/dates.ts';
import type { ShapedItem } from '../scheduler/inputshape.ts';
import { savedDateAfter } from '../scheduler/leadmoments.ts';
import { keepsBirthYearOf } from '../scheduler/translators/translate.ts';
import { birthYearOf } from './birth-year.ts';
import type { ReminderItem } from './reminder-types.ts';

/**
 * The reminder with its saved date moved to the first time after `fire`, the
 * one that is done. Which date that is, is the engine's answer, the same walk
 * the alerts are set from, asked of `shaped`, the item as the tap has already
 * translated it. A reminder with no date has none to move.
 */
export function advanceDatedItem(item: ReminderItem, shaped: ShapedItem, fire: number): ReminderItem {
    const next = savedDateAfter(shaped, fire);
    if (next === null) return item;
    const moved: ReminderItem = { ...item, year: next.year, month: next.month, day: next.day };
    // A year of birth still in the saved year is kept before the year moves.
    const born = keepsBirthYearOf(item.kind) ? birthYearOf(item, civilDayOf(fire).year) : undefined;
    return born === undefined ? moved : { ...moved, birthYear: born };
}
