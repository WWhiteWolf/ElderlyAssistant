# Code analysis — shortcuts found, part by part

This file lists the places where the code took the easier way where a
better one exists. The code is measured against the design: the engine's
four pieces, one place for each fact, tables in place of things to
remember, and pieces that go in or come out whole. A finding that has been
fixed says so in its heading. Each finding says where it is, what it is,
and the better way. All of them are to be done; see **What Patrick has decided**.

Every finding was checked against the code before it was written down.
Where a finding was checked by running the engine, it says so. Line
numbers are as read on 2026-12-10 and will drift as fixes are made.

## How the analysis is done

Each part is done the same way, so the parts can be trusted alike.

1. The design is read first, so the code is measured against what was
   designed and not against itself.
2. Every file of the part is read whole, not only what was touched lately.
3. Each part is read once, and three checks are made while it is fresh.
   From part two on, their findings go under headings of their own, so
   the kinds do not blur:
   - **Not as the design says.** The code does not do what the design
     says. Each page's section of `docs/designed-implementation.md` is
     read with that page's code. The design and the code saying the same
     thing is how it should be, not a finding. A rule the design says
     twice, in two of its own sections, is a finding here: the two can
     drift, and a sitting can build from the stale one.
   - **Done in more than one place.** The same fact, rule or sum made in
     two places in the code, searched for across the whole app, not only
     the part in hand. What matters is that the copies can drift into a
     conflict, not that words repeat.
   - **Tangled.** One piece depending on, or changing, another it has no
     business with, so that a change in one quietly bends or breaks the
     other.

   Also looked for, as before: anything named by hand that a table should
   supply, anything that goes around the engine, anything left over that
   nothing uses, and comments or documents that say the wrong thing.
4. Each candidate is checked before it is written down: by searching the
   whole app for its other uses, or by running the engine from a scratch
   folder outside the project. A candidate that does not hold is left out.
   A check is run as a short script in the scratch folder that imports
   the project's own files by their full paths, run with
   `node --experimental-strip-types`; the whole test set runs with
   `node --experimental-strip-types scheduler/tests/run-all.ts`.
   Which pieces the tool that speeds up drawing takes is asked of the tool
   itself, over every file that draws: every `.tsx` file, and every `.ts`
   file that imports React. A short script in the scratch folder runs
   `babel-plugin-react-compiler` through `@babel/core`, both from the
   project's own `node_modules`, with the settings Expo gives it
   (`target: '19'`, `panicThreshold: 'NONE'`) and a `logger` whose
   `logEvent` is handed `CompileSuccess` or `CompileError` for each
   component and hook. The code checker, `npx eslint`, does not show the
   compiler's own limits, so only this run finds a piece left for one.
   A better way is tried on a copy before it is laid out. The scratch
   folder is given a link to each of the project's folders and files,
   `.expo` among them, which holds the page list the type check reads; the
   file under trial goes in as a real copy in place of its link, and a
   `tsconfig.json` like the project's with `preserveSymlinks` set; the
   project's own `tsc` and `eslint` are then run from that folder, and the
   compiler is asked about the copy. The code checker does not look inside
   a linked folder, and the guard tests do not count a linked file as a
   file, so for either of those the copy is a whole real one, with only
   `node_modules` linked.
5. Nothing is fixed during the analysis. It stops after each part, before
   the checking thins.

## What Patrick has decided

- **What finished means:** "I would like the app code to meet what I've asked
  it, unless there's absolutely no way around it." So every finding is to be
  done, not only the faults. One that cannot be goes to him with the reason. The
  tests stay out, by his earlier ruling.
- **The order is part by part:** the engine first, then Options, then each of
  the other parts and pages, each one's findings dealt with while it is in hand.
  A part is finished before the next is opened.
- **The engine is not finished.** What is left in it is the closed list at the
  head of part one.
- **The Time zone option is dropped.** Built on the Mac. Nobody used it,
  and it was not worth the trouble it carried; every reminder follows the
  phone. Finding 2 went out with it and was not fixed on its own. The zone
  cases in finding 37, and the held-zone lead under "Found and not
  checked", went with it. No reminder on any phone has a saved zone, so
  nothing is needed to take one off, and the two old zone fields do not go
  on the list of retired fields. This takes the place of the earlier decision to take
  Time zone off Birthdays, which is no longer needed.
- **The engine's calendar hand-off comes out, as one piece.** Recommended
  and agreed. Built on the Mac. The calendar handed
  through `scheduler/leadmoments.ts` can only be the phone's own. The
  holiday move reads `constants/dates.ts` itself in place of
  `MoveCalendar`, and Holidays still never asks the engine, since
  `constants/dates.ts` imports nothing. The same piece builds findings 39
  and 40, and finding 27's code half: the Weekly Done road stops calling
  the move. Nothing Patrick sees changes, apart from finding 39's fault
  coming right.
- **Birthdays do not show the person's age. The feature is dropped.**
  Built: the reminder, the Calendar day's list and a Birthday on Daily say
  Birthday and the first name. Finding 1 is dropped with it, and one of
  the two clock reads in finding 21 is gone.
- **Code used only by the tests is marked that way, or kept in something
  that holds it apart from the app.** Anything else the app has no need
  for comes out. What becomes of each piece is Claude's to decide.
- **Question D is answered.** Delay 1 Month moves a reminder 30 days.
  February 29 in a year that is not a leap year goes to February 28. The
  free month is 31 days. A Monthly on the 31st keeps the last day that
  exists. Written in `docs/designed-implementation.md`. Built on the Mac,
  with step 2.
- **Questions A to C are answered.** A and C are built on the Mac, with
  finding 3; B needed no building. A and C are written in
  `docs/designed-implementation.md`, and B in `docs/reminder-shape.md`
  under **Keep or clear**.
  - A: the notice says "from yesterday" only when it was yesterday, and
    otherwise the day itself as the pages write it, "Mon Dec 9". Built
    with finding 3, since the miss's day changes form there.
  - B: the second rule stays. "The next one has come due" includes a
    snooze that runs into the next one's day and gives way, so the rule
    does work inside the short while; Daily keeps its own word.
  - C: the "Dec 5, 2026" form gets one home in `constants/dates.ts`, read
    by the reminder lists, Birthdays and the Appointment alert, whose
    sentence becomes "Due: Dec 5, 2026 at 2:00 PM" in the 12-hour time.
- **Do not worry about past saves.** Data saved by an earlier build is
  not carried over, and no code reads it in its old form. It takes the
  place of the carry-over agreed under finding 3. The one exception is the
  One Time turn, on opening and on Restore (Patrick).
