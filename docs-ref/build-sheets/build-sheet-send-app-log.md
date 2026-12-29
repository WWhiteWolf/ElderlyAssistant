# Build sheet — sending the App's log from Feedback

I am in no hurry. I work alone. Be thorough. No shortcuts. Do not use an
easier way over the better or best way. If there is any question, check
the options or bring it to me. Do not put the same thing in more than
one place unless it is absolutely necessary. Do not make any edits
without an explicit Go.

In: the whole of sending the App's log from Feedback — the decisions, what
the person sees, what the file holds, the three Expo parts to install, every
code change word for word, the script that applies them, the Mac checks, the
words still to be approved, what Patrick tries on his phone, and the record
to bring current afterward. Out: the session writing the code starts here and
reads nothing else.

The changes were made on a copy of the project as it stood with build 153 on
his phone, and every block below was taken from that copy by a script. The
sheet was then proved from its own text: its blocks were applied to a fresh
copy by the script in **Step 2**, and the Mac tests, the type check and the
lint were run on the result. If a patch no longer fits a file, the script
says which and changes nothing; stop and compare before going on.

## What this is

A person can send Patrick the App's log from Feedback, so he can have a fault
diagnosed and fixed. His words: "The App Log can be employed by the user to
email me errors/problems/faults, so I can get them diagnosed and fixed."

A button on the Feedback pop-up opens a letter in the phone's own Mail, to
the Feedback address, holding the form's five answers, with one file
attached. The file holds the App's log, the reminders and the Settings as
they stand at that moment, and the app's and the phone's details. Before the
file is made, everything the person typed is X-ed out of it. Nothing leaves
the phone until the person taps Send in Mail.

## The decisions

Patrick's, in `docs/rulings.md` under the app's design:

- A button on Feedback sends it. Export stays the backup.
- What is sent is the whole App's log, by itself, with the names X-ed out.
- The typed notes are X-ed out with the names.
- The person does not have to say what went wrong: "That should be
  observable from the log." So the log holds each reminder whole: its kind,
  its settings and its options.
- The app and phone details, and the app's settings, are added only at the
  sending. The log does not hold them.
- A person's own words are matched to a reminder by its kind and its time.
  The User's Guide tells them how, in detail, and the Feedback pop-up has a
  link that opens the Guide at that section.
- When Mail is not set up on the phone, the app says so plainly and points
  to the Guide.
- He writes the updated Guide himself, with an overview whose links open the
  detailed sections.

Claude's suggestions, each agreed by him:

- One letter carries what the person typed on the form and the log as a
  file. The file holds the log and nothing of the form. Send Feedback stays
  as it is, a `mailto:` letter without the file, which any mail app can open.
- The new code is two files beside the backup's two, split the same way:
  `modules/app-log-file.ts` makes the file's text and is plain, so the Mac
  tests load it; `modules/app-log-send.ts` is the phone's side.
- A third new file, `modules/cache-file.ts`, holds the writing of a file
  into the app's own storage, for Export and the sending alike.
- The phone's model is read through `expo-device`, added in the same new
  build as `expo-mail-composer`.
- Typed text is X-ed out unless its field is said to hold the app's own
  words, so a typed field added later is X-ed out with nobody having to
  remember it.
- The file adds the reminders as they stand at the sending, X-ed out the
  same way. A reminder made before this build and not changed since is
  nowhere in the log whole; this way every reminder is in the file.
- A setting's earlier value is not added to the log.
- The words, as drafted. They are in the code below.

Claude's to work out, and settled in this sheet:

- **The Guide opens at any section by its name.** It is one general ability,
  so the links in his overview can use it later. `GUIDE_SECTIONS` in
  `constants/user-guide.ts` names the sections another page opens, and the
  heading and the link are both written from it.
- **The Feedback pop-up steps aside for the Guide.** Every pop-up is drawn at
  the root, over every page (`components/Cover.tsx`), so Feedback shows only
  while Settings is the page in view. The form's answers are kept by the
  Settings page, so they are there again on the way back, and are emptied
  when the form is closed.
- **Each option says which of its text is the app's own,** in a new part of
  the option shape, `appsOwnText`, so an option still goes in or comes out
  whole. The reminder's own such fields are listed once, beside its shape, in
  `modules/reminder-types.ts`. The log lines' are listed beside the lines, in
  `modules/app-log.ts`.
- **Each Settings name says whether it holds the person's own words,** in
  `constants/saved-names.ts`, and the type check refuses a setting that does
  not say. Only the person's name does.
- **A name inside the words a failed save showed** gets there only through
  `tapOn` in `modules/not-saved.ts`, between its double quotes, so the taking
  out is written beside it, `withTappedNameAs`.
- **A changed line and a deleted line hold the reminder as it was until
  then,** under `was`, beside the reminder as saved, under `item`. Without it
  a reminder made before this build, changed the day after a fault, would be
  nowhere in the file as it stood on the day of the fault. With it, how any
  reminder was set on any day is the `was` of the first change after that
  day, or the reminder as it stands when there has been none.
- **The name of a file the app makes** is written once, `appFileName` in
  `constants/page-names.ts`: the app's name, what the file is, and the stamp,
  which is `fileStampOf` in `constants/dates.ts`. Export's file and the log's
  file are both named by it.
- **A pop-up button that is waiting says "Please wait" and takes no tap.**
  The Pay button already did this for itself; it is one ability of
  `PopupButton` now, `waiting`, which Pay and Send with App's Log both use.
- **The app's version and the build's number are read once,** in
  `constants/build-variant.ts`, through `expo-application`. The line Settings
  had read `Constants.nativeApplicationVersion`, a name `expo-constants` no
  longer has in the 58 set; the foot of Settings showed the right version
  only because the project's own came first. It shows the same version now.
- **A line is written in the App's log when the log is sent,** `send`, before
  the log is gathered, so the file carries it, as Export's line is.
- **How far the phone's clock stands from UTC** is added to the details.
  Every moment in the log is the phone's count of milliseconds, and a
  reminder's hour and minute are the phone's own clock, so without it a 9:00
  alert cannot be told from a 6:00 one. The zone's name is not added.
- **What cannot be read is left out, with an empty place.** When the
  reminders or the Settings cannot be read, the file is still made and says
  so by `null`; the log is worth sending without them.
- **Expo's plug-in for the mail part stays as Expo's installer writes it.**
  See **The three Expo parts**.

## What the person sees

On Settings, the Feedback row opens the Feedback pop-up as it does today.
Under the rating there is a new block, above the thank-you lines:

- a heading, "If something went wrong";
- two sentences: "You can also send me the app's own record of what
  happened, so I can find the fault. Your reminder names and notes are X-ed
  out before it leaves your phone.";
- a link, "What is sent, and how to describe a reminder";
- a button, "Send with App's Log".

The two buttons at the foot stay: Cancel and Send Feedback.

The link closes the pop-up from view and opens the User's Guide with the
heading "Sending the App's log" at the top of the page. Back returns to
Settings with the Feedback pop-up open and everything typed still there.

Send with App's Log opens the phone's own Mail with a letter to the Feedback
address. Its subject is "Daily Reminders Feedback, with the App's log". Its
words are the five answers, as Send Feedback writes them, and one more line:
"The App's log is attached. Reminder names and notes are X-ed out." One file
is attached, named like `Daily-Reminders-App-Log-2026-12-29-1405.json`.

- When the person sends the letter, or keeps it as a draft, the pop-up
  closes and its answers are emptied.
- When the person closes the letter without sending, the pop-up is still
  there with what they typed.
- When the phone's own Mail has no account, no letter opens. A message says
  "Mail is not set up", with OK and Open the Guide; the second opens the
  Guide at the same section.
- When the file or the letter cannot be made, a message says "The App's log
  was not sent".

On an Android phone the letter opens in a mail app on the phone, and
Android never says whether it was sent, so the pop-up closes each time.

## What the file holds

It is JSON, made by `logFileText` in `modules/app-log-file.ts`:

    {
      "app": "Daily Reminders",
      "type": "app-log",
      "madeAt": "2026-12-29T19:05:00.000Z",
      "details": { "appVersion", "buildNumber", "phoneModel", "systemName",
                   "systemVersion", "minutesFromUtc", "notifications" },
      "settings": { each Settings name and its value, or null },
      "reminders": [ each reminder as saved, in saved order, or null ],
      "log": { "items": { "2026-12": [ lines ] }, "app": [ lines ] }
    }

- **It is not a backup.** Its `type` is not the backup's mark and it has no
  `data`, so Restore answers "Not a backup from this app" and names X-ed out
  can never be put over real ones. A test holds this.
- **A reminder's name is its kind and its place on its own page.** The kinds
  are counted along the saved list, so "Daily 3" is the third reminder on the
  person's Daily page at the sending. A reminder the log knows and the list
  no longer holds is counted on after those and says so: "Daily 5 (deleted)".
  A line that cannot know its kind takes it from another line about the same
  reminder, and when no line knows it the word is "Reminder". When the list
  could not be read, the count follows the log and none says deleted.
- **The same stand-in is on every line about a reminder,** by its id: on the
  reminder itself, on each line of what happened to it, on each alert's line,
  and on the reminder held whole inside a made or changed line.
- **Typed text becomes "X-ed out, 9 characters".** That is a note, the name
  of a day of the person's own under Holidays, the person's own name among
  the Settings, and any text in a field nobody has named. An empty text
  stays empty.
- **The words a failed save showed** keep the app's words. The name between
  the quotes becomes the reminder's stand-in when one reminder has that name,
  and is X-ed out when none or more than one has.
- **The storage's own words about what went wrong** are kept, with any
  reminder's name they quote replaced by its stand-in, where the name stands
  as whole words.
- **Kept as they are:** every number and switch; the id, the kind, an early
  reminder's unit and time of day; the Holidays choices other than the names
  of the person's own days; the answer to "If it is missed"; and on a line,
  what happened, where it came from, and which thing was being saved.
- **A made or changed line holds the reminder whole,** under `item`, and a
  changed or deleted line holds it as it was until then, under `was`, from
  this build on. Lines written by earlier builds have neither.

## Where each thing lives

| Thing | Its one home |
| --- | --- |
| The file's text: X-ing out, stand-in names | `modules/app-log-file.ts`, new |
| Gathering on the phone, and the letter | `modules/app-log-send.ts`, new |
| Writing a file into the app's own storage | `modules/cache-file.ts`, new |
| The log's lines, and which of their text is the app's own | `modules/app-log.ts` |
| Which text on a reminder is the app's own | `modules/reminder-types.ts`, and each option's `appsOwnText` |
| Which Settings hold the person's own words | `constants/saved-names.ts` |
| Taking a name out of a failed save's words | `modules/not-saved.ts`, beside `tapOn` |
| The name of a file the app makes, and the stamp in it | `constants/page-names.ts`, and `constants/dates.ts` |
| A pop-up button that is waiting | `components/Popup.tsx` |
| The app's version and the build's number | `constants/build-variant.ts` |
| The button, the link, the messages and the letter's words | `app/settings.tsx` |
| The Guide's sections other pages open, and the new section's words | `constants/user-guide.ts`, with `docs/user-guide.md` kept the same |
| Opening the Guide at a section | `app/user-guide.tsx` |

## The three Expo parts

Read on 2026-12-29: Expo's pages for the 58 set, Expo's own list of versions
for the set (`node_modules/expo/bundledNativeModules.json`), and the two new
parts' own files, fetched from npm into a scratch folder.

- **`expo-mail-composer` ~58.0.4.** `isAvailableAsync()` is true when the
  phone has mail set up for sending; on the iPhone it asks
  `MFMailComposeViewController.canSendMail()`, which wants an account in the
  phone's own Mail. `composeAsync({ recipients, subject, body, attachments })`
  opens the letter and answers with a status: `sent`, `saved`, `cancelled`
  or `undetermined`; Android always answers `sent`. An attachment is the
  address of a file inside the app's own storage; on Android the part's own
  settings cover the app's files folder and its cache folder.
- **Its build plug-in.** The part carries one, which Expo's page does not
  mention, and Expo's installer adds it to `plugins` in `app.json` by itself.
  It adds a list of 22 mail apps' link names to the iPhone's settings for the
  app, which lets the app ask which mail apps are on the phone, through the
  part's `getClients()`. The app never asks. The line stays as Expo's
  installer writes it: that is the set-up Expo supports, and a line taken out
  by hand would have to be remembered at every later install.
- **`expo-device` ~58.0.5.** No configuration. The three taken are
  `Device.modelName`, `Device.osName` and `Device.osVersion`, each text or
  nothing. `Device.deviceName` is never taken: it can be the person's own
  name for the phone.
- **`expo-application` ~58.1.2.** Already in `node_modules`, brought in by
  `expo-notifications`, and so already in every build; it is named in
  `package.json` now because the app's own code asks it. No configuration.
  `Application.nativeApplicationVersion` and `Application.nativeBuildVersion`,
  each text or nothing.

All three carry native code. The mail part and the device part are new to
the build, so the phone needs a new build before any of this can be tried.

## Step 1 — install the three parts

From the project folder, in Terminal:

    npx expo install expo-application expo-device expo-mail-composer

