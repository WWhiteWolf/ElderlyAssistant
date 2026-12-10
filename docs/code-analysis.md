# Code analysis — shortcuts found, part by part

This file lists the places where the code took the easier way where a
better one exists. The code is measured against the design: the engine's
four pieces, one place for each fact, tables in place of things to
remember, and pieces that go in or come out whole. Nothing here has been
fixed. Each finding says where it is, what it is, and the better way, and
Patrick chooses what is fixed.

Every finding was checked against the code before it was written down.
Where a finding was checked by running the engine, it says so. Line
numbers are as read on 2026-12-10 and will drift as fixes are made.

## How the analysis is done

Each part is done the same way, so the parts can be trusted alike.

1. The design is read first, so the code is measured against what was
   designed and not against itself.
2. Every file of the part is read whole, not only what was touched lately.
3. A shortcut is anything kept in two places, anything named by hand that
   a table should supply, anything that goes around the engine, and
   anything left over that nothing uses.
4. Each candidate is checked before it is written down: by searching the
   whole app for its other uses, or by running the engine from a scratch
   folder outside the project. A candidate that does not hold is left out.
5. Nothing is fixed during the analysis. It stops after each part, before
   the checking thins.

## What Patrick has decided

- **Time zone comes off Birthdays.** Not built. It narrows finding 2 and
  does not cure it.
- **The app does not work out a person's age.** Not built. It removes
  finding 1 whole, and one of the two clock reads in finding 21. What the
  three lines say without the age is still open.
- Questions A, B and C are not answered yet.

## What has been read

**Part one, the engine.** The design first: `docs/reminder-shape.md`,
`docs/designed-implementation.md`, `docs/options.md`, and the Options
plug-in build sheet. Then every code file in `scheduler/`, the translator
included: 28 files, about 6,800 lines. To check the translator's findings,
three option files and the birthday helper were read as well:
`modules/options/flexible/meaning.ts`, `when-missed/meaning.ts`,
`time-zone/meaning.ts`, and `modules/birth-year.ts`.

**Not read yet, in the order proposed.** The 41 test files in
`scheduler/tests/`, about 11,400 lines, which finish part one. Then the
option folders and the rest of `modules/`. Then the pages in `app/` and
`components/`, and `constants/`.

## Part one — the engine

### Faults: the app does the wrong thing

**1. A birthday alert says last year's age when the birthday before it
went by without Done.**
- Where: the Birthdays row in `scheduler/translators/translate.ts`, line
  684, and `birthdayReminderLine` in `modules/birth-year.ts`, lines 103 to
  109.
- What: the alert's sentence is written when the reminder is translated,
  from the saved year. Only Done moves the saved year on. When a birthday
  passes without Done, the calendar code walks on to next year's birthday
  by itself, but the sentence still counts the age from the old year.
- Checked by running the engine: born 1954, saved year 2026, the December
  1 birthday passes without Done. The alert set for December 1, 2027 says
  "Birthday Ann 72". It should say 73. The reminders-before alerts say the
  same sentence.
- The design says the reminder says the age they turn that day.
- Better way: the age is worked out from the day the alert is for, at the
  place the alert is built, which already knows that day. The translator
  hands over the year of birth and no finished sentence.

**2. A reminder held to a time zone the phone cannot read never goes off,
and nothing says so.**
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
the way the phone writes a date.**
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

### One rule made in more than one place

**4. Whether a snooze is spent is judged in four places, two of them by
kind.**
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
worked out three ways.**
- Where: `scheduler/remindersfor.ts` lines 84, 116, 125 and 148;
  `scheduler/tree.ts` line 756; and `withEarlyOk` in
  `scheduler/shown-on-date.ts` lines 125 to 130.
- What: the join and the tree each decide it from a text id, with the
  word `base` written by hand five times in two files. The early OK decides
  it a third way, from which set of buttons the alert carried.
- Better way: the lead time says it itself, as a named yes-or-no the
  translator sets once. The alert carries that fact, and all three read it.

**6. The alert for a due time is built twice.**
- Where: `oneOffAlert` and `repeatingAlert` in
  `scheduler/remindersfor.ts`, lines 72 to 112, and the five-part
  `baseReminder` they share, lines 136 to 142.
- What: both find the soonest lead time still ahead. They name the alert
  differently, by the chip's own id on an Appointment and by the day on a
  Birthday, and they pass "this is a reminder-before" differently. The
  fifth argument was added so the second road could say what the first
  road works out.
