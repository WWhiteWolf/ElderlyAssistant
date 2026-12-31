// The scheduler's top.
//
// This is the one file that sets and takes down the phone's alerts. It is
// not the only one that touches storage or speaks: `last-rolled-day.ts` keeps
// the day of the last roll, and `notice.ts` and `warn.ts` are the engine's two
// pop-ups. Everything this file decides is decided by the translator, the
// decision tree and the reconcile, which are plain and are tested; this file
// only fetches, converts and applies. It is kept thin on purpose, because it
// is the part Node cannot check.
//
// It answers one question — given everything saved on this phone right now,
// which reminders should exist? — and then makes that true.

import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';

import { phoneStorage } from '../modules/phone-storage.ts';
import { reconcile } from './reconcile.ts';
import type { Plan, QueueEntry } from './reconcile.ts';
import { clearSpentMisses, clearSpentSnoozes, clearSpentTicks, isNewDay } from './dailyreset.ts';
import { addRun, faultSignature, mergeMisses, missesForNotice } from './health.ts';
import type { Miss, MissableItem, RunFault, RunRecord } from './health.ts';
import { joinMissables, missablesDueOnDays, missablesGivenWay, unprocessedDays } from './miss-candidates.ts';
import { readLastRolledDay, writeLastRolledDay } from './last-rolled-day.ts';
import { readDueAt, readTrigger } from './types.ts';
import type { WantedReminder, WantedTrigger } from './types.ts';

import { REMINDER_SOURCE_CODES, keepsBirthYearOf, translateReminderItem } from './translators/translate.ts';
import { remindersFor } from './remindersfor.ts';
import { readClockTimes } from './clocktimes.ts';
import { withMissedDays } from './shown-on-date.ts';
import type { ReminderItem } from '../modules/reminder-types.ts';
import { appNow } from '../constants/app-clock.ts';
import { dayKeyOf, startOfDay } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';
import { needsAppointmentTurn, oneTimesAsAppointments } from '../modules/one-time-to-appointment.ts';
import { BUCKET_LIST_LOG_NAME, bucketListTakenOff, isBucketListLine } from '../modules/bucket-list-deleted.ts';
import { needsBirthYearSplit, withDerivedBirthdaySetting } from '../modules/birth-year.ts';
import { appLog } from '../modules/app-log.ts';
import { reminderLogs } from '../modules/history-log.ts';
import {
    changeSavedReminderItems,
    readSavedReminderItems,
} from '../modules/reminder-list-storage.ts';
import { applyOpsFor, runApplyOps, type ApplyResult } from './apply.ts';
import { oneSchedulerRun } from './rungate.ts';
import { oneDailyReset } from './resetgate.ts';
import {
    doneItemIdsOf,
    presentedIdentifiersToDismiss,
} from './presented.ts';

/**
 * Roll the day over, if it has not been rolled yet.
 *
 * This used to happen only when a daily page was opened, which meant the day
 * never turned over for a page that was not visited. It now runs wherever the
 * module runs — on launch, on every return to the front, and after any save.
 *
 * Misses for every kind that has a day are written first; the tree says, from
 * each item's saved Done time, whether Done covered the day. Each missed day
 * is written on the item itself and as a line on its own log, dated that day
 * (piece 5a). Then a missed day whose warning does not show is taken off
 * again. Nothing wipes the ticks or the snoozes (#156-new): the cycle reset
 * that follows clears each once the tree says it has run its time.
 *
 * It is safe to call at any time: on a day that has already been rolled over it
 * reads the date and does nothing else.
 *
 * Two callers can arrive together on open. They share one roll: a second call waits for the first instead of
 * writing the same misses twice.
 *
 * It answers with whatever went wrong, which is nothing on an ordinary day.
 */
export async function runDailyReset(): Promise<RunFault[]> {
    return oneDailyReset(async () => {
        await deleteBucketList();
        await turnOneTimesIntoAppointments();
        await splitOldBirthYears();
        return rollTheDayOver();
    });
}

