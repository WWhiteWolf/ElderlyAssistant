# Session hand-off — Daily Reminders (iPhone)

Do not tag rules or notes with a name or a session number.

This file is for the next sitting. It says what was done and what
still needs to be done. It is not the whole history. History lives
in `handoff-history.md` and is opened when something needs tracing.
Design lives in `docs/designed-implementation.md`. Standing rulings
here are common work that still governs, not specific tasks that
are already done.

**A decision is written the moment it is made, in that turn — not
saved up for the end of a session.** A ruling needed every session goes
here; one needed only when its subject comes up goes in
`docs/rulings.md`. Design goes to the designed implementation. The sitting
goes to history at close. That rule and the conditions around it are
`CLAUDE.md` rule 4, and `docs/check-docs.py` reports the three that
can be machine-checked. A failing condition is put in front of Patrick,
who decides. It is not a claim that the files were refreshed.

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

## What is open in front of it

**What the next sitting picks up, in this order unless Patrick says
otherwise.** The last sitting ended early, to save his model allowance, so
nothing below has had his go.

1. **His review of the Time zone drop.** It is built on the Mac, described
   further down, and he has not reviewed it. Ask whether it was committed.
2. **The two saved zone fields. Recommended, not decided.** A reminder that
   has `dueTimeZoneText` or the older `floatsWithPhone` keeps them, and
   nothing reads them. The design's place for saved fields nothing writes
   any more is `dropRetiredFields` in `scheduler/translators/translate.ts`,
   which Save and Restore both run. The recommendation was to put the two
   fields on it, so the design's rule has no exception and an old saved
   zone can never come back to life. He asked what the work was and closed
   before answering. The piece, light work: one short search for where that
   list is tested; the two fields added to the list; a check added that
   both go on Save and on Restore; the design's sentence naming the list's
   fields, in `docs/designed-implementation.md` under Options; and the
   sentence "nothing is built to take a saved zone off existing reminders"
   changed here, in `docs/code-analysis.md`, `docs/pending.txt` and
   `docs/in-flight.md`. Then the TypeScript check and the test set.
3. **The engine's calendar hand-off. Not decided.** Every calendar sum in
   `scheduler/leadmoments.ts` is told which calendar to use, on roughly
   thirty lines, and the phone's own, `localCalendar`, is the only one
   left. Taking the hand-off out is a rewrite of the engine's central
   calendar file; leaving it is a leftover. Before anything comes out, look
   at `moveCalendarOf` there: it hands the holiday move its calendar sums
   so that Holidays' own file never asks the engine, and that reason has
   nothing to do with Time zone. A piece of its own, heavy work.
4. **Finding 3, the saved day.** The read for it is done and written under
   finding 3 in `docs/code-analysis.md`, with the proposed better way. Two
   questions wait for him there, one at a time; the first was asked and
   not answered.
5. **The close the last sitting did not get.** Its entry in
   `docs/handoff-history.md` is not written; `docs/in-flight.md` holds what
   it did and is not cleared. `docs/pending.docx` is not made again from
   the text. `docs/check-docs.py` was not run. The master handoff is
   brought up to date. One sentence in `docs/spec-pages.md`, the one that lists
   what Options shows, still names the float button, Skip and calendar
   shading; only Time zone was taken out of it.

**A code analysis has begun: every file read against the design, for
shortcuts.** Its findings, its method, and what is left to read are in
`docs/code-analysis.md`; a session carrying it on starts there. Part one is
read whole: the 28 engine files in `scheduler/` and its 44 test files in
`scheduler/tests/`. There are 38 findings, and finding 1 is dropped. The
faults shown by running the engine: a reminder held to a time zone the
phone cannot read never goes off and says nothing, which is gone with the
Time zone option; and Delay 1 Month tapped on January 29 to 31 comes up in
March.

**Steps 1 and 2 of the order are done: the leftovers, findings 15 to 22,
and one home for dates and times, finding 11, with question D's answer,
finding 25.** Each is marked in the findings file. None is on the phone
yet. Finding 20 changes a road the app runs, the plan walk, so it wants
trying in the next phone build. Code only the tests use is kept in
`scheduler/tests/helpers.ts`, or marked as the tests'. Step 2 brings three
things he will see on the phone: every log line writes its time as "09:05",
Delay 1 Month moves 30 days, and the free month runs 31 days. Next in the
order is the fault left in step 3: the saved day in one fixed form, finding
3. The other, finding 2, went out with the Time zone option.

**What Patrick asked for: an analysis that tells him what code was built
the easy way rather than the right way.** The work now is the engine's
code findings, findings 2 to 25. The findings about the tests and the
leads under "Found and not checked" wait until later; they are not the
analysis he asked for. What comes after the engine is his to say. Not yet
read: the option folders and the rest of `modules/`, then the pages in
`app/` and `components/`, and `constants/`. Nothing already read needs
reading again. The test set runs 739 of 739.

**The engine's fixes have an order, approved by Patrick.** It is written
in full in `docs/code-analysis.md`, under "The order of the fixes":
1. the leftovers, done
2. one home for dates and times, done
3. the two remaining faults; finding 2 is gone with the Time zone option,
   and finding 3 is left
4. the rules written in several places, one finding per piece
5. comments and documents fixed with their code.
Each piece is checked on the Mac and stops for his review; the phone
build waits for several. Opus 5.5 on extra high for every piece but
finding 4, the snooze, which gets Fable 5.2 on extra high, or Opus 5.5
on max.

