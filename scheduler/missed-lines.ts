// The missed lines a page draws from a reminder's missed days (piece 5a), and
// the words of the "Coming up" line, which shows where they do (piece 6).
//
// Every missed day stays on the record until it is deleted. The newest seven
// misses keep a line each; older days fold into one line in the same bold red,
// such as "Missed 7 more days, Nov 30 to Dec 6" (Patrick, #164-new). This is
// how the page draws the record, not a limit on it. Nothing here touches
// storage or the phone.

import { dateText, sameCalendarDay, twelveHourTimeOf, weekdayDateText } from '../constants/dates.ts';

/** How many missed days keep a line of their own before the rest fold. */
export const MISSED_LINES_OF_THEIR_OWN = 7;

/** One line on a page: the missed days it stands for, and its words. */
export interface MissedLine {
    /** The saved missed days this line deletes, oldest first. */
    days: number[];
    /** "Missed Mon Dec 7", or the folded line's words. */
    words: string;
}

/**
 * The lines for these missed days, newest first. The newest seven keep a
 * line each; the older ones come last, folded into one line. The days are
 * the ones `missedDaysShowing` gives, oldest first.
 */
export function missedLinesOf(days: number[], now: number): MissedLine[] {
    const sorted = days.slice().sort((a, b) => a - b);
    const own = sorted.slice(-MISSED_LINES_OF_THEIR_OWN).reverse();
    const folded = sorted.slice(0, Math.max(0, sorted.length - MISSED_LINES_OF_THEIR_OWN));
    const lines: MissedLine[] = own.map((day) => ({ days: [day], words: `Missed ${weekdayDateText(day, now)}` }));
    if (folded.length === 1) {
        lines.push({ days: folded, words: `Missed 1 more day, ${dateText(folded[0], now)}` });
    } else if (folded.length > 1) {
        const first = dateText(folded[0], now);
        const last = dateText(folded[folded.length - 1], now);
        lines.push({ days: folded, words: `Missed ${folded.length} more days, ${first} to ${last}` });
    }
    return lines;
}

/**
 * The words of the "Coming up" line (piece 6): "Coming up Sat Dec 12, 2:00 PM",
 * the day and time of the appointment or birthday itself, or "Coming up Sat
 * Dec 12" when it has no time (Patrick, #159-new; settled 167-new). The year
 * is added when it is not this year's, as on the missed lines (Patrick,
 * 170-new).
 */
export function comingUpWordsOf(due: number, hasTime: boolean, now: number): string {
    const day = weekdayDateText(due, now);
    return hasTime ? `Coming up ${day}, ${twelveHourTimeOf(due)}` : `Coming up ${day}`;
}

/**
 * The words of the line under a row's name while a snooze is waiting:
 * "Snoozed till: 2:00 PM" today, "Snoozed to Tue Dec 8 at 10:00 AM" another
 * day (#155-new). Whether the line shows is the tree's answer; these are
 * only its words.
 */
export function snoozedTillWordsOf(until: number, now: number): string {
    const time = twelveHourTimeOf(until);
    if (sameCalendarDay(until, now)) return `Snoozed till: ${time}`;
    return `Snoozed to ${weekdayDateText(until, now)} at ${time}`;
}