/**
 * The saved list brought up to now: the day rolled over first, so the misses
 * are written from the list as it was, then what has run its time cleared.
 * A page's read of the list, a change to it, and each scheduler run start with
 * this. Restore rolls the day alone, for the list it is about to replace. It
 * answers with whatever went wrong in the roll.
 */
export async function bringListUpToDate(): Promise<RunFault[]> {
    const faults = await runDailyReset();
    await runCycleReset();
    return faults;
}

/** True for a saved Birthday whose year of birth is still in its saved year. */
function needsSplit(item: ReminderItem, now: number): boolean {
    return keepsBirthYearOf(item.kind) && needsBirthYearSplit(item, now);
}

/**
 * A Birthday saved before the year of birth was split off gets it written,
 * the way Restore writes it, before anything translates the list. Only those
 * are touched. Once none is left it reads and writes nothing. A failure is
 * quiet; it tries again the next time the app opens.
 */
async function splitOldBirthYears(): Promise<void> {
    try {
        const now = appNow();
        const saved = await readSavedReminderItems();
        if (saved.failed || !saved.items.some((one) => needsSplit(one, now))) return;
        await changeSavedReminderItems((items) =>
            items.map((one) => (needsSplit(one, now) ? withDerivedBirthdaySetting(one, now, translateReminderItem) : one)));
    } catch {
        // Quiet: it tries again the next time the app opens.
    }
}

/**
 * The Bucket List came off the app: its lines still saved are deleted, and
 * its log with them, before anything translates the list (Patrick). Each
 * deleted line is written in the App's log as the app's own deletion, by its
 * id and name. Once none is left it reads and writes nothing. A failure is
 * quiet; it tries again the next time the app opens.
 */
async function deleteBucketList(): Promise<void> {
    try {
        const saved = await readSavedReminderItems();
        if (!saved.failed && saved.items.some(isBucketListLine)) {
            const at = appNow();
            let deleted: ReminderItem[] = [];
            await changeSavedReminderItems((items) => {
                const parted = bucketListTakenOff(items);
                deleted = parted.deleted;
                return parted.kept;
            });
            for (const line of deleted) {
                void appLog.itemLine({ at, id: line.id, name: line.label, what: 'deleted', from: 'app', was: line });
            }
        }
        if ((await phoneStorage.getItem(BUCKET_LIST_LOG_NAME)) !== null) {
            await phoneStorage.removeItem(BUCKET_LIST_LOG_NAME);
        }
    } catch {
        // Quiet: it tries again the next time the app opens.
    }
}

/**
 * Every One Time becomes an Appointment, before anything translates the list
 * (Patrick, #161-new). Once none is left it reads and writes nothing. A
 * failure is quiet; it tries again the next time the app opens.
 */
async function turnOneTimesIntoAppointments(): Promise<void> {
    try {
        const saved = await readSavedReminderItems();
        if (saved.failed || !saved.items.some(needsAppointmentTurn)) return;
        await changeSavedReminderItems((items) => oneTimesAsAppointments(items, appNow()));
    } catch {
        // Quiet: it tries again the next time the app opens.
    }
}

async function rollTheDayOver(): Promise<RunFault[]> {
    const now = new Date(appNow());
    const today = dayKeyOf(now.getTime());
    const faults: RunFault[] = [];

    try {
        const savedDay = await readLastRolledDay();
        if (!isNewDay(savedDay, today)) return [];

        let missed: MissableItem[] = [];
        let rolled: ReminderItem[] = [];
        await changeSavedReminderItems(async (items) => {
            // Anything that fell on an unprocessed day is written as a miss
            // from this same pre-clear snapshot.
            let next = items;
            if (savedDay) {
                const days = unprocessedDays(savedDay, now);
                missed = missablesDueOnDays(items, days);
            }
            // A snooze that ran into the new one's day gave way at its start:
            // the time it moved is missed, the same as any other (piece 5c),
            // and written once, by the first roll after it gave way.
            missed = joinMissables(missed, missablesGivenWay(items, savedDay, now.getTime()));
            if (missed.length > 0) {
                await recordMisses(missed);
                const byMissed = new Map(missed.map((one) => [one.id, one.missedDays]));
                next = items.map((one) => withMissedDays(one, byMissed.get(one.id) ?? []));
            }

            rolled = clearSpentMisses(next, now.getTime());
            return rolled;
        });
        await writeLastRolledDay(today);
        await logMisses(missed, rolled, now.getTime());
    } catch {
        faults.push({ kind: 'reset' });
    }

    return faults;
}

