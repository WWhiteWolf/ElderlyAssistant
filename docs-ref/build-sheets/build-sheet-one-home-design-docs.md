# Build sheet — one home for what the two design documents share

Self-contained. A sitting doing this work starts here and reads nothing
else: every change is written below, word for word, and a script puts them
in. It changes documents only; no code and no tests change.

## The aim

Patrick's rule: the same thing is not done in more than one place unless it
is absolutely necessary. The engine's design, `docs/reminder-shape.md`, and
the app's design, `docs/designed-implementation.md`, carried the same
passages, about twenty, and the copies had drifted apart: every later
change was made to one copy and not the other. Each was out of date in
places where the other was right.

When it is done, every passage is written once, in its one home, with the
current words, and the other document points to it.

## Where a passage belongs

By the index (`docs/index.md`):
- How the reminders behave goes in the engine document: the decision
  tree's rulings, missed lines, Done, Skip, snoozes, the ticks, how far
  ahead to arm, the morning roll, and each kind's row on the table.
- The whole app's vocabulary, its pages, buttons and forms stays in the
  app document: code words, option bits, exclusive groups, how an option
  is saved, the banner sets' buttons, each kind's page and form, and what
  Daily draws.

Where a passage leaves a document, that document keeps one line pointing to
its heading in the other. A rule said twice inside one document is said
once too.

## What the edits do

Thirty-eight edits, below, in order. In plain words:

**The engine document, `docs/reminder-shape.md`:**
- The path says the decision tree decides, not the retired still-wanted
  block (finding 24).
- The translator: eight kinds, not nine; the One Time row is gone;
  Birthdays carry appointmentactions and their Snooze is built; an
  Appointment's time is the form's business, not a noon default; Monthly
  states the 31st rule; Weekly's snooze sentence points to the rulings
  instead of repeating them. Its copies of code words, option bits and
  the exclusive group give way to one pointer to the app document, which
  carries the full list of option bits (the engine copy had two of the
  four).
- The common shape: the "four groups" that were eight, the bits sentences
  the app document carries, the Options save shapes, and the push-back
  source's making each give way to a pointer; `doneAtStamp` is saved for
  every Done, not only a Weekly's.
- "Is this still wanted", the retired block, comes out, and the decision
  tree no longer says "Decided, not built" (finding 24). A snooze, judged
  once, gains "or the time taken off" from the retired block, the one
  part of it said nowhere else.
- The long run on missed reminders and Done is written once, current: "not
  built" taken off where the code shows it built (the missed lines, One
  live firing, Letting it go); question B's answer, the missed line's
  words, the notice on opening, the record's delete, the Done and Snooze on
  a live missed line, and the pop-up's Skip carried over from the app copy;
  the answers named in the words the code shows; each rule said once
  inside the run.
- **Snooze waits for the alert** moves here from the app document, without
  the bullets that repeated **One live firing**, **A snooze, judged once**,
  **Birthday Snooze** and **Appointments have no Snooze**.
- How far ahead takes the app copy's parts and drops the Weekly
  spent-week lines: the code keeps no spent-week stamp.
- The morning roll writes every missed day, not one per item, and points
  to the clean-ups and the notice's words instead of repeating them.
- What Done does to the phone takes the app copy's parts.
- "Bucket List and a Daily tick" comes out: its rules are in the tick and
  missed-line passages, and its mechanism is gone from the code.

**The app document, `docs/designed-implementation.md`:**
- How to implement Daily: "stillwanted still answers" comes out (finding
  24).
- Code words: snooze is on Daily, Weekly and Birthdays, not Appointments
  (finding 24's list); Snooze and Delay no longer "differ only in their
  names"; the holiday move, the Quarterly step and the options list each
  stop repeating what has its home elsewhere.
- Option bits: "it floats with the phone" comes out, with Time zone; the
  sentences the engine carries come out.
- Exclusive groups and What a person chooses in Options stop repeating
  the Options section and the engine.
- What Done does: the tick lengths, the spent-cycle stamp (the code has
  none), and the phone's part give way to pointers.
- How far ahead to arm becomes one pointer.
- Each kind keeps each kind's page and form; its table facts, banner
  words and rules give way to one pointer to the engine's rows and the
  banner housing. Daily's and Weekly's "Delay 15 / 30 / 60 min" goes with
  them; the catalog says Snooze.
- Daily on the shared list: the long run becomes one pointer; Skip,
  Daily's own add, Same-day undo, the Daily Snooze selector (no
  Appointment) and Snooze waits for the alert stop repeating; "a day after
  the set day", dropped long ago, comes off the from-line paragraph.
- Banner housing points to **One live firing** for how long a Snooze and
  a Delay stand.
- What already stands and Options point to their one home.

**Elsewhere:** `docs/options.md` and `docs/code-analysis.md` point to the
passages' one home.

**Status, for step 4:** finding 24 and its lead marked fixed, the handoff
and `pending.txt` brought current.

## What was checked against the code

Each out-of-date line was settled by the code, not by either copy:
- Birthdays: `appointmentactions`, `beforeBannerButtonsCode:
  'appointmentsok'`, snooze by minutes built (`translate.ts`, the
  birthdays row). Source `birthdayssnooze` (`pushBackSourceCodeOf`).
- Appointments: no push-back word; a time required (`timeWriteCode`
  `alwaysPendingDate`, "An Appointment must have a time").
- Daily and Birthdays alone ask 1, 5 and 10 (`asksShortSnoozeMinutesBit`,
  `modules/daily-snooze.ts`).
- The banner catalog names Snooze 15 / 30 / 60 min on routineactions and
  weeklyactions (`scheduler/banneractions.ts`).
- Option bits on the table: `canBeDoneBit`, the push-back word,
  `keepsLeadChipsBit`, `keepsBirthYearBit`. No float field is read.
- No Weekly spent-week stamp exists; a Weekly's Done is `doneAt`
  (`scheduler/tree.ts`, `weeklyDoneFire`).