- **Restore leaves out a reminder it does not know, and keeps the rest**
  (Claude's recommendation, Patrick agreed), in place of turning down the
  whole backup. Built on the Mac.
- **Every time the app writes on screen is the 12-hour time, the log
  lines included**, with no leading zero: "9:15 AM". The 24-hour form
  was first chosen for the log to save space, and there is room now, so
  the app is made consistent. The typed 24-hour box and the stored
  Settings times keep the 24-hour form; they are not the app writing a
  time for the person to read. Built on the Mac, with the rest of finding
  51. Written in `docs/designed-implementation.md`.
- **The tests are left out of the cleanup.** The ruling is under **Standing
  rulings** in `docs/handoff.md`. So the findings under **Where the tests take
  the easier way** are not worked through.
- **The work now is the engine, down to the end of its closed list.** The leads under
  "Found and not checked" wait until later. They are not the analysis asked for, which is what code was
  built the easy way rather than the right way.

## The order of the fixes

This is the order inside part one. Patrick approved it. Foundations come first, so each fix makes
the next one smaller.

1. **The leftovers, findings 15 to 22.** Code that never runs and names
   nothing uses come out. Nothing the app does changes, and every later
   fix has less to work through.
2. **One home for dates and times, finding 11. Built, but for what that
   finding says is left.** The 12-hour clock, the
   default noon, the start of a day, and "a month later" are each written
   once. This fixes Delay 1 Month, finding 25, by question D's answer:
   30 days, and the free month 31.
3. **The two remaining faults, which stand on step 2.** The saved day in
   one fixed form, finding 3, and one rule for "holds a zone", finding 2.
   Finding 2 went out with the Time zone option, which is dropped. Finding
   3 is built, with questions A and C.
4. **The rules written in several places, one finding per piece, the
   ones others lean on first.** The "every three months" copies are
   fixed, as their own piece by Patrick's choice: each kind's step is read
   from the kinds' table alone, and the saved `intervalMonths` is gone.
   Findings 13 and 14 are fixed.
   Each finding already done says so at its own heading below.
5. **Wrong comments and documents, findings 23 and 24,** are fixed in
   the same piece as the code they describe, not as a pass of their own.

How each piece goes: the one right place is written, everything is
switched to it, and the copies are deleted. On the Mac, the TypeScript
check and every test pass. Tests that only held up code taken out go
with it, as part of the fix. Then the sitting stops for Patrick's review.
The phone build waits until several pieces are done, when he chooses.

The model: Patrick wants this work done on Opus 5.5 on high. The
judgment given him, not his ruling: finding 3 and step 4's pieces are
routine on high; the calendar hand-off is better on extra high. A Fable
trial used most of his allowance, so a higher setting is not suggested
on trust.

## What has been read

**Part one, the engine.** The design first: `docs/reminder-shape.md`,
`docs/designed-implementation.md`, `docs/options.md`, and the Options
plug-in build sheet. Then every code file in `scheduler/`, the translator
included: 28 files, about 6,800 lines. To check the translator's findings,
three option files and the birthday helper were read as well:
`modules/options/flexible/meaning.ts`, `when-missed/meaning.ts`,
`time-zone/meaning.ts`, and `modules/birth-year.ts`.

**Part one, the tests.** The design was read again first, then every
file in `scheduler/tests/`: the 44 test files, `run-all.ts` and
`runner.ts`, about 11,400 lines. The whole set was run: 745 pass and
none fail. To check what the tests showed, `scheduler/tree.ts` and
`modules/options/holidays/holiday-move.ts` were read whole, with parts
of `scheduler/leadmoments.ts`, `scheduler/banneractions.ts` and
`modules/assemble-form-item.ts`.

**Part two, the option folders and the rest of `modules/`.** The design
first: `docs/reminder-shape.md`, `docs/designed-implementation.md`,
`docs/options.md`, `docs/rulings.md` and the Options plug-in build sheet.
Then every file in `modules/`, the option folders included: 37 files, about
5,200 lines. To check the findings, parts of
`scheduler/translators/translate.ts`, `scheduler/banneractions.ts`,
`scheduler/scheduler.ts` and `components/CadenceListPage.tsx` were read,
and the option tests that check words against the kinds' table.

**Part three, `constants/`.** The design first, the same documents as part
two without the build sheet, and with them `docs/guide-changes.md` and
`docs/user-guide.md`. Then all six files in `constants/`, about 1,500 lines.
To check the findings, parts of `app/`, `components/`, `modules/` and
`scheduler/` were read where each finding points.

**Part four, `components/`.** The design first, the same documents as part
three without the guide itself, and with them `docs/spec-pages.md`. Then all
13 files in `components/`, about 2,900 lines. To check the findings, parts of
`app/`, `modules/` and `scheduler/` were read where each finding points, and
the app's own Done, log, Save and date reading were run on the Mac with a
stand-in for the phone.

**Part five, `app/`.** The design first, the same documents as part four, and
`docs/user-guide.md`. Then all 20 files in `app/`, about 3,900 lines. To check
the findings, parts of `components/`, `modules/` and `scheduler/` were read
where each finding points, and the app's own Backup, Edit, Calendar, Scheduled
Reminders, Settings, Holiday Dates and list pages were run on the Mac with a
stand-in for the phone.

**Every part is now read.**

## Part one — the engine

### What is left in the engine: the closed list

The last check over the whole engine, in a fresh sitting, read every file in
`scheduler/` but the tests, with `constants/dates.ts` and the files in
`modules/` that the engine stands on, against the findings marked Fixed, the
rulings and `docs/reminder-shape.md`. These are what is left, all found by it.
None changes anything Patrick sees. The proof and the better way are at each
finding, under **Part one — the engine, the last check**.

- **One rule made in more than one place:** 129, which time a Skip was for.
- **Leftovers:** 130, the date-write word `today`; 131, a dated reminder with
  no date; 132, the tree's checks of words that cannot happen.
- **Comments that say the wrong thing:** 133.

**Fixed from this list, on the Mac:** 11, 18, 23, 29, 40, 124, 128, 129, 130, 131,
132 and 133. Every finding on the closed list is fixed on the Mac; none is tried on
the phone. An
early reminder some days before no longer comes an hour off on the night the
clocks change; no Edit page choice makes one today. An Appointment a holiday
moves shows on Daily, and is called missed, on the day it moved to. The One
Time turn stays, by Patrick's decision, and is the one exception to "do not
worry about past saves".

**What holds:** every finding marked Fixed, read again against the code as it
stands in the last check, with the test set passing. 3 to 10, 12 to 17, 19 to
22, 24, 25, 27's code half, and 39 were not each proved by a run of their own.
Findings 1 and 2 went out with what they were about.

**Not checked:** anything on the phone, the pages, Done ahead of time, holiday
moves other than New Year's and Christmas, early reminders on Birthdays, and the
alert tapped with the app closed, under "Found and not checked".

**What finished means here** is Claude's recommendation, not Patrick's ruling:
every line above is fixed, with its proof beside it. Something noticed later
goes on a list of its own for him to weigh, and a fault is still called a fault.

### Faults: the app does the wrong thing

**1. Dropped, and the age is out.** Birthdays do not show the person's
age; the feature is dropped, so the age is not a fault. The age came out
of the Birthdays row and `modules/birth-year.ts`; the three lines say
Birthday and the first name. Where the age was written: the Birthdays row in
`scheduler/translators/translate.ts`, line 684, and `birthdayReminderLine`
in `modules/birth-year.ts`, lines 103 to 109.

**2. A reminder held to a time zone the phone cannot read never goes off,
and nothing says so. Gone with the Time zone option.**
- The Time zone option is dropped, so this fault went out with the option
  and was not fixed on its own. Built on the Mac. The rest is as it was
  found.
- Where: `holdsAZone` in `modules/options/time-zone/meaning.ts`, lines 46
  to 50, and `calendarFor` in `scheduler/leadmoments.ts`, lines 569 to 583.
- What: the option counts any zone name that is not empty as held. The
  calendar code then tests the name a second, stricter way, and when the
  phone does not know the name it gives no calendar at all, so no alert is
  set and the reminder falls on no day.
- Checked by running the engine: a Monthly held to a made-up zone sets no
  alert; the same Monthly held to New York sets one.
- The build sheet records Patrick's decision that there is one rule for
  "holds a zone", for saving and the engine alike, so a damaged zone
  follows the phone. There are two rules, and the second one fails
  silently. It can happen with a backup made on a newer phone and restored
  on an older one that lacks a newly named zone.
- Better way: one test of "a zone this phone can read", written once in a
  plain file. The option asks it, so Save, Restore and the engine all let
  such a reminder follow the phone. The calendar code keeps its test only
  as a guard that can no longer trip quietly.

**3. A hazard, not seen in use: the day the list was last rolled is saved
the way the phone writes a date. Built on the Mac, with questions A and C.**
- Where: `scheduler/scheduler.ts`, lines 124, 128 and 159, and
  `unprocessedDays` in `scheduler/miss-candidates.ts`, lines 30 to 40.
- What: the saved day is text such as 12/10/2026, in the phone's own
  region form. The roll finds the unopened days by walking back one day at
  a time until the text matches, up to 366 days. If the phone's region or
  language form changes between two openings, the text never matches, and
  every reminder is checked for a miss on each of the last 366 days. A
  Daily answered "Hold it until I delete it" would gain a year of missed
  days. The code's own comments say this text cannot be safely read back.
- Better way: save the day in one fixed form, and read the old form once
  to carry it over.
- Read again for the fix, by reading the code and not by running it. The
  read need not be done again; what it found:
  - Three days are saved in the phone's own form, not one. The last-rolled
    day, under `reminder_last_date`. The day on each waiting miss,
    `Miss.forDay`, which the notice's sentence compares with yesterday's
    text. And the day the notice was tapped away, `NoticeSeen.day`. The
    last two are described in `scheduler/health.ts`; a change of the
    phone's region does them only small harm.
  - A second road to the same year of misses: a saved day later than
    today, as after flying east across the date line or a clock put right,
    never matches either, because the walk only goes backward.
  - The last-rolled day rides in the backup under the same name, written
    by hand in `scheduler/scheduler.ts`, `app/backup.tsx` and
    `modules/backup-export.ts`. A new form under the old name would give
    an older build of the app that same year of misses on Restore.
  - A fixed day form is already written twice, outside the one home for
    dates: `dayKeyOf` in `modules/options/holidays/new-year.ts`, as
    2026-12-10, and `dayStamp` in `scheduler/remindersfor.ts`, as 20261210
    inside an alert's name. Changing the alert's form would cancel and
    make again every waiting alert once, so its form would stay.
- The fuller better way, agreed by Patrick: one fixed form, written
  and read back in `constants/dates.ts`, with `dayKeyOf` moved there. The
  last-rolled day kept under a new name, so the backup's shape and an
  older build are left alone. The old day carried over once, by the
  matching walk the code has now, and then removed. The unopened days
  counted by arithmetic, none when the saved day is today or later.
- Decided by Patrick. The two days the notice saves, the miss's day and
  the day the notice was tapped away, go into the same fixed form, so no
  day is saved two ways; the miss's day touches question A. An old saved
  day that cannot be matched means nothing has been rolled yet, as a
  missing saved day does today, so no misses are claimed that once.
- Checked with it: no installed tool hears a change of the phone's region,
  and the pages write dates the app's own way, not the phone's, except the
  log lines' short date. So with the fixed form a change of region needs
  no trigger and no button. Whether the pages should follow the phone's
  region is a separate question, not raised for this fix.
- **Built, on the Mac, with questions A and C.** Not on the phone. 755
  tests pass and TypeScript is clean.
  - The three saved days are in the fixed form, `dayKeyOf` and
    `noonOfDayKey` in `constants/dates.ts`. `dayKeyOf` moved there from
    Holidays, and the alerts' day names are built from it with the dashes
    taken out, so their form stays.
  - Past saves are not carried over (Patrick: do not worry about past
    saves). This takes the place of the carry-over agreed above. A day
    saved the old way is not read, so the first opening after the update
    claims no misses that once. A missed day that cannot be read is said
    without a day: "Take pills is hanging!" (Patrick).
  - The last-rolled day is kept under `reminder_last_rolled_day`, and every
    read and write of it goes through `scheduler/last-rolled-day.ts`, but
    for Replace, which writes it with the rest of the restore. A backup does
    not carry it (finding 98).
  - The unopened days run from yesterday back to the saved day, none when
    it is today or later, and no more than a year of them.
  - More hand-made copies of the date forms turned up than C named, and
    all now read `constants/dates.ts`: the Calendar's day title, the snooze
    line, the missed and Coming up lines, the Holidays date row, and the
    backup file's name.
- **Fixed: the shortcuts the build's own check found.** The one-year
  limit written twice, the phone's date form read in one file and written
  in another, the notice reading two forms, and one name for two things
  went out with the carry-over. "A day past the month's end is the month's
  last day" is written once, `dayThatExists` in `constants/dates.ts`, and
  all eight places that had it by hand read it: the date words, the Edit
  page, the date picker's month and year spinners, moving a dated reminder
  on, Birthdays, the engine's dated reminders, and the engine's calendar.
  The check of whether a day exists, `isRealDay`, moved there from
  Holidays, so the saved day's reader does not repeat it.
- **Found, not fixed:** the date picker's typed box checks by hand whether
  a typed day exists (`components/DateTimeControl.tsx` lines 70 and 71), a
  copy of `isRealDay`.
- Left for the backup's part of the analysis: whether a backup should carry
  the last-rolled day at all; see "Seen in passing".

### One rule made in more than one place

**4. Whether a snooze is spent is judged in four places, two of them by
kind. Fixed.** `snoozeStandingOf` in `scheduler/tree.ts` is the one
judgment of a saved snooze on every kind: the time it moved, the next one
after it, whether it overruns into that one's day, whether it has given
way, and whether it is over. It is over once that next one has come due,
or once a new day or time was saved after it was tapped. Every reader
asks it, and one clean-up, `clearSpentSnoozes` in
`scheduler/dailyreset.ts`, takes off what it says is over; the new day
clears nothing. `weeklyreset.ts`, `resetForNewDay` and
`usesWeeklyCycleStampOf` came out with their tests, and with them the
lead on whether the new day's clear left every kind but Daily alone.
Faults that went with it: a Delay after midnight on last night's Daily,
or a Snooze on the old one once the new one's day had begun, saved a
snooze that could never sound; a new schedule saved while a snooze
waited left the old snooze standing; and a snooze that gave way had its
miss written again at every day roll until it was cleared, which the
midnight wipe hid on Daily. A comparison with the engine as it was,
across every kind, answer and delay, differed only in those, and was not
run again after the last of them was fixed. As it was found:
- Where: Daily's at the day roll, `scheduler/scheduler.ts` lines 153 to
  156 and `resetForNewDay` in `scheduler/dailyreset.ts` lines 45 to 52.
  Weekly's through `scheduler/weeklyreset.ts`, called from
  `scheduler/scheduler.ts` lines 224 to 243. Every kind's, for a snooze
  that ran into the next one, in `clearGivenWaySnoozes`,
  `scheduler/dailyreset.ts` lines 121 to 136. And the tree's own judgment,
  `snoozedFireAt` in `scheduler/tree.ts` lines 890 to 900.
- What: the translator's own comment, lines 311 to 315, says a spent stamp
  is the tree's judgment, and that judging it twice is how two answers
  come to disagree. Yet Daily and Weekly each have a separate clean-up,
  and the Monthly, Quarterly, Yearly, Appointment and Birthday kinds have
  none. Weekly's goes through an older shape, a "chore", with calendar
  arithmetic of its own (`lastOccurrence`) and made-up defaults of Sunday
  and noon. As the code reads, the tree's Snooze answer for a Daily
  (`scheduler/tree.ts` lines 684 to 693) is right only because the roll
  wiped yesterday's snooze at midnight. That is the same wiping the design
  retired for the Done ticks.
- Better way: the tree answers one question for every kind, whether this
  saved snooze still belongs to a live time, and one clean-up takes off
  any that does not. `weeklyreset.ts` and `resetForNewDay` then come out
  whole.

**5. Whether an alert is "the moment itself" or a reminder-before is
worked out three ways. Fixed.** Each lead time carries `leadIsEarlyBit`,
set once by the translator; the join and the tree read it, and the alert
carries it to the phone as `earlyReminderBit`, which the banner's OK
reads in place of the button set. The reconcile compares it, and the
missing-day mark, so a change to either reaches the phone. `base` is left
only as the name of an alert at one moment of its own, written once. As it
was found:
- Where: `scheduler/remindersfor.ts` lines 84, 116, 125 and 148;
  `scheduler/tree.ts` line 756; and `withEarlyOk` in
  `scheduler/shown-on-date.ts` lines 125 to 130.
- What: the join and the tree each decide it from a text id, with the
  word `base` written by hand five times in two files. The early OK decides
  it a third way, from which set of buttons the alert carried.
- Better way: the lead time says it itself, as a named yes-or-no the
  translator sets once. The alert carries that fact, and all three read it.

**6. The alert for a due time is built twice. Fixed.** `alertsForDue` in
`scheduler/remindersfor.ts` builds the alerts of one due fire for one-off
and repeating kinds alike, and every alert, a push-back's included, takes
its common parts from `alertOf`. The two roads keep only their own gate:
a one-off is asked about on its saved date, a repeating kind walks its
coming days. Names on the phone are unchanged. As it was found:
- Where: `oneOffAlert` and `repeatingAlert` in
  `scheduler/remindersfor.ts`, lines 72 to 112, and the five-part
  `baseReminder` they share, lines 136 to 142.
- What: both find the soonest lead time still ahead. They name the alert
  differently, by the chip's own id on an Appointment and by the day on a
  Birthday, and they pass "this is a reminder-before" differently. The
  fifth argument was added so the second road could say what the first
  road works out.
- Better way: one function, handed a due time, for both.

**7. The list of alert sources is kept by hand beside the kinds' table.
Fixed.** Each row says how its kind is pushed back, snooze or delay, in
place of the two fields that had to agree. The translator makes the
pushed-back word from the kind and that word, so the words on the phone
are unchanged. `REMINDER_SOURCE_CODES` and `reminderSourceOf`, at the end
of `scheduler/translators/translate.ts`, read every source from the rows;
the scheduler owns those, and Scheduled Reminders names each one from it,
`pageNameOfSource` in `scheduler/queueview.ts`. `sources.ts` is gone, with
its three names and One Time's retired words, and so is the engine's own
copy of the kinds list, `SourceScreenCode`; an alert's source is now one of
the table's words. Bucket List's word is on the list, though it makes no
alert. Five comments that said a tapped banner finds its page by the
source were corrected; it goes by the item. As it was found:
- Where: `scheduler/sources.ts` lines 8 to 23; `PAGE_NAMES` in
  `scheduler/queueview.ts` lines 34 to 49; and each kind's row in the
  translator.
- What: a wanted alert's source is typed as any text
  (`scheduler/types.ts` line 26). A kind added to the table and not to
  `sources.ts` would pass the TypeScript check and the tests. Its alerts
  would go on the phone and never be owned: never brought into line, never
  cancelled, never listed. The one list also has three names:
  `OWNED_REMINDER_LIST_SOURCE_CODES`, `REMINDER_ITEM_SOURCES`
  (`scheduler/reconcile.ts` line 74) and `OWNED_SOURCES`
  (`scheduler/scheduler.ts` line 75).
- Better way: the sources come from the table's rows, or at the least the
  source is typed as one of the listed words so TypeScript refuses a
  missing one.

**8. The kinds' table is not a plain statement of each kind. Fixed.**
`rulesByKind` is the table itself, one row per kind written in place, and
no row is made from another. The id, Done and the push-back time are read
once in the translating work, the push-back time only on a kind that can
be pushed back; the name is the saved label unless a row gives its own,
which only Birthdays does. "Time for …!", the "📋 Reminder:" heading, the
two lead-time lists and the Monthly, Quarterly and Yearly due fields are
each written once, and the rows point at them. `canBeDoneBit`, yes on
every row, stays for finding 28. `standsForGroupBit` had already gone with
the leftovers. As it was found:
- Where: `scheduler/translators/translate.ts`, lines 440 to 720.
- What, first: Quarterly's and Yearly's rows are made by copying Monthly's
  row and writing over parts of it (lines 549 to 567). Anything added to
  Monthly arrives on the other two unless someone remembers to write over
  it, as had to be done for the options list. The design calls a rule that
  has to be remembered the wrong shape.
- What, second: four lines are copied into every row, for the id, the
  name, the Done tick and the snooze stamp. They are left from when each
  page saved its own shape. The sentence "Time for …!" is written three
  times, and `standsForGroupBit` is set to no in every row and read by
  nothing.
- Better way: each row states its own facts in full, and what is the same
  for every kind is read once in the translating work.

**9. The table's lengths for a missed line are tangled. Fixed.** Each kind
with a day states one length, `missedLineLastsCode`, its own missed-line
length. The answer "The missed line stays a short while" reads it, and so
does a kind that is not asked, which is Appointments alone. Daily's
"never", which nothing read, Daily's second field and `shortWhileOf` are
gone. A kind with no day states none: the row, the shaped item and the
tree's facts each hold either the length or the no-day mark, so TypeScript
refuses both or neither, and the tree says once, in `warningLasts`, that
nothing with no day is missed. An option is handed a kind's facts only
where the kind offers options (`kindFactsOf`); If it is missed reads the
length there. Nothing Patrick sees changes; checked by reading every road to
the length, not by a comparison run. As it was found:
- Where: `unansweredWarningLastsCode` and `shortWhileLastsCode`,
  `scheduler/translators/translate.ts` lines 172 to 184, 441 to 445 and
  817 to 819; the tree's reading, `scheduler/tree.ts` lines 341 to 363.
- What: on Weekly, Monthly, Quarterly, Yearly and Birthdays the
  "unanswered" length is in truth the short while. It is a true
  unanswered length on Appointments alone. Daily's value, never, decides
  nothing anywhere. Daily's real short while came in as an extra field
  "where it differs", with a second three-day word made for it.
- Better way: a kind that is asked states its short while under that
  name; a kind that is not asked states its own length under another.
  Whether two three-day words are needed is question B below.

**10. The translator names the Flexible option. Fixed, with the two faults
found with it.** The rule that anything at or before the moment the schedule
was set belongs to the old one is written once, `belongsToThisSchedule` in
`scheduler/inputshape.ts`, read by the tree's four places, by its two
Flexible paths and by Flexible's file. Flexible's file hands the engine the
switch, the Done it counts from, `countsFromDoneStamp`, and that Done's
weekday in place of the one picked, as the Monthly pair hand theirs; the
translator and the daily roll name no option. The roll asks the options
list what each keeps when a spent tick is cleared, `keptWhenTickCleared`,
the same options the engine is handed, and Flexible keeps its Done. Save
sets the schedule's moment before the options are kept, and Flexible drops
a kept Done from before it there, so Save no longer clears it by name. The
old word `weeklyTiming` is out, with its tests. In the tree, a flexible
Weekly's Done covers its own day only when it is the Done counted from, and
otherwise the time it marked (fault 1); the row's hanging time counts only
if it is from this schedule (fault 2). Both faults are tests, seen to fail
first. At the exact moment the schedule was set, the four places had
differed by one millisecond; the one rule gives it to the old schedule,
which no real tap or alert can meet. As it was found:
- Where: `flexibleCountsFrom` in `scheduler/translators/translate.ts`
  lines 910 to 920, and Weekly's row, lines 499 to 503. Also
  `scheduler/dailyreset.ts` lines 85 to 88 and `scheduler/tree.ts` lines
  868 to 870.
- What: Flexible hands the engine only a yes-or-no. The weekday a
  flexible Weekly really comes on is worked out inside Weekly's row on the
  kinds' table, which names the option by hand. The Monthly pair hand over
  their own weekday.
- The two faults, flexible Weeklies only: (1) a day or time changed while
  the Done tick shows laid the old Done on the new schedule, so the first
  new time counted as done, set no alert and was left off Daily, and the
  row showed a time from before the change; (2) a new one never done
  showed on its row, until its first time, a time from before it was made.
  The tree's two Flexible paths did not apply the schedule rule.
- **Checked and kept:** the last Done in two fields, since the roll clears
  the tick; the translator writes the weekday and Flexible replaces it, the
  one road every option takes to the engine; a weekday read off the Done
  with the language's own one-step read, a read and not a date sum.
- **Left out, each its own item:** the Edit page showing a flexible
  Weekly's first weekday needs Patrick's answer first, since Save writes the
  Edit page's weekday and a new one starts the schedule again; once answered
  it fits after this piece, asking Flexible's file. The Done tick's fields
  named by hand in three files (`scheduler/dailyreset.ts`,
  `modules/reminder-items.ts`, `components/CadenceListPage.tsx`) is left for
  scope, not because it is better left: it covers every kind's Done and
  Undo, and two of the files are not yet read.

**11. Dates and times are worked out or worded by hand in many places.
Fixed.**
- **Fixed, with finding 124:** the One Time turn reads noon and the day it came
  in from `constants/dates.ts`. Whether a reminder has a full saved date is
  `savedDayOf` there, read by the turn, Done, the row's date line, the
  translator, the day check in `scheduler/shown-on-date.ts` and the Edit page,
  where it was written by hand nine times.
- **Fixed:** Scheduled Reminders' "Friday, August 21" is `fullWeekdayDateText`
  in `constants/dates.ts`, and its weekday alone is `fullDayNameOf`. A moment's
  "2:05 PM" is `twelveHourTimeOf`, read by Scheduled Reminders, the "Coming up"
  line and the snooze line, where it was put together by hand three times. The
  tests are in `scheduler/tests/dates.test.ts`.
- **Outside the engine, for their own parts:** the Edit page, the date picker,
  Settings, Save and the log still read a moment's hour and minute by hand.

Each piece below is written once in `constants/dates.ts`, and its
tests are in `scheduler/tests/dates.test.ts`. "So many days later, at the
same time of day" is `daysLater`, read by Delay 1 Day, 1 Week and 1 Month
and by the tree's look-ahead.
- **Fixed:** the 12-hour clock is written once, `twelveHourTime` in
  `constants/dates.ts`, with the hour's face and AM or PM beside it, which
  the picker reads for its padded look; its tests are in
  `scheduler/tests/dates.test.ts`. As it was found, it was written six
  times: `scheduler/queueview.ts` line 203, `scheduler/missed-lines.ts`
  line 61, `modules/reminder-items.ts` line 435, `app/settings.tsx` line
  124, and `components/DateTimeControl.tsx` lines 57 and 390.
- **Fixed:** a log line's time is made one way, `twelveHourTime` in
  `constants/dates.ts`, "9:05 AM", for Done, Skip and Missed alike, by
  Patrick's decision on the 12-hour time; the picker's typed 24-hour box and
  Settings' saved times read `twentyFourHourTime` there. As it was found, a log line's time was made two ways: by hand for a Missed line,
  `scheduler/scheduler.ts` lines 182 to 184, and by the phone's own
  formatter for Done and Skip, `modules/reminder-items.ts` lines 197 and
  253. The two can differ, as 9:05 and 09:05.
- **Fixed:** "yesterday" is read from the fixed day form, `dayKeyOf` in
  `constants/dates.ts`, by the notice's `missedDayWords` in
  `scheduler/health.ts` (finding 3); nothing writes yesterday the phone's
  way. As it was found, "yesterday, as the phone writes it" was
  one function written twice:
  `scheduler/scheduler.ts` line 258 and `scheduler/notice.ts` line 43.
- **Fixed:** the start of a day and of the days after it are written
  once, `startOfDay` and `startOfDayAhead` in `constants/dates.ts`; the
  calendar code reads it from there, and every copy below is gone. As it
  was found, the start of a day had one home, `scheduler/leadmoments.ts` line 727,
  and copies at `scheduler/queueview.ts` line 146 and
  `scheduler/scheduler.ts` line 304. The start of the next day is written
  three ways: `scheduler/tree.ts` lines 545 and 551, and
  `scheduler/miss-candidates.ts` line 100.
- **Fixed:** noon on a given day is written once, `noonOn` and
  `noonOfDay` in `constants/dates.ts`, read by the tree twice,
  `scheduler/remindersfor.ts`, `withMissedDays` in
  `scheduler/shown-on-date.ts`, and `unprocessedDays` in
  `scheduler/miss-candidates.ts`, and by the Holidays date row and page,
  whose own copy is gone. As it was
  found, a saved date was turned into a moment by hand five times:
  `scheduler/tree.ts` lines 603, 634, 691 and 907, and
  `scheduler/remindersfor.ts` line 78. "Is the saved date this day" is
  **fixed**, written once, `isSameDate` in `constants/dates.ts`, which
  both read, as do `sameCalendarDay` and `shadedDaysInMonth` in
  `scheduler/leadmoments.ts`; `snoozeLineOf` in `modules/reminder-items.ts`
  asks `sameCalendarDay` instead of keeping its own copy. As
  it was found, it was written twice: `scheduler/shown-on-date.ts` line 25 and
  `scheduler/tree.ts` line 460.
- **Fixed:** noon for a reminder with no time is written once,
  `NO_TIME_HOUR` and `NO_TIME_MINUTE` in `constants/dates.ts`, and nine
  places read it, Save's fallback time among them. Not part of it: the noon
  the Edit page opens a new reminder's picker at, which is its own fact and is
  in finding 111. As it
  was found, noon for a reminder with no time was the number 12 written by
  hand eight times: `translate.ts` lines 604, 627 and 678; `scheduler/scheduler.ts`
  line 232; `scheduler/banneractions.ts` line 248;
  `modules/assemble-form-item.ts` line 186;
  `modules/advance-dated-item.ts` line 12; `modules/birth-year.ts` line 79.
- Better way: `constants/dates.ts` already holds the day and month words
  once. The clock's words, the default hour, and these small pieces of
  day arithmetic belong beside them, or in the calendar code, once each.

**12. The Quarterly steps are listed four times in one file. Fixed.** The
three steps are one table, `QUARTERLY_STEPS` in `scheduler/inputshape.ts`,
each word with its number of days, in the order the chips show. The
step's words, the chips, a step's days, and the word for a saved day
count are all read from it. The list of all four words, which nothing in
the app used, is gone, and so is the one test that kept it. Two comments
that repeated 30, 60 and 90 now point to the table. Nothing Patrick sees
changes. As it was found:
- Where: `scheduler/inputshape.ts` lines 200 to 233.
- What: the type, a list nothing uses, the chips list, a table of day
  counts, and a hand-written chain that says 30, 60 and 90 again.
- Better way: one table of the three steps, with the rest read from it.

**13. Saved-setting names are written by hand wherever they are used.
Fixed.** Every name the app saves under is one entry of one table, `SAVED`
in `constants/saved-names.ts`, a plain file the Mac tests load. Each entry
says what a backup does with it: carried as a Setting, carried its own way,
cleared by Replace, or not carried. Every reader and writer takes its name
from there. The backup's Settings list, the names Replace clears, and the
names Export writes its own way are read from the table, and TypeScript
refuses an Export that leaves out a thing the backup carries its own way.
Each kind's log is one row of a table keyed by kind, so a kind without a
log is refused, and the checks for a kind with no log are gone. The three
Settings times are saved and read back in `scheduler/clocktimes.ts`, beside
their defaults; the Settings page, the scheduler and the list pages all
read them there, and the Settings page no longer types the defaults or
takes the saved form apart by hand. Two tests are added: no two things are
saved under one name, and which names a backup carries its own way and
which Replace clears. The clean-up of the pages the app no longer has,
in `app/_layout.tsx`, keeps its own list; those are not names the app
saves. Nothing Patrick sees changes. As it was found, read again on
2026-12-12, after the last-rolled day and the saved list's name already
had one home each:
- The three Settings times: their names by hand in `app/settings.tsx`
  (lines 112 to 114 and 148 to 154), `scheduler/scheduler.ts` (312 to 314)
  and `modules/backup-settings.ts`. Their defaults again in
  `app/settings.tsx` (79 to 81, and 8:00 in `saveTime`), where
  `DEFAULT_CLOCK_TIMES` in `scheduler/clocktimes.ts` already says them.
  The saved "08:00" form read by the scheduler's `parseTime` and again by
  hand in the Settings page's `format12Hour` and `openTimeEditor`.
- The person's name: by hand in `app/settings.tsx` (111 and 165),
  `app/home.tsx` (252) and `modules/backup-settings.ts`.
- The theme, popup and Letters and Page names have a home in
  `constants/Themes.ts` (247 to 258), and the typed holiday dates in
  `modules/options/holidays/holiday-dates.ts` (17), but the backup's list
  in `modules/backup-settings.ts` spells them again.
- The backup file's names for the reminder list and the Home order: by
  hand in `modules/backup-export.ts` (96 and 98) and `app/backup.tsx` (73
  and 143), where `HOME_BADGE_ORDER_KEY` already says one.
- The reminder logs' names, one per kind, by hand in
  `modules/history-log.ts` (11 to 18).
- `scheduler/tests/health.test.ts` names the saved list by hand.
- Better way, proposed and not yet given a go: one plain file holding
  every name the app saves, written once; every reader takes its name from
  there, and the backup's list is built from those names instead of
  spelling them again. Plain, because `constants/Themes.ts` loads React
  Native and the Mac tests cannot load it.

**14. Which faults speak is written twice, and a new fault would fit
neither. Fixed.** Every kind of fault is one row of one table, `FAULTS` in
`scheduler/health.ts`, in the order the pop-up says them: its sentence and
whether it turns the title to "Some reminders need attention", or quiet.
The pop-up reads whether a fault speaks, its order, its sentence and the
title from the rows, and TypeScript refuses a kind of fault with no row
(checked by taking a row out of a scratch copy). The two helpers left used
only by the tests came out, and the tests ask the pop-up itself. The quiet
fault's sentence, which was never shown, is gone. Nothing Patrick sees
changes. As it was found:
- Where: `faultSpeaks`, `scheduler/health.ts` lines 137 to 144;
  `SPEAKING_ORDER`, line 255; and the last line of `faultSentence`, line
  193, which gives any fault it does not name the sentence about banners.
- Better way: one table with a row for each fault: whether it speaks, its
  place in the order, and its sentence. TypeScript then refuses a fault
  with no row.

### Leftovers still carried

**15. The phone's own daily and weekly repeats. Fixed.** The repeats are
out of the code, and a trigger is one moment. The reconcile no longer
takes the time. One reader, `readTrigger` in `scheduler/types.ts`, reads
an alert's saved moment for the scheduler and for `app/_layout.tsx`. The
tests of repeats went with it. As it was found: the design says the
engine writes only single moments, and nothing writes the other two
forms. They are still carried in `scheduler/types.ts` lines 9 to 18 and
66 to 78, `scheduler/reconcile.ts` lines 92 to 109,
`scheduler/scheduler.ts` lines 437 to 457, `scheduler/queueview.ts` lines
90 to 109 and 242 to 263, and `app/reminders.tsx` lines 197 and 198.
About 70 lines that can never run.

**16. Machinery for several saved lists. Fixed.** No list name rides on
a fault or a miss: a fault is named by its kind, and a miss is cleared by
its item, in `scheduler/health.ts` and `scheduler/notice.ts` alike. When
the list cannot be read, the scheduler holds back its sources itself.
Misses saved before still read. The tests of several lists went with it.
As it was found: there is one list. A list name still rode on every fault
and every miss, with a list of failed
lists, `unreadSourcesFor` in `scheduler/reconcile.ts` lines 77 to 83, and
`screenName` in `scheduler/health.ts` lines 125 to 129, which still knows
an old Weekly list.

**17. One Time, inside the tree. Fixed.** The tree's Daily road no longer
carries a Daily that does not repeat: a Daily's alert is about today, and
its time today is read straight from the calendar. `momentsOfTheDay` is
gone, and the two imports with it. No test held it up. It leaves
`momentsFor` in `scheduler/leadmoments.ts` with no caller in the app;
only `leadmoments.test.ts` and `translatorcadence.test.ts` use it. As it
was found: `scheduler/tree.ts` lines 689 to 691
and the first line of `momentsOfTheDay`, line 849, serve a reminder that
lives on Daily and does not repeat. There is none since One Time came out
of Daily. Two of the file's imports exist only for them.

**18. Names that nothing uses, or nothing sets. Fixed.** The last four were
names only the tests used. `shownOnDate` and `waitsUntilNearDaysOf` now live in
`scheduler/tests/helpers.ts`. `describeHowFull` is out, with its two tests:
Scheduled Reminders writes its own words, so that part of finding 111 is done too.
`carriedBitsOf` in `modules/options/holidays/holiday-move.ts` stays, marked for
the tests only, since the facts it hands back are gathered privately in that
file. The names this finding first listed are each out of the
app, with the tests that held only it: the every-other-week test and the
last-date test. `weeklyDoneHoldsUntil`'s test now checks the step the app
takes, `weeklyHoldsUntilAfter`. `scheduler/readers/` is gone: `dayStamp`
lives in `scheduler/remindersfor.ts`, its one user, and `sameDay` is out.
`momentsFor`, left with no caller by finding 17, is now a test helper in
`scheduler/tests/helpers.ts`, built from `baseMoment` and `leadMomentsOf`.
The unused `doneAction` in `scheduler/tree.ts` went with the Done words.
`docs/rfc-eval.md` and `docs/reminder-shape.md` no longer describe them.
As it was found:
- `repeatUntilMoment`: read at `scheduler/leadmoments.ts` line 107, and
  set only by a test.
- `standsForGroupBit`: set in every row, read nowhere.
- `weeklyDoneHoldsUntil`, `scheduler/leadmoments.ts` line 236, and
  `quietedByWait`, `scheduler/shown-on-date.ts` line 80: used nowhere.
- `scheduler/readers/occurrences.ts`: its opening words describe work it
  no longer holds. One of its two functions is used once and the other
  not at all.
- A second set of words for what Done does, `scheduler/tree.ts` lines 52
  and 451 to 455, which its own comment says no branch reads.
- An every-few-weeks branch in `nextWeekly`, `scheduler/leadmoments.ts`
  lines 367 to 370, for a repeat no kind has.

**19. A time handed to the translator and ignored. Fixed.** The list
translator is gone; every caller translates its one reminder with
`translateReminderItem`, and no time is handed over. The translator's
opening words say it is handed one reminder at a time. The test that
proved only the list's order went with it. As it was found:
`translateReminderItems`, `scheduler/translators/translate.ts` lines 772
to 780, keeps a time it does not read "so the callers need not change".
Five callers still wrap one reminder in a list, hand over a time, and
take the first answer: `scheduler/scheduler.ts` line 227 and
`modules/reminder-items.ts` lines 75, 90, 366 and 450.

**20. The tests for applying a plan prove a walk the app does not run.
Fixed.** There is one walk, `runApplyOps` in `scheduler/apply.ts`, the
app's own: asynchronous, each cancel judged by reading the queue back and
asked once more if still held. `applyPlan` in `scheduler/scheduler.ts`
hands it the phone's three calls and nothing else. The tests run it on a
stand-in phone, and three new ones try the read-back: a cancel that throws
for a request already gone, a request gone by the second ask, and a queue
that cannot be read. As it was found:
`runApplyOps`, `scheduler/apply.ts` lines 38 to 80, is used only by its
tests. The real walk is written again inside `applyPlan`,
`scheduler/scheduler.ts` lines 491 to 529. The better way is one walk,
tested and used.

**21. The translator reads the clock. Fixed.** The read for the reminder
line went with the age. The row name reads only the saved year of birth.
An older save with its year of birth still in its saved year is split
once at opening, after the One Time turn, by `splitOldBirthYears` in
`scheduler/scheduler.ts`, with Restore's own `withDerivedBirthdaySetting`;
only those reminders are touched, so a missed birthday keeps its saved
year. Three tests of the split were added. The Edit page still recovers a
year of birth with the clock (`app/item-edit.tsx` lines 271 and 288), for
part three. As it was found: the
Birthdays row asks the real
year at `scheduler/translators/translate.ts` lines 666 and 684, where the
file's opening says what it hands over does not depend on the time. It is
used only to recover a year of birth from an older save.

**22. The same reminder is translated twice in one answer. Fixed.** Every tap in
`modules/taps.ts` translates its reminder once and hands it to `tapTakenOn`,
`fireIsLive`, `withWait`, `advanceDatedItem` and `shapedOnDailyToday`, which take
it translated and no other way. That part is built on the Mac. Before it,
`withWait` and `liveMissedDay` translate once and hand the shaped
reminder to `shapedAlertInFront` and `shapedMissedDaysShowing`, the shaped
halves of `alertInFront` and `missedDaysShowing`. The calendar code keeps
one formatter per zone, `zoneFormatter` in `scheduler/leadmoments.ts`, and
its check of a zone asks the same one. Checked by running: a zone held to
New York gives the same moment twice, and a made-up zone still gives none,
which is finding 2. The zone formatter has since gone with the Time zone
option. As it was found: `withWait`,
`scheduler/shown-on-date.ts` lines 148 to 155, and `liveMissedDay`, lines
343 to 345. The design says each way in translates once. The calendar
code also builds a new zone formatter on every call,
`scheduler/leadmoments.ts` lines 578 and 614.

**124. Code still reads saves made by older builds, against Patrick's ruling.
Fixed. The One Time turn and the reading of a reminder with no "time set"
mark stay, by Patrick's decisions.**
- **Fixed:** which time a Done was for is read from the time it marked alone,
  in `scheduler/tree.ts` and `modules/taps.ts`; a tick with none covers no day.
  `dropRetiredFields` is gone from Save and Restore, and its passage from
  `docs/designed-implementation.md`. A dated reminder with no saved date has a
  tick that covers no day. `nextBirthdayYear` already gives the plain answer,
  now, when there is no marked time, and is unchanged.
- **Kept, by Patrick's decision, with only its comments changed:**
  `belongsToThisSchedule` reads no saved `timeSetAt` as one schedule, the rule
  early reminders share, so a reminder restored from an older backup goes on
  as saved. The ruling is in `docs/rulings.md`, under "The reminders and the
  engine".
- **Kept, by Patrick's decision:** the One Time turn, on opening and on
  Restore, with its warning lines and marks and the Appointments row's noon.
  Restore leaves out a reminder it does not know and keeps the rest
  (Claude's recommendation, Patrick agreed), built on the Mac.
- **The saved shape chosen:** `doneFor` stays the time Done marked, and
  nothing is saved there where there is no time, so one name keeps one fact.
  The recommendation below, the tap time saved there, was not followed for
  that reason.
- The ruling: no code reads data saved by an earlier build in its old form.
- Where, first: what is done when a Done has no saved time that it marked.
  `weeklyDoneFire`, `tickCoversDay` and `doneDayOf` in `scheduler/tree.ts` (lines
  942, 606 and 651) and `doneTakesThisTime` in `modules/taps.ts` (line 83) then go
  by when it was tapped. The comments in `scheduler/inputshape.ts` (lines 489 to
  492) and `modules/reminder-types.ts` (lines 63 to 68) describe it. The same goes
  for `nextBirthdayYear` in `modules/birth-year.ts` (line 62), which goes by now when
  a ticked Birthday has no marked time; found in the check of the Mac fixes. A
  Done on a Birthday saves the time it marked with or without a time of day,
  checked by running.
- Where, second: `dropRetiredFields` in `scheduler/translators/translate.ts`, and
  the One Time to Appointment turn, `modules/one-time-to-appointment.ts`.
- Found by reading, not run. Every Done saves the time it marked, on every kind,
  unless the reminder has no time.
- Where, third, found in the reading for the fix: `belongsToThisSchedule` in
  `scheduler/inputshape.ts` counts a reminder with no saved `timeSetAt` as set
  before every moment. Save writes `timeSetAt` on every new reminder, so only an
  older save has none. The comments at `timeSetAt` in `modules/reminder-types.ts`
  and at `doneFor` say "Absent on an older save".
- `weeklyDoneCovers` is not itself an old-save reader: a flexible Weekly counts
  from the Done through it.
- What goes with the One Time turn, found in the reading for the fix: its noon,
  the rest of finding 11; the two warning lines it can put on an Appointment's row
  (`appointmentWarningLines`, read by `components/CadenceListPage.tsx`), with the
  saved marks `timeSetToNoon` and `dateSetToToday` and Save's clearing of them in
  `modules/assemble-form-item.ts`; Restore's turn of a backup's list in
  `modules/backup-restore.ts`; the test file `scheduler/tests/onetimeturn.test.ts`;
  and the passage **One Time came out of Daily** in
  `docs/designed-implementation.md`. The Appointments row's fallback to noon for a
  missing time is then for old saves only, since an Appointment must have a time.
- Better way: they come out, with their comments, and a Done on a reminder with no
  time keeps the one plain answer it needs. Birthdays from older builds are
  finding 43. The saved shape, Claude's to choose and
  recommended: Done saves `doneFor` every time, the moment it was tapped where
  there is no time to mark, so every reader reads `doneFor` alone and none falls
  back to `doneAt`.

### Comments and documents that say the wrong thing

**23. Comments that say the wrong thing. Fixed.** Each now says what the code
beside it does, and the app was searched for the same stale words. As it was
found, each read against the code beside it:
- `scheduler/scheduler.ts` lines 3 to 5: the one file that touches storage and
  the phone, and "the blocks". `notice.ts` and `warn.ts` touch them too, and the
  blocks are gone. `scheduler/presented.ts` line 7 says the same of the scheduler.
- `scheduler/scheduler.ts` lines 128 to 131 and `scheduler/miss-candidates.ts`
  lines 6 and 7: the kinds that can be missed, without Birthdays.
- `scheduler/inputshape.ts` line 314: "the wanted-block", which is gone.
- `scheduler/inputshape.ts` lines 420 to 424 and `scheduler/dailyreset.ts` lines
  70 to 76: "If it is missed" as it was before nothing chosen read as Drop it.
- `scheduler/inputshape.ts` lines 526 to 528: an empty list of early reminders
  makes a repeating reminder speak at its own time. It says nothing.
- `scheduler/shown-on-date.ts` lines 258 to 261: the tick lasts as long as the
  warning. It follows a length of its own.
- `scheduler/health.ts` line 10, "the six readers", and `scheduler/warn.ts` line
  12, "the six screens". There are no such six.

**24. The engine's own document. Fixed, with the one home for what the
two design documents share.** The last of it was one line of
`docs/designed-implementation.md` that gave a delay of "1 calendar month"; it says
30 days, as the ruling and the code do. The tree is written as built and the
retired still-wanted block is gone from both documents; every "not
built" in the passages the merge wrote was checked against the code; the
list of snooze kinds names Birthdays, and no longer Appointments. As it
was found: `docs/reminder-shape.md` wins where documents disagree, and it
still said the decision tree is "Decided, not built", at line 267, and
that the "Is this still wanted" block stands until then. The words "not
built" at lines 349, 545 and 579 were not each checked.
`docs/designed-implementation.md` line 153 said the old block still
answers, and its list of snooze sources, lines 188 to 193, had no
Birthdays snooze.

## Part one — the engine's tests

All 44 test files were read whole and the set was run: 745 pass. First
is what the tests showed about the engine, then where the tests
themselves take the easier way. Each was checked against the code, and
where it was checked by running, it says so.

### What the tests showed about the engine

**25. A month after January 31 is February 28 in two places and March 3
in a third. Fixed, by question D's answer.** Delay 1 Month is 30 days,
`MONTH_DELAY_DAYS`, and the free month 31, `FREE_MONTH_DAYS`, both in
`constants/dates.ts` and counted by `daysLater`. The delay's code name is
now `after30CalendarDays`. A Monthly on the 31st was already right. Tapped
on January 30 or 31, Delay 1 Month now comes up on March 1 or 2: 30 days
on, as decided. As it was found:
- Where: Delay 1 Month, `pushBackStampOf` in `scheduler/banneractions.ts`,
  lines 243 and 244.
- What: the delay adds a month the way the phone's own date arithmetic
  does: when the next month has no such day, it runs on into the month
  after. The free month (`trialEndsAt` in `modules/purchase-standing.ts`)
  and a Monthly on the 31st both take the last day that exists, and their
  tests check it (`purchasestanding.test.ts` lines 18 to 24,
  `leadmoments.test.ts` lines 381 to 396).
- Checked by running the engine: Delay 1 Month tapped on January 29, 30
  and 31 comes up on March 1, 2 and 3. Tapped on March 31, May 31, August
  31 or October 31, it comes up on the 1st of the month after next. A
  Yearly due January 31, delayed a month that morning, is snoozed to
  March 3.
- The delay's own test tries January 15 only (`banneractions.test.ts`
  lines 101 to 121).
- Better way: question D is answered. Delay 1 Month adds 30 days, and
  the free month 31; each is written once beside the other day arithmetic
  in finding 11. A Monthly keeps the last day that exists.

**26. The tree's check of every possible word leaves out one answer and
walks a word that cannot happen. Wholly in the tests, and left out with
them.** Everything it names is in `scheduler/tests/tree.test.ts`, where the
checks of words that cannot happen are kept (finding 132). The app never
makes the word: run with nothing chosen, the translator and the tree hand
"no answer" to no reminder that repeats and has a time. The tree reads "no
answer" and the short while the same way, in `warningLasts`, so the road the
walk leaves out is the one it walks under the other name. As it was found:
- Where: `scheduler/tests/tree.test.ts` line 88, and `reminderImpossible`
  in `scheduler/tree.ts`, lines 403 to 408.
- What, first: the walk tries four words for "If it is missed": no
  answer, and three of the four answers. The short while is never
  walked, in the check the design says runs every possible word.
- What, second: since nothing chosen reads as Drop it, a reminder that
  is asked always has an answer. `reminderImpossible` still lets "no
  answer" through on every kind, so the walk counts it as possible where
  it never happens. Checked by running the translator with nothing
  chosen: a Daily with a time, a Weekly, a Monthly, a Quarterly, a Yearly
  and a Birthday are each handed Drop it. Only Appointments, Bucket List
  and a Daily with no time are handed no answer.
- Four of the file's own checks rest on that word, and would fail on the
  word a real reminder of the kind carries: the warnings "with no answer"
  at lines 402, 407 and 497, and the Weekly that "keeps its button while
  it hangs" at line 594. With Drop it, the tree gives none of them a
  warning or a button.
- The walk also stands on three hand copies: the kinds' facts (lines 52
  to 85), the day facts (lines 91 to 105) and the answers (lines 117 to
  128). Checked by running, the kinds' facts agree with the translator's
  table today, row by row; read against the tree, so do the other two.
  Nothing compares them, and the day facts are built on a line TypeScript
  is told not to check (line 225), so a new day fact left off the list
  would go unset with TypeScript silent.