/**
 * Clear what has run its time, item by item.
 *
 * A Done tick is cleared, with its notes, once the tree says it no longer
 * shows (Patrick, #156-new). A saved missed day is taken off once the tree
 * says its warning no longer shows (piece 5a). A snooze is taken off once
 * the tree says it is over, on every kind alike: its next one has come due,
 * holiday moves included, or a new day or time was saved after it. None of
 * them turns on midnight, so there is no saved date here and no guard like
 * `isNewDay`: the items themselves carry what is needed.
 *
 * It runs after the day roll, so the misses are written from the ticks as they
 * were. It is safe to call at any time. When nothing has run its time the
 * transaction leaves the list unchanged.
 *
 * A failure is quiet. Nothing you see depends on it, because the tree
 * decides what shows, and it tries again the next time the app opens
 * (Patrick, #156-new).
 */
async function runCycleReset(): Promise<void> {
    try {
        await changeSavedReminderItems((items) => {
            const now = appNow();
            return clearSpentMisses(clearSpentTicks(clearSpentSnoozes(items, now), now), now);
        });
    } catch {
        // Quiet: it tries again the next time the app opens.
    }
}

/**
 * Everything a miss is given besides its day on the reminder's record, for a
 * miss written outside the morning roll: Un-check after its day, which is
 * treated as any miss, by ruling. It is named in the notice at the next
 * opening, written on its reminder's own log, and written in the app's own
 * log. `items` holds each reminder as it was saved, and `at` is when it was
 * called missed. The roll writes the same through the same two steps, the
 * notice's before it saves the record and the logs after.
 */
export async function tellOfMisses(missed: MissableItem[], items: ReminderItem[], at: number): Promise<void> {
    const listed = missed.filter((one) => one.missedDays.length > 0);
    if (listed.length === 0) return;
    await recordMisses(listed);
    await logMisses(listed, items, at);
}

/**
 * Write each missed day as a line on its reminder's own log, dated that day,
 * and as a line in the App's log. `items` holds each reminder as it was
 * saved; a miss whose reminder is not among them writes nothing.
 */
async function logMisses(missed: MissableItem[], items: ReminderItem[], at: number): Promise<void> {
    const found = missed.flatMap((one) => {
        const item = items.find((candidate) => candidate.id === one.id);
        return item === undefined ? [] : [{ item, days: one.missedDays }];
    });
    await reminderLogs.logMissed(found);
    for (const { item, days } of found) {
        for (const day of days) {
            void appLog.itemLine({
                at, id: item.id, kind: item.kind,
                name: item.label, what: 'missed', due: day, from: 'app',
            });
        }
    }
}

/**
 * Write down, for the notice, the reminders that were missed. The tree has
 * already said which, after a stretch away as on an ordinary morning (piece
 * 5a). The roll calls this only when the screen has rolled over before, so
 * there is something to claim.
 */
async function recordMisses(items: MissableItem[]): Promise<void> {
    try {
        const fresh = missesForNotice(items);
        if (fresh.length === 0) return;

        const raw = await phoneStorage.getItem(SAVED.misses.name);
        const parsed = raw ? JSON.parse(raw) : [];
        const waiting: Miss[] = Array.isArray(parsed) ? parsed : [];
        await phoneStorage.setItem(SAVED.misses.name, JSON.stringify(mergeMisses(waiting, fresh)));
    } catch {
        // Nothing can be done, and the reset itself must still go ahead.
    }
}

/**
 * Take down delivered banners that have finished their work.
 *
 * A thing not done on time is of no use as a reminder (Patrick), so yesterday's
 * untapped banner does not stay in Notification Center. Done is stronger: every
 * delivered copy carrying that item's identity goes, including a base banner
 * and a delay that had both arrived before the tap.
 *
 * The saved Done state is handed in by `gatherWanted`, so pages and banner
 * actions both reach this same cleanup without remembering it themselves.
 *
 * The phone is read back after dismissal and any remainder is tried once more.
 * A banner that still cannot be removed is a quiet sweep fault — it has already
 * fired, so no expected reminder is being lost.
 */
