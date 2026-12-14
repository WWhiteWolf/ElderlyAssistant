import { PAGE_LABELS } from '../constants/page-names';
import { DAY_NAMES, fullDateText, sameCalendarDay, twelveHourTime, weekdayDateText } from '../constants/dates';
import {
    runDailyReset,
    runScheduler,
    runCycleReset,
} from '../scheduler/scheduler';
import { warnIfFull } from '../scheduler/warn';
import { BANNER_ACTION_DEFINITIONS } from '../scheduler/banneractions';
import {
    translateReminderItem,
    doneActionCodeOf,
    itemNameOf,
    keepsBirthYearOf,
    hasNoDayOf,
    leftOffCalendarOf,
    livesOnDailyOf,
} from '../scheduler/translators/translate';
import { shadedDaysInMonth } from '../scheduler/leadmoments';
import { alertFireOfItem, alertInFront, comingUpOf, doneOnDate, isDateOf, liveMissedDay, missedDaysShowing, onDailyToday, pushBackChoicesNow, rowDateOf, rowFireOfItem, skippedThisTimeOf, snoozedLineShows, tickShowsNow, withEarlyOk, withoutMissedDays, type PushBack, type PushBackChoice, type TapPlace } from '../scheduler/shown-on-date';
import { comingUpWordsOf, missedLinesOf, type MissedLine } from '../scheduler/missed-lines';
import type { ClockTimes } from '../scheduler/leadmoments';
import type { ReminderItem, ReminderKind } from './reminder-types';
import { reminderLogs, type TapWord } from './history-log';
import { doneTapped, pushBackTapped, skipTapped, unchecked, type Tapped } from './taps';
import {
    changeSavedReminderItems,
    onSavedReminderItemsChange,
    readSavedReminderItems,
    takeReminderListTurn,
    type SavedReminderListRead,
} from './reminder-list-storage';
import { mergeWith, replaceWith, type CheckedBackup } from './backup-restore';
import { changeNotSaved, logLineNotSaved, savedOrSaid, tapOn } from './not-saved';
import { phoneStorage } from './phone-storage';
import { loadEnteredHolidayDates } from './options/holidays/holiday-dates';

export { doneActionCodeOf, hasNoDayOf, itemNameOf, keepsBirthYearOf, leftOffCalendarOf, livesOnDailyOf };
export { withoutMissedDays };
export type { MissedLine, SavedReminderListRead };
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

/**
 * The saved reminders, with the day rolled over and what has run its time
 * cleared first. A page reads them through `components/SavedReminders.tsx`.
 */
export async function readReminderItems(): Promise<SavedReminderListRead> {
    await runDailyReset();
    await runCycleReset();
    return readSavedReminderItems();
}

/**
 * Hear the saved reminders after each change to them, or after one that failed.
 * Gives back the way to stop. It only reads: rolling the day is a change too,
 * and would be heard again without end.
 */
export function onRemindersChange(heard: (saved: SavedReminderListRead) => void): () => void {
    return onSavedReminderItemsChange(() => void readSavedReminderItems().then(heard));
}

/**
 * Bring the phone's alerts up to date, and say so when they do not all fit. A
 * Settings time or a typed holiday date, once saved, only needs this.
 */
export async function setAlerts(): Promise<void> {
    warnIfFull(await runScheduler());
}

// One change to the saved list. Any rollover is finished first, then the patch
// is applied to the latest list inside the neutral storage queue. It throws
// when the list cannot be read or saved, so only the doors below use it.
async function changeReminders(
    patch: (items: ReminderItem[]) => ReminderItem[],
): Promise<ReminderItem[]> {
    await runDailyReset();
    await runCycleReset();
    return changeSavedReminderItems(patch);
}

/**
 * The app-facing door for a change: the list is saved, and then the phone's
 * alerts are set from it. One that cannot be saved is said, as `what`. The
 * answer is whether it was saved; a page showing the list hears of the change
 * by itself. The patch is run again for each Try Again, on the list as it
 * is then. `alongside` is what else is saved once the list is, such as a log
 * line; it does not hold up the alerts.
 */
export async function applyReminderChange(
    patch: (items: ReminderItem[]) => ReminderItem[],
    what?: string,
    alongside: () => Promise<unknown> = async () => {},
): Promise<boolean> {
    const saved = await savedOrSaid(() => changeReminders(patch), changeNotSaved(what));
    if (saved) await Promise.all([setAlerts(), alongside()]);
    return saved;
}

/**
 * The one app-facing door for putting a backup in place of what is on the
 * phone. What it does, and in what order, is in `modules/backup-restore.ts`.
 */
