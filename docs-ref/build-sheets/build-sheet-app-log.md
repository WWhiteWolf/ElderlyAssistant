# Build sheet — the app's own log

I am in no hurry. I work alone. Be thorough. No shortcuts. Do not use an
easier way over the better or best way. If there is any question, check
the options or bring it to me. Do not put the same thing in more than
one place unless it is absolutely necessary. Do not make any edits
without an explicit Go.

In: the whole of the app's own log — the decisions, the line shapes, how
it is saved, every code change word for word, the put-back, the export
changes, and the tests to write. Out: the session building the log starts
here and reads nothing else. The code quoted as "today" was checked
against the working tree at build 142's commit line; if a quoted passage
no longer matches, stop and compare before applying.

## What this is

The app's own log is a plain record of who did what and when, for the
oddballs. It is never shown. It is separate from every other function: it
takes nothing over, and it is not compared with, trimmed against or fed
from the Log pages. No everyday decision rests on it; each reminder
carries its own facts for those. Two things look in it: Replace from a
backup, for the Dones and Un-checks made since the backup was made, and
Claude, when Patrick sends it to have a fault found. Its ruling is in
`docs/rulings.md`; its design is in `docs/designed-implementation.md`
under **The app's own log**. A further use, Patrick's: the log aids the
designed tests, since each line says whether a tap came from an alert or
a page — which is what a test of an alert answered with the app closed
needs and the screen cannot show.

## The decisions

- The new module is `modules/app-log.ts` (Patrick).
- When the reminder list cannot be read, Export still makes the file,
  carrying the log and everything else it could read, and the message
  tells Patrick the reminders themselves are not in it. Restore refuses
  such a file, so a rescue file can never quietly wipe a phone's list
  (Patrick).
- The put-back is in: after Replace puts the backup's reminders in place,
  the Dones and Un-checks made since the backup was made are replayed, in
  their order, through the same doors as the original taps. One that no
  longer fits the backup's copy of its reminder is quietly left out.
  Skips, Snoozes and Delays are not put back (Patrick).
- What the log holds, for how long, and how it reaches the Mac are
  Claude's to work out (Patrick's ruling). The shapes below are those
  choices, made in this sheet.
- When the log cannot be read or written, the app carries on as it does
  without it, and nothing the person does is held up: every write is
  quiet (the plan).
- Birthdays carry no age anywhere; nothing here computes one.

## What it holds

Two records, both in `modules/app-log.ts`.

**What happened to a reminder** — kept thirteen months, so a Yearly still
has its last one. One line per act:

    interface ItemLine {
        at: number;            // when it happened
        id: string;            // which reminder, by its own id
        kind?: ReminderKind;   // left off where the act cannot know it (an alert's OK)
        name: string;          // its name then
        what: 'made' | 'changed' | 'deleted' | 'done' | 'uncheck' | 'skip'
            | 'snooze' | 'delay' | 'ok' | 'miss-deleted' | 'missed';
        due?: number;          // the time it was due, when the act was about one
        from: 'alert' | 'page' | 'app';
        until?: number;        // where a push-back moved it to
    }

`until` is beyond the plan's four fields; it is kept because a snooze line
without its target time tells a fault-finder half the story.

**What the app itself did** — kept two weeks, long enough to notice
something odd or do a set of steps and send the file. One line per thing:

    interface AppLine {
        at: number;
        what: 'opened' | 'alert-set' | 'alert-off' | 'settings-change'
            | 'replace' | 'merge' | 'export' | 'fault';
        id?: string;           // the reminder an alert line is for
        name?: string;
        speaksAt?: number;     // when an alert it set will speak
        early?: boolean;       // the alert is an early reminder
        which?: string;        // which Settings time, or which fault kind
        count?: number;        // how many reminders Merge brought in
    }

An `alert-set` line means the run asked the phone to set it; when a
create failed, the same run carries a `fault` line with kind `create`,
so a set that did not take is visible. The phone does not tell a closed
app that an alert came up, so no line can say so; what was seen and heard
is asked of the person.

**How it is saved, so a tap never waits on a year of lines.** The item
lines live one month to a pocket, under names built on the one saved name
`SAVED.appLog` (`app_log`): `app_log_items_2026-12` and so on. A tap
appends to the current month's pocket only, so it rewrites at most one
month of lines. The app lines live in one pocket, `app_log_app`, trimmed
to fourteen days as it is written; nothing the person taps writes there.
Old item pockets are taken off at each opening: pockets thirteen to
twenty-six months back are removed by name (removing an absent name is
harmless), which covers a phone left unopened for a year; anything older
still would be unreachable and harmless, and an index entry kept just to
chase it would be a second copy of what the storage already knows. There
is no index.