export async function sweepPresentedBanners(doneItemIds: string[]): Promise<RunFault[]> {
    const startOfToday = startOfDay(appNow());

    const removable = async (): Promise<string[]> => {
        const presented = await Notifications.getPresentedNotificationsAsync();
        return presentedIdentifiersToDismiss(
            presented.map((banner) => {
                const data = (banner.request.content.data ?? {}) as Record<string, unknown>;
                return {
                    identifier: banner.request.identifier,
                    // iOS reports the moment in seconds since 1970.
                    deliveredAt: banner.date * 1000,
                    itemId: typeof data.itemId === 'string' ? data.itemId : undefined,
                };
            }),
            startOfToday,
            doneItemIds,
        );
    };

    const dismiss = async (identifiers: string[]): Promise<void> => {
        for (const identifier of identifiers) {
            try {
                await Notifications.dismissNotificationAsync(identifier);
            } catch {
                // The read-back below decides whether it is really still there.
            }
        }
    };

    try {
        await dismiss(await removable());
        let remaining = await removable();
        if (remaining.length > 0) {
            await dismiss(remaining);
            remaining = await removable();
        }
        return remaining.length === 0 ? [] : [{ kind: 'sweep' }];
    } catch {
        return [{ kind: 'sweep' }];
    }
}

/**
 * Every reminder the saved list calls for.
 *
 * The storage reading all happens here, once, and the parsed list is handed
 * to the translator — which is what keeps the translator plain enough to test.
 *
 * It answers with the reminders and with a fault if the list could not be
 * read. A list that fails here is unknown, not empty: its held reminders
 * stay on the phone.
 */
export async function gatherWanted(
    now: number,
): Promise<{
    wanted: WantedReminder[];
    faults: RunFault[];
    unreadSources: readonly string[];
    doneItemIds: string[];
}> {
    const [saved, times] = await Promise.all([
        readSavedReminderItems(),
        readClockTimes(phoneStorage),
    ]);

    const faults: RunFault[] = saved.failed ? [{ kind: 'list' }] : [];

    const fromList = saved.failed
        ? []
        : remindersFor(saved.items, now, times);

    return {
        wanted: fromList,
        faults,
        unreadSources: saved.failed ? REMINDER_SOURCE_CODES : [],
        doneItemIds: saved.failed ? [] : doneItemIdsOf(saved.items, now),
    };
}

/**
 * What the phone is holding, described plainly.
 *
 * Each reminder the scheduler creates carries its own name and its own firing
 * moment inside it, so they can be read straight back. Nothing here tries to
 * interpret the phone's own description of a trigger, which differs between
 * kinds and between versions; a reminder we cannot read is simply treated as
 * wrong and made afresh.
 */
export async function readQueue(): Promise<QueueEntry[]> {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.map((request) => {
        const data = (request.content.data ?? {}) as Record<string, unknown>;
        return {
            identifier: request.identifier,
            key: typeof data.key === 'string' ? data.key : undefined,
            source: typeof data.source === 'string' ? data.source : undefined,
            trigger: readTrigger(data.fires),
            dueAt: readDueAt(data.dueAt),

            label: typeof data.label === 'string' ? data.label : undefined,
            itemId: typeof data.itemId === 'string' ? data.itemId : undefined,
            title: request.content.title ?? undefined,
            body: request.content.body ?? undefined,
            categoryIdentifier: request.content.categoryIdentifier ?? undefined,
            ...(data.shiftedForMissingDayBit === true ? { shiftedForMissingDayBit: true } : {}),
            ...(data.earlyReminderBit === true ? { earlyReminderBit: true } : {}),
        };
    });
}

/** Turn a wanted trigger into the form the phone is asked in: one moment. */
function triggerInput(trigger: WantedTrigger): Notifications.NotificationTriggerInput {
    return {
        type: SchedulableTriggerInputTypes.DATE,
        date: new Date(trigger.at),
    } as Notifications.DateTriggerInput;
}

