# Code analysis — shortcuts found, part by part

This file lists the places where the code took the easier way where a
better one exists. The code is measured against the design: the engine's
four pieces, one place for each fact, tables in place of things to
remember, and pieces that go in or come out whole. A finding that has been
fixed says so in its heading. Each finding says where it is, what it is,
and the better way, and Patrick chooses what is fixed.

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
5. Nothing is fixed during the analysis. It stops after each part, before
   the checking thins.

## What Patrick has decided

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
  place of the carry-over agreed under finding 3.
- **Every time the app writes on screen is the 12-hour time, the log
  lines included**, with no leading zero: "9:15 AM". The 24-hour form
  was first chosen for the log to save space, and there is room now, so
  the app is made consistent. The typed 24-hour box and the stored
  Settings times keep the 24-hour form; they are not the app writing a
  time for the person to read. Not built, and not yet placed in the
  order of the fixes. Written in `docs/designed-implementation.md`.
- **The work now is the engine's code findings, 2 to 25.** The findings
  about the tests and the leads under "Found and not checked" wait until
  later. They are not the analysis asked for, which is what code was
  built the easy way rather than the right way.

## The order of the fixes

Patrick approved this order. Foundations come first, so each fix makes
the next one smaller.

1. **The leftovers, findings 15 to 22.** Code that never runs and names
   nothing uses come out. Nothing the app does changes, and every later
   fix has less to work through.
2. **One home for dates and times, finding 11. Done.** The 12-hour clock, the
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

**Not read yet, in the order proposed.** `components/`, then `app/`. What to
look at with each is under "Seen in passing".

## Part one — the engine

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
    read and write of it goes through `scheduler/last-rolled-day.ts`. A
    backup carries it under that same name, in the fixed form; Replace
    takes it, and Merge takes it only when this phone has none. The
    backup's version is not raised: Restore turns away any other version,
    and an older build reads a new backup as one with no day.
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
worked out three ways. Fixed.** Each lead time carries `leadIsBeforeBit`,
set once by the translator; the join and the tree read it, and the alert
carries it to the phone as `reminderBeforeBit`, which the banner's OK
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
Fixed.** Each piece below is written once in `constants/dates.ts`, and its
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
- **Fixed:** a log line's time is made one way, `twentyFourHourTime` in
  `constants/dates.ts`, "09:05", for Done, Skip and Missed alike; the
  picker's typed 24-hour box and Settings' saved times read it too. As it
  was found, a log line's time was made two ways: by hand for a Missed line,
  `scheduler/scheduler.ts` lines 182 to 184, and by the phone's own
  formatter for Done and Skip, `modules/reminder-items.ts` lines 197 and
  253. The two can differ, as 9:05 and 09:05.
- **Fixed:** "yesterday, as the phone writes it" is written once,
  `yesterdaysPhoneDate` in `constants/dates.ts`. As it was found, it was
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
  places read it, Save's fallback time among them. Not part of it: the Edit
  page opens a new reminder's picker at noon, written by hand seven times in
  `app/item-edit.tsx`; that is its own fact, for the Edit page's part. As it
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

**18. Names that nothing uses, or nothing sets. Fixed.** Each is out of the
app, with the tests that held only it: the every-other-week test and the
last-date test. `weeklyDoneHoldsUntil`'s test now checks the step the app
takes, `weeklyHoldsUntilAfter`. `scheduler/readers/` is gone: `dayStamp`
lives in `scheduler/remindersfor.ts`, its one user, and `sameDay` is out.
`momentsFor`, left with no caller by finding 17, is now a test helper in
`scheduler/tests/helpers.ts`, built from `baseMoment` and `leadMomentsOf`.
The unused `doneAction` in `scheduler/tree.ts` went with the Done words.
`docs/rfc-eval.md` and `docs/reminder-shape.md` no longer describe them.
`scheduler/health.ts` line 10 still speaks of "the six readers", for
finding 23. As it was found:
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

**22. The same reminder is translated twice in one answer. Fixed.**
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

### Comments and documents that say the wrong thing

**23. Comments.**
- `scheduler/scheduler.ts` line 3 says it is the one file that touches
  storage and the phone. `notice.ts` and `warn.ts` do as well.
