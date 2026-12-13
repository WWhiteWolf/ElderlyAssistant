# Session hand-off — Daily Reminders (iPhone)

Do not tag rules or notes with a name or a session number.

This file is for the next sitting. It says what still needs to be done.
Finished work is not kept here: the sitting goes to `handoff-history.md`,
which is opened when something needs tracing, and the design goes to
`docs/designed-implementation.md`. Standing rulings here are common work
that still governs, not specific tasks that are already done.

## Where things stand

**Daily Reminders** is the store name, the purchase name, and the name in
the app. The id stays `com.molliedog.ElderlyAssistant`. Version 1.1.0,
build 128, is on the App Store.
Version 1.2.0, build 129, is on his iPhone from TestFlight and stays off
the App Store. The App Store pages, pictures and build history are in
`docs/connect-submit.md`.

**Expo has a deadline.** Build 128 was built with the iOS 26 tools, on
Expo's 54 set. The project is on Expo's 57 set, and build 139, made from
it, is on his iPhone. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Expo 57 is on his phone as build 139; 58 is next. Each step may need the
text-size patch fitted again. A clean install reports six security warnings,
all inside Expo's own packages; the report's fix is Expo 58's router, so they
go with that step.

**Build 139 is on his phone, and carries everything built so far.** He made
it when the engine work was done, and no app code has changed since. What it
brings that Patrick will see, and what to try on purpose, is listed for him
under Pending in `docs/pending.txt`. The
Options redesign, Steps 1 to 6, has been on his phone since build 137;
whether he has tried it there is not recorded.

## Standing rulings

These are the rulings needed every session. The rest are in
`docs/rulings.md`, by subject.

- **Each closed-app notice has its own thread name.** This Expo does
  not yet hand that name to the phone. Do not poke the notification
  library to make it work early.
- **He makes the iPhone builds.** Android builds are started from the
  sitting. He does not start them.
- **Each Expo step is installed fresh, with every npm check on.**
  Delete `node_modules` and `package-lock.json`, then install.
  Installing over the old set stopped on a false conflict that a clean
  install does not have. Do not turn the checks off with
  `legacy-peer-deps` or `--force`.
- **Builds cost Patrick.** Several pieces go on the phone in one
  build, when he chooses; the Mac checks carry the testing in between.
- **Birthdays do not show the person's age. The feature is dropped.**
  The app does not work out an age; the person works it out from the
  birthdate. The age is out of the code: the reminder, the Calendar
  day's list and a Birthday on Daily say Birthday and the first name.
  Do not raise it again.
- **Do not worry about past saves.** Data saved by an earlier build of
  the app is not carried over, and no code reads it in its old form. Nor
  about alerts already on a phone: only Patrick's phone has these builds.
  Do not raise it again.
- **A build sheet is done only when the sitting after it can do the work
  from the sheet alone, reading nothing else** (Patrick). It carries the
  changes themselves, word for word, checked before it is called done.
  When Patrick is told a sheet is done, it is done, not half done.
- **Bucket List is not a reminder.** It is a list. Nothing on it fires,
  so nothing on it is ever missed, and there is no Done. It has no part
  in any work on alerts, missed lines, Done or snoozes. Do not bring it
  up there.

## What is open in front of it

**Nothing is placed in the order now.** What comes next is Patrick's to
say. Nothing below has had its go to build. A phone build comes when he
chooses.

**The code analysis: every file read against the design, for shortcuts.**
What Patrick asked for is an analysis that tells him what code was built
the easy way rather than the right way. Every part is read. Its findings, its method and the order
of the fixes are in `docs/code-analysis.md`; a
session fixing any of them starts there. Part one, the engine and its tests, is
read, and its code findings are built and on his phone, except finding 41, a
piece of its own; the findings
about the tests and the leads under "Found and not checked" wait until
later. Part two, the option folders and the rest of `modules/`, is read:
findings 42 to 56, nothing built, and which are fixed is his to choose.
Two are faults: 42, a February 29 day of the person's own on Holidays, and
51, a Done not saved when its log is damaged. Part three, `constants/`, is
read: findings 57 to 70, nothing built, and which are fixed is his to
choose. Three things in it are his to say: whether he still uses the color
tuner page, whether the glow behind the Home tiles is gone for good
(finding 68), and whether the faint lettering on Light bothers him on the
phone. Part four, `components/`, is read: findings 71 to 94, nothing
built, and which are fixed is his to choose. Seven are faults, 71 to 77. The
worst is 71: a second tap on Done before the tick shows, or an alert's button
tapped after a Done, acts on the next month, quarter or year. What in it is
his to say is at the end of part four, and in finding 84. Part five, `app/`,
is read: findings 95 to 118, nothing built, and which are fixed is his to
choose. Nine are faults, 95 to 103. The worst is 95: Save on Edit puts the
reminder back as it was when the page opened, so a Done tapped on its alert
meanwhile is lost. What in it is his to say is at the end of part five.
Recommended, not yet agreed: 71 and 95 first, as one piece, in a fresh
session. It needs his answer in finding 95: when he picks a new date on Edit
and a Done lands meanwhile, which one stands. Restore's findings, 96, 97, 98
and 113, are also one piece.
Before a part's findings are called
checked, each one is searched across the whole app and its sources are
quoted from the file that says them. Each piece is checked on the Mac and
stops for his review; the phone build waits for several. The test set runs
770 of 770.

