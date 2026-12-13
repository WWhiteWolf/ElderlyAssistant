import AsyncStorage from '@react-native-async-storage/async-storage';
import { PAGE_LABELS } from '../constants/page-names';
import { DAY_NAMES, fullDateText, sameCalendarDay, twelveHourTime, weekdayDateText } from '../constants/dates';
import {
    runDailyReset,
    runScheduler,
    runCycleReset,
} from '../scheduler/scheduler';
import { warnIfFull } from '../scheduler/warn';
import {
    translateReminderItem,
    doneActionCodeOf,
    itemNameOf,
    keepsBirthYearOf,
    hasNoDayOf,
    leftOffCalendarOf,
    livesOnDailyOf,
} from '../scheduler/translators/translate';
export { doneActionCodeOf, hasNoDayOf, itemNameOf, keepsBirthYearOf, leftOffCalendarOf, livesOnDailyOf };
import { shadedDaysInMonth } from '../scheduler/leadmoments';
import { alertFireOfItem, alertInFront, comingUpOf, doneOnDate, isDateOf, liveMissedDay, missedDaysShowing, onDailyToday, pushBackChoicesNow, rowFireOfItem, skippedThisTimeOf, snoozedLineShows, tickShowsNow, withEarlyOk, withoutMissedDays, type PushBack, type PushBackChoice, type TapPlace } from '../scheduler/shown-on-date';
import { comingUpWordsOf, missedLinesOf, type MissedLine } from '../scheduler/missed-lines';
import type { ClockTimes } from '../scheduler/leadmoments';
export { withoutMissedDays };
export type { MissedLine };
import type { ReminderItem, ReminderKind } from './reminder-types';
import { reminderLogs, type TapWord } from './history-log';
import { doneTapped, pushBackTapped, skipTapped, type Tapped } from './taps';
import {
    changeSavedReminderItems,
    readSavedReminderItems,
    takeReminderListTurn,
    type SavedReminderListRead,
} from './reminder-list-storage';
import { mergeWith, replaceWith, type CheckedBackup } from './backup-restore';
import { loadEnteredHolidayDates } from './options/holidays/holiday-dates';

export type { LeadReminder, ReminderItem, ReminderKind } from './reminder-types';
export {
    quarterlyStepDaysOf,
    QUARTERLY_STEP_CHIPS,
} from '../scheduler/inputshape';
export type { QuarterlyStepCode } from '../scheduler/inputshape';

/** The tag on a visitor's Daily label. A kind with none is never tagged. */
export const FROM_PAGE: Partial<Record<ReminderKind, string>> = {
    weekly: `from ${PAGE_LABELS.weekly}`,
    monthly: `from ${PAGE_LABELS.monthly}`,
    quarterly: `from ${PAGE_LABELS.quarterly}`,
    yearly: `from ${PAGE_LABELS.yearly}`,
    appointments: `from ${PAGE_LABELS.appointments}`,
    birthdays: `from ${PAGE_LABELS.birthdays}`,
};

/** True when this reminder's alert has come and is there to snooze. */
export function canSnoozeNow(item: ReminderItem): boolean {
    return alertInFront(item, Date.now(), 'list') !== null;
}

export type SnoozeChoice = PushBackChoice;

/** The Snooze pop-up's choices now: each one the save will take. */
export function snoozeChoicesOf(item: ReminderItem): SnoozeChoice[] {
    return pushBackChoicesNow(item, Date.now());
}

/** The time the row shows now: the one its Done marks. The row hands it to `markReminderDone`. */
export function rowTimeNow(item: ReminderItem): number | null {
    return rowFireOfItem(item, Date.now());
}