**How it reaches the Mac.** Export Backup gathers the whole log — the
item pockets of the last thirteen months and the app pocket — into one
JSON text carried in the backup file under the name `app_log`. Patrick
exports from Backup & Restore on his iPhone, sends the file to his Mac
with AirDrop, and says it is in Downloads. Replace never brings the
file's log in: the phone's own is the one that knows what was done since
the backup was made.

## Where every line is written

| Line | Where it is written |
| --- | --- |
| made, changed | the new Save door in `modules/reminder-items.ts`, which the Edit form now calls |
| deleted | the new delete door in `modules/reminder-items.ts`, which the row's swipe now calls |
| miss-deleted | the new missed-times door in `modules/reminder-items.ts`, which the missed line's swipe now calls |
| done, skip | `saveTap` in `modules/reminder-items.ts`, beside the page-log line it already writes |
| uncheck | `markReminderNotDone` in `modules/reminder-items.ts` |
| snooze, delay | `snoozeReminder` in `modules/reminder-items.ts` |
| ok | the acknowledge branch in `app/_layout.tsx` — on every alert's OK, early or not |
| missed | the morning roll in `scheduler/scheduler.ts`, beside `logMissed` |
| opened (and the pocket sweep) | `completeOpening` in `scheduler/opening.ts`, handed in from `app/_layout.tsx` |
| alert-set, alert-off | after `applyPlan` in `scheduler/scheduler.ts`, one line per alert, from the plan and the queue |
| fault | `recordRun` in `scheduler/scheduler.ts`, one line per deduplicated fault |
| settings-change | `saveTime` in `app/settings.tsx`; `afterChange` in `modules/options/holidays/holiday-date-row.tsx` |
| replace, merge | `replaceFromBackup` and `mergeFromBackup` in `modules/reminder-items.ts` |
| export | `exportBackup` in `modules/backup-export.ts` |

Written nowhere, on purpose: drags (a reorder changes no reminder), a
banner body tap (it only opens a page), Then on a shifted day (it changes
nothing; Next Day is a push-back and logs as `delay`), and the app's own
list surgery — the One Time turn, the birth-year split, and the cycle
clears — which the plan does not name and which would bury the person's
acts. The put-back writes no lines of its own: the phone's log already
holds the originals.

## Step 1 — the new module, `modules/app-log.ts`, whole

