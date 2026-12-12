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
Expo's 54 set. The project is on Expo's 57 set, and build 137, made from
it, is on his iPhone. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Expo 57 is on his phone as build 137; 58 is next. Each step may need the
text-size patch fitted again.

**Everything built since build 137 is on the Mac only.** What it brings
that Patrick will see, and what to try on purpose, is listed for him under
Pending in `docs/pending.txt`. The Options redesign, Steps 1 to 6, is on
build 137; whether he has tried it there is not recorded.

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
  the app is not carried over, and no code reads it in its old form. Do
  not raise it again.
- **A build sheet is done only when the sitting after it can do the work
  from the sheet alone, reading nothing else** (Patrick). It carries the
  changes themselves, word for word, checked before it is called done.
  When Patrick is told a sheet is done, it is done, not half done.
- **Bucket List is not a reminder.** It is a list. Nothing on it fires,
  so nothing on it is ever missed, and there is no Done. It has no part
  in any work on alerts, missed lines, Done or snoozes. Do not bring it
  up there.

## What is open in front of it

**What the next sitting picks up, in this order unless Patrick says
otherwise.** Nothing below has had his go to build.

1. **Two pieces wait for Patrick's review.** One home for what the two
   design documents share, documents only: each passage both carried is
   written once, with a pointer from the other; what changed, and why, is
   in `docs-ref/build-sheets/build-sheet-one-home-design-docs.md`. And
   finding 12: the three Quarterly steps are written once, in one table,
   `QUARTERLY_STEPS` in `scheduler/inputshape.ts`; nothing he sees changes.
2. **"Every three months" in one place, a piece of its own (Patrick's
   choice).** A Quarterly with no step is written by hand in three places:
   the kinds' table (`repeatIntervalCount: 3` on the quarterly row in
   `scheduler/translators/translate.ts`), Save (`intervalMonths = 3` in
   `modules/assemble-form-item.ts`), and the date move after Done
   (`item.intervalMonths ?? 3` in `modules/advance-dated-item.ts`). The
   date move also writes Monthly's one month and Yearly's twelve by hand
   instead of reading the kinds' table. The saved `intervalMonths` is read
   by nothing but the date move, and the Edit page's own `intervalMonths`
   (`app/item-edit.tsx`) is handed to Save, which ignores it. Then findings
   13 and 14, in `docs/code-analysis.md`.