- `scheduler/inputshape.ts` lines 471 to 476 and
  `scheduler/dailyreset.ts` lines 94 to 99 describe "If it is missed" as
  it was before Drop it became the reading of nothing chosen.
- `scheduler/scheduler.ts` lines 59 and 60 list the sources and leave out
  Birthdays.

**24. The engine's own document. Fixed, with the one home for what the
two design documents share.** The tree is written as built and the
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
walks a word that cannot happen.**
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

**28. "Can be marked done" is yes on every kind.**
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

**29. A length no kind and no answer gives.**
- Where: `untilNextComesDue`, named in `scheduler/inputshape.ts` lines 147
  and 158, read in `lastsTill` in `scheduler/tree.ts` line 389, and given
  words in `modules/options/when-missed/meaning.ts` line 53.
- What: no row of the kinds' table gives it, checked by running the
  translator on one reminder of each kind, and no answer to "If it is
  missed" turns into it (`warningLasts`, `scheduler/tree.ts` lines 341 to
  363). Nothing else in the app names it.
- Better way: it comes off the list of lengths, with its two readers.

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

### One rule made in more than one place

**40. Calendar sums written outside the dates file. Fixed,** apart from
Done's month and day steps, which go with finding 41. `constants/dates.ts`
now holds a calendar day and the day a moment falls on, a time of day on a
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

**41. "When is the next one" is worked out three ways, in three files.**
- Where: the engine's walk, `nextDaily`, `nextByMonthDay` and
  `nextMonthlyByWeekday` in `scheduler/leadmoments.ts`; Done's move,
  `advanceDatedItem` in `modules/advance-dated-item.ts`, for Monthly,
  Quarterly, Yearly and Birthdays; and a Birthday's year,
  `nextBirthdayYear` in `modules/birth-year.ts`, read by Save
  (`modules/assemble-form-item.ts`) and by Restore and the opening
  (`withDerivedBirthdaySetting`).
- What: each walks its own way from the saved date to the next one: the
  engine from the saved date itself, Done at least one step past it, and
  a Birthday's year by whether this year's has passed. Copies like these
  can drift apart; finding 39's fault is in the engine's walk and not in
  Done's.
- Better way: one place answers "the next one after this moment", and
  Done and Save ask it. A piece of its own, after the calendar hand-off.

## Part two — the option folders and the rest of `modules/`

Read on 2026-12-12; line numbers are as read then. Each finding was
checked by reading and by searching the whole app; findings 42 and 51 were
run as well. Nothing was changed.

### Not as the design says

**42. A day of the person's own on February 29 moves nothing in three
years of four.**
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
against the standing ruling.** The ruling: "Do not worry about past
saves. Data saved by an earlier build of the app is not carried over, and
no code reads it in its old form." The handoff names two places that still
read old saves; there are more.
- In the code: `birthYearOf` in `modules/birth-year.ts`, lines 16 to 20,
  recovers a year of birth from the saved year of an older save;
  `needsBirthYearSplit` (lines 28 to 31) and `splitOldBirthYears` in
  `scheduler/scheduler.ts` (lines 89 to 96) split such a save at opening;
  `withDerivedBirthdaySetting` (lines 72 to 92) does it again on Restore,
  through `scheduler/translators/translate.ts` lines 724 to 726; and
  `advanceDatedItem` in `modules/advance-dated-item.ts`, lines 53 to 60,
  has a second copy of `birthYearOf`'s rule, written by hand. The Edit page
  asks `birthYearOf` too (`app/item-edit.tsx` lines 268 and 285).
- In the design: `docs/designed-implementation.md` says it twice. Under
  **birthdays**: "A Birthday saved before the year of birth was split off
  … gets it written once: on opening … and on Restore." Under **Backup**:
  "so an older backup still keeps the birthdate."
- Patrick's to say: whether the ruling holds here too, in which case the
  design's two passages and the rescuing in each place above come out, or
  whether older backups of Birthdays are the exception. Either way, the
  second copy of the rule in `advance-dated-item.ts` goes.