```ts
// The app's own log: a plain record of who did what and when, for the
// oddballs. It is never shown. Its ruling is in `docs/rulings.md`; its
// design is in `docs/designed-implementation.md` under "The app's own log".
//
// Two records. What happened to a reminder is kept thirteen months, one
// month to a pocket, so a Yearly still has its last one and a tap only
// ever rewrites the month it is in. What the app itself did is kept two
// weeks in one pocket, trimmed as it is written. When the log cannot be
// read or written, the app carries on as it does without it, and nothing
// the person does is held up: every write is quiet.
//
// Two things look in it: Replace from a backup, for the Dones and
// Un-checks made since the backup was made, and Claude, when Patrick
// sends it to have a fault found. Export gathers the whole log into the
// backup file under the one name `SAVED.appLog`; Replace leaves the
// phone's log as it is.

import { dayKeyOf } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';
import { phoneStorage, type KeyValueStorage } from './phone-storage.ts';
import type { ReminderItem, ReminderKind } from './reminder-types.ts';
import { doneTapped, unchecked } from './taps.ts';
import { createTurns } from './turns.ts';

/** Where an act came from: an alert's button, a page, or the app's own working. */
export type ActFrom = 'alert' | 'page' | 'app';

/** Where a tap's line says it came from: the alert's button, or else a page. */
export function actFromOf(tap: 'list' | 'alert'): ActFrom {
    return tap === 'alert' ? 'alert' : 'page';
}

/** What happened to one reminder. Kept thirteen months. */
export interface ItemLine {
    /** When it happened. */
    at: number;
    /** Which reminder it was, by its own id. */
    id: string;
    /** Its kind, left off where the act cannot know it (an alert's OK). */
    kind?: ReminderKind;
    /** Its name then. */
    name: string;
    what: 'made' | 'changed' | 'deleted' | 'done' | 'uncheck' | 'skip'
        | 'snooze' | 'delay' | 'ok' | 'miss-deleted' | 'missed';
    /** The time it was due, when the act was about one. */
    due?: number;
    from: ActFrom;
    /** Where a push-back moved it to. */
    until?: number;
}

/** What the app itself did. Kept two weeks. */
export interface AppLine {
    at: number;
    what: 'opened' | 'alert-set' | 'alert-off' | 'settings-change'
        | 'replace' | 'merge' | 'export' | 'fault';
    /** The reminder an alert line is for, and its name. */
    id?: string;
    name?: string;
    /** When an alert it set will speak. */
    speaksAt?: number;
    /** The alert is an early reminder. */
    early?: boolean;
    /** Which Settings time it was, or which kind of fault. */
    which?: string;
    /** How many reminders Merge brought in. */
    count?: number;
}

/** How many months of item lines are kept: this month and twelve back. */
const MONTHS_KEPT = 13;
/** How far past the kept months the opening sweep reaches, for a phone left unopened. */
const MONTHS_SWEPT = 26;
/** How long app lines are kept. */
const APP_LINES_KEPT_MS = 14 * 24 * 60 * 60 * 1000;

/** The month a moment is in, such as 2026-12. */
function monthKeyOf(at: number): string {
    return dayKeyOf(new Date(at)).slice(0, 7);
}

/** The month key `back` months before `now`. Mid-month noon dodges month-length edges. */
function monthKeyBack(now: number, back: number): string {
    const day = new Date(now);
    return monthKeyOf(new Date(day.getFullYear(), day.getMonth() - back, 15, 12).getTime());
}

/** The pocket one month of item lines is saved under. */
function itemsPocketName(monthKey: string): string {
    return `${SAVED.appLog.name}_items_${monthKey}`;
}

/** The pocket the app lines are saved under. */
const APP_POCKET_NAME = `${SAVED.appLog.name}_app`;

/** The lines in a pocket's saved text, or none when it is empty or damaged. */
function linesIn<T>(raw: string | null): T[] {
    if (raw === null) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
        return [];
    }
}

export interface AppLog {
    /** Write what happened to a reminder. Quiet when it cannot be. */
    itemLine(line: ItemLine): Promise<void>;
    /** Write what the app did, dropping app lines past two weeks. Quiet when it cannot be. */
    appLine(line: AppLine): Promise<void>;
    /** The opening's line, and the sweep of item pockets past thirteen months. */
    opened(now: number): Promise<void>;
    /** Every item line since `after`, oldest first, for Replace's put-back. */
    itemLinesSince(after: number): Promise<ItemLine[]>;
    /** The whole log as one text, for the backup file. */
    gathered(now: number): Promise<string>;
}

/** The log over any storage, so the Mac tests hand in a stand-in. */
export function createAppLog(storage: KeyValueStorage): AppLog {
    const takeTurn = createTurns();

    const quietly = (work: () => Promise<void>): Promise<void> =>
        takeTurn(work).catch(() => undefined);

    const writeAppLine = (line: AppLine): Promise<void> => quietly(async () => {
        const kept = linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME))
            .filter((one) => one.at > line.at - APP_LINES_KEPT_MS);
        await storage.setItem(APP_POCKET_NAME, JSON.stringify([...kept, line]));
    });

    return {
        itemLine: (line) => quietly(async () => {
            const pocket = itemsPocketName(monthKeyOf(line.at));
            const lines = linesIn<ItemLine>(await storage.getItem(pocket));
            await storage.setItem(pocket, JSON.stringify([...lines, line]));
        }),

        appLine: writeAppLine,

        async opened(now) {
            await writeAppLine({ at: now, what: 'opened' });
            await quietly(async () => {
                for (let back = MONTHS_KEPT; back <= MONTHS_SWEPT; back++) {
                    await storage.removeItem(itemsPocketName(monthKeyBack(now, back)));
                }
            });
        },

        itemLinesSince: (after) => takeTurn(async () => {
            const now = Date.now();
            const lines: ItemLine[] = [];
            for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
                const key = monthKeyBack(now, back);
                if (key < monthKeyOf(after)) continue;
                lines.push(...linesIn<ItemLine>(await storage.getItem(itemsPocketName(key))));
            }
            return lines.filter((line) => line.at > after).sort((a, b) => a.at - b.at);
        }).catch(() => []),

        gathered: (now) => takeTurn(async () => {
            const items: Record<string, ItemLine[]> = {};
            for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
                const key = monthKeyBack(now, back);
                const lines = linesIn<ItemLine>(await storage.getItem(itemsPocketName(key)));
                if (lines.length > 0) items[key] = lines;
            }
            return JSON.stringify({
                items,
                app: linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME)),
            });
        }).catch(() => JSON.stringify({ items: {}, app: [] })),
    };
}

/**
 * The saved list with the Dones and Un-checks in `lines` replayed, in their
 * order, through the same taps as the originals, each with its own time
 * (Patrick). One that no longer fits its reminder is quietly left out, and
 * so is a line about a reminder the list does not hold. Replaying the same
 * lines twice lands on the same result. Replace's put-back is the one
 * caller.
 */
export function withTapsReplayed(items: ReminderItem[], lines: ItemLine[]): ReminderItem[] {
    let next = items;
    for (const line of lines) {
        if (line.what !== 'done' && line.what !== 'uncheck') continue;
        next = next.map((one) => {
            if (one.id !== line.id) return one;
            if (line.what === 'uncheck') return unchecked(one);
            const tapped = doneTapped(one, line.due ?? null, line.at, 'list');
            return tapped === null ? one : tapped.item;
        });
    }
    return next;
}

/** The app's own log, on this phone. */
export const appLog = createAppLog(phoneStorage);
```

