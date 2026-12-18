import { sameCalendarDay, timeOfDayOf, twelveHourTimeOf, weekdayDateText } from '../constants/dates';
import {
    bringListUpToDate,
    runDailyReset,
    runScheduler,
} from '../scheduler/scheduler';
import { warnIfFull } from '../scheduler/warn';
import { BANNER_ACTION_DEFINITIONS, type PushBackChoice } from '../scheduler/banneractions';
import { translateReminderItem, tableOrderOf } from '../scheduler/translators/translate';
import { shadedDaysInMonth } from '../scheduler/leadmoments';
import { alertFireOfItem, alertInFront, comingUpOf, doneOnDate, liveMissedDay, missedDaysShowing, onDailyToday, pushBackChoicesNow, rowFireOfItem, skippedThisTimeOf, snoozedLineShows, tickShowsNow, withEarlyOk, withoutMissedDays, type PushBack, type TapPlace } from '../scheduler/shown-on-date';
import { comingUpWordsOf, missedLinesOf, type MissedLine } from '../scheduler/missed-lines';
import type { ClockTimes } from '../scheduler/leadmoments';
import type { ReminderItem, ReminderKind } from './reminder-types';
import { actFromOf, appLog, withTapsReplayed } from './app-log';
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

// The one hand-on, at Patrick's word: a page may not name
// `modules/reminder-list-storage.ts` — the guard test "A page never saves by
// itself" keeps every page behind the one save door — so the shape a read of
// the saved list gives back is taken here, with the answer it names.
export type { SavedReminderListRead };
import { changeNotSaved, logLineNotSaved, savedOrSaid, tapOn } from './not-saved';
import { movedWithin } from './list-move';
import { phoneStorage } from './phone-storage';
import { typedDateStore } from './options/holidays/holiday-dates';

/** True when this reminder's alert has come and is there to snooze. */
export function canSnoozeNow(item: ReminderItem): boolean {
    return alertInFront(item, Date.now(), 'list') !== null;
}

/** The Snooze pop-up's choices now: each one the save will take. */
export function snoozeChoicesOf(item: ReminderItem): PushBackChoice[] {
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
    await bringListUpToDate();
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
    await bringListUpToDate();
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
        readHolidayDates: async () => {
            await typedDateStore.read();
        },
        setAlerts,
    }).then(async (allIn) => {
        await appLog.appLine({ at: Date.now(), what: 'replace' });
        await putBackTapsSince(backup.madeAt);
        return allIn;
    });
}

/**
 * Replace's put-back: the Dones and Un-checks made since the backup was
 * made, replayed through the same taps as the originals — the replay
 * itself is `withTapsReplayed` in `modules/app-log.ts`, where the Mac
 * tests prove it. The whole put-back is quietly left out when the log
 * cannot be read: the restore itself has already come out whole. It
 * writes no lines of its own — the phone's log already holds the
 * originals, and the page logs were never replaced. Replaying the same
 * stretch twice lands on the same result, so a Replace done again after
 * a partial one is safe.
 */
async function putBackTapsSince(madeAt: number | null): Promise<void> {
    if (madeAt === null) return;
    try {
        const lines = await appLog.itemLinesSince(madeAt);
        if (!lines.some((line) => line.what === 'done' || line.what === 'uncheck')) return;
        await changeReminders((items) => withTapsReplayed(items, lines));
        await setAlerts();
    } catch {
        // Quiet: nothing the person does is held up on the log.
    }
}

/**
 * The one app-facing door for adding what a backup has and the phone does not.
 * The Backup page says what happened, so a failure is not said here.
 */
export async function mergeFromBackup(backup: CheckedBackup): ReturnType<typeof mergeWith> {
    let added: ReminderItem[] = [];
    const outcome = await mergeWith(backup, (patch) => changeReminders((items) => {
        const have = new Set(items.map((one) => one.id));
        const next = patch(items);
        added = next.filter((one) => !have.has(one.id));
        return next;
    }));
    if (outcome === 'merged') {
        await setAlerts();
        await appLog.appLine({ at: Date.now(), what: 'merge', count: added.length });
        await Promise.all(added.map((one) => appLog.itemLine({
            at: Date.now(), id: one.id, kind: one.kind, name: one.label, what: 'made', from: 'page',
        })));
    }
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
    }, what, async () => {
        const waited: ReminderItem | null = changed;
        if (waited === null) return;
        await appLog.itemLine({
            at: Date.now(),
            id,
            kind: waited.kind,
            name: waited.label,
            what: push.wordCode,
            ...(due === null ? {} : { due }),
            from: actFromOf(tap),
            ...(waited.snoozedUntil === undefined ? {} : { until: waited.snoozedUntil }),
        });
    });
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
    tap: TapPlace,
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
    }, what, () => Promise.all(taken.map(({ before, fire }) => Promise.all([
        savedOrSaid(
            () => reminderLogs.logTap(before, fire, word, tappedAt),
            logLineNotSaved(tapOn(BANNER_ACTION_DEFINITIONS[BUTTON_OF[word]].buttonTitle, before.label)),
        ),
        appLog.itemLine({
            at: tappedAt,
            id: before.id,
            kind: before.kind,
            name: before.label,
            what: word === 'skipped' ? 'skip' : 'done',
            ...(fire === null ? {} : { due: fire }),
            from: actFromOf(tap),
        }),
    ]))));
}

