import { PAGE_LABELS } from '../constants/page-names';
import * as AppGroup from './app-group';
import {
    runDailyReset,
    runScheduler,
    runCycleReset,
} from '../scheduler/scheduler';
import { pushBackChoicesOf } from '../scheduler/banneractions';
import { sameCalendarDay } from '../scheduler/leadmoments';
import { warnIfFull } from '../scheduler/warn';
import {
    quarterlyStepCodeOf,
    quarterlyStepDaysOf,
} from '../scheduler/inputshape';
import {
    translateReminderItems,
    doneActionCodeOf,
    exclusiveGroupBitsOf,
    itemNameOf,
    keepsBirthYearOf,
    asksShortSnoozeMinutesOf,
    hasNoDayOf,
    leftOffCalendarOf,
    livesOnDailyOf,
} from '../scheduler/translators/translate';
export { asksShortSnoozeMinutesOf, doneActionCodeOf, exclusiveGroupBitsOf, hasNoDayOf, itemNameOf, keepsBirthYearOf, leftOffCalendarOf, livesOnDailyOf };
import { shadedDaysInMonth } from '../scheduler/leadmoments';
import { alertActionApplies, alertFireOfItem, alertInFront, comingUpOf, doneOnDate, fireIsLive, isDateOf, liveMissedDay, missedDaysShowing, missedFireOfItem, onDailyToday, rowFireOfItem, skippedThisTimeOf, snoozedLineShows, tickShowsNow, withDoneOnDaily, withEarlyOk, withWait, withoutMissedDays, withoutWait, withSkip } from '../scheduler/shown-on-date';
import { comingUpWordsOf, missedLinesOf, type MissedLine } from '../scheduler/missed-lines';
import type { ClockTimes } from '../scheduler/leadmoments';
export { withoutMissedDays };
export type { MissedLine };
import type { ReminderItem, ReminderKind } from './reminder-types';
import { advanceDatedItem } from './advance-dated-item';
import { historyKeyFor, takeBackMissedLine, writeHistoryEntry } from './history-log';
import { doneLogDays } from '../scheduler/done-log';
import {
    changeSavedReminderItems,
    readSavedReminderItems,
    type SavedReminderListRead,
} from './reminder-list-storage';
export { advanceDatedItem };

const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

export type { LeadReminder, ReminderItem, ReminderKind } from './reminder-types';
export {
    quarterlyStepCodeOf,
    quarterlyStepDaysOf,
    QUARTERLY_STEP_CHIPS,
} from '../scheduler/inputshape';
export type { QuarterlyStepCode } from '../scheduler/inputshape';

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The tag on a visitor's Daily label. A kind with none is never tagged. */
export const FROM_PAGE: Partial<Record<ReminderKind, string>> = {
    weekly: `from ${PAGE_LABELS.weekly}`,
    monthly: `from ${PAGE_LABELS.monthly}`,
    quarterly: `from ${PAGE_LABELS.quarterly}`,
    yearly: `from ${PAGE_LABELS.yearly}`,
    appointments: `from ${PAGE_LABELS.appointments}`,
    birthdays: `from ${PAGE_LABELS.birthdays}`,
};

export function hourMinuteOf(saved: { hour?: number | null; minute?: number | null }): { hour?: number; minute?: number } {
    if (typeof saved.hour === 'number' && typeof saved.minute === 'number') {
        return { hour: saved.hour, minute: saved.minute };
    }
    return {};
}

/** True when this reminder's alert has come and is there to snooze. */
export function canSnoozeNow(item: ReminderItem): boolean {
    return alertInFront(item, Date.now(), 'list') !== null;
}

export type SnoozeChoice = {
    label: string;
    stampAt: (now: number) => number;
};

/** Snooze distances from the banner set the table already gave this item. */
export function snoozeChoicesOf(item: ReminderItem): SnoozeChoice[] {
    const shaped = translateReminderItems([item], Date.now())[0];
    if (!shaped?.bannerButtonsCode) return [];
    return pushBackChoicesOf(shaped.bannerButtonsCode, item).map((choice) => ({
        label: choice.buttonTitle,
        stampAt: choice.stampAt,
    }));
}

/**
 * The time an alert's Skip finishes, which Skip stamps so the engine arms the
 * next: the time the alert that spoke at `firedAt` belongs to. The tree's
 * calendar works it out, holiday moves and a flexible Weekly included
 * (piece 5b). Only a reminder that repeats can be skipped.
 */