Then look at two files. `package.json` must show these three lines among its
dependencies, with these versions:

    "expo-application": "~58.1.2",
    "expo-device": "~58.0.5",
    "expo-mail-composer": "~58.0.4",

`app.json` must show `"expo-mail-composer"` as a new last line of `plugins`,
added by the installer. If it is not there, add it by hand after
`"expo-web-browser"`. Nothing else in either file changes, and
`package-lock.json` changes with them.

His ruling on installs, in `docs/rulings.md` under Publishing and the App
Store, holds here: every npm check stays on. If the install stops on a
conflict, as installing over the old set once did on the date picker's
optional peer, do not use `legacy-peer-deps` or `--force`. Delete
`node_modules` and `package-lock.json`, run `npm install`, and check the
three lines again.

## Step 2 — apply the changes

Every change is a block further down, under **The changes, file by file**,
marked for the script below. Save the script outside the project, in the
session's scratch folder, and run it from the project folder: first without
`--apply`, which only checks and changes nothing, then with it.

````python
#!/usr/bin/env python3
"""Apply the code changes a build sheet carries.

Run from the project folder, with the sheet's path:

    python3 <this file> docs-ref/build-sheets/build-sheet-send-app-log.md
    python3 <this file> docs-ref/build-sheets/build-sheet-send-app-log.md --apply

Without --apply it only checks: every new file must not exist yet, and every
patch must fit the file as it stands. It changes nothing. With --apply it
checks the same way first, and only when everything fits does it write the
new files and apply the patches.

In the sheet, a block to apply is a fenced block of four backquotes with a
marker line straight above it: <!-- new-file: PATH --> or <!-- patch: PATH -->.
"""

import os
import re
import subprocess
import sys

MARKER = re.compile(r'^<!-- (new-file|patch): (\S+) -->$')
FENCE = '````'


def blocks_in(sheet_text):
    """Each marked block of the sheet: its kind, its path, and its text."""
    lines = sheet_text.split('\n')
    found = []
    at = 0
    while at < len(lines):
        marked = MARKER.match(lines[at])
        if not marked:
            at += 1
            continue
        if at + 1 >= len(lines) or not lines[at + 1].startswith(FENCE):
            sys.exit(f'line {at + 1}: the marker for {marked.group(2)} has no block under it')
        end = at + 2
        while end < len(lines) and lines[end] != FENCE:
            end += 1
        if end == len(lines):
            sys.exit(f'line {at + 1}: the block for {marked.group(2)} is never closed')
        found.append((marked.group(1), marked.group(2), '\n'.join(lines[at + 2:end]) + '\n'))
        at = end + 1
    return found


def patch_fits(text, dry_run):
    """Run patch on one block. True when it fits, or was applied."""
    command = ['patch', '-p1', '--forward', '--silent']
    if dry_run:
        command.append('--dry-run')
    done = subprocess.run(command, input=text, text=True, capture_output=True)
    if done.returncode != 0:
        print(done.stdout + done.stderr)
    return done.returncode == 0


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    apply = '--apply' in sys.argv[2:]
    with open(sys.argv[1], encoding='utf-8') as sheet:
        blocks = blocks_in(sheet.read())
    if not blocks:
        sys.exit('no marked blocks were found in the sheet')

    problems = []
    for kind, path, text in blocks:
        if kind == 'new-file' and os.path.exists(path):
            problems.append(f'{path} is already there, and the sheet makes it new')
        if kind == 'patch' and not os.path.exists(path):
            problems.append(f'{path} is not there, and the sheet changes it')
        elif kind == 'patch' and not patch_fits(text, dry_run=True):
            problems.append(f'the patch for {path} does not fit the file as it stands')
    if problems:
        print('Nothing was changed. Stop and compare:')
        for problem in problems:
            print(f'  - {problem}')
        sys.exit(1)

    new_files = [path for kind, path, _ in blocks if kind == 'new-file']
    patched = [path for kind, path, _ in blocks if kind == 'patch']
    if not apply:
        print(f'Everything fits: {len(new_files)} new files and {len(patched)} files to change. Nothing was changed.')
        return

    for kind, path, text in blocks:
        if kind == 'new-file':
            with open(path, 'w', encoding='utf-8') as made:
                made.write(text)
        elif not patch_fits(text, dry_run=False):
            sys.exit(f'the patch for {path} stopped partway; compare the file by hand')
    print(f'Done: {len(new_files)} new files written and {len(patched)} files changed.')
    for path in new_files:
        print(f'  new      {path}')
    for path in patched:
        print(f'  changed  {path}')


if __name__ == '__main__':
    main()
````

    python3 <scratch>/apply-sheet.py docs-ref/build-sheets/build-sheet-send-app-log.md
    python3 <scratch>/apply-sheet.py docs-ref/build-sheets/build-sheet-send-app-log.md --apply

The check must say: "Everything fits: 5 new files and 24 files to change. Nothing was changed."

## Step 3 — the checks on the Mac

From the project folder:

    node --experimental-strip-types scheduler/tests/run-all.ts
    npx tsc --noEmit
    npx expo lint

- The tests: 1126 passed, 0 failed. Before the changes there are 1104.
- The type check and the lint say nothing.

Then the closing check of the piece, as every piece has.

## The changes, file by file

### The three new code files

`modules/cache-file.ts`: the one writer of a file into the app's own storage.

<!-- new-file: modules/cache-file.ts -->
````ts
// A file written into the app's own storage on the phone, where the share
// screen and a Mail letter can pick it up. Export writes the backup file
// here, and the sending of the App's log writes its file here.

import { File, Paths } from 'expo-file-system';

/** Write `text` as a file of this name, in place of an earlier one of the same name. */
export async function writeCacheFile(fileName: string, text: string): Promise<File> {
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    await file.write(text);
    return file;
}
````

`modules/app-log-file.ts`: the file's text. Plain, so the Mac tests load it.

<!-- new-file: modules/app-log-file.ts -->
````ts
// The file a person sends Patrick from Feedback, so a fault can be found.
//
// It holds the App's log, the reminders and the Settings as they stand at the
// sending, and the app's and the phone's details. Before it leaves the phone,
// what the person typed is X-ed out: a piece of text is X-ed out unless its
// field is said to hold the app's own words, so a typed field added later is
// X-ed out with nobody having to remember it. A reminder's name becomes its
// kind and its place on its own page, such as "Daily 3", the same on every
// line, so what a person writes in the letter is matched to a reminder by its
// kind and its time. The log on the phone, and Export, keep the names.
//
// The file is not a backup and does not carry a backup's mark, so Restore
// refuses it, and names X-ed out can never be put over a person's real ones.
//
// The phone's side, which gathers all this and opens the letter, is
// `modules/app-log-send.ts`. Plain, with no React Native, so the Mac tests
// load it.

import { APP_NAME, pageLabelFor } from '../constants/page-names.ts';
import { settingNamesWithoutOwnWords } from '../constants/saved-names.ts';
import { isCurrentSavedKind } from '../scheduler/translators/translate.ts';
import { LINES_OWN_TEXT_FIELDS, type GatheredLog } from './app-log.ts';
import { withTappedNameAs } from './not-saved.ts';
import { OPTIONS_OWN_TEXT_FIELDS } from './options/all-options.ts';
import { APPS_OWN_TEXT_FIELDS, type ReminderItem } from './reminder-types.ts';

/** The app's and the phone's details, as the phone's side reads them at the sending. */
export interface SendingDetails {
    appVersion: string;
    /** The build's own number, or nothing when the phone gives none. */
    buildNumber: string | null;
    /** The phone's model and its system, as the phone names them. */
    phoneModel: string | null;
    systemName: string | null;
    systemVersion: string | null;
    /**
     * How far the phone's clock stands from UTC at the sending, in minutes,
     * ahead counted as more. Every moment in the file is the phone's count of
     * milliseconds; with this it reads as the time the person saw.
     */
    minutesFromUtc: number;
    /** What the phone answers about this app's notifications, or nothing when it would not say. */
    notifications: unknown;
}

/** Everything the file is made from, as it stands at the sending. */
export interface LogFileParts {
    log: GatheredLog;
    /** The reminders, in their saved order, or nothing when they could not be read. */
    reminders: ReminderItem[] | null;
    /** The Settings, by saved name, or nothing when they could not be read. */
    settings: Record<string, string | null> | null;
    details: SendingDetails;
}

/** What marks the file as the App's log for sending. It is not a backup's mark, so Restore refuses the file. */
const LOG_FILE_TYPE = 'app-log';

/** The fields of a reminder whose text is the app's own: the reminder's, and each option's. */
const REMINDER_OWN_TEXT: ReadonlySet<string> = new Set([...APPS_OWN_TEXT_FIELDS, ...OPTIONS_OWN_TEXT_FIELDS]);

/** The fields of a log line whose text is the app's own. */
const LINE_OWN_TEXT: ReadonlySet<string> = new Set(LINES_OWN_TEXT_FIELDS);

/** What stands where a piece of typed text was: that it was there, and how long it was. */
export function xedOut(text: string): string {
    if (text === '') return '';
    return `X-ed out, ${text.length} ${text.length === 1 ? 'character' : 'characters'}`;
}