- The One Time turn, one of the two the handoff names, also writes 12 noon
  by hand (`modules/one-time-to-appointment.ts` lines 58 and 59), where
  `NO_TIME_HOUR` and `NO_TIME_MINUTE` already say it.

**55. Four options take themselves off a reminder by hand.**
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
same thing.**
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
offered, is worked out more than one way.** This widens Noted 12 in the
pending list.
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
spelling in another.**
- Where: the morning roll writes it, `scheduler/scheduler.ts` line 177;
  `takeBackMissedLine` in `modules/history-log.ts`, line 103, finds the
  line again by the same word. "Skipped" is likewise written by hand in
  `modules/reminder-items.ts` line 244.
- Better way: the log's words are named once in `modules/history-log.ts`,
  and the roll, Skip and the take-back read them there.

**47. A Done's log lines and a Skip's are built twice.**
- Where: `markReminderDone`, `modules/reminder-items.ts` lines 186 to 199,
  and `skipReminder`, lines 239 to 247: the time tapped, the two days from
  `doneLogDays`, the line, and the missed line taken back.
- What: "A Skip is logged exactly like a Done" is Patrick's ruling, in
  `docs/handoff-history.md` and in the comment above `skipReminder`. The
  design says the same of the day and the time: "Done and Skip are logged on
  the day they were tapped". The two are copies that can drift apart.
- Better way: one function writes the log for a tap, handed the word and
  which logs it goes on.

**48. The row's when-line and Daily's visitor lines name kinds by hand.**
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

**49. "So many minutes later" is worked out outside the dates file.**
- Where: the banner's Snooze 15, 30 and 60, `scheduler/banneractions.ts`
  lines 254 to 256; the row's 1, 5 and 10, `dailySnoozeStamp` in
  `modules/daily-snooze.ts`, lines 10 to 12. The lead times' minutes, hours
  and days, `scheduler/leadmoments.ts` lines 417 to 419, are the same kind
  of sum; their days are Noted 17.
- Better way: the sum is written once in `constants/dates.ts`, as the
  ruling on dates says, and the push-backs read it.

**50. Small copies.**
- `hourMinuteOf` is written twice, the same: `modules/reminder-items.ts`
  line 53 and `modules/assemble-form-item.ts` line 27.
- The weekday chips are built the same way on two option pages:
  `same-day-nth-week/page.tsx` line 18 and
  `day-of-first-full-week/page.tsx` line 17.
- The shape of the phone's storage is typed in five files:
  `HolidayDateStorage` (`holidays/holiday-dates.ts` line 18),
  `ReminderListStorageBackend` (`reminder-list-storage.ts` line 5),
  `KeyValueStorage` (`backup-settings.ts` line 6), the two in
  `home-badges.ts` (lines 57 and 58), and `ClockTimeStorage`
  (`scheduler/clocktimes.ts` line 24).
- Joining names into words is written twice: `shutOutSentence` in
  `all-options.ts`, lines 66 to 72, with "or", and `namesInWords` in
  `holidays/meaning.ts`, lines 194 to 198, with "and".
- Rolling the day and then clearing what has run its time is called as a
  pair in three places: `modules/reminder-items.ts` lines 88 and 89, and 112
  and 113, and `scheduler/scheduler.ts` lines 483 and 484.
- On the Holidays page, "a day of the person's own keeps its year only on
  a reminder that comes once" is written twice: `addOwnDay`, lines 107 to
  113, and the date control's change, lines 181 to 183.
- Holidays' More about names the kinds by hand ("On a Monthly, Quarterly,
  or Yearly reminder they come every year; on an Appointment, once";
  `holidays/meaning.ts` line 208), where the page itself asks
  `comesOnce`. The Guide lines and If it is missed's lengths are checked
  against the table by tests; this sentence is not.

**56. Dragging a row is written twice.**
- Where: `modules/reminder-items.ts`. `dragKindTo` with `placeKind`, lines
  374 to 396, moves a row on a kind's own page; `dragVisibleTo` with
  `placeVisible`, lines 398 to 418, moves one on Daily.
- What: the two are the same but for which rows are showing and in what
  order. Moving one entry of a list to another place is written a third time
  for the Home buttons, `moveHomeBadge` in `modules/home-badges.ts`, lines
  85 to 93.