- Better way: one function, handed a due time, for both.

**7. The list of alert sources is kept by hand beside the kinds' table.**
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

**8. The kinds' table is not a plain statement of each kind.**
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

**9. The table's lengths for a missed line are tangled.**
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

**10. The translator names the Flexible option.**
- Where: `flexibleCountsFrom` in `scheduler/translators/translate.ts`
  lines 910 to 920, and Weekly's row, lines 499 to 503. Also
  `scheduler/dailyreset.ts` lines 85 to 88 and `scheduler/tree.ts` lines
  868 to 870.
- What: Flexible hands the engine only a yes-or-no. The weekday a
  flexible Weekly really comes on is worked out inside Weekly's row on the
  kinds' table, which names the option by hand. The Monthly pair hand over
  their own weekday. Taking Flexible out means editing the table, the
  translator, the tree and the daily roll, besides the one naming in Save
  that the handoff already lists.
- Better way: Flexible's own file hands the engine the weekday and the
  moment it counts from, and the roll asks the option list what to keep
  when a tick is cleared. The translator and the roll then name no option.

**11. Dates and times are worked out or worded by hand in many places.**
- The 12-hour clock is written six times: `scheduler/queueview.ts` line
  203, `scheduler/missed-lines.ts` line 61, `modules/reminder-items.ts`
  line 435, `app/settings.tsx` line 124, and
  `components/DateTimeControl.tsx` lines 57 and 390.
- A log line's time is made two ways: by hand for a Missed line,
  `scheduler/scheduler.ts` lines 182 to 184, and by the phone's own
  formatter for Done and Skip, `modules/reminder-items.ts` lines 197 and
  253. The two can differ, as 9:05 and 09:05.
- "Yesterday, as the phone writes it" is one function written twice:
  `scheduler/scheduler.ts` line 258 and `scheduler/notice.ts` line 43.
- The start of a day has one home, `scheduler/leadmoments.ts` line 727,
  and copies at `scheduler/queueview.ts` line 146 and
  `scheduler/scheduler.ts` line 304. The start of the next day is written
  three ways: `scheduler/tree.ts` lines 545 and 551, and
  `scheduler/miss-candidates.ts` line 100.
- A saved date is turned into a moment by hand five times:
  `scheduler/tree.ts` lines 603, 634, 691 and 907, and
  `scheduler/remindersfor.ts` line 78. "Is the saved date this day" is
  written twice: `scheduler/shown-on-date.ts` line 25 and
  `scheduler/tree.ts` line 460.
- Noon for a reminder with no time is the number 12 written by hand eight
  times: `translate.ts` lines 604, 627 and 678; `scheduler/scheduler.ts`
  line 232; `scheduler/banneractions.ts` line 248;
  `modules/assemble-form-item.ts` line 186;
  `modules/advance-dated-item.ts` line 12; `modules/birth-year.ts` line 79.
- Better way: `constants/dates.ts` already holds the day and month words
  once. The clock's words, the default hour, and these small pieces of
  day arithmetic belong beside them, or in the calendar code, once each.

**12. The Quarterly steps are listed four times in one file.**
- Where: `scheduler/inputshape.ts` lines 200 to 233.
- What: the type, a list nothing uses, the chips list, a table of day
  counts, and a hand-written chain that says 30, 60 and 90 again.
- Better way: one table of the three steps, with the rest read from it.

**13. Saved-setting names are written by hand wherever they are used.**
- Where: the last-rolled day in `scheduler/scheduler.ts`,
  `app/backup.tsx` and `modules/backup-export.ts`; the three Settings
  times in `scheduler/scheduler.ts` lines 360 to 362, `app/settings.tsx`
  and `modules/backup-settings.ts`; and the saved list's own name, which
  has a home in `modules/reminder-list-storage.ts` line 4 and is still
  written by hand six times in the scheduler.
- Better way: each name is written once and read from there.

**14. Which faults speak is written twice, and a new fault would fit
neither.**
- Where: `faultSpeaks`, `scheduler/health.ts` lines 137 to 144;
  `SPEAKING_ORDER`, line 255; and the last line of `faultSentence`, line
  193, which gives any fault it does not name the sentence about banners.
- Better way: one table with a row for each fault: whether it speaks, its
  place in the order, and its sentence. TypeScript then refuses a fault
  with no row.