/** A saved thing's fields, or nothing when it is not a thing with fields. */
function fieldsOf(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/**
 * A saved thing with every piece of text X-ed out, except the text in the
 * fields named as holding the app's own words. A number, a switch and an
 * empty place go as they are. A list is gone through under its own field's
 * name, and a thing inside a thing field by field, however deep.
 */
function withTextXedOut(value: unknown, ownText: ReadonlySet<string>, field?: string): unknown {
    if (typeof value === 'string') return field !== undefined && ownText.has(field) ? value : xedOut(value);
    if (Array.isArray(value)) return value.map((one) => withTextXedOut(one, ownText, field));
    const fields = fieldsOf(value);
    if (fields === null) return value;
    return Object.fromEntries(Object.entries(fields).map(([name, one]) => [name, withTextXedOut(one, ownText, name)]));
}

/** The word a stand-in name begins with: the kind's page name, or Reminder when the kind is not one the app has. */
function kindWordOf(kind: unknown): string {
    return isCurrentSavedKind(kind) ? pageLabelFor(kind) : 'Reminder';
}

/** Every line of the log, what happened to the reminders first, oldest month first. */
function everyLineOf(log: GatheredLog): Record<string, unknown>[] {
    return [...Object.values(log.items).flat(), ...log.app].flatMap((line: unknown) => {
        const fields = fieldsOf(line);
        return fields === null ? [] : [fields];
    });
}

/**
 * The name each reminder goes by in the file, by its id.
 *
 * One on the saved list is its kind and its place among that kind there,
 * which is its place on its own page: "Daily 3". One the log knows and the
 * list no longer holds is counted on after those, in the order the log first
 * names it, and says so: "Daily 5 (deleted)". When the list could not be
 * read, every reminder is counted in the log's order and none says deleted.
 */
function standInNames(reminders: readonly ReminderItem[] | null, lines: readonly Record<string, unknown>[]): Map<unknown, string> {
    const names = new Map<unknown, string>();
    const counted = new Map<string, number>();
    const nameNext = (id: unknown, kind: unknown, ending: string): void => {
        if (names.has(id)) return;
        const word = kindWordOf(kind);
        const place = (counted.get(word) ?? 0) + 1;
        counted.set(word, place);
        names.set(id, `${word} ${place}${ending}`);
    };

    for (const one of reminders ?? []) nameNext(fieldsOf(one)?.id, fieldsOf(one)?.kind, '');

    // A line that cannot know its reminder's kind, an alert's OK for one,
    // takes the kind from another line about the same reminder.
    const kindById = new Map<unknown, unknown>();
    for (const line of lines) {
        if (isCurrentSavedKind(line.kind) && !kindById.has(line.id)) kindById.set(line.id, line.kind);
    }
    const ending = reminders === null ? '' : ' (deleted)';
    for (const line of lines) {
        if (line.id !== undefined) nameNext(line.id, kindById.get(line.id), ending);
    }
    return names;
}

/**
 * The stand-in for each name a reminder has gone by, for the places where a
 * name stands with no id beside it. A name two reminders share cannot say
 * which one it means, so it is X-ed out plainly.
 */
function standInsByName(
    reminders: readonly ReminderItem[] | null,
    lines: readonly Record<string, unknown>[],
    names: ReadonlyMap<unknown, string>,
): Map<string, string> {
    const idsByName = new Map<string, Set<unknown>>();
    const note = (name: unknown, id: unknown): void => {
        if (typeof name !== 'string' || name === '') return;
        const ids = idsByName.get(name) ?? new Set<unknown>();
        ids.add(id);
        idsByName.set(name, ids);
    };
    for (const one of reminders ?? []) note(fieldsOf(one)?.label, fieldsOf(one)?.id);
    for (const line of lines) note(line.name, line.id);

    const standIns = new Map<string, string>();
    for (const [name, ids] of idsByName) {
        const only = ids.size === 1 ? names.get([...ids][0]) : undefined;
        standIns.set(name, only ?? xedOut(name));
    }
    return standIns;
}

/** True for a letter or a digit, in any alphabet. */
function isLetterOrDigit(character: string | undefined): boolean {
    if (character === undefined) return false;
    return character.toLowerCase() !== character.toUpperCase() || (character >= '0' && character <= '9');
}

/**
 * The storage's own words about what went wrong, with any reminder's name
 * they quote replaced by its stand-in. A name is taken out where it stands
 * as whole words, the longest name first, and what has been put in is not
 * gone through again.
 */
function withoutKnownNames(text: string, standIns: ReadonlyMap<string, string>): string {
    const longestFirst = [...standIns.keys()].sort((a, b) => b.length - a.length);
    let out = '';
    let at = 0;
    while (at < text.length) {
        const name = longestFirst.find((one) => text.startsWith(one, at)
            && !isLetterOrDigit(text[at - 1])
            && !isLetterOrDigit(text[at + one.length]));
        if (name === undefined) {
            out += text[at];
            at += 1;
        } else {
            out += standIns.get(name);
            at += name.length;
        }
    }
    return out;
}

/** A reminder as the file carries it: its typed text X-ed out, and its name its stand-in. */
function reminderForSending(item: unknown, names: ReadonlyMap<unknown, string>): unknown {
    const xed = withTextXedOut(item, REMINDER_OWN_TEXT);
    const fields = fieldsOf(xed);
    const standIn = names.get(fieldsOf(item)?.id);
    return fields === null || standIn === undefined ? xed : { ...fields, label: standIn };
}

/**
 * A line of the log as the file carries it. Its `name` becomes the
 * reminder's stand-in; its `item` and its `was` are each a reminder, and go
 * as one; the name
 * inside the words a failed save showed becomes its stand-in; the storage's
 * words lose any name they quote; and any other text that is not the app's
 * own is X-ed out.
 */
function lineForSending(
    line: unknown,
    names: ReadonlyMap<unknown, string>,
    standIns: ReadonlyMap<string, string>,
): unknown {
    const fields = fieldsOf(line);
    if (fields === null) return withTextXedOut(line, LINE_OWN_TEXT);
    return Object.fromEntries(Object.entries(fields).map(([field, value]) => {
        if (field === 'item' || field === 'was') return [field, reminderForSending(value, names)];
        if (typeof value !== 'string') return [field, withTextXedOut(value, LINE_OWN_TEXT, field)];
        if (field === 'name') return [field, names.get(fields.id) ?? xedOut(value)];
        if (field === 'said') return [field, withTappedNameAs(value, (name) => standIns.get(name) ?? xedOut(name))];
        if (field === 'problem') return [field, withoutKnownNames(value, standIns)];
        return [field, withTextXedOut(value, LINE_OWN_TEXT, field)];
    }));
}

/** The Settings as the file carries them: one that holds the person's own words X-ed out, the rest as they are. */
function settingsForSending(settings: Record<string, string | null>): Record<string, string | null> {
    const asTheyAre = new Set(settingNamesWithoutOwnWords());
    return Object.fromEntries(Object.entries(settings).map(([name, value]) =>
        [name, value === null || asTheyAre.has(name) ? value : xedOut(value)]));
}

/** The text of the file made at `now`. What it is handed is left as it was. */
export function logFileText(parts: LogFileParts, now: number): string {
    const lines = everyLineOf(parts.log);
    const names = standInNames(parts.reminders, lines);
    const standIns = standInsByName(parts.reminders, lines, names);
    const forSending = (line: unknown) => lineForSending(line, names, standIns);
    return JSON.stringify({
        // Who made the file, and when, for a person looking at it.
        app: APP_NAME,
        type: LOG_FILE_TYPE,
        madeAt: new Date(now).toISOString(),
        details: parts.details,
        settings: parts.settings === null ? null : settingsForSending(parts.settings),
        reminders: parts.reminders === null ? null : parts.reminders.map((one) => reminderForSending(one, names)),
        log: {
            items: Object.fromEntries(Object.entries(parts.log.items).map(([month, monthLines]) =>
                [month, Array.isArray(monthLines) ? monthLines.map(forSending) : []])),
            app: parts.log.app.map(forSending),
        },
    }, null, 2);
}
````

`modules/app-log-send.ts`: the phone's side.

<!-- new-file: modules/app-log-send.ts -->
````ts
// Sending the App's log to Patrick from Feedback: the phone's side.
//
// It gathers the log, the reminders and the Settings as they stand, and the
// app's and the phone's details, has `modules/app-log-file.ts` make the file
// with what the person typed X-ed out, writes it into the app's own storage,
// and opens a letter in the phone's own Mail with the file attached. The
// person sends the letter, or does not; nothing goes by itself. The words of
// the letter are the Feedback form's, handed in.

import * as Device from 'expo-device';
import * as MailComposer from 'expo-mail-composer';
import * as Notifications from 'expo-notifications';
import { appLog } from './app-log';
import { logFileText } from './app-log-file';
import { readBackupSettings } from './backup-settings';
import { writeCacheFile } from './cache-file';
import { phoneStorage } from './phone-storage';
import { readSavedReminderItems } from './reminder-list-storage';
import { appNow } from '../constants/app-clock';
import { APP_VERSION, BUILD_NUMBER } from '../constants/build-variant';
import { appFileName } from '../constants/page-names';

/**
 * How the sending went. `noMail`: the phone's own Mail is not set up, so no
 * letter was opened. `left`: the letter left the form, sent or kept as a
 * draft. `cancelled`: the person closed the letter without sending it.
 * `failed`: the file or the letter could not be made.
 */
export type LogSending = 'noMail' | 'left' | 'cancelled' | 'failed';

/**
 * Open a letter with the App's log attached. The log's own line for the
 * sending is written first, so the file carries it, as Export's is.
 */
export async function sendAppLog(letter: { to: string; subject: string; body: string }): Promise<LogSending> {
    try {
        if (!(await MailComposer.isAvailableAsync())) return 'noMail';
        const now = appNow();
        await appLog.appLine({ at: now, what: 'send' });
        const [log, saved, settings, notifications] = await Promise.all([
            appLog.lines(now),
            readSavedReminderItems(),
            // What cannot be read is left out, and the file says so by its
            // empty place: the log is still worth sending without it.
            readBackupSettings(phoneStorage).catch(() => null),
            Notifications.getPermissionsAsync().catch(() => null),
        ]);
        const text = logFileText({
            log,
            reminders: saved.failed ? null : saved.items,
            settings,
            details: {
                appVersion: APP_VERSION,
                buildNumber: BUILD_NUMBER,
                phoneModel: Device.modelName,
                systemName: Device.osName,
                systemVersion: Device.osVersion,
                minutesFromUtc: -new Date(now).getTimezoneOffset(),
                notifications,
            },
        }, now);
        // Named like Daily-Reminders-App-Log-2026-12-10-0905.json.
        const file = await writeCacheFile(appFileName('App-Log', now), text);
        const sent = await MailComposer.composeAsync({
            recipients: [letter.to],
            subject: letter.subject,
            body: letter.body,
            attachments: [file.uri],
        });
        return sent.status === MailComposer.MailComposerStatus.CANCELLED ? 'cancelled' : 'left';
    } catch {
        return 'failed';
    }
}
````

### The log, and the lines that hold a reminder whole

`modules/app-log.ts`: a line may hold the reminder whole; the `send` line;
which of a line's text is the app's own; and the whole log handed over as
lines, of which the backup's text is made.

<!-- patch: modules/app-log.ts -->
````diff
--- a/modules/app-log.ts
+++ b/modules/app-log.ts
@@ -11,12 +11,14 @@
 //
 // One thing looks in it: Claude, when Patrick sends it to have a fault
 // found. Export gathers the whole log into the backup file under the one
-// name `SAVED.appLog`; Replace leaves the phone's log as it is.
+// name `SAVED.appLog`; Replace leaves the phone's log as it is. A person
+// sends it to Patrick from Feedback, in a file of its own with what they
+// typed X-ed out; that file is made in `modules/app-log-file.ts`.
 
 import { dayKeyOf } from '../constants/dates.ts';
 import { SAVED } from '../constants/saved-names.ts';
 import { phoneStorage, type KeyValueStorage } from './phone-storage.ts';
-import type { ReminderKind } from './reminder-types.ts';
+import type { ReminderItem, ReminderKind } from './reminder-types.ts';
 import { createTurns } from './turns.ts';
 
 /** Where an act came from: an alert's button, a page, or the app's own working. */
@@ -44,6 +46,17 @@
     from: ActFrom;
     /** Where a push-back moved it to. */
     until?: number;
+    /**
+     * The reminder whole, as it was saved, on a made or a changed line: its
+     * kind, its day and time, its settings and its options.
+     */
+    item?: ReminderItem;
+    /**
+     * The reminder whole, as it was until then, on a changed line and on a
+     * deleted one. With `item`, the log shows how a reminder was set on the
+     * day of a fault, whatever was done to it afterward.
+     */
+    was?: ReminderItem;
 }
 
 /**
@@ -54,7 +67,7 @@
 export interface AppLine {
     at: number;
     what: 'opened' | 'alert-set' | 'alert-off' | 'saved' | 'not-saved'
-        | 'replace' | 'merge' | 'export' | 'fault';
+        | 'replace' | 'merge' | 'export' | 'send' | 'fault';
     /** The reminder an alert line is for, and its name. */
     id?: string;
     name?: string;
@@ -72,6 +85,22 @@
     count?: number;
 }
 
+/**
+ * The fields of a line whose text is the app's own and never typed by the
+ * person. A line's `name` is the reminder's name, `said` holds it inside the
+ * app's words, and `problem` is the storage's words; the file sent from
+ * Feedback deals with each of those three, keeps the text in these, and
+ * X-es out any other.
+ */
+export const LINES_OWN_TEXT_FIELDS = ['id', 'kind', 'what', 'from', 'which'] as const satisfies
+    readonly (keyof ItemLine | keyof AppLine)[];
+
+/** The whole log: what happened to the reminders, by month, oldest first, and what the app did. */
+export interface GatheredLog {
+    items: Record<string, ItemLine[]>;
+    app: AppLine[];
+}
+
 /** How many months of item lines are kept: this month and twelve back. */
 const MONTHS_KEPT = 13;
 /** How far past the kept months the opening sweep reaches, for a phone left unopened. */
@@ -116,6 +145,8 @@
     appLine(line: AppLine): Promise<void>;
     /** The opening's line, and the sweep of item pockets past thirteen months. */
     opened(now: number): Promise<void>;
+    /** The whole log, for the file sent from Feedback. Empty when it cannot be read. */
+    lines(now: number): Promise<GatheredLog>;
     /** The whole log as one text, for the backup file. */
     gathered(now: number): Promise<string>;
 }
@@ -133,6 +164,16 @@
         await storage.setItem(APP_POCKET_NAME, JSON.stringify([...kept, line]));
     });
 
+    const gatherLines = (now: number): Promise<GatheredLog> => takeTurn(async () => {
+        const items: Record<string, ItemLine[]> = {};
+        for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
+            const key = monthKeyBack(now, back);
+            const lines = linesIn<ItemLine>(await storage.getItem(itemsPocketName(key)));
+            if (lines.length > 0) items[key] = lines;
+        }
+        return { items, app: linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME)) };
+    }).catch(() => ({ items: {}, app: [] }));
+
     return {
         itemLine: (line) => quietly(async () => {
             const pocket = itemsPocketName(monthKeyOf(line.at));
@@ -151,18 +192,9 @@
             });
         },
 
-        gathered: (now) => takeTurn(async () => {
-            const items: Record<string, ItemLine[]> = {};
-            for (let back = MONTHS_KEPT - 1; back >= 0; back--) {
-                const key = monthKeyBack(now, back);
-                const lines = linesIn<ItemLine>(await storage.getItem(itemsPocketName(key)));
-                if (lines.length > 0) items[key] = lines;
-            }
-            return JSON.stringify({
-                items,
-                app: linesIn<AppLine>(await storage.getItem(APP_POCKET_NAME)),
-            });
-        }).catch(() => JSON.stringify({ items: {}, app: [] })),
+        lines: gatherLines,
+
+        gathered: async (now) => JSON.stringify(await gatherLines(now)),
     };
 }
 
````

`modules/reminder-items.ts`: Save's line and Merge's lines hold the reminder
as it was saved, and a changed line and a deleted line hold it as it was
until then.

<!-- patch: modules/reminder-items.ts -->
````diff
--- a/modules/reminder-items.ts
+++ b/modules/reminder-items.ts
@@ -147,7 +147,7 @@
         await setAlerts();
         await appLog.appLine({ at: appNow(), what: 'merge', count: added.length });
         await Promise.all(added.map((one) => appLog.itemLine({
-            at: appNow(), id: one.id, kind: one.kind, name: one.label, what: 'made', from: 'page',
+            at: appNow(), id: one.id, kind: one.kind, name: one.label, what: 'made', from: 'page', item: one,
         })));
     }
     return merge;
@@ -282,19 +282,21 @@
  * stands, new or existing alike. The answer is whether it was saved.
  */
 export async function saveReminderItem(next: ReminderItem): Promise<boolean> {
-    let existed = false;
+    let before: ReminderItem | undefined;
     return applyReminderChange((list) => {
-        existed = list.some((one) => one.id === next.id);
-        return existed
-            ? list.map((one) => (one.id === next.id ? next : one))
-            : [...list, next];
+        before = list.find((one) => one.id === next.id);
+        return before === undefined
+            ? [...list, next]
+            : list.map((one) => (one.id === next.id ? next : one));
     }, undefined, () => appLog.itemLine({
         at: appNow(),
         id: next.id,
         kind: next.kind,
         name: next.label,
-        what: existed ? 'changed' : 'made',
+        what: before === undefined ? 'made' : 'changed',
         from: 'page',
+        item: next,
+        ...(before === undefined ? {} : { was: before }),
     }));
 }
 