- Better way: the move is written once, handed the rows that are showing,
  and both pages and Home use it.

### Tangled

**51. A damaged log stops a Done from being saved.** Checked by running the
app's own Done and Skip on the Mac, with a stand-in for the phone's storage.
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

**52. The engine reads the row's 1, 5 and 10 from `modules/`.**
`scheduler/shown-on-date.ts`, line 21, imports `dailyListSnoozeChoices`
from `modules/daily-snooze.ts`. The design places the 1, 5 and 10 there,
so the engine depends on a file outside it for a choice it offers.
Whether they belong beside the banner's own push-backs in
`scheduler/banneractions.ts` goes with finding 49.

### Names and comments

**53. Two options' names in the code are not Patrick's.** Same Day Nth
Week is `secondThursday` and Day of First Full Week is `wednesdayAfter`
(`same-day-nth-week/meaning.ts` lines 62 and 63,
`day-of-first-full-week/meaning.ts` lines 67 and 68,
`all-option-pages.ts` lines 23 and 24, and the kinds' table,
`translate.ts` line 536). The design names them the same way, under
**Which options a kind may carry**. Their folders already use his words. The
rule: the word Patrick uses for a thing and its name in the code are the
same word.

**54. A comment left from Siri.** `modules/reminder-items.ts` lines 100 to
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
two differ.**
- Where: `docs/designed-implementation.md`. Under **Code words**, the
  push-back targets are "15, 30, or 60 elapsed minutes; 1 or 7 calendar
  days; 1 calendar month". Under **Banner housing**: "Delay 1 Month moves
  the reminder 30 days".
- What: 30 days is Patrick's answer, and the code does it,
  `MONTH_DELAY_DAYS` in `constants/dates.ts` line 36.
- Better way: the days are said once, under **Banner housing**, and the
  code-word entry points there.

**58. Done's second log line never runs, and the design still describes
it.**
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

**60. The version at the foot of Settings is typed by hand.**
- Where: `app/settings.tsx` line 341, "Daily Reminders v1.0". The project's
  version is 1.2.0, in `app.json`.
- Better way: the line reads the version from the app itself, through
  `expo-constants`, which is already installed, and the name from its one
  home (finding 64).

**61. At launch the app can draw in Light before it has read the saved
colors.**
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

**62. The saved look is read by two copies of the same code.**
- Where: `constants/Themes.ts`, the read at launch, lines 365 to 388, and
  `reloadPreferences` after a restore, lines 416 to 434.
- What: each reads the theme, the popup colors, Letters and Page, checks
  them the same way, and tells the phone which style its own pop-ups use.
  They share a fault: if a later read fails after the theme was read, the
  pages keep the old theme while the phone's pop-ups take the saved one.
- Better way: one function reads the whole look and hands back all of it or
  none, and launch and restore both use it.

**63. How far Letters and Page go is written in two files.**
- Where: `clampLookShift` in `constants/Themes.ts` line 226, three steps
  each way; and the plus and minus buttons in `app/settings.tsx` lines 59,
  61, 67 and 69, with the 3 typed each time.
- Better way: the limit is named once beside the steps, and the buttons
  read it.

**64. Page names, and the app's own name, are typed by hand where
`constants/page-names.ts` already says them.**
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
the pictures in two.**
- Where: the gray in `app/settings.tsx` line 573, `app/home.tsx` 565,
  `app/where.tsx` 100, `app/reminders.tsx` 353, `app/item-edit.tsx` 793,
  `components/ReminderLogPage.tsx` 254, `components/SnoozeSelector.tsx`
  101, `components/PurchaseNotice.tsx` 83 and
  `modules/options/holidays/holiday-dates-screen.tsx` 85. The shadow in
  `app/home.tsx` line 550 and `app/backup.tsx` line 295.
- What: the design says colors come from the theme, `constants/Themes.ts`.
- Better way: both are colors of the theme, read from there. Whether the
  nine pop-ups should also share one frame is for the reading of
  `components/`.

**66. The dates file takes a moment two ways.**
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