/**
 * What the phone is handed for one alert, apart from when it speaks: its
 * words, what it carries, its set of buttons, and whether it makes a sound.
 * Each alert is its own thread, named by the reminder key it carries, so the
 * phone can list them separately.
 */
function alertContent(parts: {
    title: string | null;
    body: string | null;
    carried: Record<string, unknown>;
    categoryIdentifier?: string | null;
    withSound: boolean;
}): Notifications.NotificationContentInput {
    const { key } = parts.carried;
    return {
        title: parts.title,
        body: parts.body,
        data: parts.carried,
        ...(parts.categoryIdentifier ? { categoryIdentifier: parts.categoryIdentifier } : {}),
        sound: parts.withSound ? 'default' : false,
        ...(typeof key === 'string' ? { threadIdentifier: key } : {}),
    };
}

/**
 * Keep a tapped alert on the phone's list, for a tap that does nothing because
 * New or Edit is open (`bannertap.ts`).
 *
 * Whether the phone takes a tapped alert off its list could not be confirmed,
 * so this is right either way: the alert is posted again, with its words, what
 * it carried and its buttons, and with no sound; then the tapped one is taken
 * down, if it is still there. One alert is left, and it is a new one, so a
 * later tap on it is its own and is not taken for the tap that did nothing.
 * It shows the time of that tap. It is posted before the tapped one is taken
 * down, so a posting that fails takes nothing off the list.
 */
export async function keepTappedAlertOnList(tapped: Notifications.Notification): Promise<void> {
    const { content, identifier } = tapped.request;
    await Notifications.scheduleNotificationAsync({
        content: alertContent({
            title: content.title,
            body: content.body,
            carried: content.data ?? {},
            categoryIdentifier: content.categoryIdentifier,
            withSound: false,
        }),
        trigger: null,
    });
    try {
        await Notifications.dismissNotificationAsync(identifier);
    } catch {
        // At worst the tapped one is still there beside the new one. The
        // sweep takes both down with any other alert: a Done reminder's, and
        // yesterday's.
    }
}

/**
 * Cancel what the plan says to cancel, and create what it says to create.
 *
 * The walk, its order and its read-back are `runApplyOps` in `apply.ts`;
 * this hands it the phone's three calls. It answers with what it managed.
 */
export async function applyPlan(plan: Plan): Promise<ApplyResult> {
    return runApplyOps(applyOpsFor(plan), {
        create: async (reminder) => {
            await Notifications.scheduleNotificationAsync({
                content: alertContent({
                    title: reminder.title,
                    body: reminder.body,
                    // `key` and `fires` are the scheduler's own. `dueAt` is
                    // the time a tapped button acts on; the rest is what the
                    // screens have always carried, so a tapped banner still
                    // routes and still knows its item.
                    carried: {
                        key: reminder.key,
                        fires: reminder.trigger,
                        dueAt: reminder.dueAt,
                        source: reminder.source,
                        itemId: reminder.itemId,
                        label: reminder.label,
                        ...(reminder.shiftedForMissingDayBit ? { shiftedForMissingDayBit: true } : {}),
                        ...(reminder.earlyReminderBit ? { earlyReminderBit: true } : {}),
                    },
                    categoryIdentifier: reminder.categoryIdentifier,
                    withSound: true,
                }),
                trigger: triggerInput(reminder.trigger),
            });
        },
        cancel: (identifier) => Notifications.cancelScheduledNotificationAsync(identifier),
        held: async () => new Set(
            (await Notifications.getAllScheduledNotificationsAsync()).map((request) => request.identifier),
        ),
    });
}

/**
 * The log's lines for what a run set and took off, one per alert. A line
 * says the run asked for it; a create that failed shows as that same
 * run's `create` fault line.
 */