export function replaceFromBackup(backup: CheckedBackup): Promise<boolean> {
    return replaceWith(backup, Date.now(), {
        rollDay: runDailyReset,
        inListTurn: takeReminderListTurn,
        storage: phoneStorage,
        readHolidayDates: () => loadEnteredHolidayDates(phoneStorage),
        setAlerts,
    });
}

/**
 * The one app-facing door for adding what a backup has and the phone does not.
 * The Backup page says what happened, so a failure is not said here.
 */
export async function mergeFromBackup(backup: CheckedBackup): ReturnType<typeof mergeWith> {
    const outcome = await mergeWith(backup, changeReminders);
    if (outcome === 'merged') await setAlerts();
    return outcome;
}

// The doors for a tap. Each acts on the time `due` names. A Done or a Skip
// keeps the time it was tapped, however late a Try Again saves it. A push-back
// counts from when it is saved, or a short one could be over by then.
// `what` is how an alert's button says which tap was not saved, since the
// person may see the message long after. A tap on a page needs none.

// One app-facing door for Snooze and Delay: the list's pop-up and an alert
// both come here. When that time is dealt with, there is no alert to push back
// any more, the choice is no longer taken, or it could not be saved, the
// answer is null; otherwise it is the reminder as it was saved.
export async function snoozeReminder(
    id: string,
    push: PushBack,
    due: number | null,
    tap: TapPlace,
    what?: string,
): Promise<ReminderItem | null> {
    let changed: ReminderItem | null = null;
    const saved = await applyReminderChange((list) => {
        changed = null;
        return list.map((one) => {
            if (one.id !== id) return one;
            const waited = pushBackTapped(one, due, push, Date.now(), tap);
            if (waited === null) return one;
            changed = waited;
            return waited;
        });
    }, what);
    return saved ? changed : null;
}

/** The button whose name a tap goes by, for each word the log has for one. */
const BUTTON_OF: Record<TapWord, keyof typeof BANNER_ACTION_DEFINITIONS> = { done: 'done', skipped: 'skip' };

/**
 * The one way a Done or a Skip is saved: the reminder is changed, and then the
 * line goes on its own page's log, only when the tap was taken. The time of the
 * tap is read once, so a Try Again saves and logs that same time.
 */
async function saveTap(
    id: string,
    tapOf: (item: ReminderItem, tappedAt: number) => Tapped | null,
    word: TapWord,
    what: string | undefined,
): Promise<void> {
    const tappedAt = Date.now();
    let taken: { before: ReminderItem; fire: number | null }[] = [];
    await applyReminderChange((list) => {
        taken = [];
        return list.map((one) => {
            const tapped = one.id === id ? tapOf(one, tappedAt) : null;
            if (tapped === null) return one;
            taken.push({ before: one, fire: tapped.fire });
            return tapped.item;
        });
    }, what, () => Promise.all(taken.map(({ before, fire }) => savedOrSaid(
        () => reminderLogs.logTap(before, fire, word, tappedAt),
        logLineNotSaved(tapOn(BANNER_ACTION_DEFINITIONS[BUTTON_OF[word]].buttonTitle, before.label)),
    ))));
}

/**
 * The one door for Done: a row, a missed line and an alert all come here,
 * each with the time it is for. What Done does, and when a tap is
 * not taken, is in `modules/taps.ts`.
 */
export function markReminderDone(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => doneTapped(one, due, tappedAt, tap), 'done', what);
}

/** The one door for Un-check: the ticked row's. What it does is in `modules/taps.ts`. */
export async function markReminderNotDone(id: string): Promise<void> {
    await applyReminderChange((list) => list.map((one) => (one.id === id ? unchecked(one) : one)));
}

/**
 * The one door for Skip: an alert and the Snooze pop-up both come here,
 * each with the time it is for.
 */
export function skipReminder(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => skipTapped(one, due, tappedAt, tap), 'skipped', what);
}

/**
 * Write down an OK tapped on an early reminder (piece 6), so its "Coming
 * up" line clears. `due` is the time it was about. The alert's own mark says
 * whether it was an early reminder; an OK on any other alert changes nothing
 * and saves nothing. It works with the app left closed, as Skip does.
 */
export async function recordEarlyOk(
    id: string,
    firedAt: number,
    due: number | null,
    earlyReminderBit: boolean,
    what?: string,
): Promise<void> {
    if (!earlyReminderBit || due === null) return;
    await applyReminderChange((list) => list.map((one) => one.id === id ? withEarlyOk(one, firedAt, due) : one), what);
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

/** The line under a row's name that says when it is. With an earlier one left undone, the date is the one its Done marks. */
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
        const { year, month, day } = rowDateOf(shaped, Date.now()) ?? { year: item.year, month: item.month, day: item.day };
        const date = fullDateText(year, month, day);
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