- No still-wanted block exists; the tree took its place.
- The missed lines, One live firing (`alertInFront`, the test "Once the
  next one comes due, the missed line is not live") and the pop-up's Skip
  (`skipReminder`, `SnoozeSelector`) are built.
- The morning roll writes each missed day (`missablesDueOnDays` in
  `scheduler/miss-candidates.ts`); a skip is not a miss; no time, no miss.
- Ticks, snoozes and missed days are cleared when the tree says, at the
  roll and on every opening (`dailyreset.ts`, `runCycleReset`).
- A queued copy that cannot be cancelled speaks ("may still arrive"); a
  delivered banner that cannot be taken down is quiet (`health.ts`,
  `cancel` and `sweep`).
- The If it is missed answers' words (`when-missed/meaning.ts`).
- The missed line's words, "Missed Mon Dec 7" and "Missed 7 more days, Nov
  30 to Dec 6" (`scheduler/missed-lines.ts`).

## What this sheet does not cover

- The overlap between the design documents and `docs/options.md` or
  `docs/rulings.md`. Those are Patrick's chosen homes for the Options
  design and for rulings, and are a question of their own.
- App-document sections that share nothing with the engine document were
  not combed for repeats within themselves: The free month, How you leave
  a page, List reorder, Saved-list boundary, Log, New and Edit, Home,
  Helper, Calendar, Settings, Backup, Scheduled Reminders, and How an
  option is built. Both comparisons below were run over them, and every
  section was read or searched for the engine document's subjects.

## The steps

One piece. Documents only.

1. Put the two scripts below in the scratch folder: the applier as
   `apply.py`, the comparison as `dupes.py`. Then, from the project
   folder:

       python3 <scratch>/apply.py docs-ref/build-sheets/build-sheet-one-home-design-docs.md . check

   It reports each edit. Every one must say OK. An edit that fails means
   its lines changed since this sheet was written: stop and bring it to
   Patrick. Do not adjust the edit by guesswork.
2. Apply:

       python3 <scratch>/apply.py docs-ref/build-sheets/build-sheet-one-home-design-docs.md . apply

3. Check:
   - `python3 <scratch>/dupes.py docs/reminder-shape.md
     docs/designed-implementation.md` must print exactly the lines under
     "What the comparison prints after", below: pointers and headings, no
     passage. Anything more is a passage still in both; stop and bring it
     to Patrick.
   - `python3 docs/check-docs.py`. It will say `pending.docx` differs from
     `pending.txt`; that is expected, since the Word copy is made at the
     close.
4. Status, already among the edits: finding 24 and its lead in
   `docs/code-analysis.md` marked fixed; the handoff's item 1 and the line
   on the ahead-of-time passage; `pending.txt`. At the close, the master
   handoff and the history, as every sitting.
5. Stop for Patrick's review.

## The edits

Each edit replaces the lines from its "from" line up to, not including, its
"to" line. The "from" line must occur once in the file, and the "to" line is
the first match after it. The fingerprint is of the lines being replaced,
so an edit cannot land on text that has changed since. They are applied in
order; a later edit sees the file as the earlier ones left it.

#### Edit 1 — engine: the path

File: docs/reminder-shape.md

````from
2. The still-wanted block says whether that item should speak.
````

````to
3. The depth block says how many to arm. The answer is one.
````

Fingerprint: 9ea73f82a6a2

````new
2. The decision tree says whether that item should speak, and when.
````

#### Edit 2 — engine: the translator

File: docs/reminder-shape.md

````from
## The translator
````

````to
## The common shape
````

Fingerprint: 3a3fb81fc5fb

````new
## The translator

There is one translator. A table has one row per kind, and the row is
set once at the boundary. The kinds are the eight words under **Code
words** in `docs/designed-implementation.md`.

The row says the repeat, what Done does, whether a push-back is
allowed and from which source, whether the kind waits and for how many
days, what it puts on the lead list, and which button set the banner
carries. The rest of the engine reads those fields. It does not
remember the page. The buttons in each set are under **Banner housing**,
and each kind's page and form under **Each kind**, both in
`docs/designed-implementation.md`.

**daily** — repeats every day. Done is this occurrence. It can be
pushed back, from dailysnooze. It does not wait. The lead list is the
moment itself. The banner set is routineactions. With no time, it is
not armed.

**weekly** — repeats every week on its weekday. Done is this
occurrence. It can be pushed back, from weeklysnooze. It does not
wait. The lead list is the moment itself. The banner set is
weeklyactions. A Weekly is Fixed unless Flexible is turned on in its
Options, and Save asks nothing (the Options redesign, 176-new; the missed
answers are under **Keep or clear** under the decision tree). Fixed stays
on its weekday, like trash day.
Flexible sets the next one a week from when it is marked done, like
laundry (Patrick, #149-new). Not marked done, the next one
comes a week after the one it missed (Patrick, #156-new). A Weekly saved
before this is Fixed, and its Options offer the same switch. A new
flexible Weekly starts on the weekday picked, the same as a fixed one,
and acts differently only after that first time (Patrick, #157-new).
A new day or time starts it again in the same way: a Done from before the
change belongs to the old schedule, so it neither covers the new first
time nor moves the weekday.
Weekly has no Holidays, fixed or flexible: it never moves for a holiday,
and a holiday move saved on an older Weekly is dropped at its next Save
or Restore. This replaces the Thanksgiving move of #119-new (Patrick,
#157-new). A snooze that runs into its next due day gives way to it, under
**The new one wins**. The clean-up that drops it asks the calendar code for
the real latest fire, not the plain weekday (Patrick, #149-new; built
#156-new); it is the one clean-up for every kind, under **A snooze, judged
once**.

**monthly** — repeats every month. Done moves the date. A 31st stays
the 31st; a month with no such day uses the last day that exists, for
that month only. It can be pushed back, from monthlydelay. It waits
thirty days. The lead list is the moment itself. The banner set is
cadenceactions. A missing day uses shifteddayactions.

**quarterly** — repeats every three months, or every 30, 60, or 90
days when that step is on. Done moves the date. It can be pushed
back, from quarterlydelay. It waits sixty days. The lead list is the
moment itself. The banner set is cadenceactions. A missing day uses
shifteddayactions.

**yearly** — repeats every year. Done moves the date. It can be
pushed back, from yearlydelay. It waits sixty days. The lead list is
the moment itself. The banner set is cadenceactions. A missing day
uses shifteddayactions.

**appointments** — does not repeat. Done finishes the item. It cannot
be pushed back, under **Appointments have no Snooze**. It does not wait.
The lead list is the moment itself, then any before-chips the person
set. The banner set is appointmentsok.

**birthdays** — repeats every year. The birthdate stays with the name.
Done moves the derived next fire, not the birthdate. It can be pushed
back, from birthdayssnooze, by minutes only, under **Birthday Snooze**.
It waits sixty days. The lead list is the moment itself, then any
before-chips the person set. The banner set is appointmentactions; a
before-chip alert uses appointmentsok. A missing day uses
shifteddayactions. If no time is entered, 12:00 pm is the default.

**bucketlist** — does not repeat. Done finishes the item. It cannot
be pushed back. It has no time and an empty lead list, so it is never
armed. It has no banner set.

The code words, the option bits, and the exclusive group on the Monthly
row are written under **Three ways a difference is written** in
`docs/designed-implementation.md`.

````

#### Edit 3 — engine: the common shape's opening

File: docs/reminder-shape.md

````from
The translator turns each saved item into one shape. The fields fall
````

````to
**What the item is.** `sourceScreenCode` is the kind.
````

Fingerprint: a49c4d349033

````new
The translator turns each saved item into one shape, in the groups
below. Which fields are set once for the kind and which change is under
**Option bits** in `docs/designed-implementation.md`.

````

#### Edit 4 — engine: the 31st

File: docs/reminder-shape.md

````from
`dueHour` and `dueMinute` are the clock time. `dueMonthDay` keeps a
````

````to
`dueMoment` is the one moment a one-off comes due, and the seed a
````

Fingerprint: 69f5d0919d62

````new
`dueHour` and `dueMinute` are the clock time. `dueMonthDay` keeps a
31st as the 31st, under **monthly** above.
````

#### Edit 5 — engine: what a person chooses in Options

File: docs/reminder-shape.md

````from
**What a person chooses in Options.** Each choice is saved in the shape
````

````to
**What the kind is allowed to do.** `canBeDoneBit`.
````

Fingerprint: 60846c8d8453

````new
**What a person chooses in Options.** How each choice is saved, and why
in that shape, is under "What a person chooses in Options" in
`docs/designed-implementation.md`; the Options redesign is in
`docs/options.md`. Flexible is handed to the engine as
`countsFromDoneBit` (190-new), and, once there is a Done of this schedule
to count from, that Done as `countsFromDoneStamp`, with its weekday in
place of the one picked.

````

#### Edit 6 — engine: the push-back source

File: docs/reminder-shape.md

````from
`pushBackSourceCode`, left off when a push-back is not allowed; the tree
````

````to
left off when the kind does not wait. There is no group banner.
````

Fingerprint: 59049b6ee0f5

````new
`pushBackSourceCode`, left off when a push-back is not allowed; the tree
reads "can be snoozed" from whether it is there. How it is made is under
**Code words** in `docs/designed-implementation.md`. `doneActionCode`,
the three words. `waitsUntilNearDays`,
````

#### Edit 7 — engine: the Done time

File: docs/reminder-shape.md

````from
cycle that was skipped. `doneAtStamp` is when a Weekly Done was
````

````to
**How far ahead to speak.** `leadTimeList`. An offset carries an
````

Fingerprint: 5678929cf843

````new
cycle that was skipped. `doneAtStamp` is when Done was pressed; every
Done saves it.

````

#### Edit 8 — engine: the retired still-wanted block

File: docs/reminder-shape.md

````from
## Is this still wanted
````

````to
## The decision tree
````

Fingerprint: 1f9be1559c94

````new
````

#### Edit 9 — engine: the tree is built

File: docs/reminder-shape.md

````from
Decided, not built (Patrick, #147-new). It is built before the Expo steps (Patrick, #148-new).
````

````to
**Why a tree.** The bits depend on each other. The kind's abilities
````

Fingerprint: 6ec04402f34d

````new
Decided (Patrick, #147-new) and built. It took the place of the
still-wanted block, which is retired.

````

#### Edit 10 — engine: the line the new one leaves

File: docs/reminder-shape.md

````from
How long this line stays is the reminder's own keep-or-clear answer,
````

````to
Example: a Monthly due 16 September at 8, snoozed a month on the 18th to
````

Fingerprint: eaf7dca47684

````new
How long this line stays is the reminder's own keep-or-clear answer,
under **Keep or clear** below (Patrick, #158-new).

````

#### Edit 11 — engine: a snooze, judged once

File: docs/reminder-shape.md

````from
**A snooze, judged once.** The tree alone says which time a saved
````

````to
**What stays outside it.** The calendar, holiday moves, and the
````

Fingerprint: 26cbda6f5123

````new
**A snooze, judged once.** The tree alone says which time a saved
snooze belongs to and when it is over, the same way on every kind. It is
over once the next one after the time it moved has come due, or once a
new day or time was saved after it was tapped, or the time taken off.
Every reader asks the tree: the rows, Daily, the alerts, the missed
lines, the row's Snooze and the alert's Delay. One clean-up takes off a
snooze the tree says is over; the new day itself clears none. An
Appointment has no next one, so its snooze is over only by a new day or
time, and Done takes it off. A snooze that would already have given way
when it is tapped is not saved: a Delay tapped after midnight on last
night's Daily, or a Snooze on the old one once the new one's day has
started. Nothing changes, and a held missed line stays.

````

#### Edit 12 — engine: the rulings on missed reminders and Done, written once

File: docs/reminder-shape.md

````from
**Not done, after its day** (Patrick, #149-new; not built). A reminder
````

````to
## How far ahead
````

Fingerprint: b96e87135724

````new
**Not done, after its day** (Patrick, #149-new; built). A reminder
whose day has passed without Done stays on Daily with a warning that it
was not done. The warning is bold and red, easier to notice than the
line under a row, and reads "Missed Mon Dec 7", where the snoozed line
goes (Patrick, #163-new). On Daily a visitor carries the warning only,
with no buttons. Its buttons stay on its own page: Done, and Snooze or
the day, week and month delays. Once one is tapped, its words take over,
Done or the snoozed line, and the warning goes, on Daily as well. Done
marks the missed one, not the next. A real miss also shows a notice the
next time the app is opened. That notice comes from the reminder's own
page. Daily does not decide the miss.

How long the warning stays is the reminder's answer under **Keep or
clear** below. What else holds, kind by kind:

- Daily (Patrick, #151-new, in place of the no-warning ruling of
  #149-new): a missed Daily gets its own line on the Daily page, marked
  with the day it was from and the red warning. The line has no
  buttons. It tells that a dose was missed; it is not a way to take it
  late. Deleting it takes away only that notice, not the Daily itself,
  and the log keeps that day as missed. Each missed day gets its own
  line. Today's row stands beside it as usual.
- Appointments: they do not repeat; a yearly physical goes on Yearly.
- Weekly, Monthly, Quarterly, and Yearly: on a fixed Weekly, Done while
  the warning is up marks the missed one; on a flexible Weekly, Done goes
  with the one that was active, because the next one is set from Done
  (Patrick, 2026-12-05).
- Birthdays: they always pass, and follow their answer like every kind
  with a day.
- Bucket List: never. It has no day.

**Keep or clear** (Patrick, #158-new to #160-new; built #160-new). How
long a missed reminder stays is one question, the same on every kind
that repeats (Patrick, #160-new), and never a Setting. It is worded by
what it does, not by what kind it is, so it also covers cases nobody has
thought of. The tree answers it from the answer, not from the kind. On
every answer but Drop it, a missed one is the live one until the next one
comes due, under **One live firing**, and Done on its own page marks it.
Its four answers, in Patrick's words as its page shows them, and what each
does (Patrick, #160-new and 179-new):

- **Hold it until I delete it.** For things that matter, like pills.
  When the new one comes due, the missed one stays, not live, with its
  warning, until it is deleted. Each missed time keeps its own line.
- **Hold it until the next one comes, then let it go.** For things in
  between, like feeding the dog, and for bills: a bill shows through
  until the next one comes, then the new one takes over, because the
  company bills for both anyway. When the new one comes due, the missed
  one stays, not live, as a missed line alongside the new one, and goes
  once the new one is marked Done or snoozed. Missed times pile up, one
  line each, and all go together.
- **The missed line stays a short while.** Added at 179-new (Patrick);
  its words come back to Patrick with the Options page. The missed line
  keeps the kind's own short length: 3 days on Daily and Weekly, a week on
  Monthly, Quarterly, Yearly and Birthdays. On every kind but Daily the
  line also ends when the next one comes due, and that includes a snooze
  that runs into the next one's day and gives way to it; that is why the
  rule stays, though the next regular one never comes inside the short
  while. Daily keeps its 3 days past the next day's one, since its next
  one comes the very next day (Patrick's answer to question B, in
  `docs/code-analysis.md`). Apart from Daily's 3 days, these are the
  lengths a reminder with no answer kept before 179-new.
- **Drop it.** For things that do not matter if missed, like the daily
  text to the family. The missed notice names it when the app opens, and
  then it is gone: no missed line on any kind, and so no late Snooze from
  one (Patrick, 179-new, correcting the earlier build, where the line
  stayed until the next one came due). With nothing chosen, a reminder
  reads as this (Patrick, 176-new).

**Where a visitor's missed line is deleted** (Patrick, #163-new).
On its own page, a missed one gets a line of its own as soon as it is
missed, beside the current reminder's row, which waits for its next time.
A single line on its own page is always the current one. Every line can
be swiped away, and a swipe deletes what that line is, after asking
first. Swiping a missed line deletes that line only, and it goes from
Daily as well. Swiping the current row deletes the whole reminder, and
the ask-first says plainly that the whole reminder will be gone, not only
the missed time. The reminder's own row deletes the whole reminder
whether it is active or waiting for its next time; a missed line deletes
only that miss whether it is active or inactive. The whole reminder is
never deleted from a missed line (Patrick, #165-new).

**Seven misses, then one** (Patrick, #164-new; named 166-new). Every missed day
stays on the reminder's record until it is deleted; nothing drops off. The
newest seven misses each keep their own line. Older days fold into one
line in the same bold red, such as "Missed 7 more days, Nov 30 to Dec 6".
Swiping that line asks first, then deletes every day in it; a single
line still deletes its own day only. It is how the page draws the
record, not a limit on it.

**Undo after Done** (Patrick, #164-new). Undoing a Done does not bring
back missed lines that Done let go: the person undoing it has already
seen the miss.

**The record of missed days** (built #164-new). Each reminder keeps its
own list of the days it was missed, saved on the reminder as
`missedDays`, noon of each day, so it goes with the reminder and travels
in a backup. The morning roll writes each missed day, under **The
morning roll**, and writes "Missed" on the reminder's own log under that
day's date. The tree gives a warning only for a day on the list
(`missedOnRecord`). Deleting a missed line takes its day off. The middle
answer reads `doneOrSnoozedAt`, the last Done or Snooze tap, which is not
cleared with the tick (`doneOrSnoozedSince`). A day whose warning no
longer shows is taken off by `clearSpentMisses`, at the roll and on every
open. The missed notice names what the tree called missed and decides
nothing again.

**The answer decides, never the kind, the page or the day** (Patrick,
#160-new). Each answer works the same way on every kind, as on Daily, so
the app does not decide for the person what is important and what is
not.

A reminder with no time never reminds, so it is never missed and the
question is not asked (Patrick, #159-new). Bucket List has no day and is
not asked. Appointments happen once and are not asked: a missed one
simply stays, not active, until it is deleted, because there is no use in
bringing it up again (Patrick, #160-new). An Appointment has no recovery:
the only answer to a miss is to make a new one, and whether to leave it
hanging is the person's choice. The question replaces *If missed, does
it still need doing?*, built in piece 4. An old yes or no is not carried
over; it is dropped at the next Save or Restore (Patrick, #160-new). A
reminder made before the question, until it is answered, kept the
length its kind had before: Daily goes at once, One Time and Appointments
stay until dealt with, Weekly three days, and Monthly, Quarterly, Yearly
and Birthdays a week (Patrick, #160-new). **Since 179-new** those lengths
are the answer "The missed line stays a short while"; Appointments, which
are not asked, keep their own. That is one fact in the kinds table
(172-new), each kind's own missed-line length, `missedLineLastsCode`,
read by the engine and by the words of the answer alike. A kind with no
day states none. The question is chosen in Options: nothing is picked on
New, and Save does not ask it.

**Ahead-of-time reminders** (Patrick, #159-new; settled 167-new; the
engine built 169-new, the line on the screens 170-new). On Appointments and Birthdays, the kinds with ahead-of-time
reminders, an ahead-of-time reminder that has gone off and has not been
answered with OK is highlighted, as a further reminder that it is coming up
and that the person wanted to be reminded at that time. Without an OK it
has in effect been missed, whatever it is called (Patrick, 167-new). It is
one rule for every ahead-of-time reminder, so no kind has to be remembered
on its own.

- **The OK is recorded.** The app keeps that OK was tapped on that early
  alert, and the OK clears the highlight. An early alert swiped away or
  never seen stays highlighted.
- **It shows the way a missed reminder does:** a line on Daily and on its
  own page, bold red under the name.
- **Its words:** "Coming up Sat Dec 12, 2:00 PM", the day and time of the
  appointment or birthday itself; "Coming up Sat Dec 12" when it has no
  time.
- **It stays until whichever comes first:** OK is tapped; the next early
  reminder in line goes off and takes its place, so only one shows; or the
  appointment or birthday itself arrives, when its own alert takes over.
  This replaces "into the next day" (#159-new).
- **Where it is drawn** (built 170-new): first under the reminder's row,
  before any missed lines, in the same bold red. It has no buttons and is
  not swiped away; the OK on the alert clears it. On Daily a tap opens the
  reminder's own page, as a visitor's missed line does. On Daily, a
  reminder with no row today still shows it, under the list. The year is
  added when the day is not in this year, as on the missed lines
  (Patrick, 170-new). The page
  reads Settings' morning, midday and evening each time it comes into view.

A week was weighed for a missed one-off and turned down: nothing comes
after it, so it would vanish undone (Patrick, #151-new). A missed one
snoozed to another day shows the snoozed line on Daily for the rest of
the day it was snoozed, then nothing until its new day (Patrick,
#151-new).

**Done marks the one you tapped it on** (Patrick, #151-new; built). On
every kind, so that anyone can predict it. A banner belongs to its own
day: Done on yesterday's banner marks yesterday's, whatever time it is
tapped, 12:30 at night, 9 in the morning, or noon. A row shows one
firing, and Done marks that one: on today's row, today's; on a Weekly's
own page while the hanging one shows with its warning, the hanging one.
On its own page, while the missed one is still live (its next one not
yet due), its Done and Snooze are on its own line, and the reminder's
row has no Snooze; the row waits for its next time. A missed
Appointment's line has no buttons. How the log writes a Done is under
**Log** in `docs/designed-implementation.md`. Done ahead of time is
still allowed. It is a rule of its own in the machinery. No test of
which one is nearer decides it. His example is a Daily at 11 PM for
medication, often ticked off after midnight; with some medications,
knowing it was taken matters a great deal.

**One live firing** (Patrick, #151-new; built). Each reminder has
one firing alive at a time, never more. Done, Snooze, Skip and the
alert all work on that one. A past one still hanging is the live one;
once it is done, the next one comes alive. Nothing asks which one is
nearer or which comes next; that holds even when the hanging one has
been snoozed to the day before the next one is due. A hanging one that
is never done stays live until the next one comes due; then the new one
is the live one (Patrick, #160-new). On Daily, today's is the
one that fires, and a missed day hangs only as its line. The Snooze
button belongs to the live firing: it comes when that firing's alert
comes, is gone while a snooze waits, stays while the firing hangs
undone, and goes when it is done, skipped, or its day is past. A
snooze does not carry a missed reminder past its day (Patrick): a
Snooze, by minutes, ends at midnight, so once its day is past the button
stays only where a Delay, by days, can be chosen, and only as long as
its missed line would, by the answer to "If it is missed". On Weekly the
day after, the Snooze choices go and Delay 1 Day stays; on Daily and
Birthdays the button goes, and the missed line stays. A Snooze that
would run past midnight is neither offered nor saved. A tap after that
does nothing. Then the next one comes alive and its button waits for its
own alert. This replaces the test of whether the next one is nearer than
the last (Patrick, #151-new).

**Snooze waits for the alert** (Patrick, 2026-12-04). A reminder comes up
to say something is due. Then you look at it and choose: half an hour, or
tomorrow. Before it comes up there is nothing to choose. This is one rule
for every kind that can be pushed back, Daily included, and it replaces
the early Snooze kept after build 106, where both alerts fired. When the
Snooze button comes and goes is under **One live firing**. Beyond that:

- Each alert gets one Snooze, so a waiting snooze is not pushed further
  ahead. When it fires again, that alert can be snoozed.
- The delay starts at the tap, on the day or late.
- Where it is snoozed to is where it shows and fires, and nowhere else;
  what Daily shows is under **Visitors** in
  `docs/designed-implementation.md`. To change when a coming reminder
  shows, change its time.
- A delay tapped on an alert already done does nothing. A Weekly marked
  done ahead of its day stays off Daily that day and is not called
  missed.

**A late Done is taken, not missed** (Patrick, #151-new; built 166-new).
Done on last night's banner after midnight records that one as taken,
at the time it was tapped, and no missed line stays. If the morning
roll has already written it as missed, the Done takes that mark back,
so the log never says both. Patrick's tap is the final word: Done means
taken, and deleting the missed line means missed. The banner is not
dropped at midnight, because a late dose could not then be recorded.

**Birthday Snooze** (Patrick, #149-new). A Birthday alert at the moment
itself gets a Snooze by minutes, to later that same day, never by days,
so a busy moment does not lose it. A before-chip alert carries only OK,
and the row's Snooze waits for the alert at the moment itself. A snooze
that would go over into the next day is not saved, under **One live
firing**: it never sounds, the birthday is missed at midnight, and the
next day its missed line shows with Done and no Snooze, for the length
the design sets (Patrick).

**Appointments have no Snooze** (Patrick). By an Appointment's own time
it is too late to snooze; the reminders before it are the ones that
matter. Every Appointment alert, before and at its time, has OK alone,
to make it go away.

**Letting it go** (Patrick, #149-new; built, Skip in the pop-up 167-new).
A missed Appointment is let go by deleting it. A repeating one has no
Skip button on its own page. Skip is one of the choices in the Snooze
pop-up, there wherever Snooze is: on an active missed line or the active
current row. While a snooze waits there is no Snooze button, so no Skip
either (Patrick, 166-new, in place of #149-new's Skip button). Skip
finishes this time, the warning goes, and the next one stands. A missed
day it finishes comes off the record, and its "Missed" log line comes
off, as with a late Done (Patrick, 167-new). The pop-up's Skip is a gray
button above Cancel, worded "Skip" as on the alert, shown when the
reminder repeats. The alert and the pop-up save the same stamp through
one door, `skipReminder` in `modules/reminder-items.ts`.

**How long the Done tick stays** (Patrick, #149-new; built #156-new, by
kind alone since #160-new). On its own page the tick shows that it was
done, for a length set by kind: Daily that day; Weekly three days;
Monthly, Quarterly, Yearly, and Birthdays a week. Appointments and
Bucket List stay finished until deleted. That length is a fact in the
kinds table, `tickLastsCode` (172-new). The tick does not follow the
missed-reminder answer: Done is only a matter of its being done, and
what matters by priority is a miss (Patrick, #159-new, in place of
#150-new's tick lasting as long as the warning). The length counts from
the day it was due, not the day Done was tapped (Patrick, #156-new).
Nothing wipes the ticks; once a tick no longer shows, it is cleared with
its notes: the Done time, the time it marked, the old date kept for
Undo, and whether it was done on Daily (Patrick, #156-new).

````

#### Edit 13 — engine: how far ahead, the morning roll, and Done on the phone

File: docs/reminder-shape.md

````from
## How far ahead
````

````to
(end of file)
````

Fingerprint: 81d9b60aaa10

````new
## How far ahead

Depth is one, for every item. Opening the app rebuilds the whole set
from the saved list, and that is what the second copy used to do.
Rock solid is for when you use it.

Each kind's lead list is on its row under **The translator**: the
moment itself, and on Appointments and Birthdays the before-chips the
person chose after it, so an empty chip list still speaks at the time.

A lead is counted back from the next due moment. An offset subtracts
its minutes, hours, or days. A count of zero is the moment itself. A
clock lead steps back that many calendar days and then uses the named
time from Settings. A moment already past is dropped.

Several leads arm only the soonest still ahead. When that one has
fired, the next run arms the next. A kind that waits, by the number of
days on its row, arms nothing until its due date is that near; sixty
days lets a Month-before chip be armed. The wait is measured from the
due date, so a before-chip can be armed while the due date is inside
the window.

Every reminder this engine arms is one moment on a date. The phone's
own daily repeat and weekly repeat are not what this engine writes.

The phone holds sixty-four reminders that have not yet fired. Eight
places are held back. Any reminder already on the phone that this
scheduler does not own takes a place as well. The soonest fill what
is left. The ones that do not fit are the furthest away. The next
run rebuilds from the saved list, so a trimmed reminder comes back
when it is near enough.

## The morning roll

The roll runs before the list is read, on launch, on every return to
the front, and as part of bringing the phone up to date. On a day
that has already been rolled, it does nothing.

A miss is written for each day since the last roll on which an item
fell and was not done, other than Bucket List, and only when the item
has a time. Each day is seen from the morning after: the tree's
calledMissed answers it, and the saved Done time says whether Done
covered it, after a stretch away as on an ordinary morning. A skipped
reminder is not called missed, and the notice says nothing about it
(Patrick, #147-new). A reminder snoozed to a later time the same day,
and not done, is still called missed. One snoozed to another day is not
called missed on the day it left (Patrick, #149-new). A snooze that gave
way to the new one is written as missed once, by the first roll after
it gave way, though it stays saved until its next one has come due.
Each day goes on the reminder's record, under **The record of missed
days**.

Nothing wipes a tick, a snooze or a missed day at the new day. The roll
and every opening take off only what the tree says has run its time: a
tick under **How long the Done tick stays**, a snooze under **A snooze,
judged once**, and a missed day under **The record of missed days**.

On opening, one notice says what failed and what was missed. A fault
tapped away is quiet until the next day. A miss tapped away is gone. Its
words are under **Opening sequence** in
`docs/designed-implementation.md`.

## What Done does to the phone

Saved Done is part of the same reconcile that compares the saved list
with the phone: the scheduler takes the ids of every item that is Done
into it. Every queued copy carrying one of those ids is brought into
line, including an old base, a push-back, a duplicate, or a copy
carrying a retired source word. The next legitimate cycle is still kept
or created. This is one engine answer, not another job for the page or
banner housing to remember.

A banner already showing for that item is taken down, and so is a
banner from before today. A cancellation is read back from the phone,
and anything still there is tried once more. A queued reminder that
remains is spoken: the run records a cancellation fault, and the notice
says under **Some reminders need attention** that it may still arrive.
Failure is not swallowed. A banner already showing that cannot be taken
down stays quiet.
````

#### Edit 14 — app: how to implement Daily

File: docs/designed-implementation.md

````from
Keep `ReminderItemRow` and `applyReminderChange`. Done's three words
````

````to
The design answers are in this file. A sitting that still has to ask
````

Fingerprint: 377663f7d529

````new
Keep `ReminderItemRow` and `applyReminderChange`. Done's three words
are on the translator's table in
`scheduler/translators/translate.ts`. The Done door reads them.

````

#### Edit 15 — app: code words, how a kind is pushed back

File: docs/designed-implementation.md

````from
- **How a kind is pushed back** — snooze on Daily, Weekly,
````

````to
- **What Done does** — thisCycle, advanceDate, endItem. This code is
````

Fingerprint: 227e17708253

````new
- **How a kind is pushed back** — snooze on Daily, Weekly and
  Birthdays; delay on Monthly, Quarterly and Yearly. What each does is
  under **Banner housing**. The
  kind row leaves this off when push-back is not allowed. A pushed-back
  alert's source is the kind's word and this word, as dailysnooze and
  monthlydelay, made in one place. The sources the scheduler owns, and
  their names on Scheduled Reminders, are read from the rows: each
  kind's word, and each pushed-back word. One Time's old words are no
  longer owned: data from an earlier build is not carried over.
````

#### Edit 16 — app: code words, a holiday move

File: docs/designed-implementation.md

````from
- **A holiday move** — before, or after. Left off when unused. It moves
````

````to
- **Day after the set day** — dropped (#119-new). A holiday in the
````

Fingerprint: eec6702704f6

````new
- **A holiday move** — before, or after. Left off when unused. Which
  days it moves for is under the common shape in `docs/reminder-shape.md`.
````

#### Edit 17 — app: code words, the Quarterly step

File: docs/designed-implementation.md

````from
- **A Quarterly step** — none, days30, days60, days90. None means every
````

````to
- **The date line on New and Edit** — left off, it is Due Date.
````

Fingerprint: ef277b8365bb

````new
- **A Quarterly step** — none, days30, days60, days90. None means every
  three months. One chip at a time. A second tap clears it. This is a
  code on the translator's table. The saved item still holds the
  day-count the engine already steps.
````

#### Edit 18 — app: code words, which options a kind may carry

File: docs/designed-implementation.md

````from
- **Which options a kind may carry** — holidays, flexible,
````

````to
A code word is the right shape when the thing is a choice of names.
````

Fingerprint: 153a87b1c0d4

````new
- **Which options a kind may carry** — holidays, flexible,
  whenMissed, secondThursday, and wednesdayAfter: the names on the option
  list, `modules/options/all-options.ts`. Every kind's row on the
  translator's table carries its one list, `allowedOptionIds`. The form
  and the saved-item translator read that row; no option keeps a kind
  switch of its own. Which kind has which is under Options, at the end.

````

#### Edit 19 — app: what a reminder is comes from the table

File: docs/designed-implementation.md

````from
**What a reminder is comes from the table, not its kind's name** (piece
````

````to
### Option bits
````

Fingerprint: 313298f0cc5b

````new
**What a reminder is comes from the table, not its kind's name** (piece
7, built 170-new). The pages ask the table's facts, never the kind's
name. The facts are listed under **What the screens ask the table** in
`docs/reminder-shape.md`.

````

#### Edit 20 — app: option bits

File: docs/designed-implementation.md

````from
- Save keeps a year of birth that Done does not move. That birthdate
````

````to
### Exclusive groups
````

Fingerprint: 05fe0b0f7454

````new
- Save keeps a year of birth that Done does not move

**State bits say what has actually happened to this occurrence.** They
change. Done right now is one of them. A pushed-back stamp and a
skipped-cycle stamp are the same idea: one stamp, or nothing.

A due fact that is also a bit, such as having a time, is not an option
bit.

The translator's table is where each kind's option bits and code words
are set.

````

#### Edit 21 — app: exclusive groups

File: docs/designed-implementation.md

````from
The engine is handed at most one. The saved calendar date is not one of
````

````to
### What a person chooses in Options
````

Fingerprint: 9e32ad3444e9

````new
The engine is handed at most one.

````

#### Edit 22 — app: Flexible's saved shape

File: docs/designed-implementation.md

````from
- **Flexible**: a switch, `flexible`, on or left off; off is Fixed
````

````to
- **If it is missed**: a code word, `whenMissed`, one of its four answers.
````

Fingerprint: 16e2e9a8eea0

````new
- **Flexible**: a switch, `flexible`, on or left off; off is Fixed
  (190-new). Its last Done is kept as `flexibleFrom` once the tick is
  cleared. What the engine is handed for it is under **What a person
  chooses in Options** in `docs/reminder-shape.md`.
````

#### Edit 23 — app: what already stands

File: docs/designed-implementation.md

````from
- One saved list. A page is a filter. An item has one kind. Its physical
````

````to
- One save door: `applyReminderChange`.
````

Fingerprint: dd2dacab2d4f

````new
- One saved list, as under **The path** in `docs/reminder-shape.md`. Its
  physical read-and-change path is `modules/reminder-list-storage.ts`.
````

#### Edit 24 — app: what Done does, and how far ahead to arm

File: docs/designed-implementation.md

````from
## What Done does
````

````to
## Each kind
````

Fingerprint: fa4ee79ad7a9

````new
## What Done does

Done is a code, `doneActionCode`. The three words are:

- **thisCycle** — this occurrence is done. The item comes round again.
  A second tap the same day asks whether to mark it not done. Cancel
  leaves the tick. Mark not done takes the tick off. Daily and Weekly.
- **advanceDate** — this cycle is done, and the saved date moves to the
  next occurrence. A second tap while the tick is showing is un-check:
  this cycle was not done. The tick comes off, and the saved date is the
  cycle that had been due, not the next one. It is not Done for the
  newly armed cycle. Monthly, Quarterly, Yearly, and Birthdays. Yearly
  and Birthdays look from the saved date, as a weekday monthly already
  does. The next fire is not this year's still-ahead time.
- **endItem** — the item is finished. It stays on its page. It no
  longer fires. Delete is how you get rid of it. Appointments and
  Bucket List. They are not the dated tick.

How long each tick shows is under **How long the Done tick stays** in
`docs/reminder-shape.md`. Done removes nothing for good, so it asks
nothing extra (Patrick, #148-new).

A Weekly's Done needs no stamp of its own. Every Done saves its time in
`doneAt`, and the tree reads which week's time it covers from the
existing field group: Done is thisCycle and the repeat unit is week.
The tick's own clean-up takes it off once the tree says the tick no
longer shows. Daily does not gain a cycle stamp.

Skip is not Done. Skip drops this cycle and arms the next. A one-off
has no next cycle, so Skip does not apply.

What Done does to the phone, its reconcile and the banners it takes
down, is under that heading in `docs/reminder-shape.md`.

## How far ahead to arm

The depth, how far ahead each kind waits, and the leads are under **How
far ahead** in `docs/reminder-shape.md`.

````

#### Edit 25 — app: each kind

File: docs/designed-implementation.md

````from
## Each kind
````

````to
**One Time came out of Daily** (Patrick, #161-new; built #162-new). Every
````

Fingerprint: 1ae5c4223637

````new
## Each kind

Each kind's table facts are its row under **The translator** in
`docs/reminder-shape.md`: its repeat, what Done does, whether it can be
pushed back and from which source, how far ahead it waits, its lead
list, and its banner sets. The buttons in each set are under **Banner
housing** below. What follows is each kind's page and form.

The row and the banner read the table's fields. A page does not keep a
private copy of Done, Skip, or Snooze. When a delay is later today,
the row says “Snoozed till: 10:30 AM”. When it is another day, it says
“Snoozed to Tue Dec 8 at 8:00 AM”. If it crosses the year, the year
is there too: “Snoozed to Tue Jan 5, 2027 at 8:00 AM” (Patrick,
#148-new).

**daily** — page Daily. Time is optional. New starts with no time until
Set time. After a time is set, there is a way back to none. With no
time, it is there so you can mark it done when you have already done
it. Daily also shows other kinds that fall today, under **Daily on the
shared list**.

**weekly** — page Weekly. Time is always written; noon if missing. Its
+ Add has no pop-up of its own, and Save's one pop-up is the AM or PM
check. Fixed and Flexible are under **weekly** in
`docs/reminder-shape.md`.

**monthly** — page Monthly. Date required.

**quarterly** — page Quarterly. On Add, the 30, 60 and 90 day chips are
selectable. No chip stays every three months. A chip counts that many
days from the date entered when it is set. The list tile still shows
the date.

**yearly** — page Yearly. Date required.

**appointments** — page Appointments. Something that happens
once is an Appointment (Patrick, #161-new). Date required. The form
does not offer to take the date off. Things with no date belong on
Bucket List. Time required: one cannot be saved without one, and the
form has no way to clear it. A new one opens at 12 noon on today's date,
as Monthly, Quarterly and Yearly do, and Save asks AM or PM (Patrick,
#162-new). The alert at its own time says when it is due in the pages'
own words, "Due: Dec 5, 2026 at 2:00 PM": the date as the lists and
Birthdays write it, and the 12-hour time. The form can have any and all
Reminders before chips on at once. Save does not ask again when none of
them is on. Morning of is not the set time.

````

#### Edit 26 — app: birthdays and Bucket List

File: docs/designed-implementation.md

````from
**birthdays** — page Birthdays. Own kind. A copy of Appointments on the
````

````to
## Daily on the shared list
````

Fingerprint: de8b69326a0e

````new
**birthdays** — page Birthdays. Own kind. A copy of Appointments on the
screen, and a yearly reminder on the one list. Date required. The date
line is Birthdate. Time is optional. After a time is set, there is a
way back to none. Same Reminders before chips as Appointments. The form
can have any and all on at once. Save does not ask again when none of
them is on. A February 29 birthday falls on February 28 in other years,
with the same buttons as any year: Done, OK and the snoozes, and Done
moves it on to next year. Then and Next Day are not on Birthdays.
Decided, not built; today it still uses shifteddayactions. An item on
Birthdays is not also on Appointments or Yearly. A Birthday saved before
the year of birth was split off, its year of birth still in the saved
year, gets it written once: on opening, after the One Time turn and
before the day roll, and on Restore. The translator reads only the saved
year of birth and never the clock. The Birthdays row shows the name and
the birthdate. Calendar month cells say B-day and the first name. The
first name is the first word of Name. Nothing shows the person's age:
the app does not work out an age, and the person works it out from the
birthdate. The reminder, the day's list, and a Birthday on Daily say
Birthday and the first name.

**bucketlist** — page Bucket List. No date and no time. The
keep-the-item button says Save. It is not the Done tick on the list.

````

#### Edit 27 — app: a wait on Daily

File: docs/designed-implementation.md

````from
A wait is done on its own page. The day it was showing on keeps it,
````

````to
A real miss still shows a notice the next time the app is opened, as
````

Fingerprint: 2b8611d2f2fe

````new
A wait is done on its own page. The day it was showing on keeps it,
with the snoozed line, such as “Snoozed to Tue Dec 8 at 8:00 AM”. The
day it was moved to is only for this time. When that day comes, Daily
shows it again, the same way it showed it the first time. Its usual day
does not change. The next time around, it comes on that usual day. The
old day does not also remind.

````

#### Edit 28 — app: the long run becomes one pointer

File: docs/designed-implementation.md

````from
A real miss still shows a notice the next time the app is opened, as
````

````to
Done remembers whether it was on Daily when it was tapped. If it was,
````

Fingerprint: 3323c3c9f1ff

````new
How a missed reminder shows and how long it stays, and how Done, Snooze
and Skip work on it, are under **The decision tree** in
`docs/reminder-shape.md`, from **Not done, after its day** to **How long
the Done tick stays**. What Daily draws for them is above.

````

#### Edit 29 — app: Skip, the from-line, and the snooze passages on Daily

File: docs/designed-implementation.md

````from
**Skip finishes this time** (Patrick, #147-new). Skip comes from the
````

````to
Save writes `timeSetAt` when the day or time is new or changed, or an
````

Fingerprint: eea3f6ff14d9

````new
**Skip finishes this time** (Patrick, #147-new). Skip comes from the
alert or the Snooze pop-up. On its own page, and on Daily for a Daily
reminder, the skipped row stays and shows Skipped where a snoozed time
shows. It says Skipped on the day that was skipped only, every kind
alike (Patrick, #148-new). Then it goes back to its usual day. Done is
still there after a Skip, and it takes the place of Skipped with the
tick.

Which day it shows on follows the day its own schedule chose, including
a holiday move. The from-line names its page; a Birthday on Daily adds
none.

**Daily Snooze selector.** Daily, and a Birthday on its own page
(170-new), ask for 1, 5, 10, 15, 30, or 60 minutes. There is no minute
wheel. The buttons are the same side-by-side buttons as the other snooze
modals, on two rows: 1, 5, and 10, then 15, 30, and 60. The banner
button sets keep 15, 30, and 60. The other reminder pages do not gain
the 1, 5, and 10.

**Snooze waits for the alert** is under that heading in
`docs/reminder-shape.md`, and when the button comes and goes under **One
live firing**. On a page, the row's Snooze comes when the alert comes,
while the page is open, without leaving the page.

````

#### Edit 30 — app: banner housing, Snooze and Delay

File: docs/designed-implementation.md

````from
**Each push-back is named by its word** (Patrick). A Snooze moves a
````

````to
- **routineactions** — Done, OK, Skip, Snooze 15 / 30 / 60 min.
````

Fingerprint: 908f3e0ca64d

````new
**Each push-back is named by its word** (Patrick). A Snooze moves a
reminder by minutes and a Delay by days; how long each stands is under
**One live firing** in `docs/reminder-shape.md`. Each push-back in the
catalog carries its word, and its name is built from it: "Snooze 15
min", "Delay 1 Day". The alerts and the list's pop-up read the same
names. The pop-up shows the Snooze choices on their lines and the Delay
choices on theirs, and offers only the choices a tap would save.

````

#### Edit 31 — app: the options, Holidays, Flexible and If it is missed

File: docs/designed-implementation.md

````from
- **Holidays** moves the reminder off the holidays ticked for it, to the
````

````to
- **Same Day Nth Week**, Monthly only: the same weekday of one week of
````

Fingerprint: 48f2e37c0fbf

````new
- **Holidays** moves the reminder off the holidays ticked for it, to the
  day before, or to the day after when Day after is chosen; how the move
  is worked out is under the common shape in `docs/reminder-shape.md`.
  Its lists, the states, the three custom days, the dates typed once for
  the whole app, the New Year notice, and the check that stops Save while
  a ticked holiday has no date this year are in `docs/options.md`.
- **Flexible**, Weekly only: what it does is under **weekly** in
  `docs/reminder-shape.md`.
- **If it is missed**: its four answers, what each does, and what
  nothing chosen reads as are under **Keep or clear** in
  `docs/reminder-shape.md`.
````

#### Edit 32 — Options document: how a choice is stored

File: docs/options.md

````from
- **How a choice is stored** is a whole-engine rule, written in
````

````to
## Add, Edit, and what moves into Options — decided
````

Fingerprint: bc879ae34e2f

````new
- **How a choice is stored** is a whole-engine rule, written in
  `docs/designed-implementation.md` under "What a person chooses in
  Options": a bit where it fits, otherwise whatever suits the engine,
  settled when it is coded.

````

#### Edit 33 — code analysis: where question B is written

File: docs/code-analysis.md

````from
- **Questions A to C are answered.** A and C are built on the Mac, with
````

````to
  - A: the notice says "from yesterday" only when it was yesterday, and
````

Fingerprint: e155ead13558

````new
- **Questions A to C are answered.** A and C are built on the Mac, with
  finding 3; B needed no building. A and C are written in
  `docs/designed-implementation.md`, and B in `docs/reminder-shape.md`
  under **Keep or clear**.
````

#### Edit 34 — status: finding 24 fixed

File: docs/code-analysis.md

````from
**24. The engine's own document.** `docs/reminder-shape.md` wins where
````

````to
## Part one — the engine's tests
````

Fingerprint: 0460280b7e98

````new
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

````

#### Edit 35 — status: the One Time lead fixed

File: docs/code-analysis.md

````from
- **`docs/reminder-shape.md` still lists One Time** among nine kinds
````

````to
(end of file)
````

Fingerprint: c870e2902de7

````new
- **`docs/reminder-shape.md` listed One Time** among nine kinds
  (lines 62 and 76 to 81), and gave Birthdays the onetimeactions set and
  called their Snooze and their before-chip alert not built (lines 126 to
  133). No code names onetimeactions, Birthdays carry appointmentactions,
  and their Snooze is built. Fixed with finding 24.
````

#### Edit 36 — status: the handoff's item 1

File: docs/handoff.md

````from
1. **One home for what the two design documents share. Next, and it is
````

````to
2. **Finding 4 is built on the Mac and approved by Patrick; it is not on the phone yet.** A
````

Fingerprint: 41afdcb4082b

````new
1. **One home for what the two design documents share is done, and
   waits for Patrick's review.** Documents only. Each passage
   `docs/reminder-shape.md` and `docs/designed-implementation.md` both
   carried is written once: in the engine document where it is how the
   reminders behave, in the app document where it is the app's
   vocabulary or a page, with a pointer from the other. What changed,
   and why, is in
   `docs-ref/build-sheets/build-sheet-one-home-design-docs.md`.
````

#### Edit 37 — status: the handoff's line on the passages both carry

File: docs/handoff.md

````from
missing-day mark an alert carries is read back by the reconcile and by
````

````to
**A code analysis has begun: every file read against the design, for
````

Fingerprint: 0769f0264b65

````new
missing-day mark an alert carries is read back by the reconcile and by
nothing else.

````

#### Edit 38 — status: the pending list

File: docs/pending.txt

````from
NEXT: one home for what the two design documents share. They carry the
````

````to
Also: finding 10 is built on the Mac, with the two faults found with it
````

Fingerprint: edee121146e9

````new
DONE, FOR YOUR REVIEW: one home for what the two design documents share.
Every passage the two carried is now written once, with a pointer from
the other document, and the out-of-date lines in them were checked
against the code. Documents only; nothing in the app changes.

````

## The applier

```python
import re, sys, hashlib, pathlib
sheet_path, root = sys.argv[1], pathlib.Path(sys.argv[2])
mode = sys.argv[3] if len(sys.argv) > 3 else 'check'  # check, apply, or fill
sheet = open(sheet_path).read()
FENCE = re.compile(r'(?ms)^````(\w+)\n(.*?)^````$')
def fingerprint(text): return hashlib.sha256(text.encode()).hexdigest()[:12]
files, prints, ok = {}, [], True
for block in re.split(r'(?m)^#### Edit ', sheet)[1:]:
    name = block.split('\n', 1)[0]
    rel = re.search(r'(?m)^File: (\S+)', block).group(1)
    want = re.search(r'(?m)^Fingerprint: (\S+)', block).group(1)
    parts = dict(FENCE.findall(block))
    start, end, new = parts['from'].rstrip('\n'), parts['to'].rstrip('\n'), parts['new']
    if rel not in files: files[rel] = (root / rel).read_text().split('\n')
    lines = files[rel]
    found = [i for i, l in enumerate(lines) if l == start]
    if len(found) != 1:
        print(f'FAIL {name}: the "from" line is there {len(found)} times'); ok = False; prints.append(want); continue
    s = found[0]
    if end == '(end of file)':
        e = len(lines) - 1 if lines[-1] == '' else len(lines)
    else:
        after = [i for i in range(s + 1, len(lines)) if lines[i] == end]
        if not after:
            print(f'FAIL {name}: the "to" line is not after the "from" line'); ok = False; prints.append(want); continue
        e = after[0]
    got = fingerprint('\n'.join(lines[s:e]))
    prints.append(got)
    if mode != 'fill' and got != want:
        print(f'FAIL {name}: the lines have changed since the sheet was written'); ok = False; continue
    files[rel] = lines[:s] + new.split('\n')[:-1] + lines[e:]
    print(f'OK   {name}')
if mode == 'fill':
    it = iter(prints)
    open(sheet_path, 'w').write(re.sub(r'(?m)^Fingerprint: \S+', lambda m: 'Fingerprint: ' + next(it), sheet))
elif mode == 'apply':
    if not ok: sys.exit('Nothing written: an edit failed.')
    for rel, lines in files.items(): (root / rel).write_text('\n'.join(lines))
    print('Written.')
sys.exit(0 if ok else 1)
```

## The comparison

It prints each engine paragraph that has a near copy in the app document,
with how alike they are, from 0 to 1. Above about 0.6 is a copy.

```python
import re, sys, difflib
def paras(p):
    lines=open(p).read().split('\n')
    out=[];cur=[];start=None
    for i,l in enumerate(lines,1):
        if l.strip()=='' or l.startswith('#'):
            if cur: out.append((start,i-1,' '.join(x.strip() for x in cur)))
            cur=[];start=None
            continue
        if re.match(r'\s*[-*] |\s*\d+\. ',l) and cur:
            out.append((start,i-1,' '.join(x.strip() for x in cur))); cur=[];start=None
        if start is None: start=i
        cur.append(l)
    if cur: out.append((start,len(lines),' '.join(x.strip() for x in cur)))
    return out
A=paras(sys.argv[1]); B=paras(sys.argv[2])
norm=lambda t: re.sub(r'\W+',' ',t.lower()).strip()
for a in A:
    na=norm(a[2])
    if len(na)<60: continue
    best=None
    for b in B:
        nb=norm(b[2])
        if len(nb)<60: continue
        sm=difflib.SequenceMatcher(None,na,nb,autojunk=False)
        if sm.real_quick_ratio()<0.5 or sm.quick_ratio()<0.5: continue
        r=sm.ratio()
        if best is None or r>best[0]: best=(r,b)
    if best and best[0]>=0.45:
        print(f"{best[0]:.2f}  engine {a[0]}-{a[1]}  <->  app {best[1][0]}-{best[1][1]}  | {a[2][:90]}")
```

## What the comparison prints after

Fifteen lines, every one a pointer, a heading or a general sentence, none
above 0.6. Run on test copies when this sheet was finished:

```text
0.51  engine 3-5  <->  app 7-9  | Brought current at #142-new, 2026-10-16. This is the live engine detail. The designed impl
0.54  engine 16-17  <->  app 269-270  | - **The translator** turns a saved reminder into what it is: its kind, its bits, and its f
0.48  engine 22-24  <->  app 585-587  | - **The calendar code** works out the dates and times: the next due day, holiday moves, th
0.46  engine 29-30  <->  app 343-343  | Before #152-new this file said the scheduler is the engine. It is one of the four.
0.51  engine 49-49  <->  app 269-270  | 1. The translator reads the saved list and says what each item is.
0.45  engine 61-63  <->  app 432-433  | There is one translator. A table has one row per kind, and the row is set once at the boun
0.54  engine 65-71  <->  app 442-446  | The row says the repeat, what Done does, whether a push-back is allowed and from which sou
0.46  engine 115-118  <->  app 442-446  | **yearly** — repeats every year. Done moves the date. It can be pushed back, from yearlyde
0.48  engine 137-139  <->  app 432-433  | The code words, the option bits, and the exclusive group on the Monthly row are written un
0.47  engine 207-211  <->  app 262-264  | **What has happened.** `isDoneBit` is done right now. `pushedBackToStamp` is the one momen
0.49  engine 293-294  <->  app 419-421  | How long this line stays is the reminder's own keep-or-clear answer, under **Keep or clear
0.48  engine 432-432  <->  app 343-343  | **The answer decides, never the kind, the page or the day** (Patrick,
0.46  engine 469-470  <->  app 145-147  | - **It shows the way a missed reminder does:** a line on Daily and on its own page, bold r
0.46  engine 542-545  <->  app 1017-1019  | - Where it is snoozed to is where it shows and fires, and nowhere else; what Daily shows i
0.46  engine 594-597  <->  app 216-218  | the day it was due, not the day Done was tapped (Patrick, #156-new). Nothing wipes the tic
```