- Better way: `reminderImpossible` says that a reminder that repeats and
  has a time always has an answer. The walk takes its answers from If it
  is missed's own list, its kinds' facts from the translator's table, and
  its fields from lists the tree keeps beside its types. The four checks
  go, or are written for a word that happens.

**27. The holiday move's second way in can never move anything, and the
case its tests are about is tried only on kinds without Holidays. The code
half is fixed:** the Weekly Done road takes the set weekday and no longer
asks the move, which has one way in, `baseMoment`. The test that held up
that road went with it. The tests half waits.
- Where: `realFireAtOrBefore` in `scheduler/leadmoments.ts`, lines 250 to
  272, which `weeklyDoneCovers` calls; and `movedOccurrence` in
  `modules/options/holidays/holiday-move.ts`, line 80.
- What: the move has two ways in. The engine takes the second, the
  Weekly Done road, only for a reminder that repeats by the week
  (`scheduler/tree.ts` lines 523, 640, 696 and 784), which is a Weekly. A
  Weekly has no Holidays, and the translator hands it no move, as two
  tests check (`holidaysoption.test.ts` line 174,
  `translatorcadence.test.ts` lines 275 to 284). On that road the move
  always finds Holidays off.
- The tests put Holidays where the translator never would, on shapes
  built by hand: seven tests in `leadmoments.test.ts` on a Weekly (lines
  595, 613, 659, 904, 920, 936 and 952), and five in `holidaymove.test.ts`
  on a Weekly or a Daily (lines 160, 174, 187, 208 and 255). The carried
  Day after alert, which matters only on a reminder that repeats, is
  tried only there. No test runs it on a Monthly, Quarterly or Yearly,
  the kinds that can carry it.
- Once the alert before has moved, the carried alert's last fact,
  "earlier than the next one", can be no only on a reminder that comes
  every day, and Daily has no Holidays. Its one "no" test is a Daily
  (`holidaymove.test.ts` line 187).
- Not searched: whether anything outside the engine calls
  `weeklyDoneCovers`.
- Better way: the Weekly Done road stops calling the move, and the move
  keeps one way in. The holiday tests run on Monthly, Quarterly, Yearly
  and Appointments, built through the translator, with the carried Day
  after alert tried on a Monthly.

**28. "Can be marked done" is yes on every kind. Fixed on the Mac.**
- The bit is gone from the table, the common shape and the tree, with every place
  that tested it. Every kind has a Done, Bucket List included, and the three-word
  code says what it does. As found:
- Where: `canBeDoneBit` on the kinds' table in
  `scheduler/translators/translate.ts`, and the seven places
  `scheduler/tree.ts` tests its no: lines 210, 223, 322, 342, 368, 417 and
  426.
- What: every kind can be marked done; what Done does differs, and that
  is the three-word code. Checked by running the translator on one
  reminder of each kind: all eight say yes. No reminder reaches the seven
  "no" branches, and the walk holds the bit at yes (`tree.test.ts` lines
  189 and 319), so it never runs them either. Only the two hand-built
  shapes in the calendar tests set it to no (`leadmoments.test.ts` and
  `holidaymove.test.ts`, line 55 of each).
- The design names it as one of the two bits that remain, so whether it
  goes is a design question.
- Better way: the bit comes out, with its seven branches.

**29. A length no kind and no answer gives. Fixed.** It is off the list of
lengths, with its two readers. As it was found:
- Where: `untilNextComesDue`, named in `scheduler/inputshape.ts` lines 147
  and 158, read in `lastsTill` in `scheduler/tree.ts` line 389, and given
  words in `modules/options/when-missed/meaning.ts` line 53.
- What: no row of the kinds' table gives it, checked by running the
  translator on one reminder of each kind, and no answer to "If it is
  missed" turns into it (`warningLasts`, `scheduler/tree.ts` lines 341 to
  363). Nothing else in the app names it.
- Better way: it comes off the list of lengths, with its two readers.

**121. Bucket List has a Done. Withdrawn: it was never a fault.**
- Patrick said Bucket List is not a reminder. He never said it has no Done; the
  notes added that, and he likes the Done there. It stays. The ruling is in
  `docs/handoff.md`. As wrongly written up:
- The ruling as it was noted: Bucket List is a list, not a reminder, and there is no Done.
- Where: its row of the kinds' table in `scheduler/translators/translate.ts`
  gives it `canBeDoneBit`, a tick that lasts until it is deleted, and the Done
  word `endItem`. Its page shows the "Done?" button, since
  `components/CadenceListPage.tsx` gives buttons to every row but a visitor's on
  Daily. `docs/reminder-shape.md` says "Done finishes the item", and
  `docs/designed-implementation.md` speaks of its Done tick.
- Noted in the history under finding 9 as "turned up, not touched". Found again
  by reading, not run.
- Better way: the table says Bucket List has no Done, the page and the tree
  follow it, and both design documents say so.

### Where the tests take the easier way

**30. Tests that call a finding right.** When a finding is fixed or a
question answered, these change with it, on purpose.
- Finding 1, dropped and built: the tests that expected an age now
  expect Birthday and the first name. As found:
  (`translatorcadence.test.ts` lines 1015 to 1030, `birthyear.test.ts`
  lines 25 to 36 and 60 to 74).
- Finding 5: the early OK decided by the alert's set of buttons is
  checked as right (`comingup.test.ts` lines 181 to 187), and
  `remindersfor.test.ts` writes the word `base` into seven of the alert
  names it expects.
- Finding 19, fixed: these now translate one reminder directly. As found,
  the translator tests wrap one reminder in a list and hand over a time (`translatorcadence.test.ts` lines 50 to 52, 1015 and 1054).
- Question A: "dated yesterday" after a stretch away
  (`miss-candidates.test.ts` lines 391 to 403, `health.test.ts` lines 287
  to 295).
- Question C: the 24-hour "Due: 06/10/26 at 14:00" (`remindersfor.test.ts`
  lines 643 to 650).

**31. Tests that hold up leftovers.** Each tests something a finding
above says can come out, and comes out with it.
- Finding 15, fixed: the tests of repeats went with it, and the tests
  that used a repeat as their example now use a single moment.
- Finding 16, fixed: the tests of several lists went with it.
- Finding 18, fixed: these went with it, as its heading says. As found:
  every other week (`leadmoments.test.ts` lines 302 to 317);
  `repeatUntilMoment`, set only here (lines 507 to 523); and
  `weeklyDoneHoldsUntil`, used only here (lines 952 to 977), both
  checked by searching the app. The tree's check carries the second set
  of words for Done in its table (`tree.test.ts` line 44 and its rows).
- Finding 4, fixed: all 14 tests in `weeklyreset.test.ts` and the four
  new-day tests in `dailyreset.test.ts` went with it, and so did the one
  test of `usesWeeklyCycleStampOf`.
- Finding 12, fixed: the Quarterly steps' list, `QUARTERLY_STEP_CODES`,
  which nothing in the app used, went with it, and so did the one test
  that kept it.
- `leadmoments.test.ts` lines 643 to 657 try a Thursday "in Labor Day
  week" with no holiday chosen at all. It is left from the same-week move
  that was dropped, and tests nothing.

**32. Tests of shapes that cannot be saved.**
- `advancedated.test.ts` lines 92 to 136 check that Done keeps a weekday
  pattern on a Quarterly and a Yearly. Save and Restore take the pattern
  off both (`assembleform.test.ts` lines 104 to 150,
  `monthlypairoption.test.ts` lines 107 to 120).
- `miss-candidates.test.ts` lines 180 to 190 and 378 to 389, and several
  translator tests (`translatorcadence.test.ts` lines 338 to 421), use a
  Monthly weekday pattern with no date. Save always writes the date, as
  the anchor.
- `leadmoments.test.ts` and `holidaymove.test.ts` build the engine's
  shape by hand, the same sixteen fields in both (lines 47 to 67 of
  each), with facts no row gives: a kind that cannot be marked done; in
  `holidaymove.test.ts` an Appointment whose Done moves its date, where
  the table says Done ends it; in `leadmoments.test.ts` a "Monthly" that
  does not repeat. Finding 27 shows what that let through.
- Better way: tests start from a saved reminder, as Save writes it, and
  go through the translator, as `remindersfor.test.ts` does.

**33. Checks that cannot fail, or do not check what they say.**
- `banneractions.test.ts`: the list of button sets is the catalog's own
  keys (`scheduler/banneractions.ts` lines 164 to 166), so lines 34 to 39
  compare the catalog with itself. Lines 131 to 149 rebuild the page's
  Snooze choices the way the code builds them (lines 258 to 267) and
  compare the two.
- `resetgate.test.ts` lines 20 to 31 open the day-roll gate with the
  test's own reset, not by a roll ending, and say "after the first
  finished".
- `armdepth.test.ts` makes the same check twice, as two tests.
- `remindersfor.test.ts` lines 808 to 822, "Changing Skip's explanation
  cannot change what Skip does", change nothing; they repeat the check at
  line 715 with one more fact.
- `wait.test.ts` lines 54 to 68, "One of everything that can be
  snoozed", leave out Birthdays. Checked by running the translator: a
  Birthday can be snoozed.
- Better way: each checks what its name says, or goes.

**34. Lists the tests write by hand that the app already keeps.**
- The kinds: all eight by hand in `holidaysoption.test.ts` line 259,
  `questions.test.ts` line 71 and `translatorcadence.test.ts` line 1034,
  and kind by kind in five more checks there (lines 111 to 134, 696 to
  719, 722 to 736, 752 to 775 and 923 to 959). The app's own list is
  used once, in `optionsheet.test.ts` line 43.
- The answers to "If it is missed": by hand in `optionsheet.test.ts`
  line 30, `questions.test.ts` line 72 and `tree.test.ts` lines 88 and
  437; with the short while missing in `questions.test.ts` line 121, so an
  Appointment carrying a saved short while is never tried.
- The options: `optionproof.test.ts` line 345 counts them, five since Time
  zone was dropped;
  `optionsheet.test.ts` lines 250 to 264 hold the Guide's whole text and
  lines 146 to 151 some kinds' lists; `translatorcadence.test.ts` lines 591
  to 653 hold every kind's list again. A new option would fail at
  least two of these, whichever kinds offer it, and the design's
  "Adding an option" does not name them.
- The test files: `run-all.ts` names each by hand. All 44 are on it
  today, checked by searching; one left off would never run, and nothing
  would say so.
- Better way: the tests read the kinds, the answers and the options from
  the app's own lists, and a guard checks the test folder against
  `run-all.ts`, as one already does for the option folders.

**35. The same facts checked in several files.**
- "A Daily with no time is not asked if it is missed" is checked nine
  times in three files: `questions.test.ts` lines 115, 190 and 207,
  `whenmissedoption.test.ts` lines 92, 94, 108 and 116, and
  `optionsheet.test.ts` lines 150 and 242.
- Flexible reaching the engine, and its change starting the schedule
  again, are in `questions.test.ts` (lines 128 to 132 and 216 to 221) and
  again in `flexibleoption.test.ts` (lines 120 to 127 and 109 to 118).
- The Monthly pair is checked in `translatorcadence.test.ts` (lines 338
  to 455 and 778 to 860) and again in `monthlypairoption.test.ts`;
  Holidays in `translatorcadence.test.ts` (lines 1061 to 1147) and again
  in `holidaysoption.test.ts`.
- `questions.test.ts` was written for the two questions before they were
  options; `run-all.ts` still heads it "The two new questions".
- Better way: each fact is checked once, in the file of the option or
  part it belongs to.

**36. Helpers copied from file to file.**
- `at()` is written in eight files with three meanings: a day in December
  at noon (`comingup.test.ts`); a day in September at eight
  (`dailyreset`, `newonewins`, `questions` and `wait`); and a whole date
  and time (`holidaymove`, `leadmoments` and `weeklyreset`). `dec()`,
  `noon()`, `moment()` and `T()` do the same job in four more files.
- A Daily, a Weekly and a Monthly are each built by hand in four or five
  files, and `item()` in five, each a little different.
- `deferred()`, which holds a step open until the test lets it go, is
  written three times; a stand-in for the phone's storage five times in
  three files; and the test morning, midday and evening three times
  (`leadmoments.test.ts` lines 31 to 35, `remindersfor.test.ts` lines 23
  to 27, `translatorcadence.test.ts` lines 413 to 417).
- `holidaysoption.test.ts` sets the app-wide typed dates and clears them
  afterwards (lines 156 to 166 and 219 to 222), but not in a way that
  still runs when a check fails, as `backupsettings.test.ts` and
  `translatorcadence.test.ts` do. One failing check there would leave
  them set for every test after it.
- Better way: one helpers file for the tests, holding the moments, one
  builder per kind going through Save or the translator, the storage
  stand-in, and the clock times.

**37. What no test tries.**
- Gone with the Time zone option and its tests: a reminder held to a zone
  the phone cannot read (finding 2), and a held zone at a time the clock
  change skips or repeats.
- A February 29 birthday in a year without one. **Written:** three tests
  in `birthyear.test.ts`. As found, the one check was in a leap year
  (`miss-candidates.test.ts` lines 176 and 177).
- Delay 1 Month at the end of a month (finding 25). **Written:** two tests
  in `banneractions.test.ts`.
- The danger in finding 7. The Scheduled Reminders tests name each
  source's page one test at a time (`queueview.test.ts` lines 114 to
  234); nothing checks that every source has a page name, or that every
  kind's sources are owned. Checked by running: today both hold.
- Better way: each is a test, written when its finding is fixed or its
  question answered.

**38. Words that say the wrong thing.**
- `donemarks.test.ts` lines 159 and 160 call December 7 a Sunday and
  December 5 a Friday; the file's own opening says December 7, 2026 is a
  Monday, which makes the 5th a Saturday. Line 99 says "two weeks back"
  for a time about eight days back.
- `reconcile.test.ts` line 233 says the phone's day three is Wednesday,
  over a check that rightly uses 4.
- `health.test.ts` line 134 says "a quiet fault and a loud one"; both
  faults it names speak (lines 49 to 59).
- `translatorcadence.test.ts` line 243 says an older save "is
  rejected"; it follows the phone, as its own message says. That test went
  with the Time zone option. Line 611 says Appointments keep "Weekly's
  holidays"; those words were put right when Time zone came off the line.
  Lines 3 and 4, 203 and 692 name
  the per-screen rules and the still-wanted block, both retired.
- `remindersfor.test.ts` lines 682 and 683 say the tree reads the saved
  item; the tree's own opening says it never does (`scheduler/tree.ts`
  lines 21 to 23).
- `leadmoments.test.ts` line 185 names `readToDo`, which nothing in the
  app has; line 123 says "chore", line 527 "step 1", in a test that went
  with the Time zone option, lines 435 and 454
  "a yearly item" for a Birthday, and line 251 "the appointment" for a
  Monthly.
- `wait.test.ts` lines 110 and 111 explain a Weekly "with no answer"
  keeping three days; the Weekly there carries the short while (line
  44), and one with no answer now reads as Drop it.
- `run-all.ts` line 1 says it runs every test in the scheduler; it also
  runs tests of the Home badges, the list place, the free month and
  backup Settings. The `wait.test.ts` checks print under "Miss
  candidates" (line 82), the Options sheet's under "Holidays as a list"
  (line 107), and line 96 still says "The two new questions (piece 4)".

## Part one — the engine, read again for the calendar hand-off

Read again whole: `scheduler/leadmoments.ts`,
`modules/options/holidays/holiday-move.ts` and `constants/dates.ts`; with
them `modules/birth-year.ts` and `modules/advance-dated-item.ts`, and in
part `modules/options/holidays/holiday-lists.ts`,
`scheduler/tests/holidaymove.test.ts` and the Yearly and Birthdays rows
of `scheduler/translators/translate.ts`. Each finding was checked by
reading and by searching the whole app; none was run.

### Faults: the app does the wrong thing

**39. A reminder between 2 and 3 in the morning can be set an hour late
around the spring clock change. Fixed.** Every step of the engine's walks
is the date moved on, then the reminder's own time on it, with tests of a
Weekly and a Daily at 2:30 across the change, made through the translator.
The holiday move keeps the time of day the occurrence already had; it
differs from the reminder's own time only for a chosen day on the spring
change Sunday at a time it skips, and is left as it is.
- Where: `addCalendarDays` in `scheduler/leadmoments.ts`, as `nextDaily`,
  `nextWeekly`, `setMomentAtOrBefore`, `previousSet` and
  `realFireAtOrBefore` step with it.
- What: each step takes its clock time from the moment before it. A time
  the spring change skips, such as 2:30, becomes 3:30 on that day, and
  every later step of the same walk keeps 3:30. Traced: a Weekly on
  Monday at 2:30, worked out on the Saturday or the Sunday of the change,
  is set for Monday at 3:30. A walk that starts after the change is
  right. Done's own day step, `advanceDatedItem` in
  `modules/advance-dated-item.ts`, builds each step at the reminder's own
  time and does not do this.
- Better way: each step is the date moved on, at the reminder's own time,
  with a test of a walk across the change.

**122. A new reminder is called missed for a time before it was made. Fixed, on the
Mac.** The tree has one more fact of a past day, `goneByWhenSaved`, read from the one
rule, `belongsToThisSchedule`, and the missed answer asks it. Tested on every kind with
a time: saved at 5 PM for 8 that morning, not missed; saved an hour before, missed; and
its next one left undone, missed. It also means that a reminder whose alert came and was
not answered, and whose time was then changed to one already gone by that day, is not
called missed that day. One older test, in `scheduler/tests/wait.test.ts`, had called
such a time missed; its changed time is now one still ahead. Not checked: the phone. As
it was found:
- Where: `calledMissed` in `scheduler/tree.ts` (line 233), asked at the day-roll
  by `scheduler/miss-candidates.ts`.
- What: it never asks whether the reminder was set by then. Snooze and the "Coming
  up" line do, through `belongsToThisSchedule` and the saved `timeSetAt`.
- The design: `docs/designed-implementation.md` says of `timeSetAt` that a moment
  before it never spoke.
- Checked by running: a Daily, a Weekly and a Monthly, each made at 5 PM for 8 AM
  the same day, were each called missed the next morning.
- Better way: the missed answer asks the same one rule.

**123. A Monthly never marked Done stops going off after four years, and nothing
says so. Fixed, on the Mac, with finding 41.** The one walk goes on for as many
steps as it takes. Tested from twenty years back on a plain Monthly, a Monthly by
weekday and one every 30 days. As it was found:
- Where: `nextByMonthDay` and `nextMonthlyByWeekday` in `scheduler/leadmoments.ts`
  (lines 335 and 363).
- What: each takes at most 48 steps from the saved date and then gives nothing.
  Only Done moves the saved date.
- Checked by running: a Monthly saved for January 15, 2022 was set for December 15,
  2025, and from January 1, 2026 on it was given no alert. A Quarterly steps three
  months at a time, so its 48 steps are twelve years. The weekday walk was
  read, not run.
- Better way: the walk starts near now, as the yearly one above it already does.
  It belongs with finding 41, whose one place would hold it.

**125. Un-check does not bring back a snooze that was waiting. Fixed, on the Mac.**
Done sets the snooze aside as one field, `priorSnooze`, on the one list of what a Done
leaves, and Un-check puts it back with its own tap time. A new day or time saved before
the Un-check ends it, as it ends any snooze. Tested on every kind that can be snoozed or
delayed: the reminder is as it was and its alert is set again. All of those tests failed
on the code as it was. Not checked: the phone. As it was found:
- Where: `markedDone` and `unchecked` in `modules/taps.ts`, and the fields a Done
  leaves, listed in `modules/done-tick.ts`.
- What: Done takes a waiting snooze off and keeps nothing of it, so Un-check has
  nothing to put back. The snoozed line does not return and the snoozed alert never
  comes. The design's un-check is "this cycle was not done", and Done already keeps
  the old date of a dated kind for it.
- Checked by running, on a Daily, a Weekly, a Monthly and a Birthday, each due at 8:00
  on December 14, pushed back at 8:05, marked done at 8:10 and un-checked at 8:11. The
  Daily, Weekly and Birthday had been snoozed to 9:05, the Monthly delayed to the next
  day. On all four the alert was gone afterward. The next one on the Daily and the
  Weekly was the next regular one; the Monthly and the Birthday had none set.
- The test of Un-check in `scheduler/tests/taps.test.ts` had no snooze waiting.
- Better way: Done keeps the snooze it takes off among the fields listed in
  `modules/done-tick.ts`, and Un-check puts it back. The snooze's own tap time goes with
  it, since `savedSnoozeOf` in `scheduler/tree.ts` reads the last tap as the snooze's
  own and the Done has written over it.

**126. An OK on an older early alert undoes the OK on a newer one. Fixed, on the Mac.**
The later of the two is kept. Skip had the same shape and more: a Skip on an old alert,
once the newer one's due date had come, replaced the newer one's Skip and took off its
snooze. It now does what a Done there does: it takes back the old one's miss and leaves
the newer one alone. Two more of the kind were fixed with it. A Snooze or Delay on an old alert, once the
newer one's due date had come, pushed back the newer one, on every kind; it now changes
nothing. An OK on an early alert from before the time was changed counted for the new
time; it no longer does. Each is a test that failed on the code as it was. Not checked:
the phone.
- **The rest, fixed on the Mac.** An OK on an early reminder taken off no longer counts
  for one put on in its place. Found with it, by running: an OK on this year's Birthday
  early reminder counted for next year's, so "Coming up" did not show; and an early
  reminder put on after its moment showed "Coming up" though it never spoke. The OK now
  saves the time it was about, and each early reminder carries when it was put on. The
  better way first written here, the alert saying which early reminder it is, was not
  used: it does not cover the second and third. Each is a test that failed on the code
  as it was. At Patrick's decision, the third one shows "Coming up" all the same, since
  the line is its only warning; an OK on another early reminder does not answer it.
  Checked by tests that failed on the code before that decision was built. Not checked:
  the phone.

As it was found:
- Where: `withEarlyOk` in `scheduler/shown-on-date.ts`, read by `comingUpWordOf` in
  `scheduler/tree.ts`.
- What: the reminder keeps one OK, the last one tapped, as the time its alert went off.
  With two early alerts waiting, OK on the newer and then on the older leaves the older
  one's time saved, and the red "Coming up" line comes back.
- It can be met: the Edit page offers 30 minutes, 1 hour and 2 hours before, and an
  alert from the same day stays on the phone until it is answered.
- Checked by running: an Appointment at 5:00 PM with alerts 2 hours and 1 hour before.
  After OK on the 4:00 alert the line was gone; after OK on the 3:00 alert it was back.