@@ -308,7 +310,7 @@
         const taken: ReminderItem | null = gone;
         if (taken === null) return;
         await appLog.itemLine({
-            at: appNow(), id, kind: taken.kind, name: taken.label, what: 'deleted', from: 'page',
+            at: appNow(), id, kind: taken.kind, name: taken.label, what: 'deleted', from: 'page', was: taken,
         });
     });
 }
````

### Which text is the app's own

`modules/reminder-types.ts`: the reminder's own fields.

<!-- patch: modules/reminder-types.ts -->
````diff
--- a/modules/reminder-types.ts
+++ b/modules/reminder-types.ts
@@ -133,6 +133,16 @@
 }
 
 /**
+ * The fields above whose text is the app's own and never typed by the
+ * person, a reminder's and an early reminder's alike. Each option says its
+ * own, in its folder. The file sent with the App's log keeps the text in
+ * these and X-es out every other piece of text on a reminder, so a typed
+ * field added later is X-ed out with nobody having to remember it.
+ */
+export const APPS_OWN_TEXT_FIELDS = ['id', 'kind', 'unit', 'timeOfDay'] as const satisfies
+    readonly (keyof ReminderItem | keyof LeadReminder)[];
+
+/**
  * A saved item as it may still be stored on a phone: One Time and Bucket
  * List are no longer kinds, and each has its door on opening, in
  * `modules/one-time-to-appointment.ts` and `modules/bucket-list-deleted.ts`.
````

`modules/options/option-shape.ts`: the new part of the option shape.

<!-- patch: modules/options/option-shape.ts -->
````diff
--- a/modules/options/option-shape.ts
+++ b/modules/options/option-shape.ts
@@ -85,6 +85,13 @@
      * for every option.
      */
     savedFields: readonly (keyof ReminderItem)[];
+    /**
+     * The app's own text: those of its saved fields whose text is the app's
+     * own words, as a code word or a holiday's id is, and never typed by the
+     * person. The file sent with the App's log keeps the text in these and
+     * X-es out every other piece of text on a reminder. Left off, none.
+     */
+    appsOwnText?: readonly (keyof ReminderItem)[];
     /** Its value when nothing is chosen, as a new reminder starts. */
     empty(): Value;
     /** Read: its value, from a saved reminder. */
````

`modules/options/holidays/meaning.ts` and
`modules/options/when-missed/meaning.ts`: the two options that save text.

<!-- patch: modules/options/holidays/meaning.ts -->
````diff
--- a/modules/options/holidays/meaning.ts
+++ b/modules/options/holidays/meaning.ts
@@ -279,6 +279,9 @@
     id: 'holidays',
     words: WORDS,
     savedFields: ['holidayMove', 'holidayState', 'holidayIds', 'customHolidays'],
+    // The name of a day of the person's own is theirs, so `customHolidays`
+    // is not here.
+    appsOwnText: ['holidayMove', 'holidayState', 'holidayIds'],
     read,
     write,
 
````

<!-- patch: modules/options/when-missed/meaning.ts -->
````diff
--- a/modules/options/when-missed/meaning.ts
+++ b/modules/options/when-missed/meaning.ts
@@ -119,6 +119,7 @@
     id: 'whenMissed',
     words: WORDS,
     savedFields: SAVED_FIELDS,
+    appsOwnText: ['whenMissed'],
 
     empty() {
         return undefined;
````

`modules/options/all-options.ts`: the list gathers what each option says.

<!-- patch: modules/options/all-options.ts -->
````diff
--- a/modules/options/all-options.ts
+++ b/modules/options/all-options.ts
@@ -364,6 +364,14 @@
             ...list.map((one) => `• ${one.words.name}: ${one.words.guide}`),
             GUIDE_CLOSING,
         ].join('\n\n');
+    }
+
+    /**
+     * The saved fields whose text is the app's own words, by each listed
+     * option's own saying.
+     */
+    function appsOwnTextOfOptions(): string[] {
+        return list.flatMap((one) => one.appsOwnText ?? []);
     }
 
     return {
@@ -384,6 +392,7 @@
         optionCasesFor,
         chosenOptionLines,
         guideText,
+        appsOwnTextOfOptions,
     };
 }
 
@@ -409,5 +418,8 @@
     chosenOptionLines,
 } = APP_OPTIONS;
 
+/** The saved fields whose text is the app's own words, by the app's list of options. */
+export const OPTIONS_OWN_TEXT_FIELDS: readonly string[] = APP_OPTIONS.appsOwnTextOfOptions();
+
 /** The Options sheet's Guide, from the app's list. */
 export const OPTIONS_GUIDE_TEXT = APP_OPTIONS.guideText();
````

`constants/saved-names.ts`: each setting says whether it holds the person's
own words.

<!-- patch: constants/saved-names.ts -->
````diff
--- a/constants/saved-names.ts
+++ b/constants/saved-names.ts
@@ -3,7 +3,9 @@
 // Every reader and writer takes its name from here, and so does the backup.
 // Each name says what a backup does with it:
 //   'setting' — carried with the Settings. Export saves it, Replace writes it
-//               from the file, and Merge leaves the phone's.
+//               from the file, and Merge leaves the phone's. Each setting
+//               also says whether it holds the person's own words, as their
+//               name does; the file sent with the App's log X-es those out.
 //   'own'     — carried, with its own rule for Replace and Merge, kept by the
 //               file that reads and writes it.
 //   'log'     — a page's log. Export saves it, Replace writes it from the
@@ -18,10 +20,13 @@
 
 export type BackupCarries = 'setting' | 'own' | 'log' | 'today' | 'cleared' | 'none';
 
-interface SavedName {
-    readonly name: string;
-    readonly backup: BackupCarries;
-}
+/**
+ * A saved name. A setting has to say whether it holds the person's own
+ * words, and the TypeScript check refuses one that does not.
+ */
+type SavedName =
+    | { readonly name: string; readonly backup: Exclude<BackupCarries, 'setting'> }
+    | { readonly name: string; readonly backup: 'setting'; readonly ownWords: boolean };
 
 export const SAVED = {
     // The reminders.
@@ -32,17 +37,17 @@
     homeOrder: { name: 'home_badge_order', backup: 'own' },
 
     // The Settings.
-    userName: { name: 'user_name', backup: 'setting' },
-    theme: { name: 'app_theme', backup: 'setting' }, // 'light' or 'dark'
-    popupStyle: { name: 'popup_style', backup: 'setting' }, // 'match' or 'phone'
-    letteringLight: { name: 'look_lettering_light', backup: 'setting' },
-    letteringDark: { name: 'look_lettering_dark', backup: 'setting' },
-    pageLight: { name: 'look_page_light', backup: 'setting' },
-    pageDark: { name: 'look_page_dark', backup: 'setting' },
-    morningTime: { name: 'reminder_morning_time', backup: 'setting' },
-    middayTime: { name: 'reminder_midday_time', backup: 'setting' },
-    eveningTime: { name: 'reminder_evening_time', backup: 'setting' },
-    holidayDates: { name: 'holiday_entered_dates', backup: 'setting' },
+    userName: { name: 'user_name', backup: 'setting', ownWords: true },
+    theme: { name: 'app_theme', backup: 'setting', ownWords: false }, // 'light' or 'dark'
+    popupStyle: { name: 'popup_style', backup: 'setting', ownWords: false }, // 'match' or 'phone'
+    letteringLight: { name: 'look_lettering_light', backup: 'setting', ownWords: false },
+    letteringDark: { name: 'look_lettering_dark', backup: 'setting', ownWords: false },
+    pageLight: { name: 'look_page_light', backup: 'setting', ownWords: false },
+    pageDark: { name: 'look_page_dark', backup: 'setting', ownWords: false },
+    morningTime: { name: 'reminder_morning_time', backup: 'setting', ownWords: false },
+    middayTime: { name: 'reminder_midday_time', backup: 'setting', ownWords: false },
+    eveningTime: { name: 'reminder_evening_time', backup: 'setting', ownWords: false },
+    holidayDates: { name: 'holiday_entered_dates', backup: 'setting', ownWords: false },
 
     // The logs, one for each page.
     dailyLog: { name: 'daily_log', backup: 'log' },
@@ -98,6 +103,14 @@
     return out;
 }
 
+/**
+ * The Settings' saved names that hold nothing the person typed in words: the
+ * ones the file sent with the App's log may carry as they are.
+ */
+export function settingNamesWithoutOwnWords(): string[] {
+    return Object.values(SAVED).flatMap((one) => (one.backup === 'setting' && !one.ownWords ? [one.name] : []));
+}
+
 /** The saved names a backup treats one way, in the order written above. */
 export function savedNamesWhereBackup(carries: BackupCarries): string[] {
     return (Object.keys(SAVED) as SavedKey[])
````

`modules/not-saved.ts`: taking the name out of a failed save's words.

<!-- patch: modules/not-saved.ts -->
````diff
--- a/modules/not-saved.ts
+++ b/modules/not-saved.ts
@@ -40,6 +40,22 @@
     return `${buttonTitle} on "${label}"`;
 }
 