export function thisCycleDueStamp(item: ReminderItem, firedAt: number = Date.now()): number | undefined {
    const shaped = translateReminderItems([item], firedAt)[0];
    if (!shaped?.repeatUnitCode || !shaped.hasDueTimeBit) return undefined;
    return alertFireOfItem(item, firedAt) ?? undefined;
}

// Roll the day and the week first, then preserve whether the one saved list
// could be read. A list page needs that distinction so an unknown list is not
// drawn as a successfully empty page.
export async function readReminderItems(): Promise<SavedReminderListRead> {
    await runDailyReset();
    await runCycleReset();
    return readSavedReminderItems();
}

// Item lookups that cannot act without a known item keep their existing
// no-op array. List pages use readReminderItems so they can show the failure.
export async function loadReminderItems(): Promise<ReminderItem[]> {
    const saved = await readReminderItems();
    return saved.failed ? [] : saved.items;
}

// Publish the app-facing side effects after the physical list transaction has
// released its queue. Siri's voice list is the daily items on this same list.
async function publishReminderItems(items: ReminderItem[]): Promise<void> {
    const daily = items.filter((one) => one.kind === 'daily');
    AppGroup.setDailyItems(daily.map((one) => ({ id: one.id, label: one.label })));
    warnIfFull(await runScheduler());
}

// One app-facing door for every change. Finish any rollover first, apply the
// patch to the latest list inside the neutral storage queue, release that
// queue, and only then publish Daily names and run the scheduler.
export async function applyReminderChange(
    patch: (items: ReminderItem[]) => ReminderItem[],
): Promise<ReminderItem[]> {
    await runDailyReset();
    await runCycleReset();
    const next = await changeSavedReminderItems(patch);
    await publishReminderItems(next);
    return next;
}

export type SnoozeReminderResult = {
    items: ReminderItem[];
    item: ReminderItem;
};

// One app-facing Snooze door. The delay starts at the tap. The page supplies
// only the item and the chosen delay. When there is no alert to snooze any
// more, nothing changes and the answer is null.
export async function snoozeReminder(
    id: string,
    stampAt: SnoozeChoice['stampAt'],
    now: number = Date.now(),
): Promise<SnoozeReminderResult | null> {
    let changed: ReminderItem | undefined;
    const items = await applyReminderChange((list) => list.map((one) => {
        if (one.id !== id) return one;
        const waited = withWait(one, stampAt(now), now, 'list');
        if (waited !== one) changed = waited;
        return waited;
    }));
    return changed === undefined ? null : { items, item: changed };
}

// The logs live in their own file, so the morning roll can write a missed
// day (piece 5a). The pages still reach them here.
export { historyKeyFor, writeHistoryEntry };

/**
 * Where Done was tapped: an alert, with when it spoke; a row; or a missed
 * line, with its day (piece 5b). Siri's Done is a row's.
 */
export type DoneFrom = { alertFiredAt: number } | { row: true } | { missedDay: number };

/** The time a Done from here marks. */
function marksOf(item: ReminderItem, from: DoneFrom, tappedAt: number): number | null {
    if ('alertFiredAt' in from) return alertFireOfItem(item, from.alertFiredAt);
    if ('missedDay' in from) return missedFireOfItem(item, from.missedDay);
    return rowFireOfItem(item, tappedAt);
}

/**
 * The one door for Done: a row, an alert, and Siri all come here (piece 5b).
 *
 * Done marks the one it was tapped on (Patrick, #151-new): a row the time it
 * shows, an alert its own time, whatever time it is tapped. A late Done is
 * taken, not missed: the missed day comes off the record and its "Missed"
 * line comes off the log. A Done on a time whose next one has already come
 * due, or older than a Done already saved, only does that, and leaves the
 * newer time as it was.
 *
 * The log line carries the time it was tapped, under the day it was tapped,
 * early, on time or late. When the time it marked is on another day, the
 * line carries that day too (Patrick, 167-new). The history key is
 * the caller's, so Daily still logs a visitor on Daily. If the item lives on
 * another page, that page's log is written as well.
 */