3. **Take out everything to do with the Timer** (Patrick: it is not
   coming back; What's Next 7). First a search of the whole app, then
   the list brought to him. Known: `ROOM_FOR_OTHERS` in
   `scheduler/reconcile.ts`, whose reason is a running Timer and whose
   spare also lets a new alert be made before the old one is cancelled,
   so its size is his question; the Timer clean-up in `dropLeftPages`,
   `app/_layout.tsx`; and a reconcile test that uses a Timer alert as its
   example.
4. **Early reminders get only OK** (Patrick; What's Next 8). Decided, not
   built. Every early reminder, on every kind, gets only OK, meaning "I've
   seen it", the missing days included; today a missing day's early
   reminders get Then and Next Day (`usualAlert` in
   `scheduler/remindersfor.ts`). A February 29 Birthday's own reminder on
   February 28 gets Done, OK and the snoozes, as on any other year; Then
   and Next Day no longer appear on Birthdays. Found by reading, not run:
   Then does nothing on any kind, and Next Day, a one-day delay from the
   tap, is never saved on a Birthday. Patrick had never heard of the two
   buttons.
5. **The engine's calendar hand-off. Not decided.** Every calendar sum in
   `scheduler/leadmoments.ts` is told which calendar to use, on roughly
   thirty lines, and the phone's own, `localCalendar`, is the only one
   left. Taking the hand-off out is a rewrite of the engine's central
   calendar file; leaving it is a leftover. Before anything comes out, look
   at `moveCalendarOf` there: it hands the holiday move its calendar sums
   so that Holidays' own file never asks the engine, and that reason has
   nothing to do with Time zone. A piece of its own, heavy work, better on
   Opus 5.5 on extra high.

**The code analysis: every file read against the design, for shortcuts.**
What Patrick asked for is an analysis that tells him what code was built
the easy way rather than the right way. Its findings, its method, the order
of the fixes and what is left to read are in `docs/code-analysis.md`; a
session carrying it on starts there. Part one, the engine and its tests, is
read. The work now is the engine's code findings; the findings about the
tests and the leads under "Found and not checked" wait until later. What
comes after the engine is his to say. Not yet read: the option folders and
the rest of `modules/`, then the pages in `app/` and `components/`, and
`constants/`. Each piece is checked on the Mac and stops for his review; the
phone build waits for several. The test set runs 749 of 749.

**Patrick wants this work done on Opus 5.5 on high.** A Fable 5.2 trial on
extra high used most of his model allowance; do not suggest a higher
setting on trust. The judgment given him, not his ruling: step 4's pieces
are routine on high; the calendar hand-off is better on extra high. Name the
load and the setting before each piece, unasked.

**Also waiting, not placed in the order.** The 12-hour clock on the log
lines, decided: every time the app writes on screen is the 12-hour time,
"9:15 AM"; the typed 24-hour box and the stored Settings times stay. And a
copy found by finding 3's check: the date picker's typed box checks by hand
whether a typed day exists (`components/DateTimeControl.tsx` lines 70 and
71), where `isRealDay` in `constants/dates.ts` already says it. And the
button set Birthdays use at their own time is still named
`appointmentactions`, though Appointments no longer use it; the name is
the phone's category name, so renaming it is a piece of its own.

**Waiting on Patrick: the tests' own date helpers.** About ten test files
each keep a small helper for writing a date, and 207-new added one more
(`dec` in `scheduler/tests/flexibleoption.test.ts`). By his rule they want
one home in `scheduler/tests/helpers.ts`, as the tests' times of day now
have (`CLOCK`); but he said the findings about the tests wait until later.
The two pull against each other, and it is his to say.

**Waiting on Patrick: a flexible Weekly's Edit page** shows the weekday it
was first set to, not the one it now comes on; the reminder itself comes on
the right day. Save writes the weekday shown, and a new one starts the
schedule again, so what the page shows and what Save does with it is his to
say (What's Next 2). Claude's suggestion, not his ruling: the page shows the
day it now comes on, asked of Flexible's file, and Save starts the schedule
again only when a different day is picked. The Edit page and Flexible's
file have not been read for it.

**Seen in passing, not placed.** "A day at a set time, on the last day that
exists" is built by hand in six places (`translate.ts` twice,
`leadmoments.ts`, `modules/advance-dated-item.ts`, `modules/birth-year.ts`,
`app/item-edit.tsx`); it belongs in `constants/dates.ts`, as a piece of its
own, done whole. The Edit page's own noon, where its picker opens for a new
reminder, is a different fact from the engine's noon and is written by hand
seven times in `app/item-edit.tsx`, for the Edit page's part of the
analysis. Three places still read old saves, against the standing
ruling: the One Time to Appointment turn
(`modules/one-time-to-appointment.ts`), `dropRetiredFields` in
`translate.ts`, and the left-pages clean-up in `app/_layout.tsx`. The
missing-day mark an alert carries is read back by the reconcile and by
nothing else.

**Survey findings not built, for later.**
- The reminder kinds: the kinds' table in `translate.ts` holds most of
  each kind, but the page for each kind is written by hand twice
  (`app/_layout.tsx` and `app/item-edit.tsx`), and the log name for each
  kind in `modules/history-log.ts`. Small gain unless a new kind comes.
- The backup: Settings are one list, but the reminder list, the last-date
  mark and the Home order are named by hand in export and restore
  separately, and the logs are not in it. One entry per saved thing that
  both read would let the logs go in whole, for What's Next 5.
- Banners and their buttons are one catalog already, and each kind's page
  is five lines onto the shared list page. Nothing to gain there.

**The User's Guide rewrite is a project of its own.** Everything the guide
needs, the Options page's own words among it, is gathered in
`docs/guide-changes.md`.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The code checker reports older findings.** Run on the files Options
plug-in touched, eslint reports some that predate it: the Edit page reading
its kept-latest values while drawing, and `Date.now` in its presets; the
Options sheet clearing its state in an effect; two test-file warnings; the
calendar page setting its state in an effect; the reminder list file's
imports out of order; and in `scheduler/tree.ts` a name,
`doneAction`, given a value and never used. The date picker,
`components/DateTimeControl.tsx`, has older ones too: parts of the picker
made while it draws, and two names given a value and never used. None is a
fault seen in use.
Changing them is a piece of its own, if Patrick wants it.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