+/**
+ * The words a failed save showed, with the reminder's name replaced by what
+ * `standInFor` answers for it. A reminder's name gets into those words only
+ * through `tapOn`, between its double quotes, so the taking out is written
+ * here beside it: the name is what lies between the first double quote and
+ * the last. A name that itself holds a double quote goes whole, since the
+ * first and the last are `tapOn`'s own. Words with no name in them come back
+ * as they were.
+ */
+export function withTappedNameAs(said: string, standInFor: (name: string) => string): string {
+    const first = said.indexOf('"');
+    const last = said.lastIndexOf('"');
+    if (last <= first) return said;
+    return `${said.slice(0, first + 1)}${standInFor(said.slice(first + 1, last))}${said.slice(last)}`;
+}
+
 /** `what` was not saved, and nothing was changed. */
 export function changeNotSaved(what = 'Your change'): NotSavedWords {
     return (problem) => {
````

### One home each: a file's name, the file writer, the version, a waiting button

<!-- patch: constants/dates.ts -->
````diff
--- a/constants/dates.ts
+++ b/constants/dates.ts
@@ -419,6 +419,17 @@
     return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
 }
 
+/**
+ * The day and the time as a file's name carries them: "2026-12-10-0905", the
+ * day in its fixed form and the 24-hour time without its colon, which a
+ * file's name cannot hold. `appFileName` in `constants/page-names.ts` names
+ * every file the app makes with it.
+ */
+export function fileStampOf(stamp: number): string {
+    const at = timeOfDayAt(stamp);
+    return `${dayKeyOf(stamp)}-${twentyFourHourTime(at.hour, at.minute).replace(':', '')}`;
+}
+
 /** A time as the picker's 12-hour wheels write it, the hour padded: "02:05 PM". */
 export function paddedTwelveHourTime(hour: number, minute: number): string {
     return `${String(twelveHourOf(hour)).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${halfOfDay(hour)}`;
````

<!-- patch: constants/page-names.ts -->
````diff
--- a/constants/page-names.ts
+++ b/constants/page-names.ts
@@ -5,6 +5,7 @@
 // alert title reads from here, so a visible rename is one change.
 
 import type { ReminderKind } from '../modules/reminder-types';
+import { fileStampOf } from './dates.ts';
 
 /**
  * The app's name, as the person sees it: on Home's title, in the sentences
@@ -15,6 +16,15 @@
  */
 export const APP_NAME = 'Daily Reminders';
 
+/**
+ * The name of a file the app makes: the app's name, what the file is, and
+ * the day and time it was made, such as
+ * Daily-Reminders-Backup-2026-12-10-0905.json.
+ */
+export function appFileName(what: string, madeAt: number): string {
+    return `${APP_NAME.split(' ').join('-')}-${what}-${fileStampOf(madeAt)}.json`;
+}
+
 export const PAGE_LABELS = {
     home: APP_NAME,
     daily: 'Daily',
````

<!-- patch: modules/backup-export.ts -->
````diff
--- a/modules/backup-export.ts
+++ b/modules/backup-export.ts
@@ -1,25 +1,19 @@
-import { Directory, File, Paths } from 'expo-file-system';
+import { Directory } from 'expo-file-system';
 import * as Sharing from 'expo-sharing';
 import { Alert, Platform } from 'react-native';
 import { appLog } from './app-log';
 import { phoneStorage } from './phone-storage';
 import { backupFileText, type BackupData } from './backup-file';
+import { writeCacheFile } from './cache-file';
 import { readBackupSettings } from './backup-settings';
 import { reminderLogs } from './history-log';
 import { homeOrderText, readHomeArrangement } from './home-badges';
 import { readSavedReminderItems } from './reminder-list-storage';
 import { appNow } from '../constants/app-clock';
-import { dayKeyOf, twentyFourHourTime } from '../constants/dates';
-import { APP_NAME, pageLabelFor } from '../constants/page-names';
+import { APP_NAME, appFileName, pageLabelFor } from '../constants/page-names';
 import { ownWayByName } from '../constants/saved-names';
 import { namesInWords } from '../constants/words';
 
-/** The file's name, such as Daily-Reminders-Backup-2026-12-10-0905.json. */
-function backupFileName(now: Date): string {
-    const time = twentyFourHourTime(now.getHours(), now.getMinutes()).replace(':', '');
-    return `Daily-Reminders-Backup-${dayKeyOf(now.getTime())}-${time}.json`;
-}
-
 function pickerWasCancelled(error: unknown): boolean {
     const message = error instanceof Error ? error.message : String(error);
     return message.toLowerCase().includes('cancel');
@@ -40,19 +34,16 @@
 
 async function shareBackup(data: BackupData): Promise<void> {
     try {
-        const now = new Date(appNow());
-        const json = backupFileText(data, now);
-        const fileName = backupFileName(now);
+        const now = appNow();
+        const json = backupFileText(data, new Date(now));
+        const fileName = appFileName('Backup', now);
 
         if (Platform.OS === 'android') {
             await saveBackupIntoChosenFolder(json, fileName);
             return;
         }
 
-        const file = new File(Paths.cache, fileName);
-        if (file.exists) file.delete();
-        file.create();
-        await file.write(json);
+        const file = await writeCacheFile(fileName, json);
 
         const canShare = await Sharing.isAvailableAsync();
         if (!canShare) {
````

<!-- patch: constants/build-variant.ts -->
````diff
--- a/constants/build-variant.ts
+++ b/constants/build-variant.ts
@@ -3,9 +3,21 @@
 // The real app and the test clock build are one code. The build settings
 // (`app.config.js`) put one fact in the app's config for the test clock
 // build, and this is the one place the app reads it. Everything the test
-// build does differently asks here.
+// build does differently asks here. The app's version and the build's own
+// number are read here too, once, for the foot of Settings and for the file
+// sent with the App's log.
 
+import * as Application from 'expo-application';
 import Constants from 'expo-constants';
 
 /** True in the test clock build, the second app whose clock Patrick sets. */
 export const TEST_CLOCK_BUILD: boolean = Constants.expoConfig?.extra?.testClock === true;
+
+/**
+ * The version the app itself carries: the project's own, or the binary's.
+ * Empty when neither is known, so nothing shows a made-up number.
+ */
+export const APP_VERSION: string = Constants.expoConfig?.version ?? Application.nativeApplicationVersion ?? '';
+
+/** The build's own number, such as 153, or nothing when the phone gives none. */
+export const BUILD_NUMBER: string | null = Application.nativeBuildVersion;
````

`components/Popup.tsx` and `components/PurchaseNotice.tsx`: the waiting
button, and Pay using it.

<!-- patch: components/Popup.tsx -->
````diff
--- a/components/Popup.tsx
+++ b/components/Popup.tsx
@@ -15,12 +15,15 @@
     label,
     onPress,
     disabled = false,
+    waiting = false,
     style,
 }: {
     look?: 'solid' | 'quiet';
     label: string;
     onPress: () => void;
     disabled?: boolean;
+    /** Waiting on what its tap began: it says so in place of its label, and takes no tap. */
+    waiting?: boolean;
     style?: StyleProp<ViewStyle>;
 }) {
     const theme = useTheme();
@@ -29,10 +32,10 @@
         <TouchableOpacity
             style={[styles.button, look === 'quiet' ? styles.quietButton : styles.solidButton, style]}
             onPress={onPress}
-            disabled={disabled}
+            disabled={disabled || waiting}
         >
             <Text style={look === 'quiet' ? styles.quietButtonText : styles.solidButtonText}>
-                {label}
+                {waiting ? 'Please wait' : label}
             </Text>
         </TouchableOpacity>
     );
````

<!-- patch: components/PurchaseNotice.tsx -->
````diff
--- a/components/PurchaseNotice.tsx
+++ b/components/PurchaseNotice.tsx
@@ -45,9 +45,9 @@
             <Popup>
                 <Text style={[styles.body, { color: theme.bodyText }]}>{noticeWords(price)}</Text>
                 <PopupButton
-                    label={paying ? 'Please wait' : `Pay ${price}`}
+                    label={`Pay ${price}`}
                     onPress={() => { void pay(); }}
-                    disabled={paying}
+                    waiting={paying}
                     style={styles.pay}
                 />
                 <PopupButton
````

### The Feedback pop-up

`app/settings.tsx`: the form's answers kept by the page, the new block, the
letter with the log, the messages, and the version read from its one home.

<!-- patch: app/settings.tsx -->
````diff
--- a/app/settings.tsx
+++ b/app/settings.tsx
@@ -1,6 +1,5 @@
 import { Cover } from '../components/Cover';
-import Constants from 'expo-constants';
-import { useLocalSearchParams, useRouter } from 'expo-router';
+import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
 import { useCallback, useState } from 'react';
 import {
     Alert,
@@ -15,16 +14,18 @@
 import DateTimeControl from '../components/DateTimeControl';
 import { Card } from '../components/Card';
 import { HomeButton, PageFrame, PageHeader } from '../components/PageFrame';
-import { Popup } from '../components/Popup';
+import { Popup, PopupButton } from '../components/Popup';
 import { ReadFailure } from '../components/ReadFailure';
 import { useReadWhenSeen } from '../components/SavedReminders';
 import { warnYourNameMissing } from '../components/save-messages';
 import { appNow } from '../constants/app-clock';
-import { TEST_CLOCK_BUILD } from '../constants/build-variant';
+import { APP_VERSION, TEST_CLOCK_BUILD } from '../constants/build-variant';
 import { DAY_NAMES, civilDayOf, fullDateText, timeOfDayAt, timeOn, twelveHourTime, twelveHourTimeOf, weekdayOf, type TimeOfDay } from '../constants/dates';
 import { APP_NAME, PAGE_LABELS } from '../constants/page-names';
 import { useTheme, useThemeControls } from '../constants/Themes';
 import { LOOK_STEPS_EACH_WAY, Theme } from '../constants/theme-colors';
+import { GUIDE_SECTIONS } from '../constants/user-guide';
+import { sendAppLog } from '../modules/app-log-send';
 import { phoneStorage } from '../modules/phone-storage';
 import { isYesParam } from '../modules/page-params';
 import { setAlerts } from '../modules/reminder-items';
@@ -35,13 +36,33 @@
 
 const FEEDBACK_MAIL = 'jojoMurphy@tuta.com';
 
-// The version the app itself carries, asked of expo-constants: the project's
-// own, or the binary's. Shown at the foot of the page; empty shows the name
-// alone rather than a made-up number.
-const appVersion = Constants.expoConfig?.version ?? Constants.nativeApplicationVersion ?? '';
+/** The subject of a Feedback letter, and the first line inside it. */
+const FEEDBACK_SUBJECT = `${APP_NAME} Feedback`;
 
 type WorkedAnswer = 'Yes' | 'Mostly' | 'No' | '';
 
+/** What the person has put on the Feedback form. */
+type FeedbackAnswers = {
+    worked: WorkedAnswer;
+    confusing: string;
+    wanted: string;
+    other: string;
+    rating: number;
+};
+
+/** The form as it opens: nothing answered, and the rating in the middle. */
+const NO_ANSWERS: FeedbackAnswers = { worked: '', confusing: '', wanted: '', other: '', rating: 50 };
+
+/** The five answers as a letter carries them, with or without the App's log. */
+function feedbackLetterBody(answers: FeedbackAnswers): string {
+    return `${FEEDBACK_SUBJECT}\n\n` +
+        `1. Did the app work correctly?\n${answers.worked || '(not answered)'}\n\n` +
+        `2. Do you find anything confusing or hard to use?\n${answers.confusing.trim() || '(none)'}\n\n` +
+        `3. Are there any features you would like it to have?\n${answers.wanted.trim() || '(none)'}\n\n` +
+        `4. Do you have any other comments or suggestions?\n${answers.other.trim() || '(none)'}\n\n` +
+        `5. Rating: ${answers.rating}%`;
+}
+
 /** The person's name, or nothing when none is given, and the three times. */
 type NameAndTimes = { name: string | null; times: ClockTimes };
 
@@ -106,29 +127,38 @@
     );
 }
 
-// The Feedback form, made fresh each time it opens, so its answers start
-// empty and the rating at 50.
-function FeedbackForm({ onClose }: { onClose: () => void }) {
+// The Feedback form. The Settings page keeps its answers and hands them in,
+// so they are still here when the person comes back from the Guide; the page
+// empties them when the form is closed.
+function FeedbackForm({
+    answers,
+    onAnswers,
+    onClose,
+    onOpenGuide,
+}: {
+    answers: FeedbackAnswers;
+    /** Changes the answers, from what they are when the change is made. */
+    onAnswers: (change: (was: FeedbackAnswers) => FeedbackAnswers) => void;
+    onClose: () => void;
+    /** Opens the Guide at its section on sending the App's log. */
+    onOpenGuide: () => void;
+}) {
     const theme = useTheme();
     const styles = makeStyles(theme);
-    const [worked, setWorked] = useState<WorkedAnswer>('');
-    const [confusing, setConfusing] = useState('');
-    const [wanted, setWanted] = useState('');
-    const [other, setOther] = useState('');
-    const [rating, setRating] = useState(50);
+    const { worked, confusing, wanted, other, rating } = answers;
+    const answer = <Which extends keyof FeedbackAnswers>(which: Which, value: FeedbackAnswers[Which]) =>
+        onAnswers((was) => ({ ...was, [which]: value }));
+    const stepRating = (by: number) =>
+        onAnswers((was) => ({ ...was, rating: Math.min(100, Math.max(0, was.rating + by)) }));
+    // One sending at a time: the button says Please wait while the file is
+    // made and the letter is open.
+    const [sendingLog, setSendingLog] = useState(false);
 
     const sendFeedback = async () => {
-        const body =
-            `${APP_NAME} Feedback\n\n` +
-            `1. Did the app work correctly?\n${worked || '(not answered)'}\n\n` +
-            `2. Do you find anything confusing or hard to use?\n${confusing.trim() || '(none)'}\n\n` +
-            `3. Are there any features you would like it to have?\n${wanted.trim() || '(none)'}\n\n` +
-            `4. Do you have any other comments or suggestions?\n${other.trim() || '(none)'}\n\n` +
-            `5. Rating: ${rating}%`;
         const url =
             `mailto:${FEEDBACK_MAIL}` +
-            `?subject=${encodeURIComponent(`${APP_NAME} Feedback`)}` +
-            `&body=${encodeURIComponent(body)}`;
+            `?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}` +
+            `&body=${encodeURIComponent(feedbackLetterBody(answers))}`;
         try {
             await Linking.openURL(url);
             onClose();
@@ -137,6 +167,30 @@
         }
     };
 
+    // The same letter with the App's log attached as a file. It goes through
+    // the phone's own Mail, the one way a letter can carry a file; Send
+    // Feedback stays as it is, which any mail app on the phone can open.
+    const sendWithLog = async () => {
+        setSendingLog(true);
+        const sending = await sendAppLog({
+            to: FEEDBACK_MAIL,
+            subject: `${FEEDBACK_SUBJECT}, with the App's log`,
+            body: `${feedbackLetterBody(answers)}\n\nThe App's log is attached. Reminder names and notes are X-ed out.`,
+        });
+        setSendingLog(false);
+        if (sending === 'left') {
+            onClose();
+        } else if (sending === 'noMail') {
+            Alert.alert(
+                'Mail is not set up',
+                "The App's log is sent from the iPhone's own Mail app, and Mail has no account on this phone. The User's Guide tells you what to do.",
+                [{ text: 'OK', style: 'cancel' }, { text: 'Open the Guide', onPress: onOpenGuide }],
+            );
+        } else if (sending === 'failed') {
+            Alert.alert("The App's log was not sent", 'Something went wrong while preparing it. Nothing was sent.');
+        }
+    };
+
     return (
         <Popup
             title="Feedback"
@@ -155,7 +209,7 @@
                     <TouchableOpacity
                         key={one}
                         style={[styles.choiceBtn, worked === one && styles.choiceBtnActive]}
-                        onPress={() => setWorked(one)}
+                        onPress={() => answer('worked', one)}
                     >
                         <Text style={[styles.choiceText, worked === one && styles.choiceTextActive]}>
                             {one}
@@ -167,7 +221,7 @@
             <TextInput
                 style={styles.feedbackBox}
                 value={confusing}
-                onChangeText={setConfusing}
+                onChangeText={(text) => answer('confusing', text)}
                 placeholder="Describe anything confusing…"
                 placeholderTextColor={theme.mutedText}
                 multiline
@@ -176,7 +230,7 @@
             <TextInput
                 style={styles.feedbackBox}
                 value={wanted}
-                onChangeText={setWanted}
+                onChangeText={(text) => answer('wanted', text)}
                 placeholder="Your most wanted feature…"
                 placeholderTextColor={theme.mutedText}
                 multiline
@@ -185,7 +239,7 @@
             <TextInput
                 style={styles.feedbackBox}
                 value={other}
-                onChangeText={setOther}
+                onChangeText={(text) => answer('other', text)}
                 placeholder="Anything else…"
                 placeholderTextColor={theme.mutedText}
                 multiline
@@ -198,18 +252,32 @@
             <View style={styles.ratingRow}>
                 <TouchableOpacity
                     style={styles.ratingStep}
-                    onPress={() => setRating((n) => Math.max(0, n - 5))}
+                    onPress={() => stepRating(-5)}
                 >
                     <Text style={styles.ratingStepText}>◀</Text>
                 </TouchableOpacity>
                 <Text style={styles.ratingValue}>{rating}%</Text>
                 <TouchableOpacity
                     style={styles.ratingStep}
-                    onPress={() => setRating((n) => Math.min(100, n + 5))}
+                    onPress={() => stepRating(5)}
                 >
                     <Text style={styles.ratingStepText}>▶</Text>
                 </TouchableOpacity>
             </View>
+            <Text style={styles.feedbackQuestion}>If something went wrong</Text>
+            <Text style={styles.feedbackInvite}>
+                {"You can also send me the app's own record of what happened, so I can find the fault. Your reminder names and notes are X-ed out before it leaves your phone."}
+            </Text>
+            <TouchableOpacity onPress={onOpenGuide}>
+                <Text style={styles.feedbackLink}>What is sent, and how to describe a reminder</Text>
+            </TouchableOpacity>
+            <PopupButton
+                look="quiet"
+                label="Send with App's Log"
+                onPress={sendWithLog}
+                waiting={sendingLog}
+                style={styles.feedbackLogButton}
+            />
             <Text style={styles.feedbackThanks}>THANK YOU VERY MUCH</Text>
             <Text style={styles.feedbackAppreciate}>I appreciate your feedback</Text>
         </Popup>
@@ -241,7 +309,19 @@
     // warning, and as the page opens when another page's warning sends someone
     // here with `openFeedback`.
     const [showFeedback, setShowFeedback] = useState(() => isYesParam(openFeedback));
+    // What is on the Feedback form. Kept here, so the form has it again when
+    // the person comes back from the Guide, and emptied when the form closes.
+    const [feedbackAnswers, setFeedbackAnswers] = useState<FeedbackAnswers>(NO_ANSWERS);
+    // A pop-up is drawn over every page, so Feedback shows only while
+    // Settings is the page in view: it steps aside when its link opens the
+    // Guide, and is there again on the way back.
+    const settingsInView = useIsFocused();
 
+    const closeFeedback = () => {
+        setShowFeedback(false);
+        setFeedbackAnswers(NO_ANSWERS);
+    };
+
     // Read when the page comes into view and when the app comes back to the
     // front, as the other pages read theirs, and again after each save, so the
     // page shows what the phone holds.
@@ -493,7 +573,7 @@
                         </>
                     )}
 
-                    <Text style={styles.versionText}>{APP_NAME}{appVersion ? ` v${appVersion}` : ''}</Text>
+                    <Text style={styles.versionText}>{APP_NAME}{APP_VERSION ? ` v${APP_VERSION}` : ''}</Text>
 
                 </ScrollView>
             </PageFrame>
@@ -533,8 +613,13 @@
                         />
                     </Popup>
                 </Cover>
-                <Cover visible={showFeedback}>
-                    <FeedbackForm onClose={() => setShowFeedback(false)} />
+                <Cover visible={showFeedback && settingsInView}>
+                    <FeedbackForm
+                        answers={feedbackAnswers}
+                        onAnswers={setFeedbackAnswers}
+                        onClose={closeFeedback}
+                        onOpenGuide={() => router.push({ pathname: '/user-guide', params: { section: GUIDE_SECTIONS.sendingLog } })}
+                    />
                 </Cover>
         </View>
     );
@@ -632,6 +717,14 @@
             textAlignVertical: 'top',
             marginBottom: 4,
         },
+        feedbackLink: {
+            fontSize: 15,
+            color: t.link,
+            fontWeight: '600',
+            textDecorationLine: 'underline',
+            marginBottom: 10,
+        },
+        feedbackLogButton: { marginBottom: 8 },
         ratingLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
         ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 8 },
         ratingStep: {
````

### The Guide

`constants/user-guide.ts`: the sections other pages open, and the new
section, between Settings and Options.

<!-- patch: constants/user-guide.ts -->
````diff
--- a/constants/user-guide.ts
+++ b/constants/user-guide.ts
@@ -15,6 +15,15 @@
     "You should start with the User's Guide. Tap the gear at the top of Home to open Settings, then tap User's Guide at the bottom of that page.",
 ] as const;
 
+/**
+ * The sections of the Guide another page opens it at, each by its heading.
+ * The heading below is written from here, and so is the link that opens it,
+ * so the two cannot come apart.
+ */
+export const GUIDE_SECTIONS = {
+    sendingLog: "Sending the App's log",
+} as const;
+
 export type GuideBullet = {
     text: string;
     level?: number;
@@ -252,6 +261,32 @@
         text: 'There is no Reset All Data in the app. To start with a clean copy, delete the app from the phone, then install it again. Export a Backup first if you want to keep what you have entered.',
     },
 
+    { type: 'heading', text: GUIDE_SECTIONS.sendingLog },
+    {
+        type: 'paragraph',
+        text: "The app keeps its own record of what happened to your reminders and what the app did. It is called the App's log. You never see it in the app. If something went wrong, you can send it to the developer, so the fault can be found.",
+    },
+    {
+        type: 'paragraph',
+        text: "Tap the gear on Home to open Settings, then tap Feedback. Answer what you care to, then tap Send with App's Log. Your phone's Mail opens a letter to the developer, with your answers in it and the App's log attached as a file. Nothing is sent until you tap Send in Mail.",
+    },
+    {
+        type: 'paragraph',
+        text: "Before the App's log leaves your phone, the app X-es out what you typed: the names of your reminders, your notes, the names of days of your own under Holidays, and your own name. A reminder named Take pills is written as its kind and a number, such as Daily 3. The number is its place on its page, so Daily 3 is the third reminder on your Daily page.",
+    },
+    {
+        type: 'paragraph',
+        text: "The file keeps each reminder's kind, its days and times, and its options. Your Settings, your phone's model, its system version, and the app's version are added.",
+    },
+    {
+        type: 'paragraph',
+        text: "Because the names are X-ed out, say which reminder you mean by its kind, its time, and the day it happened. For example: My Daily reminder at 9:00 AM did not ring on Tuesday. Write that in one of the boxes on Feedback before you tap Send with App's Log.",
+    },
+    {
+        type: 'paragraph',
+        text: "**If the app says Mail is not set up.** The App's log is sent from the iPhone's own Mail app. Add an email account to the Mail app, then come back to Feedback and tap Send with App's Log again.",
+    },
+
     { type: 'heading', text: 'Options' },
     {
         type: 'paragraph',
````

`app/user-guide.tsx`: the page opens at the section it is handed.

<!-- patch: app/user-guide.tsx -->
````diff
--- a/app/user-guide.tsx
+++ b/app/user-guide.tsx
@@ -1,10 +1,12 @@
-import { useRouter } from 'expo-router';
-import { ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';
+import { useLocalSearchParams, useRouter } from 'expo-router';
+import { useRef } from 'react';
+import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type ScrollViewInstance, type TextStyle } from 'react-native';
 import { HeaderButton, PageFrame, PageHeader } from '../components/PageFrame';
 import { PAGE_LABELS } from '../constants/page-names';
 import { useTheme } from '../constants/Themes';
 import { Theme } from '../constants/theme-colors';
 import { USER_GUIDE_BLOCKS } from '../constants/user-guide';
+import { asParam } from '../modules/page-params';
 
 /** Draw **this** as heavier type. The working Guide and the in-app copy use the same marks. */
 function GuideMarkedText({ text, style }: { text: string; style: TextStyle }) {
@@ -29,7 +31,23 @@
     const router = useRouter();
     const theme = useTheme();
     const styles = makeStyles(theme);
+    // A page that sends someone here for one section hands its heading as
+    // `section`, and the Guide opens with that heading at the top. Handed
+    // none, or a heading the Guide does not have, it opens at its beginning.
+    const { section } = useLocalSearchParams<{ section?: string | string[] }>();
+    const openAt = asParam(section);
+    const scroll = useRef<ScrollViewInstance>(null);
+    const hasOpenedThere = useRef(false);
 
+    // The heading's place is known once the page is laid out. The Guide goes
+    // there once: a later laying out, as when the phone is turned, leaves the
+    // page where the person has read to.
+    const goToWhenLaidOut = (event: LayoutChangeEvent) => {
+        if (hasOpenedThere.current) return;
+        hasOpenedThere.current = true;
+        scroll.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: false });
+    };
+
     return (
         <View style={styles.container}>
             <PageFrame
@@ -41,11 +59,17 @@
                     />
                 }
             >
-                <ScrollView contentContainerStyle={styles.body}>
+                <ScrollView ref={scroll} contentContainerStyle={styles.body}>
                     {USER_GUIDE_BLOCKS.map((block, index) => {
                         if (block.type === 'heading') {
                             return (
-                                <Text key={index} style={styles.heading}>{block.text}</Text>
+                                <Text
+                                    key={index}
+                                    style={styles.heading}
+                                    onLayout={block.text === openAt ? goToWhenLaidOut : undefined}
+                                >
+                                    {block.text}
+                                </Text>
                             );
                         }
                         if (block.type === 'paragraph') {
````

`docs/user-guide.md`: the same section, word for word, in the document.

<!-- patch: docs/user-guide.md -->
````diff
--- a/docs/user-guide.md
+++ b/docs/user-guide.md
@@ -219,7 +219,21 @@
 There is no Reset All Data in the app. To start with a clean copy,
 delete the app from the phone, then install it again. Export a Backup
 first if you want to keep what you have entered.
+
+## Sending the App's log
+
+The app keeps its own record of what happened to your reminders and what the app did. It is called the App's log. You never see it in the app. If something went wrong, you can send it to the developer, so the fault can be found.
+
+Tap the gear on Home to open Settings, then tap Feedback. Answer what you care to, then tap Send with App's Log. Your phone's Mail opens a letter to the developer, with your answers in it and the App's log attached as a file. Nothing is sent until you tap Send in Mail.
+
+Before the App's log leaves your phone, the app X-es out what you typed: the names of your reminders, your notes, the names of days of your own under Holidays, and your own name. A reminder named Take pills is written as its kind and a number, such as Daily 3. The number is its place on its page, so Daily 3 is the third reminder on your Daily page.
 
+The file keeps each reminder's kind, its days and times, and its options. Your Settings, your phone's model, its system version, and the app's version are added.
+
+Because the names are X-ed out, say which reminder you mean by its kind, its time, and the day it happened. For example: My Daily reminder at 9:00 AM did not ring on Tuesday. Write that in one of the boxes on Feedback before you tap Send with App's Log.
+
+**If the app says Mail is not set up.** The App's log is sent from the iPhone's own Mail app. Add an email account to the Mail app, then come back to Feedback and tap Send with App's Log again.
+
 ## Options
 
 Options is on New and Edit. Tap Options in the header.
````

### The tests

Two new test files, and lines in five that exist.

<!-- new-file: scheduler/tests/applogfile.test.ts -->
````ts
// Tests for the file a person sends from Feedback: what is X-ed out, what
// is kept, the name each reminder goes by, and that Restore refuses it.

import { logFileText, xedOut, type LogFileParts, type SendingDetails } from '../../modules/app-log-file.ts';
import type { AppLine, GatheredLog, ItemLine } from '../../modules/app-log.ts';
import { dataInBackupFile } from '../../modules/backup-file.ts';
import { changeNotSaved, logLineNotSaved, tapOn } from '../../modules/not-saved.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { assert, assertSame, test } from './runner.ts';

const NOW = Date.UTC(2026, 11, 29, 17, 0);

const DETAILS: SendingDetails = {
    appVersion: '1.2.0',
    buildNumber: '154',
    phoneModel: 'iPhone 15',
    systemName: 'iOS',
    systemVersion: '27.1',
    minutesFromUtc: -300,
    notifications: { granted: true, status: 'granted' },
};

const walk: ReminderItem = { id: 'walk', kind: 'daily', label: 'Walk', hour: 7, minute: 30 };

const pills: ReminderItem = {
    id: 'pills', kind: 'daily', label: 'Take pills', hour: 9, minute: 0,
    notes: 'With food', whenMissed: 'holdAWhile',
};

const vet: ReminderItem = {
    id: 'vet', kind: 'yearly', label: "Mollie's vet", year: 2027, month: 5, day: 3, hour: 10, minute: 0,
    holidayMove: 'before', holidayState: 'MA', holidayIds: ['independence-day'],
    customHolidays: [{ name: "Mom's day", month: 1, day: 2 }],
    reminders: [{ id: '77', amount: 1, unit: 'days', kind: 'clock', daysBefore: 1, timeOfDay: 'morning' }],
};

const NO_LOG: GatheredLog = { items: {}, app: [] };

/** One month of lines about the reminders, and the app's own lines. */
function logOf(items: ItemLine[], app: AppLine[] = []): GatheredLog {
    return { items: items.length === 0 ? {} : { '2026-12': items }, app };
}

function partsOf(change: Partial<LogFileParts>): LogFileParts {
    return { log: NO_LOG, reminders: [], settings: {}, details: DETAILS, ...change };
}

/** The file, read back as a person on the Mac would read it. */
function fileOf(change: Partial<LogFileParts>) {
    return JSON.parse(logFileText(partsOf(change), NOW)) as {
        type: string;
        madeAt: string;
        details: SendingDetails;
        settings: Record<string, string | null> | null;
        reminders: Record<string, unknown>[] | null;
        log: { items: Record<string, Record<string, unknown>[]>; app: Record<string, unknown>[] };
    };
}

export function runAppLogFileTests(): void {
    test('What the person typed on a reminder is X-ed out, and the app\'s own words are kept', () => {
        const [sent] = fileOf({ reminders: [vet] }).reminders ?? [];
        assertSame(
            [sent.label, sent.customHolidays],
            ['Yearly 1', [{ name: xedOut("Mom's day"), month: 1, day: 2 }]],
            'the name is its stand-in, and the name of a day of their own is X-ed out',
        );
        assertSame(
            [sent.id, sent.kind, sent.holidayMove, sent.holidayState, sent.holidayIds, sent.reminders],
            ['vet', 'yearly', 'before', 'MA', ['independence-day'], vet.reminders],
            'the id, the kind, the Holidays choices and the early reminder are as saved',
        );
        assertSame(
            [sent.year, sent.month, sent.day, sent.hour, sent.minute],
            [2027, 5, 3, 10, 0],
            'the day and the time are as saved',
        );
    });

    test('A note is X-ed out, and says only how long it was', () => {
        const [sent] = fileOf({ reminders: [pills] }).reminders ?? [];
        assertSame(
            [sent.notes, sent.whenMissed, xedOut('With food'), xedOut('x'), xedOut('')],
            ['X-ed out, 9 characters', 'holdAWhile', 'X-ed out, 9 characters', 'X-ed out, 1 character', ''],
            'the note is gone and its answer to If it is missed is kept',
        );
    });

    test('A typed field nobody has named is X-ed out', () => {
        const withNew = { ...walk, doctorName: 'Dr. Adams', inside: { street: '12 Elm', floor: 2 } } as ReminderItem;
        const [sent] = fileOf({ reminders: [withNew] }).reminders ?? [];
        assertSame(
            [sent.doctorName, sent.inside],
            [xedOut('Dr. Adams'), { street: xedOut('12 Elm'), floor: 2 }],
            'text is X-ed out unless its field is said to be the app\'s own',
        );
    });

    test('A reminder goes by its kind and its place on its own page', () => {
        const file = fileOf({ reminders: [walk, vet, pills] });
        assertSame(
            (file.reminders ?? []).map((one) => one.label),
            ['Daily 1', 'Yearly 1', 'Daily 2'],
            'each kind is counted along the saved list',
        );
    });

    test('Every line about a reminder carries the same stand-in, and a made line carries the reminder whole', () => {
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([
                { at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'made', from: 'page', item: pills },
                { at: 2, id: 'pills', name: 'Take pills', what: 'ok', due: 5, from: 'alert' },
            ], [
                { at: 3, what: 'alert-set', id: 'pills', name: 'Take pills', speaksAt: 9 },
            ]),
        });
        const [made, ok] = file.log.items['2026-12'];
        assertSame(
            [made.name, ok.name, file.log.app[0].name, (made.item as Record<string, unknown>).label],
            ['Daily 2', 'Daily 2', 'Daily 2', 'Daily 2'],
            'one name on the made line, the OK, the alert and the reminder inside the line',
        );
        assertSame(
            [made.item, ok.due, ok.from, file.log.app[0].speaksAt],
            [{ ...pills, label: 'Daily 2', notes: xedOut('With food') }, 5, 'alert', 9],
            'the reminder is whole but for what was typed, and the moments are as written',
        );
    });

    test('A changed line and a deleted line carry the reminder as it was, X-ed out the same way', () => {
        const earlier: ReminderItem = { ...pills, hour: 8, notes: 'Before breakfast' };
        const file = fileOf({
            reminders: [pills],
            log: logOf([
                { at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'changed', from: 'page', item: pills, was: earlier },
                { at: 2, id: 'walk', kind: 'daily', name: 'Walk', what: 'deleted', from: 'page', was: walk },
            ]),
        });
        const [changed, deleted] = file.log.items['2026-12'];
        assertSame(
            [changed.was, deleted.was],
            [
                { ...earlier, label: 'Daily 1', notes: xedOut('Before breakfast') },
                { ...walk, label: 'Daily 2 (deleted)' },
            ],
            'how each was set until then, by the same stand-in as its line',
        );
    });

    test('A reminder no longer on the list is counted after those that are, and says deleted', () => {
        const file = fileOf({
            reminders: [walk],
            log: logOf([
                { at: 1, id: 'old', kind: 'daily', name: 'Old one', what: 'deleted', from: 'page' },
                { at: 2, id: 'bucket', name: 'Someday', what: 'deleted', from: 'app' },
                { at: 3, id: 'old', name: 'Old one', what: 'ok', from: 'alert' },
            ]),
        });
        assertSame(
            file.log.items['2026-12'].map((line) => line.name),
            ['Daily 2 (deleted)', 'Reminder 1 (deleted)', 'Daily 2 (deleted)'],
            'the kind comes from another line about it, or it is called a Reminder',
        );
    });

    test('When the reminders could not be read, the file says so and counts by the log', () => {
        const file = fileOf({
            reminders: null,
            log: logOf([{ at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'done', from: 'page' }]),
        });
        assertSame(
            [file.reminders, file.log.items['2026-12'][0].name],
            [null, 'Daily 1'],
            'an empty place for the reminders, and no line says deleted',
        );
    });

    test('The name inside the words a failed save showed becomes its stand-in', () => {
        const said = changeNotSaved(tapOn('Done', 'Take pills'))(new Error('no room'));
        const logLine = logLineNotSaved(tapOn('Skip', 'Say "hello" to Ann'))(null);
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([], [
                { at: 1, what: 'not-saved', which: SAVED.reminderList.name, said, problem: 'no room' },
                { at: 2, what: 'not-saved', which: SAVED.dailyLog.name, said: logLine, problem: 'no room' },
                { at: 3, what: 'not-saved', which: SAVED.userName.name, said: changeNotSaved()(null), problem: 'no room' },
            ]),
        });
        assertSame(
            file.log.app.map((line) => line.said),
            [
                'Done on "Daily 2" could not be saved on this phone. Nothing was changed.',
                `Skip on "${xedOut('Say "hello" to Ann')}" was saved, but its line could not be added to the log.`,
                'Your change could not be saved on this phone. Nothing was changed.',
            ],
            'a name the file knows is its stand-in, one it does not is X-ed out whole, and words with no name are as they were',
        );
        assertSame(file.log.app.map((line) => line.which), [SAVED.reminderList.name, SAVED.dailyLog.name, SAVED.userName.name], 'what was being saved is kept');
    });

    test('A name two reminders share is X-ed out plainly where no id says which', () => {
        const twin: ReminderItem = { ...pills, id: 'twin' };
        const file = fileOf({
            reminders: [pills, twin],
            log: logOf([], [{ at: 1, what: 'not-saved', which: SAVED.reminderList.name, said: changeNotSaved(tapOn('Done', 'Take pills'))(null) }]),
        });
        assert(
            (file.log.app[0].said as string).startsWith(`Done on "${xedOut('Take pills')}"`),
            'neither stand-in is guessed',
        );
    });

    test('The storage\'s own words lose a reminder\'s name where it stands as whole words', () => {
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([], [
                { at: 1, what: 'not-saved', which: SAVED.reminderList.name, said: 'x', problem: 'Could not write Take pills, or Walk; Walkway is full' },
            ]),
        });
        assertSame(
            file.log.app[0].problem,
            'Could not write Daily 2, or Daily 1; Walkway is full',
            'each name is its stand-in, and a longer word that only begins with one is left',
        );
    });

    test('A line\'s own text is kept, and text in a field nobody has named is X-ed out', () => {
        const odd = { at: 1, what: 'fault', which: 'create', remark: 'Typed here' } as AppLine;
        const file = fileOf({ log: logOf([], [odd]) });
        assertSame(file.log.app[0], { at: 1, what: 'fault', which: 'create', remark: xedOut('Typed here') }, 'what and which are the app\'s own');
    });

    test('The person\'s name among the Settings is X-ed out, and the rest are as they stand', () => {
        const file = fileOf({
            settings: {
                [SAVED.userName.name]: 'Patrick',
                [SAVED.theme.name]: 'dark',
                [SAVED.morningTime.name]: '07:15',
                [SAVED.middayTime.name]: null,
                made_up_setting: 'Typed here',
            },
        });
        assertSame(
            file.settings,
            {
                [SAVED.userName.name]: xedOut('Patrick'),
                [SAVED.theme.name]: 'dark',
                [SAVED.morningTime.name]: '07:15',
                [SAVED.middayTime.name]: null,
                made_up_setting: xedOut('Typed here'),
            },
            'a setting is kept only when it says it holds none of the person\'s own words',
        );
        assertSame(fileOf({ settings: null }).settings, null, 'Settings that could not be read leave an empty place');
    });

    test('The details go in as they are handed over, with the moment the file was made', () => {
        const file = fileOf({});
        assertSame([file.details, file.madeAt], [DETAILS, '2026-12-29T17:00:00.000Z'], 'nothing is added or changed');
    });

    test('Restore refuses the file, and making it changes nothing it was handed', () => {
        const parts = partsOf({
            reminders: [pills, vet],
            log: logOf([{ at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'made', from: 'page', item: pills }]),
            settings: { [SAVED.userName.name]: 'Patrick' },
        });
        const before = JSON.stringify(parts);
        const text = logFileText(parts, NOW);
        assertSame(dataInBackupFile(text), 'notOurs', 'it is not a backup, so names X-ed out can never go over real ones');
        assertSame(JSON.stringify(parts), before, 'the log, the reminders and the Settings are as they were');
        assert(!text.includes('Take pills') && !text.includes('Patrick') && !text.includes('With food') && !text.includes("Mom's day"), 'nothing typed is anywhere in the file');
    });

    test('A damaged line goes through without stopping the file', () => {
        const damaged = { items: { '2026-12': [null, 'Typed here', 7] }, app: [null] } as unknown as GatheredLog;
        const file = fileOf({ log: damaged });
        assertSame(
            [file.log.items['2026-12'], file.log.app],
            [[null, xedOut('Typed here'), 7], [null]],
            'what is not a line is carried with its text X-ed out',
        );
    });
}
````