**67. The User's Guide is kept twice by hand.**
- Where: `docs/user-guide.md` and `constants/user-guide.ts`. The Helper
  questions are also in `app/where.tsx`, with a copy at the end of the
  document.
- What: compared by a script, the Guide's words are the same today, all 148
  pieces. Nothing checks it, so one can be changed without the other.
- Better way: the in-app words are the one source, and the document is made
  from them by a script that proves the two match, as `pending.docx` is
  made from `pending.txt`. Best done with the Guide rewrite.

### Left over

**68. Old colors, and a glow that is switched off.**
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

**69. The colors file does four jobs.**
- Where: `constants/Themes.ts`, 474 lines: the colors of the two themes;
  the sums that make them lighter and darker; saving and reading the
  person's choices; and handing the colors to the pages.
- What: the file loads React Native, so no Mac test can reach the colors or
  the sums, and none does. Run from a copy of the sums: every step of
  Letters and Page, on both themes, changes its color.
- Better way: the colors and the sums go in a plain file with no React
  Native, with tests that every step shows and that the two themes agree on
  what they hold; the saving and the switching stay in a file that reads
  it. Findings 62 and 63 are best built with it.

### Names and comments

**70. Comments that say the wrong thing, and one name.**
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

**Some lettering on Light is faint against the page.** The small headings
on Settings and Scheduled Reminders, and the gray hint line at the top of
each reminder list, are at less than 2 to 1 against the page at Middle. The
usual advice for small print is at least 4.5 to 1. Worked out from the
colors, not judged on the phone.

### Checked and kept

- Every name the app saves under is read from `constants/saved-names.ts`;
  none is spelled by hand anywhere else.
- Noon on a whole day, `noonOn`, and noon for a reminder with no time,
  `NO_TIME_HOUR`, are two different facts, and are kept apart.

## Found and not checked

These came up in the reading and were not checked when the looking
stopped, so none of them counts as a finding yet. Each is checked, by
searching or by running, before it moves up or is left out.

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
- **An offset of days before counts whole 24-hour lengths**
  (`momentFromLead` in `scheduler/leadmoments.ts`). An Appointment's "1 day
  before" across the autumn clock change would speak an hour off its time.
  The design says an offset "subtracts its days", which does not settle
  whether calendar days were meant. Found by reading, not run.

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

- **The fields that make up a Done tick are named by hand in three
  files:** `scheduler/dailyreset.ts` lines 65 to 84, where they are
  cleared; `modules/reminder-items.ts` line 309, where Done writes them;
  and `components/CadenceListPage.tsx` lines 305 to 321, where Undo puts
  them back.
- **Restore writes the backup's last-rolled day** (`app/backup.tsx` lines
  67 to 70). The next opening would then check every day since the backup
  was made for misses. Whether a backup should carry that day at all is to
  be read with the backup.
- **If it is missed's "More about" words** say a held line stays until
  the next one is due (`modules/options/when-missed/meaning.ts` line 85).
  The engine keeps it until the new one is marked Done or snoozed.
- **The shape of a log line is typed twice:** `HistoryEntry` in
  `modules/history-log.ts`, lines 27 to 36, and again in
  `components/ReminderLogPage.tsx`, line 23, which also reads and writes the
  log itself.
- **If it is missed's short line** is "Choose how long a Missed & Done
  message should persist afterwards." (pinned in
  `scheduler/tests/whenmissedoption.test.ts` line 69). The answer does not
  change how long Done shows; by design the tick follows its kind alone.
- **Calendar sums still written by hand, outside finding 40's list:** "how many
  days ago" divides by a day's length in `scheduler/tree.ts` (the
  missed-line days past); the weekday a moment falls on is read by hand in
  `modules/options/flexible/meaning.ts`; Done's Quarterly day step in
  `modules/advance-dated-item.ts` (with finding 41); and the date picker's
  month step in `components/DateTimeControl.tsx`; the weekday a month starts
  on and the step to the next month in `app/calendar.tsx`, lines 64 and 125
  to 127; and whether the picked date moved to another day, in
  `app/item-edit.tsx` lines 595 to 597. Each has its home in
  `constants/dates.ts`.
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