The replay lives here, in the plain module, rather than inside
`modules/reminder-items.ts`: that file reaches the phone's own libraries,
which Node cannot load, and the put-back is exactly the logic the Mac
tests must prove.

## Step 2 — `constants/saved-names.ts`: the one name

Today, after the page-logs block:

```ts
    bucketListLog: { name: 'bucket_list_log', backup: 'none' },

    // The record of the last several runs; what has already been said today;
```

Becomes:

```ts
    bucketListLog: { name: 'bucket_list_log', backup: 'none' },

    // The app's own log, never shown; its ruling is in docs/rulings.md. On
    // the phone it is pockets built on this one name, in modules/app-log.ts:
    // one month of what happened to the reminders each, and what the app
    // itself did. A backup carries the whole log gathered under this name,
    // and Replace leaves the phone's own as it is.
    appLog: { name: 'app_log', backup: 'own' },

    // The record of the last several runs; what has already been said today;
```

Marking it `'own'` makes TypeScript refuse `ownWayByName` in Export and
in Replace until each says what it does with the log — which is the
point. Steps 2 through 5 therefore compile only together; apply them as
one block and run `npx tsc` after step 5, not between.

## Step 3 — `modules/backup-file.ts`: the file says when it was made

The put-back needs the moment the backup was made, which the file already
carries as `exportedAt` and the reader today throws away.

Today:

```ts
/** What the file carries, or why it cannot be used. */
export function dataInBackupFile(text: string): BackupData | BackupFileProblem {
    let parsed: { type?: unknown; version?: unknown; data?: unknown } | null;
    try {
        parsed = JSON.parse(text);
    } catch {
        return 'unreadable';
    }
    if (parsed?.type !== BACKUP_TYPE || !parsed.data || typeof parsed.data !== 'object') return 'notOurs';
    if (parsed.version !== BACKUP_VERSION) return 'otherVersion';
    return parsed.data as BackupData;
}
```

Becomes:

```ts
/** What a backup file holds once read: its data, and when it was made. */
export interface BackupFileContents {
    data: BackupData;
    /** The moment the file was made, or nothing when that cannot be read. */
    madeAt: number | null;
}

/** What the file carries, or why it cannot be used. */
export function dataInBackupFile(text: string): BackupFileContents | BackupFileProblem {
    let parsed: { type?: unknown; version?: unknown; exportedAt?: unknown; data?: unknown } | null;
    try {
        parsed = JSON.parse(text);
    } catch {
        return 'unreadable';
    }
    if (parsed?.type !== BACKUP_TYPE || !parsed.data || typeof parsed.data !== 'object') return 'notOurs';
    if (parsed.version !== BACKUP_VERSION) return 'otherVersion';
    const made = typeof parsed.exportedAt === 'string' ? Date.parse(parsed.exportedAt) : NaN;
    return {
        data: parsed.data as BackupData,
        madeAt: Number.isNaN(made) ? null : made,
    };
}
```

`BACKUP_VERSION` stays 3. The file's shape is not changing: the log rides
as one more `data` entry, which an older build ignores, and a file made
without reminders is one an older build already refuses, since a missing
reminders entry reads as `'unreadableReminders'` (checked in
`remindersIn`: a value that is neither null nor a string answers null).

## Step 4 — `modules/backup-restore.ts`: carry `madeAt`, leave the phone's log alone

Today:

```ts
/** A backup that has been read and checked, ready to Replace or Merge. */
export interface CheckedBackup {
    data: BackupData;
```

Becomes:

```ts
/** A backup that has been read and checked, ready to Replace or Merge. */
export interface CheckedBackup {
    data: BackupData;
    /** The moment the file was made, or nothing when that cannot be read. */
    madeAt: number | null;
```

Today:

```ts
export function readBackup(text: string, now: number): CheckedBackup | BackupProblem {
    const data = dataInBackupFile(text);
    if (typeof data === 'string') return data;
    const list = remindersIn(data[SAVED.reminderList.name], now);
    if (list === null) return 'unreadableReminders';
    return { data, reminderItems: list.kept, leftOutNames: list.leftOut.map(leftOutNameOf) };
}
```