<!-- new-file: scheduler/tests/guidesections.test.ts -->
````ts
// The Guide's sections that another page opens it at: each one named has
// its heading in the Guide, once, so a link can never open on nothing.

import { GUIDE_SECTIONS, USER_GUIDE_BLOCKS } from '../../constants/user-guide.ts';
import { assertSame, test } from './runner.ts';

export function runGuideSectionTests(): void {
    test('Every section a page opens the Guide at is a heading in the Guide, once', () => {
        const headings = USER_GUIDE_BLOCKS.flatMap((block) => (block.type === 'heading' ? [block.text] : []));
        for (const section of Object.values(GUIDE_SECTIONS)) {
            assertSame(headings.filter((heading) => heading === section).length, 1, `the heading "${section}"`);
        }
    });

    test('No two headings of the Guide are the same, so each names one place', () => {
        const headings = USER_GUIDE_BLOCKS.flatMap((block) => (block.type === 'heading' ? [block.text] : []));
        assertSame(headings.length, new Set(headings).size, 'each heading once');
    });
}
````

<!-- patch: scheduler/tests/run-all.ts -->
````diff
--- a/scheduler/tests/run-all.ts
+++ b/scheduler/tests/run-all.ts
@@ -45,6 +45,8 @@
 import { runSavedListStorageTests } from './savedliststorage.test.ts';
 import { runReminderLogTests } from './reminderlogs.test.ts';
 import { runAppLogTests } from './applog.test.ts';