/**
 * The one door for Done: a row, a missed line and an alert all come here,
 * each with the time it is for. What Done does, and when a tap is
 * not taken, is in `modules/taps.ts`.
 */
export function markReminderDone(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => doneTapped(one, due, tappedAt, tap), 'done', what, tap);
}

/** The one door for Un-check: the ticked row's. What it does is in `modules/taps.ts`. */
export async function markReminderNotDone(id: string): Promise<void> {
    let before: ReminderItem | null = null;
    await applyReminderChange((list) => list.map((one) => {
        if (one.id !== id) return one;
        before = one;
        return unchecked(one);
    }), undefined, async () => {
        const was: ReminderItem | null = before;
        if (was === null) return;
        await appLog.itemLine({
            at: Date.now(), id, kind: was.kind, name: was.label, what: 'uncheck', from: 'page',
        });
    });
}

/**
 * The one door for Save: the Edit form comes here with the reminder as it
 * stands, new or existing alike. The answer is whether it was saved.
 */
export async function saveReminderItem(next: ReminderItem): Promise<boolean> {
    let existed = false;
    return applyReminderChange((list) => {
        existed = list.some((one) => one.id === next.id);
        return existed
            ? list.map((one) => (one.id === next.id ? next : one))
            : [...list, next];
    }, undefined, () => appLog.itemLine({
        at: Date.now(),
        id: next.id,
        kind: next.kind,
        name: next.label,
        what: existed ? 'changed' : 'made',
        from: 'page',
    }));
}

/** The one door for deleting a reminder: the row's swipe comes here. */
export async function deleteReminder(id: string): Promise<void> {
    let gone: ReminderItem | null = null;
    await applyReminderChange((list) => {
        gone = list.find((one) => one.id === id) ?? null;
        return list.filter((one) => one.id !== id);
    }, undefined, async () => {
        const taken: ReminderItem | null = gone;
        if (taken === null) return;
        await appLog.itemLine({
            at: Date.now(), id, kind: taken.kind, name: taken.label, what: 'deleted', from: 'page',
        });
    });
}

/** The one door for deleting missed times: the missed line's swipe comes here. */
export async function deleteMissedTimes(id: string, days: number[]): Promise<void> {
    let from: ReminderItem | null = null;
    await applyReminderChange((list) => list.map((one) => {
        if (one.id !== id) return one;
        from = one;
        return withoutMissedDays(one, days);
    }), undefined, async () => {
        const taken: ReminderItem | null = from;
        if (taken === null) return;
        await Promise.all(days.map((day) => appLog.itemLine({
            at: Date.now(), id, kind: taken.kind, name: taken.label,
            what: 'miss-deleted', due: day, from: 'page',
        })));
    });
}

/**
 * The one door for Skip: an alert and the Snooze pop-up both come here,
 * each with the time it is for.
 */
export function skipReminder(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => skipTapped(one, due, tappedAt, tap), 'skipped', what, tap);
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
    return comingUpWordsOf(due, timeOfDayOf(item) !== null, now);
}

/** Done covers today: the word Done on a visitor on Daily (#156-new). */
export function doneToday(item: ReminderItem): boolean {
    return doneOnDate(item, new Date());
}

/** The days this item falls on in the month, from the engine's own calendar. */
export function shadedDaysForItem(item: ReminderItem, year: number, month: number): number[] {
    return shadedDaysInMonth(translateReminderItem(item), year, month);
}

/** Daily's list: what shows there today, by the kinds' table's order, each kind in its saved order. */
export function sortDailyVisible(items: ReminderItem[]): ReminderItem[] {
    return items
        .filter(shownOnDaily)
        .slice()
        .sort((a, b) => tableOrderOf(a.kind) - tableOrderOf(b.kind));
}

/** The saved list with the reordered showing rows set back into their slots, in saved order. */
function placeShown(
    items: ReminderItem[],
    shows: (item: ReminderItem) => boolean,
    nextVisible: ReminderItem[],
): ReminderItem[] {
    let i = 0;
    return items.map((item) => (shows(item) ? nextVisible[i++] : item));
}

/** A drag on a kind's own page: its rows are that kind's, in saved order. */
export function dragKindTo(
    items: ReminderItem[],
    kind: ReminderKind,
    fromId: string,
    toIndex: number,
): ReminderItem[] {
    const next = movedWithin(items.filter((one) => one.kind === kind), fromId, toIndex);
    return next === null ? items : placeShown(items, (one) => one.kind === kind, next);
}

/** A drag on Daily: its rows are what shows there today, in Daily's order. */
export function dragVisibleTo(
    items: ReminderItem[],
    fromId: string,
    toIndex: number,
): ReminderItem[] {
    const next = movedWithin(sortDailyVisible(items), fromId, toIndex);
    return next === null ? items : placeShown(items, shownOnDaily, next);
}

/** The short line under a row's name: Skipped, or the time it is snoozed till. */
export function snoozeLineOf(item: ReminderItem): string | null {
    const now = Date.now();
    if (skippedThisTimeOf(item, now)) return 'Skipped';
    if (!snoozedLineShows(item, now) || item.snoozedUntil == null) return null;
    const time = twelveHourTimeOf(item.snoozedUntil);
    if (sameCalendarDay(item.snoozedUntil, now)) return `Snoozed till: ${time}`;
    return `Snoozed to ${weekdayDateText(new Date(item.snoozedUntil), new Date(now))} at ${time}`;
}