Becomes:

```ts
export function readBackup(text: string, now: number): CheckedBackup | BackupProblem {
    const contents = dataInBackupFile(text);
    if (typeof contents === 'string') return contents;
    const list = remindersIn(contents.data[SAVED.reminderList.name], now);
    if (list === null) return 'unreadableReminders';
    return {
        data: contents.data,
        madeAt: contents.madeAt,
        reminderItems: list.kept,
        leftOutNames: list.leftOut.map(leftOutNameOf),
    };
}
```

Today, in `restoreOf`:

```ts
    const ownWay = ownWayByName<string | undefined>({
        reminderList: textOfList(backup.reminderItems),
        homeOrder: arrangement ? homeOrderText(arrangement) : undefined,
    });
```

Becomes:

```ts
    const ownWay = ownWayByName<string | undefined>({
        reminderList: textOfList(backup.reminderItems),
        homeOrder: arrangement ? homeOrderText(arrangement) : undefined,
        // Replace leaves the phone's log as it is: the phone's is the one
        // that knows what was done since the backup was made.
        appLog: undefined,
    });
```

## Step 5 — `modules/backup-export.ts`: carry the log, and a file even without the list

Today:

```ts
/** Use the same export process from Backup & Restore and after a new item. */
export async function exportBackup(): Promise<void> {
    try {
        const [saved, settings, arrangement] = await Promise.all([
            readSavedReminderItems(),
            readBackupSettings(phoneStorage),
            readHomeArrangement(phoneStorage),
        ]);
        if (saved.failed) {
            throw new Error('The saved reminder list could not be read.');
        }
        const data: BackupData = {
            ...ownWayByName({
                reminderList: saved.raw,
                homeOrder: homeOrderText(arrangement),
            }),
            ...settings,
        };
        await shareBackup(data);
    } catch {
        Alert.alert(
            'Export failed',
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
```

Becomes:

```ts
/** Use the same export process from Backup & Restore and after a new item. */
export async function exportBackup(): Promise<void> {
    try {
        const [saved, settings, arrangement] = await Promise.all([
            readSavedReminderItems(),
            readBackupSettings(phoneStorage),
            readHomeArrangement(phoneStorage),
        ]);
        const now = Date.now();
        await appLog.appLine({ at: now, what: 'export' });
        // When the reminders cannot be read their entry is left out, so the
        // file still carries the settings and the log for fault-finding, and
        // Restore refuses to put it on a phone (Patrick).
        const ownWay = ownWayByName<string | null | undefined>({
            reminderList: saved.failed ? undefined : saved.raw,
            homeOrder: homeOrderText(arrangement),
            appLog: await appLog.gathered(now),
        });
        const data: BackupData = { ...settings };
        for (const [name, value] of Object.entries(ownWay)) {
            if (value !== undefined) data[name] = value;
        }
        await shareBackup(data);
        if (saved.failed) {
            Alert.alert(
                'Backup made without your reminders',
                'Your reminders on this phone could not be read, so they are not '
                    + 'in this backup. The file still carries your settings and the '
                    + "app's own record, so it can help find the fault — but Restore "
                    + 'cannot use it.',
            );
        }
    } catch {
        Alert.alert(
            'Export failed',
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
```

And its imports gain the log. Today:

```ts
import { phoneStorage } from './phone-storage';
import { backupFileText, type BackupData } from './backup-file';
```

Becomes:

```ts
import { appLog } from './app-log';
import { phoneStorage } from './phone-storage';
import { backupFileText, type BackupData } from './backup-file';
```

The warning speaks after the share screen, when Patrick is back on the
page; the file is already saved either way. The export line is written
before the log is gathered, through the module's one queue, so the file's
own log records the export that made it.

## Step 6 — `modules/reminder-items.ts`: the doors write the lines

Six changes in this file: the import, `saveTap` and its two callers,
`markReminderNotDone`, `snoozeReminder`, three new doors, and the backup
doors with the put-back.

**6a — imports.** Today:

```ts
import { reminderLogs, type TapWord } from './history-log';
import { doneTapped, pushBackTapped, skipTapped, unchecked, type Tapped } from './taps';
```

Becomes:

```ts
import { actFromOf, appLog, withTapsReplayed } from './app-log';
import { reminderLogs, type TapWord } from './history-log';
import { doneTapped, pushBackTapped, skipTapped, unchecked, type Tapped } from './taps';
```

And in the import from `'../scheduler/shown-on-date'`, today ending:

```ts
withEarlyOk, type PushBack, type TapPlace } from '../scheduler/shown-on-date';
```

becomes:

```ts
withEarlyOk, withoutMissedDays, type PushBack, type TapPlace } from '../scheduler/shown-on-date';
```