+import { runAppLogFileTests } from './applogfile.test.ts';
+import { runGuideSectionTests } from './guidesections.test.ts';
 import { runNotSavedTests } from './notsaved.test.ts';
 import { runClockTimeTests } from './clocktimes.test.ts';
 import { runSettingsReadTests } from './settingsread.test.ts';
@@ -173,7 +175,13 @@
 
     console.log("\nThe App's log");
     await runAppLogTests();
+
+    console.log("\nThe file that sends the App's log");
+    runAppLogFileTests();
 
+    console.log("\nThe Guide's sections");
+    runGuideSectionTests();
+
     console.log('\nA save that fails');
     await runNotSavedTests();
 
````

<!-- patch: scheduler/tests/applog.test.ts -->
````diff
--- a/scheduler/tests/applog.test.ts
+++ b/scheduler/tests/applog.test.ts
@@ -109,6 +109,17 @@
         );
     });
 
+    await asyncTest('The lines for sending are the same log the backup file carries, and a made line keeps its reminder whole', async () => {
+        const { storage } = memoryStorage();
+        const log = createAppLog(storage);
+        await log.itemLine({ at: dec(15, 9), id: 'pills', kind: 'daily', name: 'Pills', what: 'made', from: 'page', item: pills });
+        await log.appLine({ at: dec(15), what: 'send' });
+        const lines = await log.lines(dec(15));
+        assertSame(JSON.stringify(lines), await log.gathered(dec(15)), 'one gathering, as lines or as text');
+        assertSame(lines.items['2026-12'][0].item, pills, 'the reminder as it was saved');
+        assertSame(await createAppLog(refusing).lines(dec(15)), { items: {}, app: [] }, 'empty, quietly, when it cannot be read');
+    });
+
     test('A backup file made without reminders is refused', () => {
         const made = dec(10, 9, 5);
         const whole = readBackup(backupFileText({ [LIST]: JSON.stringify([pills]) }, new Date(made)), dec(15));
````

<!-- patch: scheduler/tests/dates.test.ts -->
````diff
--- a/scheduler/tests/dates.test.ts
+++ b/scheduler/tests/dates.test.ts
@@ -8,6 +8,7 @@
     dateText,
     dateTextIn,
     dayKeyOf,
+    fileStampOf,
     daysLater,
     dayThatExists,
     dayThatExistsOn,
@@ -54,6 +55,7 @@
     weekdayOf,
     weekdaysInMonth,
 } from '../../constants/dates.ts';
+import { appFileName } from '../../constants/page-names.ts';
 import { assertSame, test } from './runner.ts';
 
 export function runDatesTests(): void {
@@ -83,6 +85,16 @@
         assertSame(twentyFourHourTime(9, 5), '09:05', 'expected a morning time with the zero in front');
         assertSame(twentyFourHourTime(14, 30), '14:30', 'expected an afternoon time');
         assertSame(twentyFourHourTime(0, 0), '00:00', 'expected midnight');
+    });
+
+    test('A file\'s name carries the day and the 24-hour time, with no colon', () => {
+        assertSame(fileStampOf(new Date(2026, 11, 10, 9, 5).getTime()), '2026-12-10-0905', 'expected the morning, zeros in front');
+        assertSame(fileStampOf(new Date(2027, 0, 5, 23, 30).getTime()), '2027-01-05-2330', 'expected the late evening');
+        assertSame(
+            appFileName('Backup', new Date(2026, 11, 10, 9, 5).getTime()),
+            'Daily-Reminders-Backup-2026-12-10-0905.json',
+            'a file the app makes is named with the app\'s name, what it is, and the stamp',
+        );
     });
 
     test('A saved time of day counts only with both its hour and its minute', () => {
````

<!-- patch: scheduler/tests/notsaved.test.ts -->
````diff
--- a/scheduler/tests/notsaved.test.ts
+++ b/scheduler/tests/notsaved.test.ts
@@ -13,6 +13,7 @@
     savedOrSaid,
     savesAreRecordedBy,
     tapOn,
+    withTappedNameAs,
 } from '../../modules/not-saved.ts';
 import { enteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
 import { createTypedDateStore } from '../../modules/options/holidays/holiday-dates.ts';
@@ -286,6 +287,25 @@
         await markGuideSeen(app);
         assertSame(said, [], 'nothing is said');
         assertSame(await readGuideSeen(app), true, 'and it does not come again until the app is started again');
+    });
+
+    test('The name a tap\'s words carry is replaced, and words with no name are left', () => {
+        const standIn = (name: string) => `<${name.length}>`;
+        assertSame(
+            [
+                withTappedNameAs(changeNotSaved(tapOn('Done', 'Pills'))(null), standIn),
+                withTappedNameAs(logLineNotSaved(tapOn('Skip', 'Say "hi" to Ann'))(null), standIn),
+                withTappedNameAs(changeNotSaved()(null), standIn),
+                withTappedNameAs('One " alone', standIn),
+            ],
+            [
+                'Done on "<5>" could not be saved on this phone. Nothing was changed.',
+                'Skip on "<15>" was saved, but its line could not be added to the log.',
+                'Your change could not be saved on this phone. Nothing was changed.',
+                'One " alone',
+            ],
+            'the whole name goes, even one that holds a double quote',
+        );
     });
 
     test('Only one file uses the storage library', () => {
````

<!-- patch: scheduler/tests/optionfolders.test.ts -->
````diff
--- a/scheduler/tests/optionfolders.test.ts
+++ b/scheduler/tests/optionfolders.test.ts
@@ -14,7 +14,8 @@
 import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
 import { join } from 'node:path';
 import { fileURLToPath } from 'node:url';
-import { ALL_OPTIONS } from '../../modules/options/all-options.ts';
+import { ALL_OPTIONS, OPTIONS_OWN_TEXT_FIELDS } from '../../modules/options/all-options.ts';
+import type { AnyOptionMeaning } from '../../modules/options/option-shape.ts';
 import { assert, assertSame, test } from './runner.ts';
 
 const OPTIONS_FOLDER = fileURLToPath(new URL('../../modules/options/', import.meta.url));
@@ -129,6 +130,19 @@
         assertSame(problems, [], 'nothing wrong');
     });
 