- Better way: the later of the two is kept.
- Beside it, the same shape on Skip: a reminder keeps one Skip, the last. Run: Skip on
  today's Daily and then on yesterday's alert leaves today called missed. Every run of
  the scheduler takes yesterday's alerts off the phone, so whether a person can meet it
  was not found.

**127. "Coming up" showed for an early reminder a Settings change had silenced. Fixed, on the Mac.**
- Where: `comingUpWordOf` in `scheduler/tree.ts` and `scheduler/clocktimes.ts`.
- What: an early reminder at the morning, midday or evening was judged by the time
  Settings has now. With the evening at 8:00 PM, changed at 7:00 PM to 6:00 PM, nothing
  sounded, and the line showed.
- As it is now: each Settings time is saved with when it was changed and what it was until
  then, so the line goes by the time that was in force when each moment came. One that
  sounded before the change still shows until its OK. The alerts to come go by the new
  time, as before. Keeping only the time of the last change was not used: it took the
  line away from one that had sounded.
- Checked by a test that failed on the code as it was, and by running 3,000 made-up
  reminders with their Settings times changed along the way: the line matched what had
  sounded every time. Not checked: the phone.
- Found by that run and fixed: the rest of 126's fix had made OK do nothing when two
  early reminders come at the same moment, as "1 hour before" 9:00 AM and an 8:00 AM
  "Morning of" do.
- Where nothing sounded because the Settings time was changed to one already gone
  by, the line shows from the time Settings has now, at Patrick's decision, since it
  is the only warning. One that has sounded is not shown again for a time it never
  sounded at. Checked by tests, the first of which failed on the code before that
  decision was built. Not checked: the phone.

**128. An Appointment that a holiday moves is taken for the holiday's own day. Fixed,
on the Mac.** An Appointment a holiday moves shows on Daily, and is called missed, on
the day it moved to (Patrick). The tree takes the day of a reminder that does not
repeat from its one time, holiday move included, `savedDateFire` in
`scheduler/tree.ts`, which its alert, row and calendar already read; the alert loop
asks the tree on that day. `isDateOf` and `isTodayDate`, a page-side copy of "the
saved date is today" that nothing used, are gone. With it, by Patrick's decision, the
date under a reminder's name on its own page is the day a holiday moved it to, for
that one time, and the next one's own day after it, on every kind with a saved date:
`rowDateOf` in `scheduler/shown-on-date.ts` writes the day of the row's own time.
`savedDateOf` in `scheduler/leadmoments.ts`, which gave the set date, had no reader
left and is gone. Tested in `scheduler/tests/holidaymove.test.ts`, three of which
failed on the code as it was, and `scheduler/tests/rowdate.test.ts`. Not checked: the
phone. As it was found:
- Where: `dayFactsOf` in `scheduler/tree.ts`, which asks whether a day is the saved date
  of a reminder that does not repeat, and not the day Holidays moved it to. `oneOffAlert` in
  `scheduler/remindersfor.ts` asks it about the saved date too.
- Checked by running: an Appointment on December 25, moved to the day before. Its alert
  comes on the 24th, and the calendar and its row say the 24th. Daily shows it on the
  25th, it is called missed on the 25th, and "Coming up" never shows. A Monthly is right
  in all of these.
- The design says a reminder belongs on the day its own schedule chose, a holiday move
  included.
- Better way: the day a one-off falls on is worked out from its moved date, in the one
  place every answer reads. It changes which day Daily shows the Appointment, so it waits
  for Patrick.

### One rule made in more than one place

**40. Calendar sums written outside the dates file. Fixed.** The last of them
read `constants/dates.ts`, each with its test: the days past on a missed line,
`calendarDaysBetween`; an Appointment's moment and Next Day's time, `timeOn`; the
weekday a Done fell on, `weekdayOf`; days before, `daysLater`, so they keep the
time of day across a clock change; and every snooze and early reminder in
minutes or hours, `minutesLater`, in place of five hand counts of a minute's
length. As they were found, by reading:
- the days past on a missed line, divided by a day's length (`scheduler/tree.ts`
  line 550);
- a date and time put together by hand, in the Appointments row
  (`scheduler/translators/translate.ts`);
- Next Day's own time, set by hand (`scheduler/banneractions.ts` lines 261 to 267);
- the weekday a Done fell on (`modules/options/flexible/meaning.ts` line 123);
- days before, counted as 24 hours each (`momentFromLead` in
  `scheduler/leadmoments.ts`).