function logAlertsApplied(plan: Plan, queue: QueueEntry[], at: number): void {
    const held = new Map(queue.map((entry) => [entry.identifier, entry]));
    for (const identifier of [...plan.cancel, ...plan.replace.map((one) => one.identifier)]) {
        const entry = held.get(identifier);
        void appLog.appLine({
            at,
            what: 'alert-off',
            ...(entry?.itemId === undefined ? {} : { id: entry.itemId }),
            ...(entry?.label === undefined ? {} : { name: entry.label }),
        });
    }
    for (const wanted of [...plan.replace.map((one) => one.reminder), ...plan.create]) {
        void appLog.appLine({
            at,
            what: 'alert-set',
            id: wanted.itemId,
            name: wanted.label,
            speaksAt: wanted.trigger.at,
            ...(wanted.earlyReminderBit ? { early: true } : {}),
        });
    }
}

/**
 * Write down how a run went.
 *
 * This is the one place that can fail with nowhere to report it, so it stays
 * silent: a phone that cannot write to storage cannot be told about it either.
 * Faults that name the same trouble twice are folded into one, so the pop-up
 * never says the same sentence two lines running.
 */
async function recordRun(record: RunRecord): Promise<void> {
    try {
        const seen = new Set<string>();
        const faults: RunFault[] = [];
        for (const fault of record.faults) {
            const signature = faultSignature(fault);
            if (seen.has(signature)) continue;
            seen.add(signature);
            faults.push(fault);
        }
        for (const fault of faults) {
            void appLog.appLine({ at: record.at, what: 'fault', which: faultSignature(fault) });
        }

        const raw = await phoneStorage.getItem(SAVED.health.name);
        const parsed = raw ? JSON.parse(raw) : [];
        const previous: RunRecord[] = Array.isArray(parsed) ? parsed : [];
        await phoneStorage.setItem(SAVED.health.name, JSON.stringify(addRun(previous, { ...record, faults })));
    } catch {
        // Nothing can be done and nowhere to say so.
    }
}

// Two runs at once — one from the launch and one from the app coming to the
// front — would each read the queue before the other had changed it. A request
// during a run is queued, and when the current run finishes the scheduler
// runs once more against the latest saved truth.

/**
 * Bring the phone's reminders into line with what is saved.
 *
 * Called on launch and every time the app comes back to the front. Because it
 * works out the whole answer from the saved lists each time, a reminder that
 * went missing for any reason comes back on the next run.
 *
 * It returns what it did, which is what the queue screen will show later, or
 * null when it did nothing at all. A caller arriving during a run receives
 * the same promise and waits for the active run and its queued rerun.
 *
 * Every run also writes down how it went, so a failure is no longer invisible.
 */
export function runScheduler(): Promise<Plan | null> {
    return oneSchedulerRun(runOnce);
}

async function runOnce(): Promise<Plan | null> {
    try {
        const permission = await Notifications.getPermissionsAsync();
        if (!permission.granted) {
            await recordRun({
                at: appNow(),
                faults: [{ kind: 'permission' }],
                created: 0,
                cancelled: 0,
                kept: 0,
            });
            return null;
        }

        const faults: RunFault[] = [];

        faults.push(...(await bringListUpToDate()));

        const now = appNow();
        const gathered = await gatherWanted(now);
        faults.push(...gathered.faults);

        const queue = await readQueue();
        const plan = reconcile(
            gathered.wanted,
            queue,
            REMINDER_SOURCE_CODES,
            gathered.unreadSources,
            gathered.doneItemIds,
        );
        const applied = await applyPlan(plan);
        logAlertsApplied(plan, queue, now);
        if (applied.failedToCreate > 0) {
            faults.push({ kind: 'create', count: applied.failedToCreate });
        }
        if (applied.failedToCancel > 0) {
            faults.push({ kind: 'cancel', count: applied.failedToCancel });
        }
        faults.push(...(await sweepPresentedBanners(gathered.doneItemIds)));

        await recordRun({
            at: now,
            faults,
            created: applied.created,
            cancelled: applied.cancelled,
            kept: plan.keep,
        });
        return plan;
    } catch {
        await recordRun({
            at: appNow(),
            faults: [{ kind: 'stopped' }],
            created: 0,
            cancelled: 0,
            kept: 0,
        });
        return null;
    }
}
