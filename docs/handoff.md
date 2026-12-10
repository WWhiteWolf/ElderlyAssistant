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

## What is open in front of it

**Next, in a new session: If it is missed takes its short while from the
kinds' table** (Patrick, 188-new reopened; What's Next 7 on
`docs/pending.txt`). A moderate build.
- The fault: `whenMissedWordsOf` in `modules/options/when-missed/meaning.ts`
  names Daily and Weekly to pick "3 days" or "a week". The engine takes the
  length from the table instead: `warningLasts` in `scheduler/tree.ts`
  gives `shortWhileLasts ?? unansweredWarningLasts`, from
  `shortWhileLastsCode` (Daily only) and `unansweredWarningLastsCode` in
  `scheduler/translators/translate.ts`. The words are used by the option's
  page and by its quick-list line, which `chosenOptionLines` in
  `modules/options/all-options.ts` gathers for `modules/chosen-options.ts`.
- The plan, described to Patrick and not yet given its go: one rule in the
  table for a kind's short while, used by both the engine and the words;
  the options handed what the table says about the kind instead of the
  kind itself, through the page's props and the quick-list line's parts,
  so no option is ever told a kind (`comesOnce` moves in with it, and
  `offeredWhen`'s `kind` is used by no option); the words made from the
  length; a test checking the More about text against the table, as
  `guideTableProblems` in `scheduler/tests/optionsheet.test.ts` checks the
  Guide lines; and the before-and-after recorder showing the engine's
  answers unchanged. The words he sees do not change.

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
notes say what each build settled that the sheet did not. All six options are
in folders of their own under `modules/options/` and on both lists, all of
Holidays is in its folder, and `modules/option-cases.ts` is retired. A test
puts a pretend seventh option on the list and shows it goes everywhere a real
one goes, with no other file touched. The Edit page and the option pages are
checked only by TypeScript until a phone build. The medicine log does not
have to fit the option shape; if it does not, it becomes a feature of its
own. Behind it, on `docs/pending.txt`: What's Next 6, backups carrying the
logs.

**Time zone saves the zone alone (190-new).** The old `floatsWithPhone` is
read only, as Flexible's old word is, and Save and Restore take it off.

**The documents caught up with Options (190-new).** The design and engine
documents no longer say Save asks Fixed or flexible or If it is missed, and
Quarterly and Yearly list If it is missed; `docs/options.md` says the design
is built, and its Holidays paragraph describes Holidays as it is now.

**The files each option touches, counted again at Step 5.** App code only,
not the tests, outside the option's own folder:
- Holidays: 11
- Time zone: 6
- Flexible: 8
- If it is missed: 6
- Same Day Nth Week: 7
- Day of First Full Week: 7

Every option has the same five: its line on each of the two lists, its
saved fields named in `modules/reminder-types.ts`, its name on the kinds'
table in `translate.ts`, and its engine fields in `scheduler/inputshape.ts`.
The rest is where it acts in the engine, marked there as its entry: Time
zone and the Monthly pair in `scheduler/leadmoments.ts`, If it is missed in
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

**Shortcuts found in the option work, waiting to be fixed** (What's Next 8
on `docs/pending.txt`). A read-only check of everything built for Options
from 174-new through 190-new, at Patrick's asking. Nothing was changed. The
known items are not repeated here: If it is missed's words (What's Next 7),
the Save line above, and Noted 11 to 13 on `docs/pending.txt`. The What's
Next 7 plan already takes the kind away from the options, which is the
cause behind the words naming Daily and Weekly: the option shape hands
every option the kind through `summary`, `offeredWhen` and the page's props
(`modules/options/option-shape.ts`). Largest first:
1. The Monthly pair's "changes the schedule" compares the raw saved numbers
   instead of reading them through the option's own rule, as Flexible does
   (`changesSchedule` in `modules/options/same-day-nth-week/meaning.ts` and
   `modules/options/day-of-first-full-week/meaning.ts`). A Day of First Full
   Week saved without its day-after number, which its own `keepValid` leaves
   when the stored number was damaged, reads as the 6th; saving it unchanged
   writes 6, Save counts that as a new schedule, and `timeSetAt` is reset.
   The test in `scheduler/tests/monthlypairoption.test.ts` uses only
   reminders that already have the 6th saved. What a reset `timeSetAt`
   does to a Monthly has not been traced.
2. The Monthly pair's More about words name each other by hand ("It cannot
   be used together with Day of First Full Week"), while `shutsOut` holds
   the real link. Nothing checks that the two agree.
3. `keepOfferedOptionValues` in `modules/options/all-options.ts` checks the
   Edit page's values by writing them onto a stand-in reminder of a made-up
   kind, Quarterly. It works only because no option's `keepValid` looks at
   the kind; one that did would be given the wrong kind without any error.
4. The Quarterly step is worked out by hand as
   `quarterlyStepCodeOf(item.intervalDays)` in `modules/chosen-options.ts`,
   `modules/options/holidays/new-year.ts` and `app/item-edit.tsx`, while the
   kinds' table has its own `quarterlyStepOf`. The same answer today.
5. Small copies: the day-after limit, 1 to 28, written in the Day of First
   Full Week page's buttons and again in its meaning's `isAfterDay`;
   `isWeekday` copied into both Monthly pair meanings; and "a real day"
   checked in `realCustomHoliday` in `modules/options/holidays/meaning.ts`
   and again in `isRealDay` in `holiday-lists.ts`.
6. Stale leftovers: the comment at the top of
   `components/OptionPageParts.tsx` says some pages are still written out
   in `OptionCaseBody.tsx`, and none are; the Holidays page keeps `thisYear`
   and `year` as two names for one value, left from the year buttons taken
   out at 181-new.
7. Possibly older than this work: Quarterly's
   `allowedOptionIdsWhenDayStep` in `translate.ts` is the same list as its
   `allowedOptionIds`, so it says nothing.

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

**Not yet read in the code:** what the app does with a February 29
birthday, a Birthdays question.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The code checker reports older findings.** Run on the files Options
plug-in touched, eslint reports some that predate it: the Edit page reading
its kept-latest values while drawing, and `Date.now` in its presets; the
Options sheet clearing its state in an effect; two test-file warnings; the
calendar page setting its state in an effect; the reminder list file's
imports out of order, two of them unused; and in `scheduler/tree.ts` a name,
`doneAction`, given a value and never used. None is a fault seen in use.
Changing them is a piece of its own, if Patrick wants it.

**One older copy of the weekday short names is left.** Their home is
`constants/day-names.ts`; `scheduler/missed-lines.ts` still keeps its own.
Folding it in is a piece of its own, if Patrick wants it.

**The hour fix leaves a tail.** Any time set by spinning through noon or
midnight before #27-new is stored in the wrong half of the day and needs
re-setting.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