export async function markReminderDone(
    id: string,
    historyKey: string | null,
    from: DoneFrom,
    tappedAt: number = Date.now(),
): Promise<void> {
    const items = await loadReminderItems();
    const item = items.find((one) => one.id === id);
    if (!item) return;
    const marks = marksOf(item, from, tappedAt);
    const tapped = new Date(tappedAt);
    const clockTime = tapped.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false });
    const logged = doneLogDays(marks, tappedAt);
    const logDay = new Date(logged.on);
    const dueDay = logged.due === null ? undefined : new Date(logged.due);
    const wasMissed = marks !== null && (item.missedDays ?? []).some((day) => sameCalendarDay(day, marks));
    if (historyKey) {
        await writeHistoryEntry(historyKey, clockTime, item.label, '', logDay, dueDay);
    }
    const ownKey = historyKeyFor(item.kind);
    if (ownKey && ownKey !== historyKey) {
        await writeHistoryEntry(ownKey, clockTime, item.label, '', logDay, dueDay);
    }
    if (wasMissed && ownKey) {
        await takeBackMissedLine(ownKey, item.label, new Date(marks));
    }
    await applyReminderChange((list) => list.map((one) => {
        if (one.id !== id) return one;
        const missTakenBack = marks === null ? one : withoutMissedDays(one, [marks]);
        if (!doneTakesThisTime(one, marks, tappedAt)) return missTakenBack;
        return withDoneOnDaily(missTakenBack, markedDone(missTakenBack, marks, tappedAt), tappedAt);
    }));
}

/**
 * The one door for Skip: an alert and the Snooze pop-up both come here
 * (piece 5b). Skip finishes the time the alert that spoke at `firedAt`
 * belongs to; from the page that is the live firing, so `firedAt` is the tap.
 * It saves the same stamp either way, and changes nothing when the tree says
 * that time is already dealt with or the reminder does not repeat.
 *
 * A Skip is logged exactly like a Done (Patrick, 167-new): under the day it
 * was tapped, with the time it was tapped, and the day it was due when that
 * differs. A skipped time is not missed, so its missed day comes off the
 * record and its "Missed" line off the log. The line goes on the reminder's
 * own page log only, never on Daily's for a visitor (Patrick, #148-new).
 * The skipped item, or nothing.
 */
export async function skipReminder(
    id: string,
    firedAt: number,
    tappedAt: number = Date.now(),
): Promise<ReminderItem | null> {
    let skipped: { item: ReminderItem; stamp: number } | null = null;
    await applyReminderChange((list) => list.map((current) => {
        if (current.id !== id || !alertActionApplies(current, 'skip', firedAt, tappedAt)) return current;
        const stamp = thisCycleDueStamp(current, firedAt);
        if (stamp === undefined) return current;
        skipped = { item: current, stamp };
        return withSkip(current, stamp);
    }));
    // Set inside the change above, so it is read back through a cast.
    const done = skipped as { item: ReminderItem; stamp: number } | null;
    if (done === null) return null;
    const { item, stamp } = done;
    const ownKey = historyKeyFor(item.kind);
    if (ownKey) {
        const clockTime = new Date(tappedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false });
        const logged = doneLogDays(stamp, tappedAt);
        const dueDay = logged.due === null ? undefined : new Date(logged.due);
        await writeHistoryEntry(ownKey, clockTime, item.label, 'Skipped', new Date(logged.on), dueDay);
        if ((item.missedDays ?? []).some((day) => sameCalendarDay(day, stamp))) {
            await takeBackMissedLine(ownKey, item.label, new Date(stamp));
        }
    }
    return item;
}

/** True when Skip has a time to finish: Skip sits in the Snooze pop-up then. */
/**
 * Write down an OK tapped on an ahead-of-time alert (piece 6), so its "Coming
 * up" line clears. The alert's own set says whether it was ahead of time; an
 * OK on any other alert changes nothing and saves nothing. It works with the
 * app left closed, as Skip does.
 */
export async function recordEarlyOk(id: string, firedAt: number, buttonsCode: string): Promise<void> {
    const items = await loadReminderItems();
    const item = items.find((one) => one.id === id);
    if (!item || withEarlyOk(item, firedAt, buttonsCode) === item) return;
    await applyReminderChange((list) => list.map((one) =>
        one.id === id ? withEarlyOk(one, firedAt, buttonsCode) : one));
}

export function canSkipNow(item: ReminderItem): boolean {
    return thisCycleDueStamp(item, Date.now()) !== undefined;
}

/** The missed day whose line carries Done and Snooze now, or nothing (piece 5b). */
export function liveMissedDayNow(item: ReminderItem): number | null {
    return liveMissedDay(item, Date.now());
}

/**
 * True when Done saves its tick on this time. Not when the time's next one
 * has come due, nor when a Done already saved marks a later time: then the
 * newer one stays as it is, and only the miss is taken back.
 */