+    test('The text an option calls the app\'s own is among its own saved fields', () => {
+        const options: readonly AnyOptionMeaning[] = ALL_OPTIONS;
+        for (const one of options) {
+            const own = one.appsOwnText ?? [];
+            assertSame(own.filter((field) => !one.savedFields.includes(field)), [], `${one.id} names only its own`);
+        }
+        assertSame(
+            [...OPTIONS_OWN_TEXT_FIELDS].sort(),
+            ['holidayIds', 'holidayMove', 'holidayState', 'whenMissed'],
+            'the list gathers what each option says, and the name of a day of the person\'s own is not among them',
+        );
+    });
+
     test('The guard passes a made-up picture that agrees', () => {
         assertSame(optionFolderProblems(goodPicture()), [], 'nothing wrong');
     });
````

## Words still Patrick's to approve

He agreed to the drafts of the heading, the two sentences, the link, the
button, the message when Mail is not set up, the letter's subject and its
added line, and what the Guide's section says. These were written after
that, and are his to read:

- The Guide's section, word for word, in `constants/user-guide.ts`. It is
  Claude's draft of the four things he agreed to, and his to rewrite with the
  rest of the Guide.
- The message when the file or the letter cannot be made: "The App's log was
  not sent", and under it, "Something went wrong while preparing it. Nothing
  was sent."
- The words in the file where typed text was: "X-ed out, 9 characters".
- A reminder off the list: "Daily 5 (deleted)".
- On an Android phone with no mail app, the message would still say "the
  iPhone's own Mail app". Android is on the back burner; the words are his to
  change when it comes up.

## What Patrick tries on his phone

None of this can be tried before a new build is on the phone. Each line is
one thing to do or one thing to see. A line the phone does not match is a
fault to write down. After the build is on his phone, these lines go on his
list under Built & To Be Tested.

**1. The new block is there.**

- On Home, tap the gear in the header. Settings opens.
- On Settings, tap the Feedback row. The Feedback pop-up opens.
- In the Feedback pop-up, slide up to the rating. Under it is the heading "If something went wrong".
- Under the heading are two sentences, then the link "What is sent, and how to describe a reminder".
- Under the link is the button "Send with App's Log".
- At the foot of the pop-up are Cancel and Send Feedback, as before.

**2. The link opens the Guide at its section, and Feedback comes back.**

- In the Feedback pop-up, tap the first box and type: Test words.
- In the Feedback pop-up, tap the link "What is sent, and how to describe a reminder".
- The User's Guide opens with the heading "Sending the App's log" at the top of the page.
- On the User's Guide, tap Back in the header. Settings shows, with the Feedback pop-up open.
- In the Feedback pop-up, the first box still says: Test words.

**3. A letter closed without sending leaves Feedback as it was.**

- In the Feedback pop-up, tap Send with App's Log. The button says "Please wait" for a moment, then a letter opens in Mail.
- The letter is addressed to the Feedback address, and its subject is "Daily Reminders Feedback, with the App's log".
- The letter's words hold the five answers, with Test words among them, and the line "The App's log is attached. Reminder names and notes are X-ed out."
- The letter has one file attached, whose name begins Daily-Reminders-App-Log.
- In Mail, close the letter without sending it. The Feedback pop-up is still there, and the first box still says: Test words.
- In the Feedback pop-up, tap Cancel.

**4. A letter sent closes Feedback, and the file is right.**

- On any reminder page, add one new reminder, then change the time of one that was already there.
- On Home, tap the gear. On Settings, tap the Feedback row. The pop-up opens with its boxes empty and the rating at 50%.
- In the Feedback pop-up, tap Send with App's Log. The letter opens in Mail.
- In Mail, send the letter. The letter goes, and the Feedback pop-up is gone.
- When the letter arrives, save its file to Downloads on the Mac, and tell Claude it is there.
- Claude reads the file: no reminder name, note or own name anywhere in it; each reminder by its kind and its place on its page; every reminder whole; the made line holding its reminder whole; the changed line holding it as saved and as it was before; the Settings; the phone's model, its system and the build; and the line for the sending.

**5. Restore refuses the file.**

- Save the letter's file into Files on the iPhone.
- On Settings, tap Backup & Restore. On that page, tap Replace from Backup.
- When the phone shows its files, pick the letter's file.
- A message says "Not a backup from this app", and nothing is changed.

**6. What was there before still works.**

- On Settings, tap the Feedback row. In the Feedback pop-up, tap Send Feedback. A letter opens as it always has, with no file. Close it without sending.
- On Backup & Restore, tap Export Backup. The phone offers the backup file to save or send, as before. Close that without saving.
- At the foot of Settings, the app's name and its version show as before.

**Not tried on his phone: Mail not set up.** The message shows only on a
phone whose own Mail has no account. It can be seen on his phone only by
taking his mail accounts off Mail for a minute, which is his to choose. It is
checked by reading the code, not by a run.

## The record, once the code is in

For the close of the session that writes the code. Each is a condition, with
its home by `docs/index.md`:

- `docs/designed-implementation.md`, under **The App's log**: the heading
  "Sending it from Feedback: decided, not written" says built, each bullet
  reads as what is there now, and "What a line holds" names the reminder
  whole on a made or changed line. The lines under "Read for the design"
  about what is not in the app come out.
- `docs/rulings.md`, under the app's design: "Decided, not written" becomes
  built.
- `docs/guide-changes.md`: the section on sending the App's log says the new
  section is in both copies; the note that Patrick writes the updated Guide
  stays.
- `docs/pending.txt`: What's Next 1 moves to On the Mac, Waiting to Be
  Built, and its lines to try, from this sheet, go under Built & To Be Tested
  once the build is on his phone. The privacy page and "Data Not Collected"
  stay open on his list.
- `docs/connect-submit.md`: the paragraph for the button, under **Privacy
  page, a draft**, says "Your phone's model, its system version, the app's
  version and your app settings are added." It now also needs the reminders
  as they stand, and how far the phone's clock stands from UTC. His to
  approve with the page.
- `docs/handoff.md`: what is open in front of it; and
  `docs/handoff-history.md`: the session's entry.
- `docs/index.md`: one line each for the three new code files is not needed,
  since the index covers the documents only.

## Left out on purpose

- **Nothing is sent another way.** No share screen, no upload, no copy to
  the clipboard. When the phone's own Mail is not set up, the app says so.
- **Send Feedback is not moved onto the mail part.** A `mailto:` letter opens
  in whichever mail app the person uses; the mail part's letter needs the
  phone's own Mail.
- **The page logs are not in the file.** They are separate from the App's
  log, and their notes never reach it.
- **The home arrangement and the purchase are not in the file.** His decision
  names the app's settings; these are not Settings.
- **Lines written before this build are not filled in.** They keep the shape
  they were written in; the reminders as they stand cover what they lack.
- **Replace writes no line for the reminders it takes off the phone.** Replace
  is for a fresh start and keeps nothing done on the phone since the backup
  was made (his ruling), so how the earlier reminders were set is not kept
  either. His decision: it is not kept.
- **The Pay button is not tried again for this.** Its words and its waiting
  are the same as before, now from the shared button; his purchase items
  under Built & To Be Tested, which wait for the free month to end, cover it.
- **The Guide's other passages are not touched,** the Time zone words and the
  Feedback paragraph among them. They wait for his rewrite.
- **The look of a link** is written in each page that has one, and Settings
  is now one more. Giving it one home is a piece of its own.

## What was proved, and what was not

Proved on the Mac, on a copy made from this sheet's own blocks:

- 1126 tests pass, 22 of them new; the type check and the lint say nothing.
- The type check refuses a setting that does not say whether it holds the
  person's own words: tried by taking the saying off one, and put back.
- The new section's words are the same in `constants/user-guide.ts` and in
  `docs/user-guide.md`, compared by a script.
- Expo's own tool reads the project's settings with the mail part's plug-in
  in place.
- Both new parts exist on npm at the versions named, and the copy was
  type-checked against their own files.

Not proved, because it needs the phone:

- That the letter opens with the file attached, and what each way of closing
  it answers.
- That the Guide opens with the section's heading at the top.
- That the Feedback pop-up steps aside and comes back with what was typed.
- That `npx expo install` writes the three lines and the plug-in line as
  described; the lines were written into the copy by hand.