/** The time the Snooze pop-up acts on, read as it is opened and handed to its doors. */
export function snoozeTimeNow(item: ReminderItem): number | null {
    return alertFireOfItem(item, Date.now());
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

// Bring the phone's alerts up to date, and say so when they do not all fit.
async function setAlerts(): Promise<void> {
    warnIfFull(await runScheduler());
}

// One app-facing door for every change. Finish any rollover first, apply the
// patch to the latest list inside the neutral storage queue, release that
// queue, and only then run the scheduler. `afterSave` is what else the change
// writes, such as its log line: it waits until the list is saved, so nothing
// is logged that was not saved, and the phone's reminders are brought up to
// date even when it fails.
export async function applyReminderChange(
    patch: (items: ReminderItem[]) => ReminderItem[],
    afterSave: () => Promise<void> = async () => {},
): Promise<ReminderItem[]> {
    await runDailyReset();
    await runCycleReset();
    const next = await changeSavedReminderItems(patch);
    try {
        await afterSave();
    } finally {
        await setAlerts();
    }
    return next;
}

/**
 * The one app-facing door for putting a backup in place of what is on the
 * phone. What it does, and in what order, is in `modules/backup-restore.ts`.
 */
export function replaceFromBackup(backup: CheckedBackup): Promise<boolean> {
    return replaceWith(backup, Date.now(), {
        rollDay: runDailyReset,
        inListTurn: takeReminderListTurn,
        storage: AsyncStorage,
        readHolidayDates: () => loadEnteredHolidayDates(AsyncStorage),
        setAlerts,
    });
}

/** The one app-facing door for adding what a backup has and the phone does not. */
export function mergeFromBackup(backup: CheckedBackup): ReturnType<typeof mergeWith> {
    return mergeWith(backup, applyReminderChange);
}

export type SnoozeReminderResult = {
    items: ReminderItem[];
    item: ReminderItem;
};

// One app-facing door for Snooze and Delay: the list's pop-up and an alert
// both come here. The push starts at the tap, on the time `due` names. When
// that time is dealt with, there is no alert to push back any more, or the
// choice is no longer taken, nothing changes and the answer is null.
export async function snoozeReminder(
    id: string,
    push: PushBack,
    due: number | null,
    tap: TapPlace,
    now: number = Date.now(),
): Promise<SnoozeReminderResult | null> {
    let changed: ReminderItem | undefined;
    const items = await applyReminderChange((list) => list.map((one) => {
        if (one.id !== id) return one;
        const waited = pushBackTapped(one, due, push, now, tap);
        if (waited === null) return one;
        changed = waited;
        return waited;
    }));
    return changed === undefined ? null : { items, item: changed };
}

/**
 * The one way a Done or a Skip is saved: the reminder is changed, and the
 * line goes on its own page's log only when the tap was taken.
 */
async function saveTap(
    id: string,
    tapOf: (item: ReminderItem) => Tapped | null,
    what: TapWord,
    tappedAt: number,
): Promise<void> {
    const taken: { before: ReminderItem; fire: number | null }[] = [];
    await applyReminderChange(
        (list) => list.map((one) => {
            const tapped = one.id === id ? tapOf(one) : null;
            if (tapped === null) return one;
            taken.push({ before: one, fire: tapped.fire });
            return tapped.item;
        }),
        async () => {
            for (const { before, fire } of taken) await reminderLogs.logTap(before, fire, what, tappedAt);
        },
    );
}

/**
 * The one door for Done: a row, a missed line and an alert all come here,
 * each with the time it is for. What Done does, and when a tap is
 * not taken, is in `modules/taps.ts`.
 */
export function markReminderDone(id: string, due: number | null, tap: TapPlace, tappedAt: number = Date.now()): Promise<void> {
    return saveTap(id, (one) => doneTapped(one, due, tappedAt, tap), 'done', tappedAt);
}

/**
 * The one door for Skip: an alert and the Snooze pop-up both come here,
 * each with the time it is for.
 */
export function skipReminder(id: string, due: number | null, tap: TapPlace, tappedAt: number = Date.now()): Promise<void> {
    return saveTap(id, (one) => skipTapped(one, due, tappedAt, tap), 'skipped', tappedAt);
}

/**
 * Write down an OK tapped on an early reminder (piece 6), so its "Coming
 * up" line clears. The alert's own mark says whether it was an early reminder; an
 * OK on any other alert changes nothing and saves nothing. It works with the
 * app left closed, as Skip does.
 */
export async function recordEarlyOk(id: string, firedAt: number, earlyReminderBit: boolean): Promise<void> {
    const items = await loadReminderItems();
    const item = items.find((one) => one.id === id);
    if (!item || withEarlyOk(item, firedAt, earlyReminderBit) === item) return;
    await applyReminderChange((list) => list.map((one) =>
        one.id === id ? withEarlyOk(one, firedAt, earlyReminderBit) : one));
}

/** True when Skip on this time would be taken: Skip sits in the Snooze pop-up then. */
export function canSkipNow(item: ReminderItem, due: number | null): boolean {
    return skipTapped(item, due, Date.now(), 'list') !== null;
}

/** The missed day whose line carries Done and Snooze now, or nothing (piece 5b). */
export function liveMissedDayNow(item: ReminderItem): number | null {
    return liveMissedDay(item, Date.now());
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
    return shadedDaysInMonth(translateReminderItem(item), year, month);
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

export function formatItemWhen(item: ReminderItem): string {
    const time =
        typeof item.hour === 'number' && typeof item.minute === 'number'
            ? twelveHourTime(item.hour, item.minute)
            : '';
    if (item.kind === 'weekly' && typeof item.day === 'number') {
        return time ? `${DAY_NAMES[item.day]} ${time}` : DAY_NAMES[item.day];
    }
    const shaped = translateReminderItem(item);
    const weekday = shaped.repeatWeekdayList?.[0];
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
        const date = fullDateText(item.year, item.month, item.day);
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
    const time = twelveHourTime(when.getHours(), when.getMinutes());
    if (sameCalendarDay(item.snoozedUntil, now)) return `Snoozed till: ${time}`;
    return `Snoozed to ${weekdayDateText(when, new Date(now))} at ${time}`;
}