**6b — `saveTap` learns where the tap came from.** Today:

```ts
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
```

Becomes:

```ts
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
```

Its two callers hand the place through. Today:

```ts
export function markReminderDone(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => doneTapped(one, due, tappedAt, tap), 'done', what);
}
```

becomes:

```ts
export function markReminderDone(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => doneTapped(one, due, tappedAt, tap), 'done', what, tap);
}
```

and today:

```ts
export function skipReminder(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => skipTapped(one, due, tappedAt, tap), 'skipped', what);
}
```

becomes:

```ts
export function skipReminder(id: string, due: number | null, tap: TapPlace, what?: string): Promise<void> {
    return saveTap(id, (one, tappedAt) => skipTapped(one, due, tappedAt, tap), 'skipped', what, tap);
}
```

**6c — Un-check.** Today:

```ts
/** The one door for Un-check: the ticked row's. What it does is in `modules/taps.ts`. */
export async function markReminderNotDone(id: string): Promise<void> {
    await applyReminderChange((list) => list.map((one) => (one.id === id ? unchecked(one) : one)));
}
```

Becomes:

```ts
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
```

**6d — Snooze and Delay.** Today, the whole of `snoozeReminder`:

```ts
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
```

Becomes:

```ts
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
```

**6e — three new doors**, placed directly after `markReminderNotDone`:

```ts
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
```

**6f — the backup doors and the put-back.** Today:

```ts
export function replaceFromBackup(backup: CheckedBackup): Promise<boolean> {
    return replaceWith(backup, Date.now(), {
        rollDay: runDailyReset,
        inListTurn: takeReminderListTurn,
        storage: phoneStorage,
        readHolidayDates: async () => {
            await typedDateStore.read();
        },
        setAlerts,
    });
}
```

Becomes:

```ts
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
```

And today:

```ts
export async function mergeFromBackup(backup: CheckedBackup): ReturnType<typeof mergeWith> {
    const outcome = await mergeWith(backup, changeReminders);
    if (outcome === 'merged') await setAlerts();
    return outcome;
}
```

Becomes:

```ts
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
```

## Step 7 — `app/item-edit.tsx`: Save goes through the door

Today:

```ts
import { applyReminderChange } from '../modules/reminder-items';
```

Becomes:

```ts
import { saveReminderItem } from '../modules/reminder-items';
```

Today, in `persist`:

```ts
        const saved = await applyReminderChange((list) =>
            list.some((one) => one.id === id)
                ? list.map((one) => (one.id === id ? next : one))
                : [...list, next]
        );
```

Becomes:

```ts
        const saved = await saveReminderItem(next);
```

## Step 8 — `components/CadenceListPage.tsx`: deletes go through the doors

In the import from `'../modules/reminder-items'`, today:

```ts
    dragKindTo,
    dragVisibleTo,
    applyReminderChange,
    canSkipNow,
```

becomes:

```ts
    dragKindTo,
    dragVisibleTo,
    applyReminderChange,
    deleteMissedTimes,
    deleteReminder,
    canSkipNow,
```

(`applyReminderChange` stays: the drags still use `writeItems`.) The
now-unused import line below goes. Today:

```ts
import { withoutMissedDays } from '../scheduler/shown-on-date';
```

is removed.

Today, in `confirmDelete`:

```ts
                onPress: () => writeItems((list) => list.filter((one) => one.id !== id)),
```

Becomes:

```ts
                onPress: () => {
                    void deleteReminder(id);
                },
```

Today, in `deleteMissed`:

```ts
                        onPress: () => writeItems((list) => list.map((one) =>
                            one.id === id ? withoutMissedDays(one, line.days) : one
                        )),
```

Becomes:

```ts
                        onPress: () => {
                            void deleteMissedTimes(id, line.days);
                        },
```

(both swipes already pass the purchase guard, `addingAndChangingWaits`,
before their confirm pop-ups, so the doors need no second guard).

## Step 9 — `scheduler/opening.ts` and `app/_layout.tsx`: the opening's line, and OK on every alert

**9a.** `scheduler/opening.ts` stays plain, so the log is handed in.
Today:

```ts
/** The work that belongs to one opening of Memory. */
export interface OpeningWork {
    /**
     * Reads the typed holiday dates again while the app could not read them,
     * so the alerts set next are set with them once they can be.
     */
    readHolidayDates: () => Promise<void>;
```

Becomes:

```ts
/** The work that belongs to one opening of Memory. */
export interface OpeningWork {
    /** Writes the opening on the app's own log and sweeps its old pockets. */
    logOpened: () => Promise<void>;
    /**
     * Reads the typed holiday dates again while the app could not read them,
     * so the alerts set next are set with them once they can be.
     */
    readHolidayDates: () => Promise<void>;
```