### Leftovers still carried

**15. The phone's own daily and weekly repeats.** The design says the
engine writes only single moments, and nothing writes the other two
forms. They are still carried in `scheduler/types.ts` lines 9 to 18 and
66 to 78, `scheduler/reconcile.ts` lines 92 to 109,
`scheduler/scheduler.ts` lines 437 to 457, `scheduler/queueview.ts` lines
90 to 109 and 242 to 263, and `app/reminders.tsx` lines 197 and 198.
About 70 lines that can never run.

**16. Machinery for several saved lists.** There is one list. A list
name still rides on every fault and every miss, with a list of failed
lists, `unreadSourcesFor` in `scheduler/reconcile.ts` lines 77 to 83, and
`screenName` in `scheduler/health.ts` lines 125 to 129, which still knows
an old Weekly list.

**17. One Time, inside the tree.** `scheduler/tree.ts` lines 689 to 691
and the first line of `momentsOfTheDay`, line 849, serve a reminder that
lives on Daily and does not repeat. There is none since One Time came out
of Daily. Two of the file's imports exist only for them.

**18. Names that nothing uses, or nothing sets.**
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

**19. A time handed to the translator and ignored.**
`translateReminderItems`, `scheduler/translators/translate.ts` lines 772
to 780, keeps a time it does not read "so the callers need not change".
Five callers still wrap one reminder in a list, hand over a time, and
take the first answer: `scheduler/scheduler.ts` line 227 and
`modules/reminder-items.ts` lines 75, 90, 366 and 450.

**20. The tests for applying a plan prove a walk the app does not run.**
`runApplyOps`, `scheduler/apply.ts` lines 38 to 80, is used only by its
tests. The real walk is written again inside `applyPlan`,
`scheduler/scheduler.ts` lines 491 to 529. The better way is one walk,
tested and used.

**21. The translator reads the clock.** The Birthdays row asks the real
year at `scheduler/translators/translate.ts` lines 666 and 684, where the
file's opening says what it hands over does not depend on the time. It is
used only to recover a year of birth from an older save.

**22. The same reminder is translated twice in one answer.** `withWait`,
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

**24. The engine's own document.** `docs/reminder-shape.md` wins where
documents disagree, and it still says the decision tree is "Decided, not
built", at line 267, and that the "Is this still wanted" block stands
until then. The tree is built and has taken that block's place. The words
"not built" at lines 349, 545 and 579 were not each checked.
`docs/designed-implementation.md` line 153 says the old block still
answers, and its list of snooze sources, lines 188 to 193, has no
Birthdays snooze.

### Questions that are Patrick's, not shortcuts

**A. "From yesterday", whichever day it was.** The opening notice dates
every miss yesterday (`missesForRollover`, `scheduler/health.ts` lines
226 to 237). After four days away, a Weekly missed on Monday is told on
Friday as "from yesterday". The engine has the real day in its hand. The
design gives that sentence, so this is a choice of words.

**B. Does a three-day or one-week missed line also end when the next one
comes due?** The tree says so (`scheduler/tree.ts` lines 383 to 388). That
clause is the only reason Daily needed a three-day word of its own.

**C. The Appointment alert's sentence uses the 24-hour clock**: "Due:
12/05/26 at 14:00" (`scheduler/translators/translate.ts` lines 409 to
413). The pages use the 12-hour clock.

### Seen in passing, to be read properly in a later part

- **The tree's table check runs on a hand copy.**
  `scheduler/tests/tree.test.ts` keeps its own table of each kind's
  facts, lines 52 to 85, never compared with the translator's table. Its
  list of answers to "If it is missed", line 88, has three of the four:
  the short while is missing from the check that is meant to run every
  possible word.
- **The fields that make up a Done tick are named by hand in three
  files:** `scheduler/dailyreset.ts` lines 65 to 84, where they are
  cleared; `modules/reminder-items.ts` line 309, where Done writes them;
  and `components/CadenceListPage.tsx` lines 305 to 321, where Undo puts
  them back.
- **Restore writes the backup's last-rolled day** (`app/backup.tsx` lines
  67 to 70). The next opening would then check every day since the backup
  was made for misses. To be read with the backup.
- **If it is missed's "More about" words** say a held line stays until
  the next one is due (`modules/options/when-missed/meaning.ts` line 85).
  The engine keeps it until the new one is marked Done or snoozed.