function doneTakesThisTime(one: ReminderItem, marks: number | null, now: number): boolean {
    if (marks === null) return true;
    if (doneActionCodeOf(one.kind) !== 'thisCycle') return true;
    if (!fireIsLive(one, marks, now)) return false;
    const saved = one.completed ? one.doneFor ?? one.doneAt : undefined;
    return saved === undefined || saved <= marks || sameCalendarDay(saved, marks);
}

/** The item with Done applied, by its kind's Done word. */
function markedDone(one: ReminderItem, marks: number | null, now: number): ReminderItem {
    const doneActionCode = doneActionCodeOf(one.kind);
    if (doneActionCode === 'advanceDate') {
        const prior =
            typeof one.year === 'number'
            && typeof one.month === 'number'
            && typeof one.day === 'number'
                ? { priorYear: one.year, priorMonth: one.month, priorDay: one.day }
                : {};
        return { ...advanceDatedItem({ ...one, ...prior }), completed: true, doneAt: now, doneOrSnoozedAt: now };
    }
    // Every kind saves the Done time. Nothing wipes the ticks: the tree
    // reads this time to say how long the tick shows (#156-new). On a
    // Weekly it also says which fire the Done covers, and a visitor done
    // today stays on Daily (#148-new). The tap time is also kept apart from
    // the tick: a missed line held until the next one comes goes once the
    // new one is marked Done (piece 5a). The time it marked is kept, so the
    // tree reads which one Done was for rather than guessing (piece 5b).
    const marked = marks === null ? {} : { doneFor: marks };
    return { ...withoutWait(one), completed: true, doneAt: now, ...marked, doneOrSnoozedAt: now };
}

export function isTodayDate(item: ReminderItem) {
    return isDateOf(item, new Date());
}

export function shownOnDaily(item: ReminderItem) {
    return onDailyToday(item, Date.now());
}

/** The row's ✓: the tree says whether the Done tick still shows (#156-new). */
export function tickShowsOnRow(item: ReminderItem): boolean {
    return tickShowsNow(item, Date.now());
}

/**
 * The missed lines this reminder shows now, newest first, the newest seven
 * misses and then one folded line (piece 5a). The tree says which days still show.
 */
export function missedLinesNow(item: ReminderItem): MissedLine[] {
    const now = Date.now();
    return missedLinesOf(missedDaysShowing(item, now), now);
}

/**
 * The words of the "Coming up" line this reminder shows now, or nothing
 * (piece 6). The tree says whether it shows; the clock times are Settings'
 * morning, midday and evening, which place an early reminder with no time.
 */
export function comingUpLineNow(item: ReminderItem, clockTimes: ClockTimes): string | null {
    const now = Date.now();
    const due = comingUpOf(item, now, clockTimes);
    if (due === null) return null;
    const hasTime = typeof item.hour === 'number' && typeof item.minute === 'number';
    return comingUpWordsOf(due, hasTime, now);
}

/** Done covers today: the word Done on a visitor on Daily (#156-new). */
export function doneToday(item: ReminderItem): boolean {
    return doneOnDate(item, new Date());
}

/** The days this item falls on in the month, from the engine's own calendar. */
export function shadedDaysForItem(item: ReminderItem, year: number, month: number): number[] {
    const shaped = translateReminderItems([item], Date.now())[0];
    if (!shaped) return [];
    return shadedDaysInMonth(shaped, year, month);
}

const DAILY_KIND_RANK: Record<ReminderKind, number> = {
    daily: 0,
    weekly: 2,
    monthly: 3,
    quarterly: 4,
    yearly: 5,
    appointments: 6,
    birthdays: 7,
    bucketlist: 8,
};

export function sortDailyVisible(items: ReminderItem[]): ReminderItem[] {
    return items
        .filter(shownOnDaily)
        .slice()
        .sort((a, b) => DAILY_KIND_RANK[a.kind] - DAILY_KIND_RANK[b.kind]);
}

export function placeKind(
    items: ReminderItem[],
    kind: ReminderKind,
    nextVisible: ReminderItem[],
): ReminderItem[] {
    let i = 0;
    return items.map((item) => (item.kind === kind ? nextVisible[i++] : item));
}

export function dragKindTo(
    items: ReminderItem[],
    kind: ReminderKind,
    fromId: string,
    toIndex: number,
): ReminderItem[] {
    const vis = items.filter((one) => one.kind === kind);
    const from = vis.findIndex((one) => one.id === fromId);
    if (from < 0 || toIndex < 0 || toIndex >= vis.length || from === toIndex) return items;
    const next = [...vis];
    const [moved] = next.splice(from, 1);
    next.splice(toIndex, 0, moved);
    return placeKind(items, kind, next);
}