Today:

```ts
/** Finish all work belonging to one launch or foreground return. */
export async function completeOpening(work: OpeningWork): Promise<void> {
    await work.readHolidayDates();
```

Becomes:

```ts
/** Finish all work belonging to one launch or foreground return. */
export async function completeOpening(work: OpeningWork): Promise<void> {
    await work.logOpened();
    await work.readHolidayDates();
```

**9b.** `app/_layout.tsx`. The import block gains the log; today:

```ts
import { pageOfAlert } from '../modules/own-page';
import { phoneStorage } from '../modules/phone-storage';
```

becomes:

```ts
import { appLog } from '../modules/app-log';
import { pageOfAlert } from '../modules/own-page';
import { phoneStorage } from '../modules/phone-storage';
```

Today:

```ts
    const openingWork = (health: () => Promise<void>) => ({
      readHolidayDates: typedDateStore.readWhileUnread,
      runScheduler,
      showHealthNotice: health,
      showNewYearNotice,
    });
```

Becomes:

```ts
    const openingWork = (health: () => Promise<void>) => ({
      logOpened: () => appLog.opened(Date.now()),
      readHolidayDates: typedDateStore.readWhileUnread,
      runScheduler,
      showHealthNotice: health,
      showNewYearNotice,
    });
```

**9c.** OK is written on every alert, early or not (the plan). Today:

```ts
      if (actionDefinition.effectCode === 'acknowledge') {
        const okItemId = data?.itemId as string | undefined;
        if (okItemId) await recordEarlyOk(okItemId, alertFiredAt(response), dueAt, data?.earlyReminderBit === true, what);
        return;
      }
```

Becomes:

```ts
      if (actionDefinition.effectCode === 'acknowledge') {
        const okItemId = data?.itemId as string | undefined;
        if (okItemId) {
          void appLog.itemLine({
            at: Date.now(),
            id: okItemId,
            name: typeof data?.label === 'string' ? data.label : '',
            what: 'ok',
            ...(dueAt === null ? {} : { due: dueAt }),
            from: 'alert',
          });
          await recordEarlyOk(okItemId, alertFiredAt(response), dueAt, data?.earlyReminderBit === true, what);
        }
        return;
      }
```

The alert does not carry the reminder's kind, so the OK line leaves
`kind` off; that is why `ItemLine.kind` is optional.

## Step 10 — `scheduler/scheduler.ts`: misses, alerts and faults

**10a — import.** Today:

```ts
import { reminderLogs } from '../modules/history-log.ts';
```

Becomes:

```ts
import { appLog } from '../modules/app-log.ts';
import { reminderLogs } from '../modules/history-log.ts';
```

**10b — the morning roll's misses.** Today, in `rollTheDayOver`:

```ts
        await reminderLogs.logMissed(missed.flatMap((one) => {
            const item = rolled.find((candidate) => candidate.id === one.id);
            return item === undefined ? [] : [{ item, days: one.missedDays }];
        }));
```

Becomes:

```ts
        await reminderLogs.logMissed(missed.flatMap((one) => {
            const item = rolled.find((candidate) => candidate.id === one.id);
            return item === undefined ? [] : [{ item, days: one.missedDays }];
        }));
        for (const one of missed) {
            const item = rolled.find((candidate) => candidate.id === one.id);
            if (item === undefined) continue;
            for (const day of one.missedDays) {
                void appLog.itemLine({
                    at: now.getTime(), id: item.id, kind: item.kind,
                    name: item.label, what: 'missed', due: day, from: 'app',
                });
            }
        }
```

**10c — a line per alert.** A new plain function, placed directly above
`recordRun`:

```ts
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
```

And in `runOnce`, today:

```ts
        const applied = await applyPlan(plan);
        if (applied.failedToCreate > 0) {
```

becomes:

```ts
        const applied = await applyPlan(plan);
        logAlertsApplied(plan, queue, now);
        if (applied.failedToCreate > 0) {
```

**10d — a line per fault.** Today, in `recordRun`:

```ts
            seen.add(signature);
            faults.push(fault);
        }

        const raw = await phoneStorage.getItem(SAVED.health.name);
```

Becomes:

```ts
            seen.add(signature);
            faults.push(fault);
        }
        for (const fault of faults) {
            void appLog.appLine({ at: record.at, what: 'fault', which: faultSignature(fault) });
        }

        const raw = await phoneStorage.getItem(SAVED.health.name);
```

## Step 11 — the two Settings hooks

**11a — `app/settings.tsx`.** The import from
`'../modules/reminder-items'` today reads:

```ts
import { setAlerts } from '../modules/reminder-items';
```

and gains, on the line above it:

```ts
import { appLog } from '../modules/app-log';
```

Today, in `saveTime`:

```ts
        setClockTimes((before) => ({ ...before, [editingWhich]: time }));
        await setAlerts();
        setShowTimeModal(false);
```

Becomes:

```ts
        setClockTimes((before) => ({ ...before, [editingWhich]: time }));
        await setAlerts();
        void appLog.appLine({ at: Date.now(), what: 'settings-change', which: editingWhich });
        setShowTimeModal(false);
```

**11b — `modules/options/holidays/holiday-date-row.tsx`.** Today its
imports hold:

```ts
import { setAlerts } from '../../reminder-items';
```

which gains, on the line above it:

```ts
import { appLog } from '../../app-log';
```

Today:

```ts
    const afterChange = async () => {
        onClose();
        await setAlerts();
    };
```

Becomes:

```ts
    const afterChange = async () => {
        onClose();
        await setAlerts();
        void appLog.appLine({ at: Date.now(), what: 'settings-change', which: 'holiday-date' });
    };
```

Both the save and the undo of a typed date come through `afterChange`,
and both move alerts, so both are one `settings-change` line.

## The tests to write, in the building sitting

The tests are Claude's to arrange; this list is what must be proved, not
how to file it.

- `modules/app-log.ts` over a stand-in storage: a tap's line lands in its
  month's pocket; app lines trim at fourteen days; `opened` sweeps the
  old pockets and leaves the kept ones; `itemLinesSince` answers oldest
  first and only lines after the moment; `gathered` carries both records;
  a damaged pocket answers what it can and a throwing storage answers
  quietly.
- The doors: Done, Skip, Snooze, Delay, Un-check, Save (made and
  changed), the two deletes, and Merge each write their line, with the
  right `from`; a tap that was not taken writes none; a tap whose save
  failed writes none.
- The put-back: a Done since the backup is back after Replace; a Done
  then Un-check since the backup ends not done; a Done that no longer
  fits is left out; a file with no readable `exportedAt` puts nothing
  back; replaying twice lands on the same result.
- Export: the file carries `app_log`; with an unreadable list the file
  still comes out, without the reminders entry, and `readBackup` of it
  answers `'unreadableReminders'`.
- `restoreOf` leaves every `app_log` pocket as it is.
- `completeOpening` runs `logOpened` first; the existing opening-order
  tests gain the new field.
- `scheduler/tests/notsaved.test.ts` holds the list of files that are
  quiet on purpose; `modules/app-log.ts` joins it.

Existing tests that named the changed shapes were brought up with the
build: the six `OpeningWork` builders in `scheduler/tests/opening.test.ts`
gained `logOpened` and its `nextTurn` waits one more tick for the extra
step; `scheduler/tests/backupsettings.test.ts` expects `app_log` among
the own-way names; and the quiet list in `scheduler/tests/notsaved.test.ts`
gained `createAppLog` and `opened` in the new module and `putBackTapsSince`
in `modules/reminder-items.ts`.

## The order of the steps, and the checks

1. Step 1 (the new module) alone; `npx tsc --noEmit` stays silent.
2. Steps 2, 3, 4 and 5 as one block — the `'own'` mark makes TypeScript
   demand Export's and Replace's answers together; `npx tsc` after the
   block, not between.
3. Step 6, then 7 and 8 (the pages onto the doors); `npx tsc`.
4. Steps 9, 10 and 11; `npx tsc`.
5. The tests above; the whole set runs, 986 existing plus the new ones.
6. The closing check: each hook in the table above has its line written
   by running the door in a test, not by reading; and no second copy —
   the put-back and the page logs each write nothing the other owns.

Every edit in this sheet was applied to a copy of the tree before the
sheet was called done, and the sheet was then built in that same sitting:
the suite runs 1003 of 1003, with the new tests in
`scheduler/tests/applog.test.ts`, and `npx tsc --noEmit` is silent.

## Left out on purpose, so no one reopens it by accident

- The app's own list surgery — the One Time turn, the birth-year split,
  the cycle clears, `withMissedDays` on the roll — writes no `changed`
  lines: the plan names the person's acts, and the roll's own `missed`
  lines plus the run lines already tell the app's side.
- Drags write nothing: a reorder changes no reminder.
- A banner body tap writes nothing: it only opens a page.
- Then on a shifted day writes nothing (it changes nothing); Next Day is
  a push-back and arrives as a `delay` line through the snooze door.
- Protection for a Replace cut off partway stays unbuilt, as already
  decided; the put-back replays safely on a second Replace.
- The medicines log and backups that carry the page logs are separate
  questions, not this piece.