**The Time zone option is dropped, on the Mac only.** Nobody used it, and
it was not worth the trouble it carried; every reminder follows the phone.
Its folder, its lines on the two lists, its saved fields, its name on the
kinds' table, the engine's zone arithmetic and its tests are out, and
finding 2 went out with it. Taking Time zone off Birthdays, decided
earlier, is no longer needed. Nothing is built to take a saved zone off
existing reminders: one that has a zone keeps it, and nothing reads it. The
User's Guide still describes Time zone; the change waits in
`docs/guide-changes.md` for the guide rewrite. Still open inside it:
whether the engine's calendar hand-off in `scheduler/leadmoments.ts`, which
now carries only the phone's own calendar, comes out as well. Questions A
to C in the findings file are still open.

**Dates and times have one home, `constants/dates.ts`.** The clock's words,
noon for a reminder with no time, noon on a day, the start of a day,
"so many days later", and the 30-day delay and 31-day free month are each
written there once, with their tests in `scheduler/tests/dates.test.ts`. A
new date or time sum goes there, not into the file that needs it. The Edit
page's own noon, where its picker opens for a new reminder, is a different
fact and is still written by hand seven times in `app/item-edit.tsx`, for
the Edit page's part of the analysis.

**The age is out of Birthdays, on the Mac only.** The reminder, the
Calendar day's list and a Birthday on Daily say Birthday and the first
name. The User's Guide, in `docs/user-guide.md` and in the app, still says
the reminder tells the age; the change waits in `docs/guide-changes.md` for
the guide rewrite.

**The order is decided.** One at a time.

1. **The Options redesign, holidays included.** The design is in
   `docs/options.md`, the holiday lists in `docs/holidays.md`, and the
   build sheet is `docs-ref/build-sheets/build-sheet-options.md`. Patrick does not want
   builds spent on it: it is built and checked on the Mac and goes on the
   phone with a later Expo step. The rule behind it:
   nothing is on until the person opts in, one reminder at a time.

   **Steps 1 to 6 are built.** Build 137 is the first phone build since;
   whether he has tried Options on it is not recorded.
   Step 7, the User's Guide, is not part of Options:
   it goes with the User's Guide rewrite, a separate project. Step 3's draft words wait for that guide work.
2. Expo goes up one version at a time, in a session of its own. Expo
   matches the Xcode to each. He tries each one on his phone before the
   next. **Expo 57 is on his phone as build 137. Then 58.** Each step may need the text-size patch fitted again.

**Options made plug-in (What's Next 5) is built, all five steps.** The build
sheet is `docs-ref/build-sheets/build-sheet-options-plugin.md`; its "Built"
notes say what each build settled that the sheet did not. All five options are
in folders of their own under `modules/options/` and on both lists, all of
Holidays is in its folder, and `modules/option-cases.ts` is retired. A test
puts a pretend sixth option on the list and shows it goes everywhere a real
one goes, with no other file touched. The Edit page and the option pages are
checked only by TypeScript until a phone build. The medicine log does not
have to fit the option shape; if it does not, it becomes a feature of its
own. Behind it, on `docs/pending.txt`: What's Next 6, backups carrying the
logs.

**The documents caught up with Options (190-new).** The design and engine
documents no longer say Save asks Fixed or flexible or If it is missed, and
Quarterly and Yearly list If it is missed; `docs/options.md` says the design
is built, and its Holidays paragraph describes Holidays as it is now.

**The files each option touches, counted again at Step 5.** App code only,
not the tests, outside the option's own folder:
- Holidays: 11
- Flexible: 8
- If it is missed: 6
- Same Day Nth Week: 7
- Day of First Full Week: 7

Every option has the same five: its line on each of the two lists, its
saved fields named in `modules/reminder-types.ts`, its name on the kinds'
table in `translate.ts`, and its engine fields in `scheduler/inputshape.ts`.
The rest is where it acts in the engine, marked there as its entry: the
Monthly pair in `scheduler/leadmoments.ts`, If it is missed in
`scheduler/tree.ts`, and Flexible in `scheduler/tree.ts` and
`scheduler/dailyreset.ts`. Each of the Monthly pair names the other, to shut
it out. Holidays adds the move in `leadmoments.ts` and its five one-line
hook-ups: the stand-in screen, `app/_layout.tsx`, the opening sequence's New
Year step in `scheduler/opening.ts`, `app/backup.tsx`, and the backup's key.
The 185-new survey counted 9, 6, 9, 9, 8 and 6 in all, before there were
folders, so the two sets of numbers are not counted the same way.

**The Holidays page and the dates screen share one date row**
(`modules/options/holidays/holiday-date-row.tsx`, 188-new reopened), as
`docs/options.md` describes. Checked on the Mac only; not yet on the phone.

**One by-hand naming is left:** Save clears Flexible's saved Done stamp,
`flexibleFrom`, by name when the schedule starts again
(`modules/assemble-form-item.ts`). Moving it into Flexible's folder is a
piece of its own, if Patrick wants it.

**Survey findings not built, for later.**
- The reminder kinds: the kinds' table in `translate.ts` holds most of
  each kind, but the page for each kind is written by hand twice
  (`app/_layout.tsx` and `app/item-edit.tsx`), and the log name for each
  kind in `modules/history-log.ts`. Small gain unless a new kind comes.
- The backup: Settings are one list, but the reminder list, the last-date
  mark and the Home order are named by hand in export and restore
  separately, and the logs are not in it. One entry per saved thing that
  both read would let the logs go in whole, for What's Next 6.
- Banners and their buttons are one catalog already, and each kind's page
  is five lines onto the shared list page. Nothing to gain there.

**Also next:** a flexible Weekly's Edit page shows the weekday it was
first set to, not the one it now comes on. The reminder itself comes on
the right day.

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

**The hour fix leaves a tail.** Any time set by spinning through noon or
midnight before #27-new is stored in the wrong half of the day and needs
re-setting.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
