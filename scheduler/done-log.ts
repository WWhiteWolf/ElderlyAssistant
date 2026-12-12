// Which day a Done's log line goes under, and whether it carries its due day.
//
// A Done is logged on the day it was tapped, early, on time or late
// (Patrick, 167-new). When the time it marked is on a different day, the line
// carries that day too, as "Due 12/05". Nothing here touches storage.

import { sameCalendarDay } from '../constants/dates.ts';

export interface DoneLogDays {
    /** The day the line goes under: the day Done was tapped. */
    on: number;
    /** The day it was due, when that is a different day; otherwise nothing. */
    due: number | null;
}

export function doneLogDays(marks: number | null, tappedAt: number): DoneLogDays {
    const due = marks !== null && !sameCalendarDay(marks, tappedAt) ? marks : null;
    return { on: tappedAt, due };
}