What was fixed: `constants/dates.ts` now holds a calendar day and the day a moment falls on, a time of day on a
day, a day so many days away, a month so many months away, a day's
weekday, the nearest day on a weekday, a month's days on a weekday with the
nth or last of them, and one same-day check, each tested in
`scheduler/tests/dates.test.ts`. Inside the file, midnight, noon and the
day of a moment are each written once. The engine, Holidays (the Jewish
holidays' day count included), the holiday move and the missed-day walk
read them there, and the copies are gone. The dates ruling in
`docs/rulings.md` gives every date sum one home, `constants/dates.ts`.
- The weekday a date falls on, three times: `weekdayOfCivilDate` in
  `scheduler/leadmoments.ts`; `weekdayOf` in
  `modules/options/holidays/holiday-lists.ts`, and by hand inside its
  `nthWeekdayOfMonth`.
- The nth or last weekday of a month, twice: `daysMatching` in
  `scheduler/leadmoments.ts`, which also gives every such weekday when no
  week is named, and `nthWeekdayOfMonth` in `holiday-lists.ts`.
- Calendar days counted by hand, where `daysLater` and `startOfDayAhead`
  in `constants/dates.ts` are the homes: `addCalendarDays`, and `setDate`
  in `momentFromLead`, `baseAfter` and `twoCyclesBefore` (twice), all in
  `scheduler/leadmoments.ts`; and `unprocessedDays` in
  `scheduler/miss-candidates.ts`. Every moment the engine steps is built
  with no seconds, so `daysLater` gives the same moment `addCalendarDays`
  does.
- A calendar date so many days away: `addDays` in `holiday-lists.ts`, and
  the same steps inside `addCalendarDays`.
- Months counted by hand: `addMonths` in `scheduler/leadmoments.ts`, and
  `twoCyclesBefore`'s own month step; `advanceDatedItem` has a third
  (finding 41).
- Better way: each sum written once in `constants/dates.ts`, with its test
  in `scheduler/tests/dates.test.ts`, and the engine, Holidays and the
  missed-day walk reading it there.

**41. "When is the next one" is worked out three ways, in three files, and Done
is ignored on some Monthlies because of it. Fixed, on the Mac.**
- One walk, `firstSet` in `scheduler/leadmoments.ts`, says when the next one is,
  for every kind that steps by days, months or years. The alerts, Done
  (`savedDateAfter`) and a Birthday's year at Save and Restore all ask it.
- The saved date is where the reminder starts: no time before it is its own. Done
  moves it to the first time after the one done, holiday move included.
- A Weekly is not on that walk: it has no saved date and goes by its weekday, in
  `nextWeekly`.
- A Birthday's year is asked of the reminder as translated, so how often it comes
  is the kinds' table's alone.
- Every Done saves the time it marked, and the tick counts from that. Before, a
  dated kind saved only the old date, so with an earlier time left undone no tick
  showed on any dated kind, a plain Monthly included. The check that found this
  fault had not looked at the tick.
- A row's Done on a dated kind is for today's, or the latest to come due. Done on
  an old alert moves past that one only, with no tick, and the newer one and its
  snooze stay.
- A dated reminder with no time is read as noon, from `NO_TIME_HOUR` (finding 11).
- **Proof.** `scheduler/tests/taps.test.ts` makes ten kinds of dated reminder on
  each of 366 days, with none, one or two left undone, and marks three in a row
  done, from the alert and from the row: the tick shows, a second tap changes
  nothing, it is not called missed, and the next one still comes. All of them fail
  on the code as it was. The old and new walks were also asked the same dates over
  a year of start dates: they differ only on the two weekday options, and only
  where the old one gave a time from before the start date.
- A dated kind's row writes the date of the one its Done marks, `rowDateOf` in
  `scheduler/shown-on-date.ts`, so from the next one's due date it writes the next
  one's, as Patrick decided. Proof: `scheduler/tests/rowdate.test.ts`.
- From the start of the next one's due date the older one is no longer live, on every
  kind that repeats but Daily: its missed line has no buttons, the row and its Done are
  the new one's, and there is no Snooze before the new alert. `fireIsLive` in
  `scheduler/tree.ts` says so for all of them.
- Done covers the days from the time it marked, so on "Hold it until I delete it" an
  older missed line stays after the new one is done. Before, a dated kind's Done took
  it away. Both are proved in the same test file, on every kind and every answer.
- **Not checked:** the phone.
- As it was found. Where: the engine's walk, `nextDaily`, `nextByMonthDay` and
  `nextMonthlyByWeekday` in `scheduler/leadmoments.ts`; Done's move,
  `advanceDatedItem` in `modules/advance-dated-item.ts`, for Monthly,
  Quarterly, Yearly and Birthdays; and a Birthday's year,
  `nextBirthdayYear` in `modules/birth-year.ts`, read by Save
  (`modules/assemble-form-item.ts`) and by Restore and the opening
  (`withDerivedBirthdaySetting`).
- What: each walks its own way from the saved date to the next one: the
  engine from the saved date itself, Done at least one step past it, and
  a Birthday's year by whether this year's has passed. Copies like these
  can drift apart, and two of them have.
- **The fault:** on a Monthly set by weekday, Same Day Nth Week or Day of First
  Full Week, Done can leave the day not done. The alert's Done and the row's Done
  both do it. No tick shows, and the next morning the day is called missed. A
  second tap the same day is taken, and then it is not.
- **When:** the saved date falls later in its month than that month's chosen
  weekday, as when the reminder is made after this month's day has gone by.
- **Why:** Done moves the saved calendar date until it is past now. The engine's
  real time that month is the weekday, which can be the very one just done, so
  `tickCoversDay` in `scheduler/tree.ts` (lines 612 to 614) says the day is not
  covered.
- **Checked by running,** through the app's own Save, Done and missed code. Second
  Thursday, saved November 28, 2026: alert December 10, Done tapped, saved date
  moved to December 28, no tick, called missed the next morning. The same in
  January, February, March and April. For second Thursday, 216 of the 366 possible
  start dates go wrong.
- **Holidays too:** Day before, on a Monthly, Quarterly or Yearly, when an earlier
  time was left undone; on a few start dates (12, 12 and up to 16 of 366), and on
  Yearly 6 with nothing left undone. Day after: none. Over 8,696 cases tried, no
  Monthly by its date, Quarterly, Yearly or Birthday without these options went
  wrong.
- Nothing on the Edit page stands in the way: it saves today as the date when one
  of the two weekday options is complete.
- Better way: one place answers "the next one after this moment", and
  Done and Save ask it. A piece of its own, after the calendar hand-off.

## Part one — the engine, the last check

Read on 2026-12-17, in a fresh sitting: every file in `scheduler/` but the
tests, `constants/dates.ts`, `modules/taps.ts`, `modules/done-tick.ts`,
`modules/advance-dated-item.ts`, `modules/options/holidays/holiday-move.ts` and
`modules/options/flexible/meaning.ts`, against `docs/reminder-shape.md` and every
finding of part one. Each finding was checked by reading and by searching the
whole app; where it was run, it says so. 952 tests passed and TypeScript was
silent before anything was changed. None of these changes anything Patrick sees.

**Checked by running, and holds:** a flexible Weekly done from its alert after
midnight is not called missed, and its next one is a week from the Done, as the
design says. A Monthly saved twenty years back and never done still finds its
next time; a year of misses for it is worked out in about 33 ms, against 2 ms for
one saved last month.

### One rule made in more than one place

**129. Which time a Skip was for is worked out again by nearness. Fixed, on the
Mac,** by the better way below, not as first written. Skip saves the set time behind
the time it skipped, before any holiday move, and when it was tapped:
`setTimeOf` in `scheduler/leadmoments.ts`, written by `withSkip` in
`scheduler/shown-on-date.ts`. `skippedFire` in `scheduler/tree.ts` moves the set time
by the holidays as they are now, by `fireOfSetTime`, and reads the tap time for
`belongsToThisSchedule`, as Done and Snooze do, so a Skip from before a new
schedule does not count. A change to Holidays on Edit starts the schedule again
(Patrick): Holidays says so by `changesSchedule` in
`modules/options/holidays/meaning.ts`. Tested in `scheduler/tests/taps.test.ts`: a
typed Ramadan date changed after a Skip moves the skipped time, and the Holidays
choice changed after one, through Save, leaves the Skip behind; and in
`scheduler/tests/holidaysoption.test.ts`, which changes to Holidays start the schedule
again. Fifteen tests that saved a Skip by hand carry a tap time.
- Where: `skippedFire` in `scheduler/tree.ts`.
- What: for a Weekly, and for a Monthly, Quarterly or Yearly, it treats the saved
  Skip as "the set date" and takes the time nearest it, by `weeklyDoneCovers` or by
  comparing the time before and the time after. Skip saves the time itself: its one
  writer, `skipTapped` in `modules/taps.ts`, saves the time `tapTakenOn` found,
  through `withSkip` in `scheduler/shown-on-date.ts`. The search is a second road
  to a time already saved, and the comment beside it says the wrong thing. Found by
  reading and searching.
- Better way: the saved Skip is the time it was for, read as it is, on every kind
  that repeats, once it belongs to this schedule.
- Found when it was read for its fix, by reading, not run: on a Daily or a Weekly the
  saved time read as it is holds. On a Monthly, Quarterly or Yearly a holiday moves,
  a holiday's date changed on the Holidays page after the Skip and before the time
  moves the time and does not start the schedule again; the nearness finds the moved
  time, and the saved time read as it is would not, so the skipped one would sound.
  The better way there: Skip saves the cycle, the set time before any holiday move,
  as `docs/reminder-shape.md` already names the saved field, and the tree moves it by
  the walk the alerts use.

### Leftovers

**130. A date-write word no kind gives. Fixed, on the Mac.** The word is off the
list, with Save's branch for it. Save's "calendar" and "required" branches were then
the same, so the two words are one, `pickedDate`: Save writes the date picked
(Patrick).
- Where: `today` in `DateWriteCode`, `scheduler/inputshape.ts`, and its branch in
  `assembleFormItem`, `modules/assemble-form-item.ts`.
- What: no row of the kinds' table gives it, so Save's branch for it never runs.
  That branch is the "Save writes today's date by hand" seen in passing. Found by
  searching the whole app for the word.
- Better way: the word comes off the list, with its branch, as finding 29's length
  did.

**131. A dated reminder with a time and no date. Fixed, on the Mac.** With no
saved date it has no time, as a Weekly with no day. `savedDateFire` read the walk
alone, so it is gone and the tree asks `savedCycleFire` itself; the engine's copy of
the saved date, `savedDate`, had no reader left and is gone. Tested in
`scheduler/tests/translatorcadence.test.ts`. Two tests made a Monthly with no date,
which Save never does, and now carry the date Save writes.
- Where: `datedDueOf` in `scheduler/translators/translate.ts`, and the noon in
  `savedDateFire` in `scheduler/tree.ts`.
- What: the translator still hands a Monthly, Quarterly, Yearly or Birthday with a
  time and no saved date a time of day and no date. Save writes a date on every one
  of those kinds, so no reminder the app makes takes this road. Run: such a Monthly
  never sounds and never shows on Daily. `savedDateFire` falls back to noon on the
  saved date when the walk finds no time; every reminder with a saved date has a
  time the walk finds, so that noon is reached by nothing.
- Better way: a dated reminder with no date is handed no time, as a Weekly with no
  day is, and `savedDateFire` reads the walk alone.

**132. The tree's checks of words that cannot happen are the tests' alone. Fixed,
on the Mac.** They are held apart from the app, in the tree's check,
`scheduler/tests/tree.test.ts`, and the comment in
`modules/options/when-missed/meaning.ts` names the check.
- Where: `reminderImpossible`, `dayImpossible` and `momentImpossible` in
  `scheduler/tree.ts`.
- What: only `scheduler/tests/tree.test.ts` calls them, and the comment at
  `modules/options/when-missed/meaning.ts` names one. Patrick's decision is that code
  used only by the tests is marked that way or held apart from the app. They are not
  marked. Found by searching.
- Better way: they are marked as the tests' alone, as `carriedBitsOf` is, or move
  beside the check that prints the table.

### Comments and documents that say the wrong thing

**133. Comments and entries that name what is gone. Fixed, on the Mac:** the
comments in `scheduler/opening.ts` and `scheduler/inputshape.ts`, and the one at
`skippedFire` with 129.
- `scheduler/opening.ts`: the scheduler "rolls the day and week over". There is no
  week roll.
- `scheduler/inputshape.ts`, at the banner's words: "The output side has not been
  designed yet". It is designed and built.
- The comment at `skippedFire`, finding 129.
- Found by reading the files whole, and by searching the engine for the words of
  things taken out.

## Part two — `modules/`

Read on 2026-12-12; line numbers are as read then. Each finding was
checked by reading and by searching the whole app; findings 42 and 51 were
run as well. Nothing was changed.

### Not as the design says

**42. A day of the person's own on February 29 moves nothing in three
years of four. Fixed, on the Mac.** `ownDayIn` in `holiday-lists.ts`, the one
place that says which day a day of one's own falls on in a year, reads
`dayThatExists`, and both `chosenDaysOn` and the page ask it, so a February
29 is the 28th in a year without one, for the move and on the page.
Two tests: the days matched in 2027 and 2028, and a Monthly on the 28th moved
in 2027. The Options document no longer says February 29 is never an Options
question.
- Where: `chosenDaysOn` in `modules/options/holidays/holiday-lists.ts`,
  lines 524 to 532, which matches a day of the person's own by its month
  and day alone. Holidays keeps a February 29 with no year
  (`modules/options/holidays/meaning.ts` lines 112 and 113, "2000 is a
  leap year"). On a reminder that repeats, the Holidays page saves the month
  and day without the year, so a February 29 is saved whenever the date
  picked or typed is in a leap year, whatever year it is now.
- What: in a year without February 29 the day matches nothing, so the
  reminder does not move for it. The design: "February 29 in a year that is
  not a leap year goes to February 28 (Patrick), wherever a date lands on
  it."
- Checked by running: such a day matches February 29, 2028, and nothing in
  2027, not February 28 and not March 1.
- The page shows it wrongly too: it places the day in this year with
  `noonOn` (`modules/options/holidays/page.tsx` line 180), which gives March
  1 in a year without February 29. Run: March 1 for 2026 and for 2027.
- Better way: the day of the person's own is placed in each year by
  `dayThatExists` in `constants/dates.ts`, the one home for "a day past the
  month's end is its last day", for the move and for the page, with a test
  of a non-leap year.

**43. Birthdays from older saves are still carried, and the design says to,
against the standing ruling. Finished: the rescue stays, by Patrick's
decision, and the One Time turn's noon is from the dates file.** The ruling: "Do not worry about past
saves. Data saved by an earlier build of the app is not carried over, and
no code reads it in its old form." The handoff names two places that still
read old saves; there are more.
- In the code: `birthYearOf` in `modules/birth-year.ts`, lines 16 to 20,
  recovers a year of birth from the saved year of an older save;
  `needsBirthYearSplit` (lines 28 to 31) and `splitOldBirthYears` in
  `scheduler/scheduler.ts` (lines 89 to 96) split such a save at opening;
  `withDerivedBirthdaySetting` (lines 72 to 92) does it again on Restore,
  through `scheduler/translators/translate.ts` lines 724 to 726; and
  `advanceDatedItem` in `modules/advance-dated-item.ts` asks `birthYearOf`
  when Done moves the year. The Edit page asks it too (`app/item-edit.tsx` lines 268 and 285).
- In the design: `docs/designed-implementation.md` says it twice. Under
  **birthdays**: "A Birthday saved before the year of birth was split off
  … gets it written once: on opening … and on Restore." Under **Backup**:
  "so an older backup still keeps the birthdate."
- Decided (Patrick): the rescue stays, an exception to the ruling, under
  **Do not worry about past saves** in `docs/handoff.md`. The design's two
  passages and the code above stand as they are.
- The One Time turn writes a missing time as `NO_TIME_HOUR` and
  `NO_TIME_MINUTE` from `constants/dates.ts` (`asAppointment` in
  `modules/one-time-to-appointment.ts`). No noon is typed by hand on its road.

**55. Four options take themselves off a reminder by hand. Fixed, on the
Mac.** The one clearing is `clearFields` in `option-shape.ts`, the shape file
every option builds on, so an option reaches it without asking the list; the
list's `clearOption` calls it instead of keeping a private copy. Each of the
four options now writes its field names once, in one `SAVED_FIELDS` list the
compiler checks against the option's own declared fields, read by its
`savedFields` and handed to the clearing by its write and keep valid. A step
that drops a single field on purpose — Flexible's kept Done, and the other
pair option's out-of-reach day — hands the clearing just that field, with its
comment kept. The two carve-outs stand: Holidays manages its four fields one
at a time by design, and Flexible's write leaves the kept Done. Checked by a
search of the whole app: no saved option field is deleted by hand anywhere.
Nothing he sees changes. As it was found:
- Where: Same Day Nth Week (`same-day-nth-week/meaning.ts` lines 84, 85, 94
  and 95), Day of First Full Week (`day-of-first-full-week/meaning.ts` lines
  89, 90, 100 and 101) and If it is missed (`when-missed/meaning.ts` lines
  108 and 115), each in its write and again in its keep valid; and Flexible
  in its keep valid (`flexible/meaning.ts` lines 92 and 95).
- What: the design says "Taking an option off a reminder is written once,
  from its saved fields." That is `clearOption` in `all-options.ts`, lines
  208 to 212, which only the list can reach. A field added to one of these
  options has to be remembered in each place by hand.
- Not part of it: Holidays sets or takes off its four fields one at a time,
  and Flexible's write leaves the Done it counts from on purpose.
- Better way: the one clearing is where an option can reach it too, without
  the option asking the list, and each option's write and keep valid use it
  with the option's own saved fields.

### Done in more than one place

**44. Save's words for the date: one no kind uses, and two that do the
same thing. Fixed, on the Mac, with finding 130:** the words are none,
weekday and `pickedDate`, in the code and in the design's list.
- Where: `DateWriteCode` in `scheduler/inputshape.ts`, lines 164 to 170,
  and `assembleFormItem` in `modules/assemble-form-item.ts`, lines 98 to
  116.
- What: `today` is on no kind's row; it is left from One Time. `calendar`
  (Monthly, Quarterly and Yearly) and `required` (Appointments and
  Birthdays) do exactly the same thing in Save, one line each. The design
  tells them apart: both always write the pending date, and `calendar`
  writes it "as the cycle anchor", with a weekday pattern beside it. Save
  needs no word for that, since each option writes its own pattern.
- Better way: `today` comes out, from the code and from the design's list,
  and the two become one word, with the design keeping what it says about
  the anchor.

**45. Whether a reminder has a time, when deciding which options it is
offered, is worked out more than one way. Fixed, on the Mac.** Edit makes
the reminder from the form as Save would write it, and the Options sheet, the
quick list on Edit and the AM or PM check at Save ask that; the sheet, the
quick list and the values Edit opens with ask `optionsOfferedFor`, so Daily is
no longer named. The engine did not ask it, as was said below: it worked
out the same list again in `listedOptionsToEngine`; it is now handed the
list from `optionsOfferedFor`, as the daily roll is. Whether something saved holds a time of day is
`timeOfDayOf` in `constants/dates.ts`, which took the place of
`hourMinuteOf`, with `timeOfDayOrNoonOf` beside it for noon when it holds
none, `timeOfDayText` for writing it the 12-hour way or not at all, and
`timeOfDayOrder` for putting two in order; every place listed below
asks there, and so do the noon fill-ins in `scheduler/banneractions.ts` and
the Appointments row, and the log's own lines. The time-of-day type moved
there from `scheduler/leadmoments.ts`. Nothing he sees changes. As it was
found: this widens Noted 12 in the pending list.
- The one road: `optionsOfferedFor` in
  `scheduler/translators/translate.ts`, lines 912 to 918, which asks the
  kind's own rule; Save, Restore, the daily roll and the engine use it.
- The other three, all in `modules/chosen-options.ts`: the Options sheet's
  list names Daily (`kind !== 'daily' || hasTime`, lines 39 to 41); the
  quick list of a saved reminder asks `typeof item.hour === 'number'` (line
  77); and the values Edit opens with are kept to the kind's whole list,
  with no condition at all (line 67).
- Apart from the options, whether a saved reminder holds a clock time, its
  hour and its minute, is written out by hand wherever it is asked:
  `modules/reminder-items.ts` lines 54, 342 and 422,
  `modules/assemble-form-item.ts` line 28,
  `modules/one-time-to-appointment.ts` line 30, `scheduler/scheduler.ts`
  line 172, `scheduler/translators/translate.ts` line 486,
  `components/CadenceListPage.tsx` line 117, `app/calendar.tsx` lines 39 and
  40, and `app/item-edit.tsx` line 261. Edit asks only for the hour at line
  294.
- Better way: the sheet, the quick list and Edit ask `optionsOfferedFor`,
  or one reading beside it for a form not yet saved; and "it holds a clock
  time" is one question with one home.

**46. The log's word "Missed" is written in one file and found by its
spelling in another. Fixed, with the rest of finding 51.** The words are
`LOG_WORDS` in `modules/history-log.ts`. As it was found:
- Where: the morning roll writes it, `scheduler/scheduler.ts` line 177;
  `takeBackMissedLine` in `modules/history-log.ts`, line 103, finds the
  line again by the same word. "Skipped" is likewise written by hand in
  `modules/reminder-items.ts` line 244.
- Better way: the log's words are named once in `modules/history-log.ts`,
  and the roll, Skip and the take-back read them there.

**47. A Done's log lines and a Skip's are built twice. Fixed, with finding
71.** `logTap` in `modules/history-log.ts` writes both. As it was found:
- Where: `markReminderDone`, `modules/reminder-items.ts` lines 186 to 199,
  and `skipReminder`, lines 239 to 247: the time tapped, the two days from
  `doneLogDays`, the line, and the missed line taken back.
- What: "A Skip is logged exactly like a Done" is Patrick's ruling, in
  `docs/handoff-history.md` and in the comment above `skipReminder`. The
  design says the same of the day and the time: "Done and Skip are logged on
  the day they were tapped". The two are copies that can drift apart.
- Better way: one function writes the log for a tap, handed the word and
  which logs it goes on.

**48. The row's when-line and Daily's visitor lines name kinds by hand. Fixed,
on the Mac.** The row's lines have their own file, `modules/row-lines.ts`, so
the tests reach them (Patrick chose the file): `formatItemWhen`,
`dayListNameWithTime` for the time in front of the name on Daily and the
calendar's day list, and `dailyRowLabel`, Daily's whole label with a
visitor's from-line. The when-line takes a picked day from
the option that picks it, `picksTheDay.dayText` in each option's file, which
its summary also reads; a Weekly's weekday from the engine, so a flexible
Weekly's row names the day it now comes on (Patrick); and a date where the
kind saves a picked date. Daily's order is the kinds' table's
(`tableOrderOf`); the from-line is made from the page names, and the table's
`noFromLineOnDailyBit` marks Birthdays as carrying none. A Birthday's name on
Daily and the calendar is the table's (`dayListNameOf`, `monthCellNameOf`),
not told by its year of birth. As it was found:
- Where: `formatItemWhen` in `modules/reminder-items.ts`, lines 420 to
  464, decides by `kind === 'weekly'`, by Monthly, Quarterly or Yearly, and
  by those with Appointments and Birthdays. `DAILY_KIND_RANK`, lines 356 to
  365, is the visitors' order by hand, with a gap at 1 where One Time was.
  `FROM_PAGE`, lines 44 to 51, lists the kinds that carry a from-line; its
  Birthdays entry is reached only by a Birthday with no year of birth, since
  `dailyRowLabel` in `components/CadenceListPage.tsx` (lines 114 to 126)
  gives every other Birthday no from-line by its year of birth rather than
  by the table.
- What: the design says "the pages ask the table's facts, never the kind's
  name". `formatItemWhen` also writes the Monthly pair's words again, "1st
  Thu" and "Wed after 6", which each option's own `summary` already writes
  (`same-day-nth-week/meaning.ts` lines 99 to 103,
  `day-of-first-full-week/meaning.ts` lines 108 to 112); the week words
  are under "Seen in passing".
- Better way: the when-line asks the table and, for a weekday pattern, the
  option that picked the day; the visitors' order and the from-line come
  from the table's facts and the page names.

**49. "So many minutes later" is worked out outside the dates file. Fixed,
on the Mac.** Most of it had already been done by the engine piece for
findings 11 and 40, whose own closing check found the same hand counts: the
banner's 15, 30 and 60, the row's 1, 5 and 10, and the lead times' minutes
and days all read `minutesLater` and `daysLater` in `constants/dates.ts`,
checked in the code and by a search of the whole app, not on the record's
word. What remained was the hours: the lead times turned hours into minutes
themselves. "So many hours later" is now `hoursLater` in the dates file,
counted through `minutesLater` so the sum stays written once, and the lead
times read it, with its test beside the dates' others. Nothing he sees
changes. Finding 52's question, whether the row's 1, 5 and 10 belong beside
the banner's push-backs, is not settled by this and stays open. As it was
found:
- Where: the banner's Snooze 15, 30 and 60, `scheduler/banneractions.ts`
  lines 254 to 256; the row's 1, 5 and 10, `dailySnoozeStamp` in
  `modules/daily-snooze.ts`, lines 10 to 12. The lead times' minutes, hours
  and days, `scheduler/leadmoments.ts` lines 417 to 419, are the same kind
  of sum; their days are Noted 15.
- Better way: the sum is written once in `constants/dates.ts`, as the
  ruling on dates says, and the push-backs read it.

**50. Small copies. Fixed, on the Mac.** Each one below says how. The Edit
page's Weekly day buttons are a third row of weekdays; they are part four's,
under the rounded choice buttons written again on the Edit page.
- `hourMinuteOf` was written twice, the same: `modules/reminder-items.ts`
  line 53 and `modules/assemble-form-item.ts` line 27. **Fixed:** it is
  written once, in `constants/dates.ts`.
- The weekday chips are built the same way on two option pages:
  `same-day-nth-week/page.tsx` line 18 and
  `day-of-first-full-week/page.tsx` line 17. **Fixed:** `WeekdayChipRow` in
  `components/OptionPageParts.tsx`, which both pages draw. The chip row takes
  the numbers the options save, so no page turns them into text and back.
- The shape of the phone's storage is typed in five files:
  `HolidayDateStorage` (`holidays/holiday-dates.ts` line 18),
  `ReminderListStorageBackend` (`reminder-list-storage.ts` line 5),
  `KeyValueStorage` (`backup-settings.ts` line 6), the two in
  `home-badges.ts` (lines 57 and 58), and `ClockTimeStorage`
  (`scheduler/clocktimes.ts` line 24). **Fixed:** it is typed once, in
  `modules/phone-storage.ts`, and every file takes it from there.
- Joining names into words is written twice: `shutOutSentence` in
  `all-options.ts`, lines 66 to 72, with "or", and `namesInWords` in
  `holidays/meaning.ts`, lines 194 to 198, with "and". **Fixed:**
  `namesInWords` in `constants/words.ts`, handed "and" or "or": "A, B, and C".
- Rolling the day and then clearing what has run its time is called as a
  pair in three places: `modules/reminder-items.ts` lines 88 and 89, and 112
  and 113, and `scheduler/scheduler.ts` lines 483 and 484. **Fixed:**
  `bringListUpToDate` in `scheduler/scheduler.ts` does both, in that order,
  and the three call it. Restore rolls the day alone.
- On the Holidays page, "a day of the person's own keeps its year only on
  a reminder that comes once" is written twice: `addOwnDay`, lines 107 to
  113, and the date control's change, lines 181 to 183. **Fixed:**
  `ownDayOn` in `holidays/meaning.ts`, which the page uses for both.
- Holidays' More about names the kinds by hand ("On a Monthly, Quarterly,
  or Yearly reminder they come every year; on an Appointment, once";
  `holidays/meaning.ts` line 208), where the page itself asks
  `comesOnce`. The Guide lines and If it is missed's lengths are checked
  against the table by tests; this sentence is not. **Fixed:** the app writes the
  sentence, "On Monthly, Quarterly, and Yearly reminders they come every year;
  on Appointments, once" (Patrick approved the words), from the page names and
  the kinds' table. Each option's More about words are made from the kinds
  that offer it, handed in by `offeringKindsOf` in `modules/chosen-options.ts`,
  which asks the table through `kindsOffering` in
  `scheduler/translators/translate.ts`. Holidays puts the sentence in its own
  paragraph on days of one's own.

**56. Dragging a row is written twice. Fixed, on the Mac.** The move is
written once: `movedWithin` in `modules/list-move.ts` (Patrick approved the
file), handed the rows that are showing, the row's name and the dropped
place, answering nothing when the move lands nowhere. A kind's page, Daily
and Home all use it. The two scatter-backs became one, `placeShown` in
`modules/reminder-items.ts`, handed "is this row showing here" — a kind's
page asks the kind, Daily asks `shownOnDaily`. Home keeps its own policy,
a too-far drop landing on the last place, as one line before the move.
Three tests cover the move and Home's edges. Brought to Patrick:
`modules/list-place.ts`, found after the file was made, holds dragging's
other shared piece, where a held row lands under the finger. His ruling:
the two files stay apart, one job each — one says where the finger is,
the other does the move. Nothing he sees changes. As it was found:
- Where: `modules/reminder-items.ts`. `dragKindTo` with `placeKind`, lines
  374 to 396, moves a row on a kind's own page; `dragVisibleTo` with
  `placeVisible`, lines 398 to 418, moves one on Daily.
- What: the two are the same but for which rows are showing and in what
  order. Moving one entry of a list to another place is written a third time
  for the Home buttons, `moveHomeBadge` in `modules/home-badges.ts`, lines
  85 to 93.
- Better way: the move is written once, handed the rows that are showing,
  and both pages and Home use it.

**120. Typed holiday dates that cannot be read count as never typed. Fixed, on
the Mac.** The typed dates are kept through `saved-list-store.ts`, in
`holiday-dates.ts`, so a read that failed is not known and nothing is saved
over dates that could not be read. Damaged ones are kept the log's way, by
Patrick's decision: what can be read is kept, and a mark makes the New Year
notice say so. While not known, Save does not stop for a date, nothing goes to
the engine, and each opening reads them again. How it works is under **Typed
dates that cannot be read** in `docs/options.md`. As it was found:
- Where: `loadEnteredHolidayDates` and `storedList` in
  `modules/options/holidays/holiday-dates.ts`.
- What: when the dates cannot be read, the alerts are set without them, and the
  New Year notice asks for them again. When the saved dates are damaged, typing
  one date saves over all the rest. It is finding 100's fault in another place.
  Found by reading, not run.
- Better way: a failed read is unknown, not empty, as for the reminders and the
  logs, and nothing is saved over dates that could not be read.

**134. The reminders file passes on what lives elsewhere, so pages reach the
same things by two doors. Fixed, on the Mac.** Found in the check of finding
48's work, at Patrick's word; read on 2026-12-17.
- Where: `modules/reminder-items.ts`, lines 38 to 46, passes on six of the
  kinds' table's readings from `scheduler/translators/translate.ts`
  (`doneActionCodeOf`, `hasNoDayOf`, `itemNameOf`, `keepsBirthYearOf`,
  `leftOffCalendarOf`, `livesOnDailyOf`); `withoutMissedDays` from
  `scheduler/shown-on-date.ts`; the Quarterly step's `quarterlyStepDaysOf`,
  `QUARTERLY_STEP_CHIPS` and `QuarterlyStepCode` from
  `scheduler/inputshape.ts`; `MissedLine` from `scheduler/missed-lines.ts`;
  `SavedReminderListRead` from `modules/reminder-list-storage.ts`; and
  `LeadReminder`, `ReminderItem` and `ReminderKind` from
  `modules/reminder-types.ts`.
- It also gives the engine's push-back choice a second name:
  `SnoozeChoice`, line 53, is `PushBackChoice` from
  `scheduler/shown-on-date.ts`, and `components/SnoozeSelector.tsx` and
  `components/CadenceListPage.tsx` take it by that name.
- Who takes what through it, and where the same thing is also reached
  straight: `components/CadenceListPage.tsx` takes `hasNoDayOf`,
  `itemNameOf`, `livesOnDailyOf`, `withoutMissedDays`, `MissedLine`,
  `ReminderItem` and `ReminderKind` — of those, `livesOnDailyOf` is reached
  straight by `modules/row-lines.ts` and `scheduler/shown-on-date.ts`, and
  `withoutMissedDays` by `modules/taps.ts`. `app/calendar.tsx` takes
  `leftOffCalendarOf` and `ReminderItem`, and itself reaches the table
  straight for `monthCellNameOf`, so one page goes both ways.
  `app/item-edit.tsx` takes `quarterlyStepDaysOf`, `QUARTERLY_STEP_CHIPS`,
  `QuarterlyStepCode`, `LeadReminder`, `ReminderItem` and `ReminderKind`,
  and `quarterlyStepDaysOf` and `QuarterlyStepCode` are reached straight by
  `modules/assemble-form-item.ts` and the kinds' table. Only types:
  `app/log.tsx` (`ReminderKind`), `components/SavedReminders.tsx`
  (`ReminderItem`, `SavedReminderListRead`),
  `components/ReminderItemRow.tsx` and
  `modules/options/holidays/holiday-dates-screen.tsx` (`ReminderItem`).
  Searched across the whole app, every import read.
- The types are reached two ways as well: `ReminderItem` straight from
  `modules/reminder-types.ts` by 26 files and through here by 6,
  `ReminderKind` by 12 and 3, `LeadReminder` by 2 and 1.
- `doneActionCodeOf` and `keepsBirthYearOf` are passed on and taken by no
  one; every file that uses them takes them from the table.
- Nothing in the design or the rulings asks for the passing on; checked.
- Better way, decided (Patrick): each file asks each thing straight from
  where it lives, by its one name, and the passing on comes out of
  `modules/reminder-items.ts`.
- What was done. The finding's account was checked first and holds, every
  import read again. The pass-on exports and the second name `SnoozeChoice`
  came out of `modules/reminder-items.ts`; `snoozeChoicesOf` answers in
  `PushBackChoice`, and the eight taking files now ask each thing at its
  home: the kinds' table's readings from
  `scheduler/translators/translate.ts`, `withoutMissedDays` from
  `scheduler/shown-on-date.ts`, `MissedLine` from
  `scheduler/missed-lines.ts`, the Quarterly step from
  `scheduler/inputshape.ts`, `PushBackChoice` from
  `scheduler/banneractions.ts` where it is declared, and the types from
  `modules/reminder-types.ts`. `npx tsc` silent; 990 of 990 tests pass.
- The one hand-on kept (Claude's recommendation, Patrick agreed):
  `SavedReminderListRead` stays exported
  from `modules/reminder-items.ts` for the pages, with the reason beside it,
  because the guard test "A page never saves by itself" forbids a page to
  name `modules/reminder-list-storage.ts`, where the shape lives. Taking it
  straight failed that guard; the fence stays at full strength.
- Seen in the fix, not placed: `scheduler/shown-on-date.ts` passes on
  `PushBackChoice` from `scheduler/banneractions.ts` the same way — the one
  pass-on left in the engine, part one's ground, for its own go.

### Tangled

**51. A damaged log stops a Done from being saved. Fixed, on the Mac.**
- With finding 71: a Done is saved before its log line is written, and the
  alerts are brought up to date even when the line cannot be.
- Then the rest, as one piece with findings 46, 74 and 75 and the 12-hour
  time. Every read and change of a log is in `modules/history-log.ts`,
  through the same queue the reminder list uses, now
  `modules/saved-list-store.ts`. A damaged log starts again and says so
  (Patrick).
- Found while building, and fixed. A late Done took its "Missed" line off the
  log by name and day, so of two "Pills" missed on one day it took off the
  wrong one. It takes none off now: a log keeps every line (Patrick). Two lines
  written in the same instant could share an id, so deleting one deleted both.
- The logs are saved under new names, so lines from an earlier build are not
  shown.

As it was found, by running the app's own Done and Skip on the
Mac, with a stand-in for the phone's storage:
- Where: `markReminderDone` in `modules/reminder-items.ts` writes the log
  (line 192) before it saves the Done (line 200), and the log is read with
  a bare `JSON.parse` (`modules/history-log.ts` lines 60 and 101).
- What: with a log cut short, or one that is not a list, a Done on a Daily
  and on a Weekly stops with an error and is not saved, and the tap says
  nothing about it. A Skip is saved, since it saves before it logs, but its
  log line is not written. With a good log, or none yet, both work.
- The Log page reads the log the same way (`components/ReminderLogPage.tsx`
  line 52), and shows Clear All only once it has lines, so a log that cannot
  be read could not be cleared there. Found by reading, not run.
- The logs are also read and written back with no queue, unlike the saved
  list. Run: of two lines written at the same moment, one was lost.
- How a log would come to be damaged was not found; the app writes each one
  whole.
- Better way: the Done is saved first, as Skip already does; a log that
  cannot be read is handled in one reader, which the Log page uses too; and
  the log's writes go through one queue. Whether a damaged log is started
  again empty or left alone is decided when it is built.

**52. The engine reads the row's 1, 5 and 10 from `modules/`. Fixed, on
the Mac.** The 1, 5 and 10 now live beside the banner's own push-backs in
`scheduler/banneractions.ts`, which already owned every push-back's words,
choices and sums, and `modules/daily-snooze.ts` is retired. The engine was
that file's only reader — no page or pop-up touched it, checked by a search
of the whole app — and the file reached back into the engine for the words
on its buttons, so the move also ends traffic crossing the boundary in both
directions. They are page choices only: the banner button sets keep 15, 30
and 60, so they carry no action code. The design's line placing them, under
**Daily Snooze selector**, moved with them. Found by the criteria check
after the move and fixed: the two kinds of choice were two shapes for the
same idea, and the one reader of the banner's renamed its fields into the
row's and threw away an action code nothing reads. They are now one shape,
`PushBackChoice`, made by the banner sets and the short snoozes alike, and
the renaming is gone. Nothing he sees changes. As it
was found:
- Where: `scheduler/shown-on-date.ts`, line 21, imports
  `dailyListSnoozeChoices` from `modules/daily-snooze.ts`. The design places
  the 1, 5 and 10 there, so the engine depends on a file outside it for a
  choice it offers. Whether they belong beside the banner's own push-backs
  in `scheduler/banneractions.ts` was this finding's question; finding 49,
  which moved the sums to the dates file, did not settle it.

### Names and comments

**53. Two options' names in the code are not Patrick's. Fixed, on the
Mac.** The names are now `sameDayNthWeek` and `dayOfFirstFullWeek`, his
words as the option folders already spell them, in the two meaning files,
the page list, the kinds' table, the design's line under **Which options a
kind may carry**, and the tests. The name is not saved on a reminder —
each option writes its own plain fields, the week and the weekday — so no
saved data or backup carries the old words, checked in the option files
and the saved-names list before the rename. The type check takes the names
as a type, so nothing still using an old one could compile. Nothing he
sees changes. As it was found: Same Day Nth
Week was `secondThursday` and Day of First Full Week was `wednesdayAfter`
(`same-day-nth-week/meaning.ts` lines 62 and 63,
`day-of-first-full-week/meaning.ts` lines 67 and 68,
`all-option-pages.ts` lines 23 and 24, and the kinds' table,
`translate.ts` line 536). The design named them the same way, under
**Which options a kind may carry**. Their folders already used his words. The
rule: the word Patrick uses for a thing and its name in the code are the
same word.

**54. A comment left from Siri. Fixed, with finding 113.** `modules/reminder-items.ts` lines 100 to
108 speak of publishing "Daily names" after a change; nothing does, and
`publishReminderItems` is handed the list and does not read it. The design
says it too, under the saved list's queue: "Publishing the Daily names and
running the scheduler happen after the transaction has released the queue."

### Checked and kept

- The Guide lines and If it is missed's lengths are written by hand and
  checked against the kinds' table by tests
  (`scheduler/tests/optionsheet.test.ts`), as the design says.
- Holidays' New Year notice asks the kinds' table directly
  (`holidays/new-year.ts` line 35), the one exception the design names.
- The day Day of First Full Week comes after, the 6th when none is set, is
  said once, in its own file; the engine has no default of its own.

## Part three — `constants/`

Read on 2026-12-12; line numbers are as read then. Each finding was
checked by reading and by searching the whole app. Nothing was changed.
Some of the places are in `app/` and `components/`, found by following a
fact from `constants/`; those two folders are still to be read whole.

### Not as the design says

**57. The design says twice how far Delay 1 Month moves a reminder, and the
two differ. Fixed.** The days are said once, under **Banner housing**, and
the code-word entry points there without a number of its own. As it was
found:
- Where: `docs/designed-implementation.md`. Under **Code words**, the
  push-back targets are "15, 30, or 60 elapsed minutes; 1 or 7 calendar
  days; 1 calendar month". Under **Banner housing**: "Delay 1 Month moves
  the reminder 30 days".
- What: 30 days is Patrick's answer, and the code does it,
  `MONTH_DELAY_DAYS` in `constants/dates.ts` line 36.
- Better way: the days are said once, under **Banner housing**, and the
  code-word entry points there.

**58. Done's second log line never runs, and the design still describes
it. Fixed, with finding 71.** A tap finds the reminder's own log itself, and
the second write and the design's sentence are out. As it was found:
- Where: `markReminderDone` in `modules/reminder-items.ts`, the comment in
  lines 171 to 174 and the second write in lines 193 to 196. The design,
  under **Daily on the shared list**: "Daily's list writes a visitor on
  Daily's log, and also on that other page's log."
- What: a visitor has no buttons on Daily, so every Done is tapped on the
  reminder's own page or its alert, and each is handed that reminder's own
  log. Checked through all three callers: two in
  `components/CadenceListPage.tsx` (lines 273 and 278) and one in
  `app/_layout.tsx` (line 269).
- Better way: Done finds the reminder's own log itself, as Skip already
  does. The second write, the log handed in by each caller, the comment and
  the design's sentence come out. It belongs with finding 47, one function
  for both.

**59. Three pieces of the dates file have no test of their own.**
- Where: `isWeekday`, `daysInMonth` and `sameCivilDay` in
  `constants/dates.ts`, lines 210, 220 and 195.
- What: the ruling in `docs/rulings.md` is that each date piece is written
  once "with their tests in `scheduler/tests/dates.test.ts`". No test names
  these three; the last two are reached only through other pieces that are
  tested.
- Better way: a test of each there. It waits with the other findings about
  the tests.

### The easier way, where the person sees it

**60. The version at the foot of Settings is typed by hand. Fixed, with
finding 64.** The line reads the app's name from `APP_NAME` and the version
from the app itself through `expo-constants` — the project's own, or the
binary's; with neither, the name stands alone rather than a made-up number.
As it was found:
- Where: `app/settings.tsx` line 341, "Daily Reminders v1.0". The project's
  version is 1.2.0, in `app.json`.
- Better way: the line reads the version from the app itself, through
  `expo-constants`, which is already installed, and the name from its one
  home (finding 64).

**61. At launch the app can draw in Light before it has read the saved
colors. Fixed.** The launch picture is held in `app/_layout.tsx` until
`preferencesReady` says the saved look is on, then let go, so the first page
seen already has the person's own colors. The look is always read to an
answer, so the picture cannot stay up for good. Not reachable by a Mac
test; the phone tries it. As it was found:
- Where: `ThemeProvider` in `constants/Themes.ts`, lines 353 to 388, whose
  own comment says "a dark-theme user may see a brief light flash on
  launch".
- What: the pages are drawn at once with the first-launch colors, and again
  when the saved ones arrive. The launch picture goes away when the pages
  are ready, and nothing holds it for the saved colors. Found by reading;
  not seen in use.
- Better way: the launch picture stays until the saved look has been read,
  so the first page drawn is already right. `preferencesReady` already says
  when that is, and `expo-splash-screen` is already installed.

### Done in more than one place

**62. The saved look is read by two copies of the same code. Fixed, with
finding 99.** `readSavedLook` in `constants/Themes.ts` reads the whole look or
none of it, and launch, a restore and a look that could not be saved all use
it. What was found:
- Where: `constants/Themes.ts`, the read at launch, lines 365 to 388, and
  `reloadPreferences` after a restore, lines 416 to 434.
- What: each reads the theme, the popup colors, Letters and Page, checks
  them the same way, and tells the phone which style its own pop-ups use.
  They share a fault: if a later read fails after the theme was read, the
  pages keep the old theme while the phone's pop-ups take the saved one.
- Better way: one function reads the whole look and hands back all of it or
  none, and launch and restore both use it.

**63. How far Letters and Page go is written in two files. Fixed, with
finding 69.** The limit is `LOOK_STEPS_EACH_WAY` in
`constants/theme-colors.ts`, named once beside the steps; the clamp and the
Settings buttons both read it. As it was found:
- Where: `clampLookShift` in `constants/Themes.ts` line 226, three steps
  each way; and the plus and minus buttons in `app/settings.tsx` lines 59,
  61, 67 and 69, with the 3 typed each time.
- Better way: the limit is named once beside the steps, and the buttons
  read it.

**64. Page names, and the app's own name, are typed by hand where
`constants/page-names.ts` already says them. Fixed.** The app's name is
`APP_NAME` there, which Home's title and every sentence that names the app
read; the typed page names — headers, Settings' rows, Helper's choices, the
Options sheet's fallback, the opening notice's last line, and the Monthly,
Quarterly and Yearly alert titles — read `PAGE_LABELS`. The backup file's
own `app` line reads `APP_NAME` too; nothing checks that line, so files made
under an older name still restore. Left as they are on purpose: Helper's
"Appointment" (the one thing, not the page), the User's Guide sentences, the
Daily and Weekly alert titles ("Daily Routine", "Weekly Chore" — their own
words, not page names), and "enable notifications in settings", which is the
phone's Settings. As it was found:
- What: the file says live screens read from it "so a visible rename is one
  change". Its entries for Settings, Scheduled Reminders, Backup & Restore
  and Options are read by nothing.
- The pages: `app/settings.tsx` lines 198, 303, 314 and 324;
  `app/reminders.tsx` lines 116 and 232; `app/backup.tsx` line 203;
  `app/item-edit.tsx` lines 496 and 680; `components/ScreenOptionsSheet.tsx`
  line 67; Helper's choices, `app/where.tsx` lines 51 to 55 and 63; the
  opening notice's last line, `scheduler/health.ts` line 105; and the
  Monthly, Quarterly and Yearly alert titles,
  `scheduler/translators/translate.ts` lines 539, 560 and 582.
- The app's name has no entry of its own; it is there only as Home's title.
  It is typed in `app/settings.tsx` lines 171, 179 and 341;
  `app/backup.tsx` lines 128 and 145; `app/item-edit.tsx` lines 232 and
  233; `components/CadenceListPage.tsx` lines 602 and 604;
  `components/PurchaseNotice.tsx` line 14; and `modules/backup-export.ts`
  lines 19, 43 and 74.
- Not part of it: Helper's "Appointment", the one thing rather than the
  page, and the User's Guide, which is sentences.
- Better way: the app's name gets its own entry, which Home's title reads,
  and each place above reads its name from the file.

**65. The gray behind a pop-up is typed in nine files, and the shadow on
the pictures in two. Fixed.** Both are the theme's now, in
`constants/theme-colors.ts`: the shade behind a pop-up is `popupShade`, read
by all nine, and the pictures' drop shadow is the whole of `iconShadow` —
the shadow itself on dark, none on light — spread on by the two pages, so
its numbers are written once. No hand-typed translucent color is left in
any page. As it was found:
- Where: the gray in `app/settings.tsx` line 573, `app/home.tsx` 565,
  `app/where.tsx` 100, `app/reminders.tsx` 353, `app/item-edit.tsx` 793,
  `components/ReminderLogPage.tsx` 254, `components/SnoozeSelector.tsx`
  101, `components/PurchaseNotice.tsx` 83 and
  `modules/options/holidays/holiday-dates-screen.tsx` 85. The shadow in
  `app/home.tsx` line 550 and `app/backup.tsx` line 295.
- What: the design says colors come from the theme, `constants/Themes.ts`.
- Better way: both are colors of the theme, read from there. Whether the
  nine pop-ups should also share one frame is finding 82.

**66. The dates file takes a moment two ways. Fixed.** The four pieces —
`dayKeyOf`, `isSameDate`, `dateText` and `weekdayDateText` — take a moment
as a number, like every other piece of the file, and every caller stopped
wrapping; the file asks the phone's calendar itself, in one place. Left as
they are, not the dates file: the engine's own pieces that pass date objects
between themselves, `unprocessedDays` and `controlWordOn`. As it was found:
- Where: `constants/dates.ts`. `dayKeyOf`, `isSameDate`, `dateText` and
  `weekdayDateText` take the phone's date object; the other pieces that
  take a moment take it as a number.
- What: the engine keeps its moments as numbers, so its callers wrap each
  one in a date object, and the four take it apart again at once: in
  `scheduler/health.ts`, `scheduler/missed-lines.ts`,
  `scheduler/remindersfor.ts`, `scheduler/leadmoments.ts` and
  `modules/reminder-items.ts`.
- Better way: every piece in the file takes a moment the one way, as a
  number.

**67. The User's Guide is kept twice by hand. Handed to the Guide rewrite.**
- Where: `docs/user-guide.md` and `constants/user-guide.ts`. The Helper
  questions are also in `app/where.tsx`, with a copy at the end of the
  document.
- What: compared by a script, the Guide's words are the same today, all 148
  pieces. Nothing checks it, so one can be changed without the other.
- Better way: the in-app words are the one source, and the document is made
  from them by a script that proves the two match, as `pending.docx` is
  made from `pending.txt`. Best done with the Guide rewrite, and carried on
  its list in `docs/guide-changes.md`, under "The guide kept in one place".

**135. The look's provider tells the phone its style in two places, and the
tool that speeds up drawing passes it over. Fixed, on the Mac.**
`setPhonePiecesStyle` in `constants/Themes.ts` is the one place that tells
the phone which style its own pieces use. It is called after the saved look
is read, and from the effect that follows each change of theme or pop-up
style. The compiler takes `ThemeProvider`. As it was found:
- Where: `ThemeProvider` in `constants/Themes.ts`: `reloadPreferences`, and
  the effect below it.
- What: each worked out the same sum, the app's theme when the pop-ups
  match the app and otherwise the phone's own setting. The first sat inside
  a try, a form the compiler does not handle, so it left the whole provider.
  Found by running the compiler over every file that draws; findings 93 and
  115 ran it over `components/` and `app/` only. Nothing slow was seen.
- Better way: one function at file level holds the sum, and both places
  call it.

### Left over

**68. Old colors, and a glow that is switched off. Fixed.** Patrick decided
the tuner page and the glow go for good: `theme-tuner.html` and
`constants/Themes-fallback.ts` are deleted, and the glow's three theme
entries and Home's shadow lines are out. As it was found:
- `constants/Themes-fallback.ts`, 77 lines, is read by nothing. Its page
  color on Light and its lettering on Dark are from before today's Middle,
  and it lacks 13 of the entries the theme now has.
- `theme-tuner.html` keeps its own copy of the colors by hand, with the
  same old page color and lettering (lines 202, 204 and 245). Copying from
  either file would undo today's Middle.
- The glow behind the Home tiles is at nothing in both themes
  (`constants/Themes.ts` lines 137 and 189), with three theme entries and
  four lines in `app/home.tsx` (541 to 544) still carrying it. The comment
  calls it Patrick trying no halo.
- Better way: the fallback file comes out. The other two are Patrick's to
  say: whether he still uses the tuner, in which case it takes its colors
  from `constants/Themes.ts`, and whether the glow is gone for good, in
  which case its entries come out.

### Tangled

**69. The colors file does four jobs. Fixed.** The two themes' colors and
the Letters and Page sums are now `constants/theme-colors.ts`, plain with no
React Native, and every page reads the `Theme` shape from there; the saving,
reading and live switching stay in `constants/Themes.ts`, which reads it.
The Mac tests reach the colors and the sums in
`scheduler/tests/theme-colors.test.ts`: the two themes hold the same things,
every color is a real color, every step of Letters and Page shows on both
themes and touches only its own colors, and the link follows the card
heading. As it was found:
- Where: `constants/Themes.ts`, 474 lines: the colors of the two themes;
  the sums that make them lighter and darker; saving and reading the
  person's choices; and handing the colors to the pages.
- What: the file loads React Native, so no Mac test can reach the colors or
  the sums, and none does. Run from a copy of the sums: every step of
  Letters and Page, on both themes, changes its color.
- Better way: the colors and the sums go in a plain file with no React
  Native, with tests that every step shows and that the two themes agree on
  what they hold; the saving and the switching stay in a file that reads
  it. Finding 63 is best built with it; 62 is fixed.

### Names and comments

**70. Comments that say the wrong thing, and one name. Fixed, on the Mac.**
The three `constants/Themes.ts` comments went with the split of finding 69:
the stale header and the record of past work are gone, and the typography
note now says the themes differ only in the weight of Home's title. The
`constants/page-names.ts` comment went with finding 64's fix: the record of
past work is out, and it says every live screen, sentence and alert title
reads from the file. The guide-words file's first line now names the Guide's
own page, and the design's **Home** passage points at `FIRST_OPEN_PARAGRAPHS`
instead of quoting it. The name `progressTrack` is now `logRowBorder`, the
line under a log entry. The two `constants/dates.ts` comments are true now.
`sameCivilDay`'s holds: the whole app was searched and no same-day check is
written by hand; the Edit page's hand-built "is the birthdate still to come"
reads `calendarDaysBetween`. The claim on turning a day of the month into the
day it comes on moved to a new form of the one helper, `dayThatExistsOn`,
which gives the calendar day; the Appointment's due moment, `datedDueOf`,
the cycle's set time in `leadmoments.ts`, a day of one's own in
`holiday-lists.ts`, the picker's month and year spins, and the Edit page's
`civilDate` all read it. `civilDate` now builds its moment with `timeOn`,
which closes the "day at a set time put together by hand" stray as well. As
it was found:
- `constants/Themes.ts` lines 6 to 17: the Settings choice of Light or Dark
  is still to be built, and the entries cover the Home page.
- `constants/Themes.ts` line 68: "the two themes deliberately differ" in
  their lettering. Only the weight of Home's title differs.
- `constants/Themes.ts` line 203: a record of past work, which
  tells a reader nothing about the code.
- `constants/page-names.ts` lines 4 to 7: one change renames a page
  everywhere (finding 64), with a record of past work.
- `constants/user-guide.ts` line 1: the Settings page reads the Guide's
  words. The Guide's own page, `app/user-guide.tsx`, does. The design, under
  **Home**, says the first-open pop-up's four paragraphs are "from the
  Settings page"; they are in the pop-up alone.
- `constants/dates.ts` line 194: every same-day check in the app reads
  `sameCivilDay`. The Edit page has one by hand, listed under "Seen in
  passing".
- `constants/dates.ts` line 242: every place that turns a saved day of the
  month into a date reads `dayThatExists`. The Appointment row does not,
  `scheduler/translators/translate.ts` line 612.
- The name `progressTrack` in the theme is the color of the line under a
  log entry, and nothing else.

### Patrick's to say, not a shortcut

**Some lettering on Light is faint against the page. Decided and fixed.**
Patrick decided it is made darker. The small headings, `pill`, keep their
teal at a darker depth, and the hint line's gray, `mutedText`, is darkened
the same way, both to small print's 4.5 to 1 against the page at Middle,
worked out in the same LAB sums the app's own steps use; a test holds the
4.5 to 1 condition rather than the exact colors. Not yet judged on the
phone. As it was found: the small headings
on Settings and Scheduled Reminders, and the gray hint line at the top of
each reminder list, were at less than 2 to 1 against the page at Middle. The
usual advice for small print is at least 4.5 to 1. Worked out from the
colors, not judged on the phone.

### Checked and kept

- Every name the app saves under is read from `constants/saved-names.ts`;
  none is spelled by hand anywhere else.
- Noon on a whole day, `noonOn`, and noon for a reminder with no time,
  `NO_TIME_HOUR`, are two different facts, and are kept apart.

## Part four — `components/`

Read on 2026-12-12; line numbers are as read then. Each finding was
checked by reading and by searching the whole app; where one was run, it
says so. Nothing was changed. TypeScript is clean and 770 of 770 tests
pass. Some of the places are in `app/` and `modules/`, found by following a
piece from `components/`; `app/` is still to be read whole.

### Faults: the app does the wrong thing

**71. A second tap on Done, before the tick shows, skips a whole cycle.
Fixed, on the Mac.** The rule is **A tap counts once** in
`docs/reminder-shape.md`. `modules/taps.ts` holds what a tap does to a
reminder, with its own tests, and the three doors in
`modules/reminder-items.ts` are the only way to it, for the list and the
alerts alike. Findings 47, 58 and 110 and half of 51 went with it.
- The finding said a Weekly only wrote a second log line. It did more: the
  second tap marked next week done and left this week not done. Checked by
  running the code as it was before the fix. That is fixed too.
- The same code had older faults, found by running the old and the new side by
  side, and fixed with it:
  - After a Done on a Monthly, Quarterly or Yearly, while the tick showed, the
    next date could count as already done, and its alert was not set. It
    happened when the next date fell earlier in its month than the saved day:
    the 31st before a shorter month, a weekday of the month such as the 3rd
    Monday, and a date Holidays moves to the day before.
  - After a Skip on one of the dated kinds, the next one's alert refused its
    Done, Skip and Delay.
  - The alert for the next one, when the last was missed and never answered,
    was taken to be for the missed one.
- A fault found beside it is finding 119, fixed too.

As it was found:
- Where: `markDone` and `markMissedDone` in `components/CadenceListPage.tsx`,
  lines 272 to 279, and the door they call, `markReminderDone` in
  `modules/reminder-items.ts`.
- What: the row still says "Done?" until the Done is saved, the scheduler has
  run, and the list is read again. A second tap in that time is a second
  Done. On Monthly, Quarterly, Yearly and Birthdays it moves the date on
  again, and the old date kept for un-checking is now the one in between, so
  un-checking does not bring back the right day. On every kind, two taps one
  after the other also write two log lines.
- Checked by running the app's own Done on the Mac with a stand-in for the
  phone. A Monthly due December 12: one tap, January 12; two taps, February
  12, and un-checking gives January 12. A Quarterly went from March to June,
  and a Yearly and a Birthday from 2027 to 2028. Two taps on a missed line's
  Done do the same. How long the gap is on the phone was not timed.
- An alert's buttons have the same fault on those four kinds. The tree is asked
  whether the alert's time is already dealt with, but it works that time out
  from the saved date (`alertFireOf` in `scheduler/tree.ts`, line 963), and
  the first Done has moved the saved date on. So the alert is taken to mean
  the next one. Checked by running: Done on the row and then Done on the same
  alert skips a cycle, and so does Done on the alert twice; its Skip and its
  Delay would act on the next one too. On Weekly, Daily and Appointments the
  alert is refused, as it should be. The app takes the alert off the phone
  after a Done, so this can happen only before that is finished.
- Better way: a Done says which time it is for. The row hands over the time it
  was showing, a missed line its own, and each alert carries the time it was
  set for, which is not always when it spoke, since a snooze moves that. The
  door refuses, inside the saved-list change, when that time is already dealt
  with, and writes the log only when the Done was taken; Skip and Delay ask
  the same question. Checked by running: after one Done, the time the row or
  the missed line had shown reads as dealt with on every kind. Asking
  instead about the time a second tap would mark does not work, because on
  the four dated kinds that is the next one. It is best built with
  findings 47, 51 and 58, which are the same function.

**119. On a Weekly, Done after a Skip marks next week. Fixed, on the Mac.**
The rule is **Skip finishes this time** in `docs/designed-implementation.md`,
and `rowFireOf` in `scheduler/tree.ts` now keeps to it. Found while finding
71 was built. As it was found:
- Where: `rowFireOf`, which says which time a row's Done is for, and passed
  over a skipped one.
- What: the design says Done is still there after a Skip and takes the place
  of Skipped. On a Weekly, flexible or not, the row's Done went to the next
  week instead: the tick showed and this week stayed skipped. On a Weekly
  that is not flexible, next week's alert then did not come. Daily and
  Monthly did as the design says.
- Checked by running: a Monday 5:00 PM Weekly skipped on December 14, then
  Done on its row at 5:10, was marked done for December 21.

**72. A birth year typed with two digits is saved as 20-something. Fixed,
on the Mac.** On a kind that keeps a year of birth, which the kinds' table
says, the box shows and asks for the year in four digits ("07/04/1945"),
a two-digit year is refused rather than guessed, and a birthdate still to
come stops Save. The words are Patrick's, approved as drafted; the typed
date is read by `typedDateOf` in `constants/dates.ts`, with its tests.
As it was found:
- Where: `parseDateText` in `components/DateTimeControl.tsx`, line 69, and the
  date box's own form, `formatDateMMDDYY`, lines 52 and 53.
- What: every two-digit year becomes 2000 and something. The box asks for
  MM/DD/YY, and the year arrows move one year a tap, so typing is the
  natural way to enter a birthdate. Nothing at Save questions a birthdate
  that has not happened yet.
- It also changes a right one: the box shows a person born in 1945 as
  "07/04/45", so mending only the day in that box makes the year 2045.
- Checked by running: "07/04/45" saved Mary Jones as born in 2045, and her
  row says "Jul 4, 2045". Typing 1945 in full is right.
- Better way: on a kind that keeps a year of birth, which the kinds' table
  already says, the box shows and asks for the year in four digits and does
  not take two, since 25 could be 1925 or 2025 and nothing is guessed. A
  birthdate still to come is not saved. The words the box uses to ask are
  Patrick's.

**73. On Holidays, a typed date that is not a real one is passed over, and
another date is saved. Fixed, on the Mac.** Save date hands nothing over
until the date is a real one the person has set: a holiday still showing
question marks opens with no date set, and Save date answers with words —
for no date yet, and for a red box — instead of saving. A day of one's own
is now a row whose draft has its own Save, as the Edit page has (Patrick:
the three typed-date places work one way), so it too saves nothing while
the box is red. All three give the one warning, kept with the other Save
messages in `components/save-messages.ts`, which closes the keyboard so
the red shows. The words that once stood under a day of one's own's box,
and the control's report of the red outline that fed them, are gone. Not
reachable by a Mac test; the phone tries it. As it was found:
- Where: `modules/options/holidays/holiday-date-row.tsx` lines 121 to 125, and
  `modules/options/holidays/page.tsx` lines 178 to 184.
- What: the control says when what is typed is not a real date, and leaves it
  to the page to stop the save. The Edit page does; these two do not listen.
  "Save date" keeps the date from before the typing. For a holiday showing
  question marks that is January 1, where the box starts, so a moon holiday
  mistyped as 02/30 is saved as January 1 for the whole app. Checked by
  running the app's own picker on the Mac: for the Start of Ramadan, 02/30/26
  typed and then "Save date" saved January 1, 2026, and the box had not
  turned red before the tap. With nothing typed, "Save date" saved January 1
  as well.
- On a day of your own, the date from before the typing stays, which on a new
  one is today. That half was found by reading, not run.
- Better way: the date is not handed over until it is a real one the person
  has set, so a page cannot forget to ask.

**74. A note on a "Missed" or "Skipped" log line replaces the word. Fixed,
with the rest of finding 51.** As it was found:
- Where: `components/ReminderLogPage.tsx` lines 144 to 147 and 179 to 181; the
  line's shape, `modules/history-log.ts` lines 27 to 36.
- What: what happened and the person's note are kept in one field, `what`. The
  note box opens with "Missed" already in it, and what is typed over it is all
  that is left. A late Done then cannot take the missed line back, because it
  looks for the word. A field for the note, `note`, is on every line, always
  empty, and read by nothing.
- Checked by running: a line "12/07 | 09:00 | Rent | Missed" with the note
  "was away" became "12/07 | 09:00 | Rent | was away", and a late Done left it
  there.
- Better way: the note goes in its own field, the line shows both, and the
  word is never the person's to overwrite. With finding 46.

**75. An open Log page writes its old copy over newer lines. Fixed, with the
rest of finding 51.** The page hears of each change to its log, so it needs
no reading of its own when the app comes back. As it was found:
- Where: `components/ReminderLogPage.tsx` lines 50 to 64.
- What: the page reads the log when it is opened and does not read it again
  when the app comes back to the front, as the list pages do. A note or a
  delete then writes the page's whole old copy back. A line written in between
  is lost: a "Missed" line from the morning roll, or a Done or Skip from an
  alert.
- Checked by running the same reads and writes in that order: the newer line
  was gone.
- The page also keeps its own copy of what a log line is, and its own reading
  and writing, where `modules/history-log.ts` has them.
- Better way: reading, adding a note, deleting one line and clearing all are
  each a change made in `modules/history-log.ts` to the latest log, through
  the one queue finding 51 asks for. The page only shows what it is handed,
  and reads again when the app comes back.

**76. Cancel on the time pop-up does not put everything back. Fixed, on
the Mac, with 83.** The pop-up keeps its own draft, and only Done hands a
time to the form, with which wheels set it, so Cancel has nothing to undo:
a Daily opened from no time stays at none, and the AM-or-PM mark is kept.
Daily's Set time no longer writes noon before opening. As it was found:
- Where: `components/DateTimeControl.tsx`, `finishSpinner`, lines 279 to 289,
  and the opening by itself, lines 299 to 305; `app/item-edit.tsx` lines 540 to
  546 and 566 to 585.
- What, first: on a Daily with no time, "Set time" sets 12 noon and then opens
  the pop-up. Cancel goes back to noon, not to no time, so the Daily is left
  with a time the person never chose. The design says Cancel "restores the
  time from when it opened", and the decision behind it, in
  `docs/handoff-history.md` at #102-new, says: "If the spinner opened from no
  time, Cancel goes back to none."
- What, second: Cancel restores the time but not which clock it was set with.
  Open the 24-hour pop-up, turn a digit, and Cancel: the form still counts the
  time as set on the 24-hour clock, so Save leaves out the AM or PM check.
  The other way round, it asks when it should not.
- Checked by running the app's own picker on the Mac; both happen.
- Better way: the pop-up keeps its own draft, and only its Done hands a time
  to the form. Cancel then has nothing to undo, and opening it need not set a
  time first.

**77. On the day of the spring clock change, a time from 2:00 to 2:59 in the
morning cannot be picked, and opening one changes it. Fixed, on the Mac.**
The time is held as an hour and a minute, apart from any day, end to end:
the control's time half, the Edit page's and Settings' pending time, and
the save form all speak `TimeOfDay`, and the dated kinds' time rides the
pending time rather than the picked date. The wheel sums live in
`constants/dates.ts`, with their tests. As it was found:
- Where: `components/DateTimeControl.tsx`, lines 219 to 235 and 338, with
  `app/item-edit.tsx` line 262.
- What: the picker holds a time of day as a moment on a real day, and on that
  one day the hour from 2 to 3 does not exist. Checked by running: a Daily
  saved at 2:30 opens on Edit as 3:30 that day, and Save would keep 3:30 from
  then on. The hour arrows step from 1:30 to 3:30, and down from 3:30 stay at
  3:30.
- Better way: the picker holds the hour and the minute as two numbers, apart
  from any day, as the saved reminder does.

### Not as the design says

**78. The shared list page asks whether it is Daily in nine places, where the
design says two. Fixed, on the Mac:** the page asks once and works one
description out of its kind — its rows, whose lines it draws, the row's
name, its when-line, and where a drag lands. A visitor is a row whose kind
is not the page's, asked one way, and the warning lines are asked of every
row, where only an Appointment has any. The design sentence now says once.
- Where: `components/CadenceListPage.tsx` lines 73 and 78, the two the design
  names; and 223, 413, 501, 648, 649, 656 and 662. Line 654 asks for
  Appointments by name.
- What: the design says the page asks "in two places": which rows it shows, and
  whose missed and "Coming up" lines it draws. The other seven are the row's
  label, its second line, its buttons, its tap, and which way a drag is saved.
  Whether a row is a visitor is also worked out two ways, by the table at 223,
  656 and 662 and by comparing the kinds at 243 and 502.
- Line 654 needs no kind: only an Appointment is ever given those lines.
- Better way: what is different about Daily is said once, in one description
  the page reads: its rows, its lines, its labels and its order. A visitor is
  a row whose kind is not the page's, asked one way.

### The easier way, where the person sees it

**79. The price on the notice is typed by hand. Fixed, on the Mac:** the
price comes from Apple with the purchase, ready to show in each country's
own money; the last price given is saved beside the paid fact, the
sentence and the button both show it, and it reads $9.99 — written once,
`STARTING_PRICE` in `modules/purchase-standing.ts` — until Apple has ever
given one (Patrick's decisions). As it was found:
- Where: `components/PurchaseNotice.tsx` lines 14 and 56, "$9.99" in the notice
  and on the button.
- What: Apple charges each country in its own money, and the purchase is open
  in every country, so outside the United States the notice names a price the
  person is not charged. A new price in App Store Connect would not reach it.
- Better way: the price is read from Apple with the purchase, which the
  installed purchase tool hands over ready to show, and the notice's one
  sentence and its button both use it. The words are the design's, so what the
  notice says when Apple gives no price is Patrick's.

### Done in more than one place

**80. Un-check is written in the page, not beside Done. Fixed, on the Mac.** What a
Done leaves on a reminder is listed once, in `modules/done-tick.ts`; Done, Un-check
and the clean-up all go by it. Un-check is `unchecked` in `modules/taps.ts`, with
its door, `markReminderNotDone`, beside Done's. Tested on every kind: after Done
and Un-check the reminder is as it was, but for when Done was last tapped, which
is kept on purpose. As it was found:
- Where: `confirmUndo` in `components/CadenceListPage.tsx`, lines 290 to 327.
- What: Done, Skip and Snooze each have one door in
  `modules/reminder-items.ts`. Un-check has none, and names the tick's fields
  itself, as `clearSpentTicks` in `scheduler/dailyreset.ts` lines 43 to 65 and
  `markedDone` do. The copies already differ: un-check leaves `doneOnDaily`
  behind. That does no harm today, since nothing reads it without a tick, and
  the next clean-up takes it off.
- Better way: the fields of a tick are listed once, Un-check is a door beside
  Done, and it and the clean-up take the tick off through that one list.

**81. The page header is written out on ten pages, and the copies have
drifted. Fixed, on the Mac:** one header, `PageHeader` in
`components/PageFrame.tsx`, with `HeaderButton`, `HomeButton` and one
`goHome`, used by all ten pages; Backup's OK now goes Home cleanly.
- Where: the header's shape, its Georgia title and its button lettering, in
  `components/CadenceListPage.tsx` lines 706 to 722,
  `components/ReminderLogPage.tsx` 198 to 214,
  `components/ScreenOptionsSheet.tsx` 128 to 144, and in `app/`:
  `settings.tsx`, `backup.tsx`, `calendar.tsx`, `reminders.tsx`,
  `user-guide.tsx`, `item-edit.tsx` and, its lettering only, `home.tsx`.
- What: compared by a script, the button lettering is the same on all ten and
  the title on the nine besides Home. The header sits 16 from the edge on
  Settings, Scheduled Reminders and the User's Guide, and 20 on the other six. The empty corner beside the title is made
  three ways: an empty ring on Settings, Calendar, New and Edit, and Log; an
  unseen ring on Home; and plain space on Backup, Scheduled Reminders and the
  Guide. Every page also hands `PageFrame` the same header color. Going Home is
  written by hand five times: `CadenceListPage.tsx` lines 546 and 547,
  `app/settings.tsx` 195, `app/calendar.tsx` 131 and 132, and the OK after a
  Replace and after a Merge, `app/backup.tsx` 77 and 94. The last two leave
  out closing the pages underneath, so the old Home and Settings stay open,
  unseen, under a second Home. Found by reading.
- Better way: one header beside `PageFrame`, handed its left button, its
  title and its right buttons, with one Home button, and used by all ten. Going
  Home is one function, which that button and Backup's OK both use. The
  header button draws its own lettering. Home hands over its own title, with
  the line under it, as the middle part.

**82. The pop-up's frame is written out nine times. Fixed, on the Mac:**
one frame, `Popup` with `PopupButton` in `components/Popup.tsx`, used by
the nine and by the time wheels. This answers the question finding 65 left.
- Where: the nine files finding 65 lists. Cancel and the solid button beside it
  are written out again in most of them.
- What: every block of looks in the app was compared by a script.
  - The gray and its spacing are the same in all nine.
  - The card is the same in five: Log, Snooze, Home, Edit and Settings.
    Where and the holiday dates add a limit of 90% of the height, Scheduled
    Reminders one of 80%, and the purchase notice takes its colors another
    way.
  - The title is the same in five: Log, Snooze, Home, Edit and Where.
  - Cancel is made four ways: Log and Edit; Home and Where, without the gap
    beside it; Settings, with a thicker edge and less room; and Snooze.
- Better way: one pop-up in `components/`, with the gray, the card, the title
  and its buttons, used by all nine and by the time picker. Whether the page
  behind is darkened, and whether it sits in the middle or at the bottom, are
  two things it is told, so the time picker needs no frame of its own.

**83. The time picker's two pop-ups are the same pop-up twice. Fixed, on
the Mac, with 76.** One pop-up, handed which wheels to show, and one way
of opening it. Moving it onto the app's one pop-up frame waits for
finding 82. As it was found:
- Where: `components/DateTimeControl.tsx` lines 449 to 472 and 473 to 518. The
  steps that open one are written three times, lines 263 to 269, 271 to 277 and
  299 to 305.
- Better way: one, handed the wheels to show, inside the pop-up of finding 82,
  and one way of opening it. With finding 76.

**84. A Birthday goes by two names in the pop-ups. Fixed, on the Mac.** Every
pop-up that names a reminder was searched out: eight. Delete and Delete missed
time on the shared list page now read the saved name, as Un-check, Snoozed, the
Snooze pop-up, the opening missed notice and Restore's left-out list already
did. The eighth, the details pop-up on Scheduled Reminders, titled itself by
the name written onto the phone's alert, which was the table's row name; at
Patrick's word the alert now carries the saved name (`itemNameText` is
`saved.label`), so that page's row and pop-up, and the app log's alert-set and
alert-off lines, all say it. The table's `nameOf` serves the page rows alone,
through `itemNameOf`. As it was found:
- Where: `components/CadenceListPage.tsx`. Delete and a missed line's Delete ask
  by the row's name, lines 442 and 464, "Mary Jones · Jul 4, 1945". Un-check,
  the Snooze pop-up and "Snoozed" use the saved name alone, lines 291, 344 and
  693.
- Better way: one name for a reminder in every pop-up. Which of the two is
  Patrick's to say.
- Decided (Patrick): the saved name alone, "Mary Jones", since the
  reminder's own line carries the rest.

**85. Small copies. Fixed, on the Mac.** Two were done with the control's
rework: the typed date is read, and the date and the padded time are
written, by `constants/dates.ts` (`typedDateOf`, `typedDateText`,
`paddedTwelveHourTime`). The rest went with the cleanup piece: the one
swipe (`components/SwipeDelete.tsx`, with finding 88), the shared
lettering (`components/lettering.tsx`), the chip and the option card
(`components/OptionPageParts.tsx`), the header bands on
`rotateToFillStyle`, the bottom-edge room (`useBottomEdgeRoom`), the row
buttons, the keep-the-old-answer line, and the pop-up's Skip from the
button catalog. As it was found:
- The date picker's own check that a typed day exists: see finding 3.
- A date as 07/04/45 and a time as 02:05 PM are written in the control, lines
  52 to 59. The ruling is that how the app writes a date or a time is in
  `constants/dates.ts`.
- The Snooze button, the Done button and the Delete behind a swipe are each
  written twice in `components/ReminderItemRow.tsx`, for a row and for a missed
  line, and the swipe a third time in `components/ReminderLogPage.tsx`.
- Turning the header on its side is written three times in
  `components/PageFrame.tsx`, lines 35 to 39, 144 to 148 and 168 to 170;
  `rotateToFillStyle` is the one function for it, and the two bands do not use
  it.
- The rounded choice buttons in `components/OptionPageParts.tsx`, lines 59 to
  69, are written again on the Edit page (`recurBtn`, `app/item-edit.tsx` line
  779) and as No time in the picker (line 563).
- "Skip" in the Snooze pop-up, `components/SnoozeSelector.tsx` line 84, is
  typed, where the button catalog has the word and the pop-up's other choices
  read theirs from it.
- The row's label is chosen the same way twice, `CadenceListPage.tsx` lines 501
  and 648, and "keep the old answer when nothing changed" is written five
  times, lines 191 and 230 to 256.
- The room under the last row for the phone's bottom edge is worked out the
  same way on the list and on the Log, where `PageFrame` already does
  Android's half.
- The steps that hold the newest of what a page hands in, so a drag in progress
  calls the right one: `components/ReminderItemRow.tsx` lines 68 to 75, and
  `app/home.tsx` lines 69 to 78 and 118 to 119.
- Four looks, each written the same in two files: the card an option sits in
  (`components/OptionCaseBody.tsx` line 51 and
  `components/ScreenOptionsSheet.tsx` line 146); the words of an empty list
  (`components/ReminderLogPage.tsx` line 216 and `app/reminders.tsx` line 298);
  the label over a box on the form (`components/DateTimeControl.tsx` line 526
  and `app/item-edit.tsx` line 765); and the label in a pop-up
  (`components/ReminderLogPage.tsx` line 268 and
  `components/SnoozeSelector.tsx` line 120).

### Left over

**86. The typed 24-hour box is gone, and the code, the design and two
warnings still speak of it. Fixed, on the Mac.** It all came out, the two
warnings with it; the design says a time is set with the spinners only,
and the guide's typed-time passages are noted in `docs/guide-changes.md`
for the rewrite. As it was found:
- Where: `components/DateTimeControl.tsx`: `onTimeTyped` and `onTimeBlur`,
  lines 326 to 341 and 356 to 364, which nothing calls, and with them
  `parseTimeText`, `timeFocused` and the time box's red edge.
- What: the box became a button that opens the digit spinner, so a time can no
  longer be typed or be wrong. Settings' "The typed time is not a real one"
  (`app/settings.tsx` lines 137 to 140) and the Edit page's check on Daily and
  Weekly (`app/item-edit.tsx` lines 432 to 436) can never come up.
- The design names "the 24-hour box or the digit spinner" as two ways of
  setting a time, and speaks of "the typed 24-hour box" under **Log**. So do
  `docs/user-guide.md` line 284 and a comment in `constants/dates.ts`, line 300.
- Better way: it all comes out, and the design says what the box does now.

**87. Parts nothing uses. Fixed, on the Mac.** Each came out, and three
more found beside them in the same files: an unused write helper on the
list page, unused fields saved when a drag starts, and the Edit page's
validity flag named as if it covered the time, renamed `typedDateValid`.
The control's date-only mode looked unused too; the TypeScript check
caught the Holidays pages using it, and it stays. As it was found:
- In `components/DateTimeControl.tsx`: the optional date, `optionalDate`,
  `dateSet` and `onClearDate`, left from To-Do. No page hands them over.
  `formatDateMMDDYY` and `formatTime24` are offered to other files, and none
  takes them.
- In `components/ScreenOptionsSheet.tsx`: `warning`, which the one caller never
  hands over, and `onClose` beside `onDone`, which it hands the same thing.
- In `components/CadenceListPage.tsx`: an older way of finding the row under the
  finger, by the rows' average height, lines 390 to 399, kept for when a row's
  place is not known; and `rowHeights`, which holds the height `rowSlots`
  already has. The design describes only the row's place.
- Better way: each comes out.

**88. The swipe comes from a piece its maker has retired. Fixed, on the
Mac:** the one swipe row of finding 85 is `components/SwipeDelete.tsx`,
built on `ReanimatedSwipeable`; tried on the Mac only, so the phone tries
the swipes. As it was found:
- Where: `Swipeable`, `components/ReminderItemRow.tsx` line 15 and
  `components/ReminderLogPage.tsx` line 15.
- What: the installed version marks it as replaced by `ReanimatedSwipeable`,
  which is installed with it. It works today.
- Better way: the one swipe row of finding 85 is built on the new piece, before
  a later Expo step takes the old one away.

### Tangled

**89. The list page asks the engine up to nine separate questions about each
reminder, every two seconds. Fixed, on the Mac:** `rowShownAt` in
`scheduler/shown-on-date.ts` answers everything a row shows from one
translation at one moment, the Skipped and Snoozed words moved in beside
the row's other lines, and the page keeps the one answer in one store. New
Mac tests prove the one answer agrees with the single questions.
- Where: `look` in `components/CadenceListPage.tsx`, lines 219 to 260.
- What: each question translates the reminder again and reads the clock for
  itself, so one row's answers are not all of the same moment. It is not slow:
  run on the Mac, one look at 60 reminders takes under two thousandths of a
  second. The page also keeps the answers in four separate stores, matched up
  again by hand when a row is drawn.
- Better way: the engine hands back everything a row shows, worked out once,
  for one moment, from one translation, and the page keeps that one answer.

**90. A pop-up is taken down and put up again each time its page draws.
Fixed, on the Mac:** a pop-up now keeps its slot from open to close, one
not showing registers nothing, and the cover numbers itself from React.
- Where: `components/Cover.tsx` lines 12 to 21 and 37 to 45.
- What: the frame around the app is redrawn whenever a page holding a pop-up
  draws, even one that is not showing. And of two showing together, the one
  whose page drew last goes on top, so the order rests on when pages happen to
  draw. The time pop-up over Settings' own pop-up comes out right, since it
  always draws second. Found by reading; nothing wrong was seen.
- Better way: a pop-up keeps its place from when it opens to when it closes,
  and one that is not showing registers nothing.

**91. The picker's arrows are made again at every tap. Fixed, on the
Mac.** The arrow pair is its own piece at module scope, with its own
styles. As it was found:
- Where: `Stepper`, made inside `DateTimeControl`, `components/DateTimeControl.tsx`
  line 368. The code checker reports it at all ten places it is used.
- What: each change makes a new kind of piece, so every arrow on the form is
  taken away and replaced while the finger is still on one.
- Better way: it is its own piece, outside the control.

**92. Asking Apple about the purchase is the notice's job. Fixed, on the
Mac:** the one opening sequence asks — `askApplePurchase`, fired first
and not waited on — at launch and at every return, and the notice only
shows. As it was found:
- Where: `components/PurchaseNotice.tsx` lines 25 to 31.
- What: the pop-up is what asks Apple at launch and at each return to the app,
  with its own watch on the app coming forward. Take the pop-up out and the app
  stops asking. The design gives launch and return to one opening sequence, in
  the root file.
- Better way: the opening sequence asks, without waiting on the answer, and the
  notice only shows.

**93. The tool that speeds up drawing passes over the list page, the reminder
row and the pop-up cover. Fixed, on the Mac:** the small piece is `useNewest` in `components/newest.ts`, set
after the drawing; the row, Home's badge and the pages' holders use it, and
the sliding goes through the animation tool's own get and set. The cover
went with finding 90. On the list page a drag, as the page draws it, is one
state, `DragShown`: the row held, where it started, the place it is over and
its height, taken when the hold begins. The page reads no holder while
drawing, and the compiler takes it. The list page outlines the row named in
its `highlight` from its first drawing, read as the page opens; a page sent
to show a reminder opens fresh. The Options sheet's contents,
`SheetContents` in `components/ScreenOptionsSheet.tsx`, are made each time
the sheet opens, so each opening starts on the case named in `startId`, or
on the list, with no explanation showing. The code checker gives nothing on
either. As it was found:
- Where: the main part of `components/CadenceListPage.tsx`, `ReminderItemRow`
  in `components/ReminderItemRow.tsx`, and `Cover` in `components/Cover.tsx`.
  The React compiler is turned on in `app.json`. It spares a piece from being
  drawn again when nothing it shows has changed, and leaves alone any piece
  that breaks its rules.
- What: checked by running the compiler over all of `components/`. It takes
  every piece but these three. The list page and the row change things they
  hold while they are being drawn, the row also sets its sliding in a way the
  compiler does not allow, and the cover numbers itself from a count shared
  by the whole file. They work, and nothing slow was seen; they only go
  without the help.
- The code checker gives 30 reports on `components/`. Sixteen are the list
  page and the row breaking these same rules. Ten are finding 91 and two are
  finding 86. The last two, `components/CadenceListPage.tsx` line 178 and
  `components/ScreenOptionsSheet.tsx` line 41, are a page that draws and then
  at once changes itself and draws again.
- Better way: one small piece holds the newest of what a page hands in, set
  after the drawing, and the row and Home both use it (finding 85); the row's
  sliding is set through the animation tool's own `get` and `set`; and the
  cover takes its number from React. Tried on copies outside the project, and
  the compiler then took the row and the cover; they were not run on a phone.
  The list page's own change was not tried. The Options sheet's contents are
  made when it opens, so they start fresh.

### Names and comments

**94. Comments that record past work, or say the wrong thing. Fixed, on
the Mac.** The control's share was done with its rework: its header states
the rules that hold now, and the stale notes went with the code they
described. The Bridge comment went with the cleanup piece: it now says the
strip sits between a page's header and its content unless the page
declines it, as the calendar does. The half second in which the wheels
will not open again is kept, marked at the guard as having no recorded
reason; only the phone could prove it safe to remove. As it was found:
- `components/DateTimeControl.tsx` lines 8 to 44 are a history of the control by
  session, with rules that no longer hold: the typed time box, To-Do, and pages
  the app no longer has. So are the notes beside its settings, lines 87 to 115,
  and its sizes, 529 to 536.
- `components/Bridge.tsx` line 4 says the strip is on every page. Calendar has
  none, on purpose.
- The half second in which the time pop-up will not open again,
  `components/DateTimeControl.tsx` line 280, has no reason given.
- A log line's fields were named `sched` for the reminder's name and `actual`
  for the time (`modules/history-log.ts` lines 30 and 31). **Fixed,** with
  the rest of finding 51.

### Patrick's to say, not a shortcut

- **Un-checking a Done leaves its line on the log.** Done on a pill by
  mistake, then un-checked, still reads as taken on the log, and doing it
  again writes a second line. **Answered: it stays.** A log keeps every line
  until the person clears it (Patrick).
- **What has to wait after the free month.** The design says adding and
  changing wait, and Done and Snooze still work. In the code, un-checking a
  Done, deleting a reminder, deleting a missed line and reordering all wait
  too, and bring up the notice. The design names none of them. **Answered:
  only adding, changing, Replace and Merge wait; everything else keeps
  working** (Patrick). Written in the design under **The free month**, and
  the four no longer ask, on the Mac.
- **What the empty corner beside a title shows:** see finding 81.

### Checked and kept

- The date arrows turn a month or a day over within the same year, a wheel and
  not a move through the calendar, so `monthAhead` in `constants/dates.ts` is
  not their home. They read `daysInMonth` and `dayThatExists` from there.
- The sideways header is decided by the screen's shape, and which side it sits
  on by the phone's turn. They are two facts, each read in one place.
- The Options sheet and the option pages name no kind and no option.

## Part five — `app/`

Read on 2026-12-12; line numbers are as read then. Each finding was
checked by reading and by searching the whole app; where one was run, it
says so. The runs used the app's own pages on the Mac, with a stand-in for
the phone and for its storage. Nothing was changed. TypeScript is clean and
770 of 770 tests pass.

### Faults: the app does the wrong thing

**95. Save on Edit puts back the reminder as it was when the page opened.
Settled: the alert stays off the Edit page.**
- Where: `persist` in `app/item-edit.tsx`, lines 373 to 403, and
  `assembleFormItem` in `modules/assemble-form-item.ts`, line 88, which
  starts from the copy the page read when it opened.
- What: anything saved on that reminder while Edit is open is lost at Save: a
  Done, Skip, Snooze or OK tapped on its alert, and a missed day written by
  the morning roll. The design says each change "reads the latest list,
  applies one change".
- Checked by running. A Monthly due December 12, with Edit open: Done on its
  alert moved it to January 12. A word added to the note and Save put it back
  to December 12, not done, while the log still says it was done. A Weekly
  lost its Done the same way, and a Daily with "Hold it until I delete it"
  lost its missed day.
- Settled with Patrick by the rule for an alert that comes due while Edit is
  open, in `docs/designed-implementation.md` under **New and Edit**. Built.
- Save itself is left as it is, so three rare ways remain: the person goes
  to the notification list and answers an alert there; an alert is answered
  while the phone is locked or another app is in front, with Edit left open;
  and the app marks a missed day as it comes back to an open Edit page.
- A new date picked on Edit stands when a Done lands before Save, as it does
  now. Patrick tried it on his phone: the date he picked was on the line.

**96. Replace from Backup cannot mend a damaged list. Fixed, with finding 97.**
- Where: `applyReplace` in `app/backup.tsx`, line 64, through `change` in
  `modules/reminder-list-storage.ts`, lines 57 to 61.
- What: Replace goes through the door every change uses, which stops when the
  list on the phone cannot be read. Replace has no use for the old list, but
  it stops too. So the one time a person needs the backup most, it says
  "Restore failed", and trying again does the same.
- Checked by running: with the saved list cut short and a good backup, Replace
  failed and the damaged list was still there. How a list would come to be
  damaged was not found.
- Better way: Replace writes the new list through the same queue without
  asking for the old one, as part of finding 97's one restore. The warning on a list page that cannot be read can
  then name it as the way back.

**97. After Replace, the alerts are set by the phone's old reminder times.
Fixed, with findings 96, 98 and 113.** Everything is saved first, and the
alerts are set once after it. How it works is in
`docs/designed-implementation.md` under **Backup**. The better way below, a
restore written down whole and finished at the next opening, is not used: a
restore is over before anyone could leave it, and when a save fails, Replace
again puts it right (Claude's recommendation, Patrick agreed). What was found:
- Where: `applyReplace` in `app/backup.tsx`, lines 64 to 70.
- What: the list is replaced and the alerts are set first. The morning, midday
  and evening times and the typed holiday dates come from the file after
  that, and nothing sets the alerts again until the app is next opened or
  comes back to the front. The comment there says "every reminder sees them
  at once".
- Checked by running: a backup with the morning time at 6:30, put on a phone
  at 8:00. The "Morning of" alert was set for 8:00, and for 6:30 only after
  the next opening. On a new phone, that is the first thing a person does.
- The same steps can also stop halfway. Each thing is saved by itself, so a
  save that fails, or the app being closed in the middle, leaves some of the
  backup on the phone and some of the old. The message says "Your data may be
  incomplete". Changing only the order would leave that as it is. So would
  saving everything in one call: the phone's storage puts a long value in a
  file of its own, so one call can also be half done (read in the storage
  library's own iPhone code).
- Better way: the backup is first written down whole, under one name, which
  either happens or does not. Then everything in it is put in place, the mark
  is taken away, and the alerts are set once, from all of it. An opening that
  finds the mark still there finishes the restore before anything else. One
  piece of work with findings 96, 98 and 113.

**98. Replace from an older backup calls every day since then missed. Fixed,
with finding 97.** A restored list starts from the day Replace was tapped
(Claude's recommendation, Patrick agreed). Merge's rule went with it.
- Where: `app/backup.tsx` line 66, and `replaceLastRolledDay` in
  `scheduler/last-rolled-day.ts`. This answers the first entry under "Seen in
  passing".
- What: the backup's own day comes back as the day the list was last rolled.
  The next opening then checks each day since the backup was made. The person
  was using the app on those days, but their Dones are not in the file.
- Checked by running, with a backup 40 days old and a full log of 50 Dones:
  at the next opening a Daily with "Hold it until I delete it" had 40 missed
  days, and its log held 40 "Missed" lines and 10 of the 50 Dones. The
  Replace message says the notes about missed reminders "will come off".
- Merge has a rule of its own, to take the backup's day only when this phone's
  list has never been rolled (`mergeLastRolledDay`). It can never run: the
  merge rolls the day first, so there is always a day saved. Checked by
  running.
- Better way: a restored list starts from today, and a backup does not carry
  that day. The design says it rides in the backup, so this is Patrick's to
  say. If it goes, Merge's rule goes with it.

**99. A save that fails says nothing. Fixed, on the Mac.** How it works is in
`docs/designed-implementation.md` under **A save that fails**. Two places this
finding missed are fixed with it: the look in Settings, and Apple's saved
answer about the purchase, which could stop the first tap on a change. Part of
the better way below is not used: an alert's tap is still written down before
its work. The iPhone does not hand a tap back once the app has been closed, so
writing it after would bring nothing back, and a Snooze or Delay handled twice
can move the reminder a second time (checked by running). Home's first pop-up
stays quiet, since it only comes again. A tap on an alert's own words, which
opens its page, and the four pages that could not say so are finding 100. What
was found:
- Where: Save on Edit (`app/item-edit.tsx` lines 421 and 729); a reminder time
  and the person's name on Settings (`app/settings.tsx` lines 136 to 147 and
  149 to 158); a holiday date (`holiday-date-row.tsx` line 105); a change on
  the Log (`components/ReminderLogPage.tsx` line 63); the order of Home and
  its first pop-up (`app/home.tsx` lines 310, 319 and 324); every change on a
  list page (`writeItems` in `components/CadenceListPage.tsx`, lines 264 to 269,
  and the Done, Snooze, Skip and reorder beside it); and an alert's buttons
  (`app/_layout.tsx` lines 295 to 297).
- What: when the saved thing cannot be read or written, no words come up.
  Restore is the only change that speaks.
- Checked by running: with the list unreadable, Save on Edit left the form
  where it was, Save on a Settings time left its pop-up open, and Done on a
  row and on an alert did nothing, all with no message. A name that could not
  be saved said nothing either. The holiday date, the Log and Home were found
  by reading.
- When the list can be read but not written, the reminder stays as it was and
  nothing goes on the log. Checked by running.
- On an alert it is worse. The tap is written down as dealt with before its
  work is done (`persistedResponseChecker` in `scheduler/opening.ts`, lines
  123 to 126), so a Done that fails is not tried again, and the person has
  seen the alert go.
- Better way: the one door for a change says so when it fails, in one
  message, so no page has to remember to, and the saves that are not the list
  use the same message. An alert's tap is written down once its work is done,
  which is safe because a tap handled twice changes nothing the second time
  (finding 71).

**100. Four pages show a list that could not be read as an empty one. Fixed, on
the Mac, with finding 102.** The reader that hid the failure is out, and a read
that failed has no items, so the TypeScript check stops a page that does not ask.
How it works is in `docs/designed-implementation.md` under **Saved-list
boundary**. A tap on an alert's own words does not use the better way below: it
opens the reminder's page from what the alert carries, and the page says so. As
it was found:
- Where: `loadReminderItems` in `modules/reminder-items.ts`, lines 95 to 98,
  which hands back an empty list when the read fails. Used by Edit
  (`app/item-edit.tsx` line 250), Calendar (`app/calendar.tsx` line 114),
  Holiday Dates (`holiday-dates-screen.tsx` line 37) and Scheduled Reminders
  (`app/reminders.tsx` line 78), which has the same fault in reading the
  phone, lines 82 to 87.
- Since finding 99 was fixed, Done, OK and the alert's other buttons no longer
  use it, and say so when the list cannot be read. A tap on an alert's own
  words and the New Year notice still use it.
- Five other places used it: Done and OK (`modules/reminder-items.ts` lines 182
  and 258), an alert's tap and its buttons (`app/_layout.tsx` lines 228 and
  262), and the New Year notice (`new-year-notice.ts` line 32). Each took the
  empty list to mean the reminder is gone, and did nothing.
- What: the design says "A failed read is unknown, not empty". The list pages
  do as it says. Calendar shows an empty month. Holiday Dates says "Every
  ticked holiday has its date." Scheduled Reminders, when the
  phone does not answer the first time, says "0 reminders set" and "Your phone
  is not holding any reminders", where its own comment says it must not read
  as "everything has gone".
- Edit opens blank, under the title Edit. If the read failed only for that
  moment, a name typed and Save puts a new, nearly empty reminder in place of
  the real one. Checked by running: a Weekly came back with only its name and
  a time of noon. The other three pages were run as well. A read failing for
  a moment was not seen in use.
- Better way: the reader that hides the failure comes out, so every user is
  handed it. One warning, `components/ReadFailure.tsx`, is shown by all the pages, and
  a tap that could not be carried out says so as in finding 99. Edit does not
  open a form for a reminder it did not find.

**101. The first pop-up a person sees cannot be scrolled. Fixed, on the
Mac.** The one pop-up frame, `components/Popup.tsx`, now caps its card at
the screen and scrolls the words, with the title and its button pair kept
in view, so no pop-up has to remember to. The per-page scrolls and height
limits came out of Helper, Scheduled Reminders' details, Feedback and
Holiday Dates. The purchase notice's own three buttons sit among its
words, so at the biggest sizes they are reached by scrolling. Layout is
not reachable by a Mac test; the phone tries it (Built & To Be Tested 22).
As it was found:
- Where: `app/home.tsx` lines 407 to 423.
- What: the five paragraphs and "Got it" are in a plain box. The writing
  follows the phone's text size. At the normal size it fits. Two sizes up, it
  is taller than a small iPhone, and taller than a larger one turned on its
  side; at the biggest sizes it is too tall for any iPhone. "Got it" is at the
  bottom, so it can be off the screen, with nothing else to tap. Worked out
  from the words and the phone's own letters, not seen on a phone.
- The purchase notice is long too and has no scrolling
  (`components/PurchaseNotice.tsx` lines 46 to 76). Helper's does scroll.
- Better way: the one pop-up of finding 82 keeps its buttons in view and
  scrolls its words, so no page has to remember to.

**102. Calendar does not read again when the app comes back. Fixed, on the Mac,
with finding 100.** It goes further than the better way below: a page showing the
reminders also hears of each change as it is saved, as the Log does. As it was
found:
- Where: `app/calendar.tsx` lines 112 to 116.
- What: it reads the list when the page is opened. The list pages and Scheduled
  Reminders also read when the app comes back to the front. With Calendar
  left open, a Done on an alert or a new day is not shown until the page is
  left and opened again. Found by reading.
- Better way: "read when the page comes up, and when the app comes back" is
  written once, and the list pages, Calendar and Scheduled Reminders all use
  it. The Log does not need it (finding 75).

**103. Two taps on Save ask about a backup twice. Fixed, on the Mac.**
One guard at the one save door: while a save is under way, or has
succeeded and the page is leaving, another tap does nothing. As it was
found:
- Where: `app/item-edit.tsx`, `persist`.
- Checked by running: two quick taps on Save for a new Daily with no time saved
  one reminder, as it should, and put up "Back Up Daily Reminders?" twice.
- Better way: Save takes one tap until it has finished.

### Not as the design says

**104. Save asks about AM or PM when the time was not touched. Fixed, on
the Mac.** The form keeps how its time came to be on this visit — left as
the page opened it, the 12-hour wheels, or the 24-hour box — and the
check is asked only for the wheels, and on a new reminder saved still at
its opening noon (Patrick's decision, in the better way below). The rule
is written at **Picking a time or a date** in
`docs/designed-implementation.md`. As it was found:
- Where: `app/item-edit.tsx` lines 186 and 405.
- What: the design says the pop-up comes "when the time was last set with the
  12-hour spinner", and not after the 24-hour one. The form starts every time
  as if the 12-hour one had set it. So opening a reminder to add a note asks
  about AM or PM, each time, and so does one that was set on the 24-hour
  clock.
- Checked by running: a note added to a Monthly, and Save asked.
- Better way: Edit asks only when the 12-hour spinner was used on this visit. A
  new reminder still at its noon asks, as Patrick decided for Appointments.

**105. The form asks each kind by name, where the design says to ask the
table. Fixed, on the Mac.** The form opens, checks and draws from the
table's own words: the day chips from the date code, one time control and
one date-with-time control from the two codes, the step chips, the
before-chips, the date line's label, the Name box's suggestion and Daily's
roomy spacing each from the kind's row — the last three are new table
fields. What he sees change: the date line on Monthly, Quarterly and
Yearly says "Due Date", the table's word, instead of the typed "First Due
Date". Kept, with its reason: a Daily with no time forgets it (Set time
comes back) where a Birthday's cleared time stays dulled in its boxes, so
the form holds those two absences as the two different facts the control
shows. As it was found:
- Where: `app/item-edit.tsx`, where the eight kinds' names are written about
  70 times: what each kind opens with (lines 260 to 329), whether a time is
  set (89 to 101), which check Save makes (432 to 441), and which controls are
  drawn (524 to 666).
- What: the design says the pages ask "never the kind's name". What Save
  writes is already asked of the table. What the form opens with and shows is
  the same fact, said again by hand: the day, the time, whether the time can
  be left off, and the before-chips.
- "First Due Date" on Monthly, Quarterly and Yearly is written on the form,
  line 604, where the design says the date line comes from the table and is
  Due Date when left off. After a Done it is not the first one either.
- The form's time is kept in two places, one for Daily and Weekly and one for
  the rest, which is why each group has its own control and its own check.
- Better way: the form opens, checks and draws from the same two words the
  table hands Save, for the date and for the time, with one date and one time.
  With findings 44, 76 and 77, which change the same control.

**117. With notifications turned off, a launch does not tell of a missed
reminder. Fixed, on the Mac.** The separate "Permission Needed" pop-up is
out, with the switch that held the one notice back on the first launch: every
launch now shows the one notice, whose own first words say notifications are
off, with the missed reminders under them. As it was found:
- Where: `app/_layout.tsx` lines 113 to 118 and 148 to 154.
- What: the design says "On launch and on every return to the front, a popup
  speaks if a reminder did not reach you". When the phone refuses
  notifications, the launch says "Permission Needed" and leaves that pop-up
  out. The comment there speaks of "a denied first launch", but it is so at
  every launch. The missed reminder is told of at the next return to the
  front. Found by reading.
- Better way: the launch shows the one notice, which already has its own words
  for notifications being off and puts the missed reminders under them. The
  separate "Permission Needed" comes out.

### The easier way, where the person sees it

**106. Back from Edit builds the page again, and the place in the list is
lost. Fixed, on the Mac.** Cancel, Back and Save go back to the page
underneath, which was never taken down, so a list keeps its place and
Calendar keeps its month and its open day; from Helper, Save still goes to
the item's own page. The five facts, `pathFor` and `returnTo` on the Edit
road are out. The rule is under **New and Edit** in
`docs/designed-implementation.md`. As it was found:
- Where: `goBack`, `afterSave` and `pathFor` in `app/item-edit.tsx`, lines 111
  to 140 and 206 to 228.
- What: Edit opens on top of the list. Cancel, Back and Save all clear every
  page and put up a new one, so a long list comes back at its top and not
  where the person was. Calendar needs five facts handed through Edit and
  back, only so it can be built again on the right month and day
  (`app/calendar.tsx` lines 80 to 110 and 144 to 158). Found by reading.
- The history tells of the same thing being taken out of another page, since
  going back is "what the rest of the app does".
- Better way: Cancel and Back go back to the page underneath, which is still
  there as it was. Save does too, except from Helper, where it goes to the
  item's own page as designed. The five facts and `pathFor` then come out.

**107. A reminder's details say "It has not come due yet", every time.
Fixed, on the Mac.** Patrick's word: the details say when it fires in one
section, the moment alone — "Friday, August 21 at 4:15 PM". "Last due",
"Next due", "Once, on" and the does-not-repeat sentence are out, and so is
the last-due arithmetic nothing reads now. The design's Scheduled Reminders
section says it. As it was found:
- Where: `app/reminders.tsx` lines 194 to 214, and `lastDueTime` in
  `scheduler/queueview.ts`, lines 75 to 77.
- What: every alert is now one moment, still ahead, so "Last due" can only give
  that answer, "When it fires" and "Next due" give the same moment, and "It
  does not repeat" is said of every one, a Daily's included. They are left
  from when the phone repeated alerts by itself.
- Better way: one line, when it fires. The design lists "last due, next due",
  so the words are Patrick's.

**108. Words on the Backup and Settings pages that are not right. Fixed, on
the Mac, each at Patrick's word.** The Backup intro says "To bring it back,
tap Replace or Merge, then pick the file you saved with Export Backup."; the
what-Replace-brings list is said once, in the Replace question, with the
typed holiday dates added (his word: don't repeat the list); "Save or restore
all your data" stands as it is, no in-between wording, because the logs join
the backup soon (his word, noted at What's Next 5); the morning time's line
says "Used by "Morning of" alerts"; and the Letters and Page steps end at
Lightest and Darkest, so every tap is seen to land. As it was found:
- `app/backup.tsx` line 214: "Choose, replace, or merge to pick a file." It
  means: choose Replace or Merge, then pick a file.
- Line 135: a backup from a newer version of the app is told "That file is
  from an older backup." Checked by running. This one is fixed, with finding
  113: it says the file was made by a different version.
- Lines 165 and 215 to 217 list what a backup brings back and leave out the
  typed holiday dates, which it does bring back.
- `app/settings.tsx` line 315, "Save or restore all your data": the logs are
  not in a backup.
- Lines 281, 288 and 295 say what each time is used by, "appointment alerts";
  Birthdays use them too.
- `app/settings.tsx` lines 35 to 41: Letters and Page have three steps each
  way and two words. The second and third steps both say "Lighter", or both
  "Darker", so the last tap changes the look and not the word.
- Better way: each is put right; the words are Patrick's.

**118. A Monthly on the 31st, moved to April 30, is saved as the 31st.
Fixed, on the Mac.** The form hands Save whether the date was set on this
visit; a picked date means the day it shows, and one left alone keeps the
series' own day (Patrick's decision, in the better way below). The rule is
written under **New and Edit** in `docs/designed-implementation.md`, with
two tests holding both halves. As it was found:
- Where: `seriesDayOf` in `modules/assemble-form-item.ts`, lines 35 to 42, used
  by `app/item-edit.tsx`.
- What: the form shows a short month's last day, April 30, for a reminder on
  the 31st, and Save keeps the 31st. That is right when the date was left
  alone. Save cannot tell that from a person picking April 30 on purpose, so
  picking it changes the month and not the day, and the form says nothing.
  The 30th can still be had by picking it in a longer month.
- Checked by running: a Monthly on March 31, with April 30 picked, was saved as
  the 31st. Left alone at April 30, it was saved as the 31st too.
- Better way: the form hands over whether the date was picked, so a date left
  alone keeps the 31st. What a picked
  last day means, that day or the end of the month, is Patrick's to say.

### Done in more than one place

**109. Which page a kind has is written out by hand in five places. Fixed, on
the Mac.** A kind's page is said in `modules/own-page.ts` (finding 100); the
kind a page is handed is read once, in `modules/page-params.ts`, by Edit and
by the Log page; the startup file no longer lists the pages at all — one line
of settings covers every page, and only the two see-through pages have
settings of their own; and each page file says its kind once, since
`returnTo` is gone and the Log page finds its way back from the kind. As it
was found:
- Where: `pageForKind` in `app/_layout.tsx` lines 41 to 51, and the list of
  pages there, 329 to 337; `pathFor` in `app/item-edit.tsx` lines 130 to 139;
  and the list of the eight kinds in `app/item-edit.tsx` line 76 and
  `app/log.tsx` lines 6 to 9. `app/where.tsx` lines 50 to 64 offers the eight
  again, which is its job.
- What: every kind's page has the kind's own name, so there is nothing to look
  up. Each of the eight page files also says its kind twice, as `kind` and as
  `returnTo`, always the same word. This adds to the reminder kinds under
  "Survey findings not built" in the handoff.
- Better way: the table already knows whether a word is a kind, and a kind's
  page is its name, said once. Home and the list page already open a page that
  way (`app/home.tsx` line 264, `components/CadenceListPage.tsx` line 494). `returnTo` is out of the Edit road,
  with finding 106; the Log road still carries it.

**110. The alert's Delay has its own road, beside the list's. Fixed, with
finding 71.** `snoozeReminder` takes both. As it was found:
- Where: `app/_layout.tsx` lines 280 to 294, and `snoozeReminder` in
  `modules/reminder-items.ts`, lines 128 to 141.
- What: Done and Skip each have one door that an alert and a row both use. A
  Snooze or Delay from an alert is saved in the startup file by its own steps.
- Better way: the one Snooze door takes both, handed where it was tapped. With
  finding 71, which changes what all three doors are handed.

**111. Small copies. Fixed, on the Mac.** Each
copy has its one home: the moved-date check and the calendar's month sums read
`constants/dates.ts`; "the first one, when there are several", the kind a
page is handed and the yes a page is handed live in `modules/page-params.ts`,
with tests, and every page that sends or reads them uses it; Settings' three
time rows and the time pop-up's title read one list, and the Feedback form
starts empty because it is made each time it opens (finding 115); the date warning became one check with finding 105; Home's two copies
were already one place after part four; and the startup file's page list is
out (finding 109). The last bullet, who asks whether adding waits, was
recorded as Patrick's to say; his answer was to ask what the app's own routine
already is. It already has one: the control looks normal, and tapping it
raises the payment notice in place of the thing happening, through the one
door `addingAndChangingWaits`, which both checks and raises the notice.
Backup's Replace and Merge use it, and so did the list page's six places; at
his later decision only its two routes into the form still do, since
un-check, Delete, deleting a missed line and reordering no longer wait.
Calendar and Helper were the only two routes into the form that skipped it,
which is why the form showed for a moment there and went. Both now call the
same door. As it was found:
- Noon for a new reminder was written nine times in `app/item-edit.tsx`, and
  Monthly and Appointments opened by the same four lines, written twice.
  **Fixed,** with finding 100: noon is written once there, and the kinds' table
  says which kinds open with a time. The rest of this finding is not built.
- Whether the picked date moved to another day, `app/item-edit.tsx` lines 594
  to 597: `isSameDate` in `constants/dates.ts` is its home.
- The weekday a month starts on and the step to the next month,
  `app/calendar.tsx` lines 64 and 125 to 127, belong in `constants/dates.ts`.
- The warning about a date that is not real is written twice on Edit, lines
  434 and 439, for two checks that are one.
- "The first one, when there are several" for what a page is handed: `asParam`
  in `app/item-edit.tsx` line 78 and `app/log.tsx` line 11, and inside `asNum`
  in `app/calendar.tsx` line 31.
- Settings writes its three times out three times, lines 278 to 298, and their
  names again for the pop-up, line 351. Feedback is emptied twice, lines 107
  to 112 and 161 to 166.
- Home works out a held tile's place for each turn of the phone twice, lines 95
  to 108 and 142 to 153, and saves the same order when the tile is let go and
  again at Done, lines 310 and 319.
- Every page in `app/_layout.tsx` says it has no header of its own, and
  `LIST_PAGE` repeats the two settings already given to all, line 303.
- "Your phone has room for" was written on Scheduled Reminders, line 134, and
  as `describeHowFull` in `scheduler/queueview.ts`, which only a test used.
  **Fixed,** with finding 18: `describeHowFull` is out.
- Whether adding and changing waits is asked by the list page before it opens
  Edit, and by Edit itself. Calendar and Helper leave it to Edit, so from
  there the form shows for a moment and goes. **Fixed,** on the Mac:
  `openItem` in `app/calendar.tsx` and `openForm` in `app/helper.tsx` now go
  through `addingAndChangingWaits` first, as the list page's own two routes
  already did. Searched across the whole app: those four are every route into
  the form, and all four now use the one door. Edit keeps its own check, since
  it can be reached directly. Not reachable by the Mac tests, which do not
  stand in for the router in a page file, so the phone tries it.

### Left over

**112. Parts nothing needs. Fixed, on the Mac.** Each came out; the
startup file's unused name was already gone when the piece was built. As
it was found:
- In `app/item-edit.tsx`: `persist`'s `leave`, which is always yes; the copies
  of the note and the options kept beside the real ones, lines 200 to 203,
  and `setExisting` after a save, line 398, all from when the form saved as
  you went; `presets`, line 337, another name for `BEFORE_PRESETS`; and a
  second test of `checkAmPm` inside the pop-up that only it opens, line 716.
- In `app/settings.tsx` line 397, each word is turned into itself.
- In `app/home.tsx`, two numbers handed to `beginDrag` and not used, line 267.
- In `app/_layout.tsx` line 20, a name brought in and not used.
- Better way: each comes out.

### Tangled

**113. Restore is written inside its page, where no test can reach it.
Fixed, with finding 97.** It is `modules/backup-restore.ts`, and the file's
own form, which Export and the page each had a part of, is
`modules/backup-file.ts`. The tests are
`scheduler/tests/backuprestore.test.ts`.
- Where: `app/backup.tsx` lines 34 to 157: reading the file, checking it,
  Replace, and Merge.
- What: Export has a file of its own, `modules/backup-export.ts`. Restore is
  steps in the page, and findings 96, 97 and 98 are all in those steps.
- Better way: reading a backup, Replace and Merge go in one file beside
  Export, handed the storage, with tests of the order. The page asks, and
  says what happened.

**114. The startup file does the alert buttons' work. Fixed, on the Mac.**
What a tapped banner does is `scheduler/bannertap.ts`: whether the tap is one
of ours and opens Memory, and each button's work through the doors the root
hands in; a body tap answers with the page to open. The startup file only
builds the tap's plain facts and passes it along. Ten tests are
`scheduler/tests/bannertap.test.ts`. The buttons' registering stays in the
startup file, phone work reading the one catalog. As it was found:
- Where: `app/_layout.tsx` lines 190 to 298, with the buttons' registering at
  164 to 188.
- What: the same file draws the app's pages, asks permission, runs the opening
  and hands every alert button's tap to its door. No Mac test reaches the
  last, and finding 99's lost tap is in it.
- Better way: what a tapped alert does goes in one plain file in `scheduler/`,
  handed the tap, with tests; the startup file only passes the tap along. The
  lost tap is fixed with finding 99; moving the work is not done.

**115. The tool that speeds up drawing passes over six pages. Fixed, on the
Mac.** The compiler takes all six. Home, its
tile and Scheduled Reminders came right with the findings named under
Better way. The startup file makes its opening cycle and its tap checker
once, at file level. Edit makes a new reminder's id once, when the page
opens, and `newId` there is the one maker of an id, for the reminder and for
its early reminders. Settings reads the name and the three times inside its
own effect. Backup's `pickBackupFile` is at file level, outside the page.
Run over every file that draws, 48 of them, the compiler takes all 79
components and hooks. The code checker gives nothing on `app/`:
- The words with an apostrophe on Backup and in Settings' Feedback are
  written as text strings, as the app writes such words everywhere else.
- Settings' Feedback form is its own piece, `FeedbackForm` in
  `app/settings.tsx`, made each time it opens, so its answers start empty
  and the rating at 50. Settings shows it from the start when it is handed
  `openFeedback`.
- Edit's Save reads the clock once, at the tap, for the birthdate check and
  the year the options are checked for, and asks which options are offered
  of the form as it stands at the tap, as the save itself does. The page has
  that answer from its drawing already; Save asks again so the checker does
  not take Save for part of the drawing. Kept as it is (Patrick).
- Scheduled Reminders reads the clock once, when it reads the list; the
  headings and each row's when are worked out at that one moment.
As it was found:
- Checked by running it over all of `app/`, as finding 93 did for
  `components/`. It takes Calendar, Helper, the Guide, the Log and the short
  pages. It leaves the startup file, Home and its tile, Edit, Settings, Backup
  and Scheduled Reminders.
- Why: Home, Edit and the startup file change things they hold while being
  drawn; Settings uses `loadSettings` above where it is written; Backup and
  Scheduled Reminders have a form of try the tool does not know. Nothing slow
  was seen.
- The code checker gave 61 reports on `app/` when this part was read, and
  gives 64 on 2026-12-17; which three came since is not traced. Thirteen are
  quote marks in plain words. Thirty are Home's, nearly all these same two
  causes. None is a fault by itself.
- Better way: most of it goes with findings 85, 106, 112, 113 and 114. What is
  left is small.

### Names and comments

**116. Comments that record past work, or say the wrong thing, and a name.
Fixed, on the Mac.** Helper's page is `helper` inside the code and in its own
file, `app/helper.tsx`, Patrick's word; an arrangement or backup saved under
the old inside name is translated at the one reading in
`modules/home-badges.ts`, with a test, so the Helper tile keeps its saved
place. `viaHelper` already carries the word and stays. The session-record
comments in Scheduled Reminders, Settings and Backup are out, with each
present-day constraint kept in plain words; the calendar comment went with
finding 106; the startup file's holiday-dates comment now claims only what is
true — an alert button answered with the app closed can run before the dates
are read, the open lead below. The 23 places that take a page's name on trust
stay as the app's standing pattern; turning on typed routes would be its own
question. As it was found:
- `app/reminders.tsx` line 2, "step 8 of the scheduler plan", 124 to 127,
  176 to 178 and 337 to 339; `app/settings.tsx` lines 91, 299, 354, 468, 522
  and 588; `app/backup.tsx` line 245: what was done in some session, which
  tells a reader nothing about the code.
- `app/calendar.tsx` line 137 says the list of pages "does not know this
  screen yet". It does. In 23 places the app tells TypeScript to take a page's
  name on trust, so a misspelled page would not be caught.
- `app/_layout.tsx` line 108 says the typed holiday dates are read "before the
  first scheduler run". See the last entry under "Found and not checked".
- Helper's page is `where` in the code, with `viaHelper` beside it. Patrick's
  word is Helper, and the rule is that the two are the same word. The design
  names the file `app/where.tsx`, so it changes there too.

### Patrick's to say, not a shortcut

- **Whether a restored list starts from today:** finding 98. Answered: it does.
- **What a reminder's details say about when it fires:** finding 107.
- **The words on Backup and Settings:** finding 108.
- **What picking a short month's last day means:** finding 118.

### Checked and kept

- A wrong date typed, followed by an option that picks the day, does not leave
  Save stopped by a box that is no longer there.
- An alert's "already handled" mark cannot stop the next day's Done: the phone
  gives every alert a new name.
- Scheduled Reminders asks the phone for the buttons each alert has, so its
  list cannot drift from what is there.

## Found and not checked

These came up in the reading and were not checked when the looking
stopped, so none of them counts as a finding yet. Each is checked, by
searching or by running, before it moves up or is left out.

- **Whether a pop-up keeps its place when its owner redraws.** `Cover` in
  `components/Cover.tsx` takes its pop-up off the list and puts it back at
  each redraw of its owner, which would land it on top of any other pop-up
  showing, against the comment in `CoverRoot` that a pop-up keeps its place
  from when it opens. Read, not run. It could matter only with two pop-ups
  open at once.
- **The test runner compares written-out text**
  (`scheduler/tests/runner.ts` lines 16 to 22). As that text is written,
  a value left off and an empty value read the same inside a list, and a
  field holding nothing reads as no field, so a check such as
  `[undefined, undefined]` would pass if Save wrote empty values.
- **"Not yet" after the shortest of waits.** `opening.test.ts`,
  `rungate.test.ts` and `savedliststorage.test.ts` (lines 176 to 178)
  check that something has not happened yet after only two of the
  shortest pauses a program can take. Whether they would hold after a
  longer one was not run.
- **Whether the day-roll gate opens when a roll ends, or fails**
  (finding 33), and the same for the run gate, and for the saved list
  when a change fails.
- **Whether the tree's walk passes with the short while added**
  (finding 26).
- **Whether the Snooze checks in `wait.test.ts` hold for a Birthday**
  (finding 33).
- **What a February 29 birthday does in other years** (finding 37). The
  other half of this lead, a held zone at a time the clock change skips or
  repeats, went with the Time zone option.
- **Whether anything outside the engine calls `weeklyDoneCovers`**
  (finding 27). Checked by searching: only `scheduler/tree.ts`.
- **OK or Skip on an alert with the app closed may run before the typed
  holiday dates are read** (`app/_layout.tsx` lines 107 to 111 and 190 to
  209). Those two do not wait for the opening, as the design says, and they
  roll the day and set the alerts. A reminder moved for a typed date could
  then be judged on its unmoved day, until the opening runs. Which comes first
  on the phone was not found.

## Questions that are Patrick's, not shortcuts

**A. "From yesterday", whichever day it was. Answered and built; see "What
Patrick has decided".** The opening notice dates
every miss yesterday (`missesForRollover`, `scheduler/health.ts` lines
226 to 237). After four days away, a Weekly missed on Monday is told on
Friday as "from yesterday". The engine has the real day in its hand. The
design gives that sentence, so this is a choice of words.

**B. Does a three-day or one-week missed line also end when the next one
comes due? Answered: yes, it stays, for snoozes.** The tree says so (`scheduler/tree.ts` lines 383 to 388). That
clause is the only reason Daily needed a three-day word of its own.

**C. The Appointment alert's sentence uses the 24-hour clock. Answered and
built; see "What Patrick has decided".** "Due:
12/05/26 at 14:00" (`scheduler/translators/translate.ts` lines 409 to
413). The pages use the 12-hour clock.

**D. Answered** (see "What Patrick has decided"): Delay 1 Month is 30
days, February 29 outside a leap year is February 28, the free month is
31 days. As it was asked: **A month after the end of a month.** Delay 1 Month tapped on
January 31 comes up on March 3. The free month that starts on January 31
ends on February 28, and a Monthly on the 31st comes on February 28
(finding 25). What a month after the 29th, 30th or 31st should be is
open.

## Seen in passing, to be read properly in a later part

- **The fields that make up a Done tick, named by hand in three files.**
  Now finding 80.
- **Restore writes the backup's last-rolled day.** Now finding 98.
- **If it is missed's "More about" words** say a held line stays until
  the next one is due (`modules/options/when-missed/meaning.ts` line 85).
  The engine keeps it until the new one is marked Done or snoozed.
- **The shape of a log line, typed twice.** Now in finding 75.
- **If it is missed's short line** is "Choose how long a Missed & Done
  message should persist afterwards." (pinned in
  `scheduler/tests/whenmissedoption.test.ts` line 69). The answer does not
  change how long Done shows; by design the tick follows its kind alone.
- **Calendar sums still written by hand.** Now in finding 40. Those in `app/` are
  in finding 111.
- **An offset of days before counts 24 hours a day** (finding 40). Run: one day
  before 2 PM on November 1, 2026, the day the clocks go back, came out at 3 PM.
  It cannot happen today, since every "days before" choice on the Edit page is a
  clock time on an earlier day.
- **A Weekly with more than one weekday** would go to the same weekday next
  week once today's time has passed, skipping a later chosen day this week
  (`nextWeekly` in `scheduler/leadmoments.ts`). The translator gives a
  Weekly one weekday, so it cannot happen today.
- **The week words "1st", "2nd", "3rd", "4th" and "Last" are written
  twice:** `WEEK_CHOICES` in `modules/options/same-day-nth-week/meaning.ts`,
  and by hand in the row's schedule line in `modules/reminder-items.ts`.
- **`docs/reminder-shape.md` listed One Time** among nine kinds
  (lines 62 and 76 to 81), and gave Birthdays the onetimeactions set and
  called their Snooze and their before-chip alert not built (lines 126 to
  133). No code names onetimeactions, Birthdays carry appointmentactions,
  and their Snooze is built. Fixed with finding 24.
- **A Birthday's year is handed the translator.** Found in the check of the
  Mac fixes, by reading. `nextBirthdayYear` and `withDerivedBirthdaySetting`
  in `modules/birth-year.ts` take `translateReminderItem` as an argument, from
  `modules/assemble-form-item.ts`, `scheduler/scheduler.ts` and
  `scheduler/translators/translate.ts`, because the translator reads that file
  for a Birthday's words. It works. The better way settles which file owns a
  Birthday's year, so neither has to be handed the other.
- **Holidays reads reminders saved before the Options redesign.** A reminder
  with Holidays on and no ticked list is read as moving for the 11 federal
  holidays: `tickedHolidayIds` in `modules/options/holidays/meaning.ts` and
  `tickedHolidaysOf` in `modules/options/holidays/new-year.ts`. Every reminder
  set up on the Options page saves its list, so only an older save has none. It
  goes against the ruling on past saves, as finding 124 does. Found by searching,
  in the reading for finding 124; part two.
- **When the next one's day starts is worked out twice,** both in
  `scheduler/tree.ts`: in `fireIsLive`, for whether a time is still live, and
  in `snoozeStandingOf`, for when a snooze gives way. Found in the check of
  the Mac fixes, by reading. They agree today; one home would keep them from
  drifting.
- **A Settings time keeps every change it has had,** in `clockTimeSetTo` in
  `scheduler/clocktimes.ts`. Found in the check of the Mac fixes, by running:
  forty changes come to about 800 characters. Only the changes since the
  furthest early reminder, the "Month" one on the Edit page, can matter to
  what sounded. Small today.
- **Settings says nothing when the name and the three times cannot be
  read.** The read's catch in `app/settings.tsx` writes to the console, and
  the page shows no name and the app's own times. Found by reading.
  **Fixed on the Mac** (Waiting to Be Built 6): a read that fails is
  `'unread'`, not the defaults, and the Profile card shows `ReadFailure` in
  place of the name, with the three times not shown. Its Feedback opens the
  popup on the page, through `ReadFailure`'s `onFeedback`.
- **Settings reads once, when it opens.** The list pages and Scheduled
  Reminders read again each time they come into view, through
  `useReadWhenSeen`, and Home reads at each focus. It is not a plain swap: a
  read on coming back would put the saved name over one being typed.
  **Fixed on the Mac** (Waiting to Be Built 6): Settings reads through
  `useReadWhenSeen`, and again after each save. The name being typed is its
  own, filled from the read when the name is tapped, so a read never writes
  over it.
- **The list pages and Home say nothing when the times or the name cannot
  be read.** The list page's read of the three times in
  `components/CadenceListPage.tsx`, and Home's read of the name in
  `app/home.tsx`, have no answer for a read that fails: the page keeps the
  app's own times, or no name. Found while writing the Settings piece. Not
  placed.
- **A saved time that is damaged reads as the app's own time.**
  `clockTimeFromSaved` in `scheduler/clocktimes.ts` gives the default for a
  saved text that is not a time, for Settings, the list pages and the
  engine alike, so nothing says it. Found while writing the Settings piece.
  Not placed.
- **A second Un-check on a reminder already un-checked writes its line in
  the app's own log.** `markReminderNotDone` in `modules/reminder-items.ts`
  writes the "uncheck" line whenever the reminder is found, tick or no tick.
  The reminder itself is left as it is. Found while writing the un-check
  piece. Not placed.
- **A checker report switched off by hand** on the first read of the look,
  in `constants/Themes.ts`. Fixed with findings 93 and 115: the read shows
  the look in its own answer, and nothing is switched off. It is written
  with `then` and `catch`, where the app's other reads use `await`, so the
  checker can see inside it. Kept as it is (Patrick).
- **A drag keeps three working holders,** `dragMeta`, `dragToIndex` and
  `dragCells`, on the list page and on Home alike, set together when a hold
  begins. They work. One holder would say the same with fewer parts, and
  would be done on both pages together.
- **The code checker, run over the whole project, gave two things outside
  findings 93 and 115.** Fixed with them: `eslint.config.js` names
  `__dirname` for the config plugins in `plugins/`, and the imports in
  `modules/reminder-items.ts` sit together above the line that hands on
  `SavedReminderListRead`. `npx eslint .` gives nothing over the whole
  project. The one name is written by hand; Node's whole set would need the
  `globals` package added to the project. Kept as it is (Patrick).
- **The name of each thing a page is sent is written twice,** once where it
  is sent and once where it is read: `highlight` in `modules/own-page.ts`
  and on the list page; `viaHelper` in Helper and in Edit; `openFeedback`
  in the could-not-read warning and in Settings; `id` and `kind` in the
  list page, Calendar and Helper, read by Edit and the Log page. The page
  check holds the page's name and not these: Expo's page list takes any
  name on any page. Found by reading. Not placed.