**Patrick wants this work done on Opus 5.5 on high.** A Fable 5.2 trial on
extra high used most of his model allowance; do not suggest a higher
setting on trust. The judgment given him, not his ruling: the pieces are
routine on high; finding 41 is better on extra high. Name the
load and the setting before each piece, unasked.

**His idea, not yet weighed: the year's dates worked out once** (What's
Next 7). Everything whose dates change with the year, such as the holiday
dates and the typed moon dates, worked out once, in one place, at the
start of the year, with everything else reading the answer. In part
already there: `appDateIn` in `holiday-lists.ts` keeps each holiday's
date per year, worked out the first time it is asked, while the app is
open. Checked: it does not reach the engine's year step, since Yearly
reminders and Birthdays each have their own date, moved by Done and Save.
Recommended, not yet agreed: in its own sitting,
laid out as what it would take, what it costs, and whether it is the
better way. To read for it: Holidays' own files, the New Year notice, and
every place that asks for a year's dates.

**Also waiting, not placed in the order.** `docs/options.md` compared with
`docs/reminder-shape.md` and `docs/designed-implementation.md`, for
passages that could drift into a conflict, as the two design documents
were with each other. The 12-hour clock on the log
lines, decided: every time the app writes on screen is the 12-hour time,
"9:15 AM"; the typed 24-hour box and the stored Settings times stay. And the
design's and the rulings' lists of what a backup carries leave out the
typed holiday dates, which it does carry (`modules/backup-settings.ts`).

**Waiting on Patrick: the tests' own date helpers.** About ten test files
each keep a small helper for writing a date, and 207-new added one more
(`dec` in `scheduler/tests/flexibleoption.test.ts`). By his rule they want
one home in `scheduler/tests/helpers.ts`, as the tests' times of day now
have (`CLOCK`); but he said the findings about the tests wait until later.
The two pull against each other, and it is his to say.

**Waiting on Patrick: Birthdays saved by older builds.** The app still
rescues them, at opening and on Restore, and the design says to. Whether
"do not worry about past saves" covers them too is his to say (finding 43).

**Waiting on Patrick: a flexible Weekly's Edit page** shows the weekday it
was first set to, not the one it now comes on; the reminder itself comes on
the right day. Save writes the weekday shown, and a new one starts the
schedule again, so what the page shows and what Save does with it is his to
say (What's Next 2). Claude's suggestion, not his ruling: the page shows the
day it now comes on, asked of Flexible's file, and Save starts the schedule
again only when a different day is picked. The Edit page and Flexible's
file have not been read for it.

**Seen in passing, not placed.** Then and Next Day stay on a Monthly,
Quarterly or Yearly reminder's own alert on a missing day of the month.
Found by reading, not run: Then changes nothing on any kind, since the last
day that exists is already kept; Patrick had never heard of the two
buttons. "A day at a set time, on the last day that
exists" is built in six places (`translate.ts` twice, `civilAt` in
`leadmoments.ts`, `modules/advance-dated-item.ts`, `modules/birth-year.ts`,
`app/item-edit.tsx`); `civilAt` already reads `dayThatExists` and `timeOn`
from `constants/dates.ts`, and the six belong there as one, a piece of its
own, done whole. The Edit page's own noon, where its picker opens for a new
reminder, is a different fact from the engine's noon and is in finding 111.
Two places besides Birthdays still read old saves, against the
standing ruling: the One Time to Appointment turn
(`modules/one-time-to-appointment.ts`) and `dropRetiredFields` in
`translate.ts`. The
missing-day mark an alert carries is read back by the reconcile and by
nothing else.

**Survey findings not built, for later.**
- The reminder kinds: the kinds' table in `translate.ts` holds most of
  each kind, but not the page for each kind (finding 109), or the log name
  for each kind, in `modules/history-log.ts`. Small gain unless a new kind
  comes.
- The backup: every saved name is one entry of `SAVED` in
  `constants/saved-names.ts`, marked with what a backup does with it. The
  logs are marked not carried; carrying them, What's Next 5, changes their
  mark and needs the Replace and Merge rules still undecided.
- Banners and their buttons are one catalog already, and each kind's page
  is five lines onto the shared list page. Nothing to gain there.

**The User's Guide rewrite is a project of its own.** Everything the guide
needs, the Options page's own words among it, is gathered in
`docs/guide-changes.md`.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The code checker reports older findings.** Run on the files Options
plug-in touched, eslint reports some that predate it: the
two test-file warnings; the reminder list file's
imports out of order; and in `scheduler/tree.ts` a name,
`doneAction`, given a value and never used. Its reports on `components/`
are all in finding 93 of `docs/code-analysis.md`, and those on `app/` in
finding 115. None is a fault seen in use.
Changing them is a piece of its own, if Patrick wants it.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
