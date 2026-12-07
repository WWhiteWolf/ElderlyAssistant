// The missed lines a page draws from a reminder's missed days (piece 5a), and
// the words of the "Coming up" line, which shows where they do (piece 6).
//
// Every missed day stays on the record until it is deleted. The newest seven
// misses keep a line each; older days fold into one line in the same bold red,
// such as "Missed 7 more days, Nov 30 to Dec 6" (Patrick, #164-new). This is
// how the page draws the record, not a limit on it. Nothing here touches
// storage or the phone.

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How many missed days keep a line of their own before the rest fold. */
export const MISSED_LINES_OF_THEIR_OWN = 7;

/** One line on a page: the missed days it stands for, and its words. */
export interface MissedLine {
    /** The saved missed days this line deletes, oldest first. */
    days: number[];
    /** "Missed Mon Dec 7", or the folded line's words. */
    words: string;
}

function yearIfNotThis(when: Date, now: Date): string {
    return when.getFullYear() === now.getFullYear() ? '' : `, ${when.getFullYear()}`;
}

/** "Mon Dec 7", with the year when it is not this year's. */
function dayWords(day: number, now: Date): string {
    const when = new Date(day);
    return `${DAY_NAMES[when.getDay()]} ${MONTH_NAMES[when.getMonth()]} ${when.getDate()}${yearIfNotThis(when, now)}`;
}

/** "Nov 30", with the year when it is not this year's. */
function shortDayWords(day: number, now: Date): string {
    const when = new Date(day);
    return `${MONTH_NAMES[when.getMonth()]} ${when.getDate()}${yearIfNotThis(when, now)}`;
}

/**
 * The lines for these missed days, newest first. The newest seven keep a
 * line each; the older ones come last, folded into one line. The days are
 * the ones `missedDaysShowing` gives, oldest first.
 */
export function missedLinesOf(days: number[], now: number): MissedLine[] {
    const today = new Date(now);
    const sorted = days.slice().sort((a, b) => a - b);
    const own = sorted.slice(-MISSED_LINES_OF_THEIR_OWN).reverse();
    const folded = sorted.slice(0, Math.max(0, sorted.length - MISSED_LINES_OF_THEIR_OWN));
    const lines: MissedLine[] = own.map((day) => ({ days: [day], words: `Missed ${dayWords(day, today)}` }));
    if (folded.length === 1) {
        lines.push({ days: folded, words: `Missed 1 more day, ${shortDayWords(folded[0], today)}` });
    } else if (folded.length > 1) {
        const first = shortDayWords(folded[0], today);
        const last = shortDayWords(folded[folded.length - 1], today);
        lines.push({ days: folded, words: `Missed ${folded.length} more days, ${first} to ${last}` });
    }
    return lines;
}

/** "2:00 PM". */
function timeWords(when: Date): string {
    const hour = when.getHours();
    const twelve = hour % 12 === 0 ? 12 : hour % 12;
    return `${twelve}:${when.getMinutes().toString().padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * The words of the "Coming up" line (piece 6): "Coming up Sat Dec 12, 2:00 PM",
 * the day and time of the appointment or birthday itself, or "Coming up Sat
 * Dec 12" when it has no time (Patrick, #159-new; settled 167-new). The year
 * is added when it is not this year's, as on the missed lines (Patrick,
 * 170-new).
 */
export function comingUpWordsOf(due: number, hasTime: boolean, now: number): string {
    const when = new Date(due);
    const day = dayWords(due, new Date(now));
    return hasTime ? `Coming up ${day}, ${timeWords(when)}` : `Coming up ${day}`;
}