export function placeVisible(
    items: ReminderItem[],
    nextVisible: ReminderItem[],
): ReminderItem[] {
    let i = 0;
    return items.map((item) => (shownOnDaily(item) ? nextVisible[i++] : item));
}

export function dragVisibleTo(
    items: ReminderItem[],
    fromId: string,
    toIndex: number,
): ReminderItem[] {
    const vis = sortDailyVisible(items);
    const from = vis.findIndex((one) => one.id === fromId);
    if (from < 0 || toIndex < 0 || toIndex >= vis.length || from === toIndex) return items;
    const next = [...vis];
    const [moved] = next.splice(from, 1);
    next.splice(toIndex, 0, moved);
    return placeVisible(items, next);
}

export function format12Hour(h: number, m: number) {
    const period = h < 12 ? 'AM' : 'PM';
    let hr = h % 12;
    if (hr === 0) hr = 12;
    return `${hr}:${m.toString().padStart(2, '0')} ${period}`;
}

export function formatItemWhen(item: ReminderItem): string {
    const time =
        typeof item.hour === 'number' && typeof item.minute === 'number'
            ? format12Hour(item.hour, item.minute)
            : '';
    if (item.kind === 'weekly' && typeof item.day === 'number') {
        return time ? `${DAY_NAMES[item.day]} ${time}` : DAY_NAMES[item.day];
    }
    const shaped = translateReminderItems([item], Date.now())[0];
    const weekday = shaped?.repeatWeekdayList?.[0];
    if (
        (item.kind === 'monthly' || item.kind === 'quarterly' || item.kind === 'yearly')
        && weekday
        && typeof weekday.weekdayOrdinalCount === 'number'
    ) {
        const ordinal =
            weekday.weekdayOrdinalCount === -1 ? 'Last'
            : weekday.weekdayOrdinalCount === 1 ? '1st'
            : weekday.weekdayOrdinalCount === 2 ? '2nd'
            : weekday.weekdayOrdinalCount === 3 ? '3rd'
            : weekday.weekdayOrdinalCount === 4 ? '4th'
            : String(weekday.weekdayOrdinalCount);
        const day = DAY_NAMES[weekday.weekdayNumber] ?? '';
        return time ? `${ordinal} ${day} · ${time}` : `${ordinal} ${day}`;
    }
    if (
        (item.kind === 'monthly' || item.kind === 'quarterly' || item.kind === 'yearly')
        && weekday
        && typeof shaped.repeatAfterDayCount === 'number'
    ) {
        const day = DAY_NAMES[weekday.weekdayNumber] ?? '';
        const after = shaped.repeatAfterDayCount;
        return time ? `${day} after ${after} · ${time}` : `${day} after ${after}`;
    }
    if (
        (item.kind === 'monthly' || item.kind === 'quarterly' || item.kind === 'yearly' || item.kind === 'appointments' || item.kind === 'birthdays')
        && typeof item.month === 'number'
        && typeof item.day === 'number'
        && typeof item.year === 'number'
    ) {
        const shownDay = Math.min(item.day, daysInMonth(item.year, item.month));
        const date = `${MONTH_NAMES[item.month]} ${shownDay}, ${item.year}`;
        return time ? `${date} · ${time}` : date;
    }
    return time;
}

/** The short line under a row's name: Skipped, or the time it is snoozed till. */
export function snoozeLineOf(item: ReminderItem): string | null {
    const now = Date.now();
    if (skippedThisTimeOf(item, now)) return 'Skipped';
    if (!snoozedLineShows(item, now) || item.snoozedUntil == null) return null;
    const when = new Date(item.snoozedUntil);
    const time = format12Hour(when.getHours(), when.getMinutes());
    const today = new Date(now);
    const sameDay =
        when.getFullYear() === today.getFullYear()
        && when.getMonth() === today.getMonth()
        && when.getDate() === today.getDate();
    if (sameDay) return `Snoozed till: ${time}`;
    const day = `${DAY_NAMES[when.getDay()]} ${MONTH_NAMES[when.getMonth()]} ${when.getDate()}`;
    const withYear = when.getFullYear() === today.getFullYear()
        ? day
        : `${day}, ${when.getFullYear()}`;
    return `Snoozed to ${withYear} at ${time}`;
}
