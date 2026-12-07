# Build sheet — the decision tree

Written 2026-12-05, the sitting after #150-new, from a full read of
`docs/reminder-shape.md`, `docs/designed-implementation.md`, and every
file in `scheduler` and `scheduler/tests`.

**Where it stands (169-new, 2026-12-07).** Pieces 1 to 5c are built
and committed. Pieces 1 and 2 are on Patrick's phone; the rest are not.
Piece 6 is in two halves (169-new): 6a, the engine, is built, with
TypeScript clean and 588 Mac checks passing; 6b, the screens, is next. How
long missed lines stay is answered on the reminder, under **Keep or
clear** in `docs/reminder-shape.md`. File and line numbers under Part 2 are
as of 2026-12-05; the code has moved since, so search by name.

## How to use this sheet

This sheet stands in for those reads. A building session reads this
sheet, then only the files the piece it is building names under
**Read first**. It does not read the two design documents or the whole
scheduler again.

Build one piece per go, in the order below. After each piece:
TypeScript is clean (`npx tsc`), and every Mac check passes
(`node --experimental-strip-types scheduler/tests/run-all.ts`). The
count before the tree was 490; after the first half of Piece 2 it is
513, and 515 after the #152-new fix; 498 after piece 3, whose old
overnight-wipe checks went. Patrick tries each piece on his phone before the next.

Three kinds of statement are in this sheet, and they are marked:

- **Decided** — Patrick's design. Carried here word for word in
  substance. Do not change it, and do not ask him again.
- **Found** — what the code does today, from the read. File and line
  numbers are as of 2026-12-05.
- **Proposal** — how this sheet suggests building it. Patrick looks it
  over. A building session may improve a proposal, and says so in its
  report.

A building session does not answer a design question itself.

---

## Part 1 — The design (Decided)

### Why a tree

The bits depend on each other. The kind's abilities gate its states:
done only counts if it can be done, and a snooze only counts if it can
be snoozed. A tree tests those first and goes down only the branches
that exist. A flat table that matches the whole row at once would be
mostly impossible rows. Speed does not decide it. What decides it is
that there is one place, read top to bottom (Patrick, #147-new).

It is not a patch, not a list of things to remember, and not a second
system beside the engine. It is built before the Expo steps (Patrick,
#148-new). It takes over the Skip and visitor change without undoing
it.

### Stage one — the control word

One place works out the word for one reminder on one due day, at one
moment, once. Nothing else works these out.

- **What the reminder is**, already on the translator's table: the kind
  itself, can be done, can be snoozed, repeats, what Done does (ends
  it, moves the date, or this time only), has a time, waits until near.
  The kind is there so the check's table can name each row, and for a
  decision no fact answers. A decision a fact answers uses the fact
  (Patrick, #149-new).
- **What is true of this due day**: a day it normally falls on, holiday
  moves included; the day a snooze moved it to; the day a snooze moved
  it away from; Done covers this day; Skip covers this day; past,
  today, or ahead; near enough to set an alert.
- **What is true at this moment, for the Snooze button only**: the
  alert has come; a snooze is waiting. The next one being nearer than
  the last is replaced by the live firing (#151-new); the tree's
  `nextNearerThanLast` comes out in the second half of Piece 2.

The calendar work behind those stays in `leadmoments.ts`. Stage one
calls it and writes down the yes or no.

### Stage two — the one tree

It takes a word and gives one answer: belongs on Daily, shows on
Daily, sets the usual alert, sets the snooze alert, called missed, has
a Snooze button, carries the not-done warning, tick shows. Its
first tests are on the abilities, not on a kind's name. Daily, the
alerts, the missed notice, and the Snooze button all ask it, so they
cannot disagree.

### The check prints the table

A Mac check runs every possible word through the tree and prints the
result as a table. Every word must reach an answer. Words that cannot
happen are listed as impossible, so they are seen.

### The alert loop

The reminder's coming due days are listed in calendar order, with a
snooze's new day added. The tree is asked about each. Skipped, done,
or left by a snooze is no alert, and the loop goes on. The first yes is
the one alert set; depth stays one. On a snooze's new day the answer
also sets the snooze alert. About ten steps at most guard against a
fault. The question is about the due day. An early reminder that
sounds the day before is worked out afterwards, from the lead times.

### What stays outside the tree

The calendar, holiday moves, the last-day-of-month rule and time
zones. Lead times. Fitting into the phone's 64 places. The saves for
Done, Skip, and Snooze, and the overnight clearing; the tree only
reads what they store. Which holidays count only changes which days
are due days, so the holidays can come after the tree without undoing
it.

### Not done, after its day (#149-new, #150-new)

A reminder whose day has passed without Done stays on Daily with a
warning that it was not done. The warning is bold and red, easier to
notice than the line under a row today. On Daily a visitor carries the
warning only, with no buttons. Its buttons stay on its own page: Done,
and Snooze or the day, week and month delays. Once one is tapped, its
words take over, Done or the snoozed line, and the warning goes, on
Daily as well. Done marks the missed one, not the next.

How long the warning stays is one question, the same on every kind
that has a day, worded by what it does (Patrick, #158-new and #159-new):
hold it until I delete it; hold it until the next time it comes up, then
let it go with the new one; drop it if it is missed. With no time there
is no question. One Time and Appointments are not asked; a missed one
stays, not active, until it is deleted (Patrick, #160-new). It replaces *If missed, does it still need doing?*. The words are
under **Keep or clear** in `docs/reminder-shape.md`. What else holds:

- **Daily** (Patrick, #151-new): a missed Daily gets its own line on the
  Daily page, marked with the day it was from and the red warning. The
  line has no buttons. It tells that a dose was missed; it is not a way
  to take it late. Deleting it takes away only that notice, not the
  Daily itself, and the log keeps that day as missed. Each missed day
  gets its own line. Today's row stands beside it as usual.
- **One Time**: gone from Daily (Patrick, #161-new; built #162-new).
  Something that happens once is an Appointment.
- **Appointments**: no recovery; the answer to a miss is a new one.
- **Weekly, Monthly, Quarterly, and Yearly**:
  - **How the questions are asked** (Patrick, #157-new): on New, no
    question has an answer picked, and each must be answered. Save asks
    whatever is still unanswered, in the one pop-up that already asks to
    check AM or PM. Edit of a reminder saved before the questions asks
    them the same way at Save.
  - **Yearly** (Patrick, 2026-12-05): a warning still up shows on Daily
    and on its own page. On its own page Snooze and Done sit with the
    warning; on Daily it has no buttons.
  - **Weekly** (Patrick, 2026-12-05): fixed — Done while the warning is
    up marks the missed one. Flexible — Done goes with the one that was
    active, because the next one is set from Done.
- **Bucket List**: never. It has no day.

A listing with no time is not a reminder and does not fire, so it
carries no warning and is never called missed (Patrick, #151-new).
A week was weighed for a missed One Time and turned down: nothing comes
after a One Time, so it would vanish undone (Patrick, #151-new). A missed one snoozed to another day
shows the snoozed line on Daily for the rest of the day it was snoozed,
then nothing until its new day (Patrick, #151-new). An answer already given to the old still-needs-doing question is
not carried over; it is dropped at the next Save or Restore (Patrick, #160-new).

**Done marks the one you tapped it on** (Patrick, #151-new; not
built). On every kind, so that anyone can predict it. A banner belongs
to its own day: Done on yesterday's banner marks yesterday's, whatever
time it is tapped, 12:30 at night, 9 in the morning, or noon. A row
shows one firing, and Done marks that one: on today's row, today's; on
a Weekly's own page while the hanging one shows with its warning, the
hanging one. A missed Daily line has no Done; it is deleted. The log
shows the one marked as done, with the time it was tapped. Done ahead
of time is still allowed. It is a rule of its own in the machinery. No
test of which one is nearer decides it. His example is a Daily at 11 PM
for medication, often ticked off after midnight; with some
medications, knowing it was taken matters a great deal.

**One live firing** (Patrick, #151-new; not built). Each reminder has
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
undone, and goes when it is done, skipped, or the next one comes
due. Then the next one comes alive and its button waits for its own
alert. This replaces the test of whether the next one is nearer than
the last (Patrick, #151-new).

**A late Done is taken, not missed** (Patrick, #151-new; not built).
Done on last night's banner after midnight records that one as taken,
at the time it was tapped, and no missed line stays. If the morning
roll has already written it as missed, the Done takes that mark back,
so the log never says both. Patrick's tap is the final word: Done means
taken, and deleting the missed line means missed. The banner is not
dropped at midnight, because a late dose could not then be recorded.

### Letting it go (#149-new)

A missed One Time or Appointment is let go by deleting it, which asks
first. A repeating one has no Skip button on its own page. Skip is one of the choices in the
Snooze pop-up, there wherever Snooze is: on an active missed line or the
active current row. While a snooze waits there is no Snooze button, so no
Skip either (Patrick, 166-new, in place of #149-new's Skip button). Skip finishes this time, the
warning goes, and the next one stands. It is not called missed.

### How long the Done tick stays (#149-new, #150-new)

On its own page the tick shows that it was done, for a length set by
kind. It does not follow the missed-reminder answer (Patrick, #159-new,
in place of #150-new's tick lasting as long as the warning):

- Daily and One Time: that day.
- Weekly three days; Monthly, Quarterly, Yearly, and Birthdays a week.
- Appointments and Bucket List: finished until deleted.
- A visitor marked done stays on Daily with the word Done until the end
  of that day only.

This replaces the one-day tick of #127-new.

### Weekly: Fixed or flexible (#149-new)

Adding a Weekly asks Fixed or flexible, at Save, with the
"If it is missed" question; Weekly's + Add has no pop-up of its own
(Patrick, #157-new). Fixed stays on its weekday, like trash day.
Flexible sets the next one a week from when it is marked done, like
laundry. Not marked done, the next one comes a week after the one it
missed (Patrick, #156-new). A Weekly saved before this starts as fixed,
and Edit offers the same choice. A new flexible Weekly starts on the
weekday picked, the same as a fixed one, and acts differently only after
that first time (Patrick, #157-new). Weekly has no Holidays, fixed or
flexible: it never moves for a holiday, and a holiday move saved on an
older Weekly is dropped at its next Save or Restore. This replaces the
Thanksgiving move of #119-new (Patrick, #157-new). When a
fixed Weekly's snooze runs into its next due day, the new one takes
over and the snooze goes. The clean-up that drops an old snooze asks
the tree when the next one is due, not the plain weekday.

### Birthdays and early reminders (#149-new)

- A Birthday alert at the moment itself gets a Snooze by minutes, to
  later that same day, never by days. Its banner set is
  onetimeactions: Done, OK, Delay 15 / 30 / 60 min. A snooze that would
  go over into the next day is not saved: it never sounds, the birthday
  is missed at midnight, and the next day its missed line shows with its
  buttons for the length the design sets (Patrick, 169-new).
- A before-chip alert, on a Birthday or a One Time, carries only OK,
  from the appointmentsok set, with no Done and no Snooze. The row's
  Snooze waits for the alert at the moment itself.

### The morning roll (#147-new, #149-new, #150-new)

- A skipped reminder is not called missed, and the notice says nothing
  about it.
- A reminder snoozed to a later time the same day, and not done, is
  still called missed. One snoozed to another day is not called missed
  on the day it left.
- Daily's tick comes off, and a Daily snooze that has already fired
  comes off. **One still waiting comes off too** (Patrick, #155-new, in
  place of "one still waiting stays"): the new one wins at the start of
  its day, and the old one becomes a missed line (piece 5).
- The visible check comes off One Time overnight. On Weekly and the
  dated kinds it comes off when its time is up: three days on Weekly, a
  week on the dated kinds. Appointments and Bucket List
  stay finished. A Weekly snooze stays. The Weekly spent-week stamp
  stays until the next speaking time.

### What already stands and must keep working

These are built and committed. The tree takes them over; it does not
undo them.

- **Snooze waits for the alert** (2026-12-04). The row has no Snooze
  button until the alert has come; it comes while the page is open.
  Each alert gets one Snooze; while it waits there is no button. The
  delay starts at the tap. Where it is snoozed to is where it shows and
  fires, and nowhere else; its usual day does not change. Done can be
  marked ahead; once done there is no Snooze, and a delay tapped on an
  old alert does nothing. A Weekly marked done ahead of its day stays
  off Daily that day and is not called missed. After Skip there is no
  Snooze until it comes up again. An undone reminder keeps its button
  while it hangs (#151-new, in place of the nearer test). Save writes `timeSetAt`
  when the day or time is new or changed; a moment before it never
  spoke.
- **Visitors** (#147-new, #148-new). A reminder from another page due
  today stays on Daily until the day ends, whatever is done with it. It
  has no buttons there; a tap opens its own page. What was done shows
  as words on its row: Done, Skipped, or the snoozed line ("Snoozed
  till: 10:30 AM" the same day; "Snoozed to Tue Dec 8 at 8:00 AM"
  another day; the year added when it crosses one). Done ahead, from
  its own page, does not bring it onto Daily. Done remembers whether it
  was on Daily when tapped (`doneOnDaily`).
- **Skip finishes this time** (#147-new, #148-new). Skip comes from the
  alert. The row says Skipped on the skipped day only, every kind
  alike. Done is still there after a Skip and takes its place. A Skip
  from the alert writes Skipped on the item's own log only, never on
  Daily's for a visitor.
- **Depth is one.** Every reminder armed is one moment on a date.

---

## Part 2 — Where the answers live today (Found)

These are the separate places the tree replaces or is called from.
Line numbers are from the morning of 2026-12-05, before #151-new. Since
then `shown-on-date.ts` and `missablesDueOnDays` ask the tree, the
calendar walkers moved to `leadmoments.ts`, and `skippedFire` and the
stage-one facts live in `tree.ts`. `stillwanted.ts` and
`remindersfor.ts` are as described.

### `scheduler/shown-on-date.ts` (339 lines)

- `shownOnDate` (line 36) — Daily, the missed notice. **Tests kinds by
  name** at lines 37–41: daily always; oneTime only on its saved date;
  bucketlist never; completed never; appointments on its saved date.
  Then Weekly Done cover, the wait's destination and left day, and
  `occursOn`.
- `onDailyToday` (line 65) — Daily's own list. `shownOnDate`, plus a
  visitor that left today by a wait, plus a visitor done today with
  `doneOnDaily`.
- `withDoneOnDaily` (83), `doneToday` (94).
- `alertInFront` (128–182) — the one answer to whether there is an
  alert to snooze. Separate branch for daily and oneTime (140–146).
  Weekly Done hold (150–153). Waiting delay that meets the usual day
  (159–166). "Nearer the next one than the last" (179–181).
- `withWait` (191), `withoutWait` (200) — the Snooze save. A cross-day
  wait writes `leftCycleStamp` = the fire it left.
- `skippedThisTime` (212–220) — **the Monthly holiday fault**: for any
  kind not week, line 216 compares the skip stamp's calendar day with
  now. The stamp is the set date, so on a holiday-moved day the Skip is
  not seen and Snooze is not held back.
- `skippedThisTimeOf` (230), `skippedOnDate` (241), `skippedFire`
  (249–262: day → the stamp; week → `weeklyDoneCovers`; dated → the
  fire nearest the stamp).
- Calendar walkers: `fireOnCalendarDay` (286), `fireAfter` (293, a
  ten-step guard), `fireBefore` (305), `twoCyclesBefore` (315).

### `scheduler/stillwanted.ts` (160 lines)

- `isStillWanted` (55–123) — the order Done, Skip, push-back, time.
  Answers `wantsRemindersBit`, `dropsThisOccurrenceBit`,
  `pushedBackToMoment`, `skippedThisCycleBit`. A Skip stamp holds
  through the end of its calendar day (`skipStillHolds`, 148).
- `reminder-shape.md` says this block stands as written until the tree
  is built.

### `scheduler/remindersfor.ts` (202 lines)

- `remindersFor` (45–131) — the join. Push-back first (59–61). Weekly
  Done hold arms the next real fire (67–75). One-offs: soonest lead
  still ahead (77–96). Repeating: Skip asks from the skip stamp, Daily
  Done from tomorrow (102–107); today's moments dropped after Done
  (109–112); the left day and the moved-to day dropped (113,
  `withoutQuietedDay` 138); waiting kinds checked against the due date
  (119–126).
- Every lead of a one-off gets the same banner set (`baseReminder`,
  177–202, `categoryIdentifier` from the row). That is why a One Time
  before-chip carries onetimeactions today.

### `scheduler/miss-candidates.ts` (102 lines)

- `unprocessedDays` (28), `missablesDueOnDays` (55–60) — the missed
  notice asks `shownOnDate` and `skippedOnDate` for each rolled day.
- `clearStartingOccurrenceTicks` (82–102) — **cannot be reached**: it
  returns early when the item is not completed (line 87), and the roll
  runs `clearOvernightRepeatingTicks` first, which has already taken
  every dated tick off. So `doneAt` and the `prior…` fields are never
  dropped there.

### `scheduler/dailyreset.ts` (67 lines)

- `resetForNewDay` (43–48) — on Daily items, takes off the tick and
  **every snooze, waiting or not**.
- `clearOvernightRepeatingTicks` (58–67) — takes the tick off every
  kind that is not Daily and not endItem, overnight.

### `scheduler/weeklyreset.ts` (90 lines)

- `resetForNewCycle` (73–90) — a Weekly Done stamp is spent when its
  `doneHoldsUntil` arrives. A postpone is dropped when it is older than
  `lastOccurrence` (line 85), which is **the plain set weekday**, not
  the tree's next due day.

### `scheduler/scheduler.ts` (653 lines; touches the phone)

- `rollTheDayOver` (102–137): misses written from the pre-clear list
  (116–119), then Daily reset, then `clearOvernightRepeatingTicks`,
  then `clearStartingOccurrenceTicks` (121–129).
- `runWeeklyReset` (153–208): builds chores with `doneHoldsUntil` from
  `weeklyDoneHoldsUntil` (162–177); keeps `leftCycleStamp` with a kept
  postpone (193–200).
- `recordMisses` (234), `gatherWanted` (342), `runOnce` (592): the
  order is daily reset, weekly reset, gather, reconcile, apply, sweep.

### `scheduler/translators/translate.ts` (884 lines)

- The kind table, `rulesByKind` (621–631). Rows: daily (360), weekly
  (386), monthly (420), quarterly (450), yearly (462), appointments
  (473), birthdays (526), oneTime (566), bucketlist (602).
- Birthdays today: `canBePushedBackBit: false`, no push-back source,
  `bannerButtonsCode: 'appointmentsok'` (526–564).
- `withWeeklySpentCycle` (699) — a Weekly with a live `doneAt` hold
  reads as done.
- `doneActionCodeOf` (804), `usesWeeklyCycleStampOf` (814),
  `repeatUnitCodeOf` (799), `waitsUntilNearDaysOf` (850).

### `scheduler/leadmoments.ts` (812 lines) — stays outside the tree

- `baseMoment` (86) — the next due moment after a time, holiday moves
  and the carried day-after fire included.
- `weeklyDoneCovers` (254) — the fire nearest the moment Done was
  pressed. `weeklyDoneHoldsUntil` (281) — the fire after that.
- `applyHolidayMove` (135), `carriedHolidayFire` (166),
  `isUsFederalHoliday` (583, the fixed US list).

### Other scheduler facts the tree reads

- `scheduler/inputshape.ts` — `ShapedItem` (215). State fields:
  `isDoneBit`, `pushedBackToStamp`, `leftCycleStamp`,
  `skippedCycleStamp`, `doneAtStamp`.
- `scheduler/sources.ts` — fourteen notification sources. There is
  **no Birthday snooze source**.
- `scheduler/banneractions.ts` — the six button sets (151–161).
- `scheduler/health.ts` — `missesForRollover` (243): no hour or minute
  means no miss; after a gap every item counts. Misses are kept under
  `reminder_misses` and cleared when the notice's OK is tapped.

### Saved fields in use on a reminder (seen in the scheduler code)

`id`, `kind`, `label`, `year`, `month`, `day`, `hour`, `minute`,
`completed`, `doneAt`, `doneOnDaily`, `snoozedUntil`,
`leftCycleStamp`, `skippedCycleStamp`, `timeSetAt`, `reminders`,
`holidayMove`, `floatsWithPhone`, `dueTimeZoneText`, `weekdayOrdinal`,
`ordinalWeekday`, `afterWeekday`, `afterDayCount`, `intervalMonths`,
`intervalDays`, `birthYear`, `priorYear`, `priorMonth`, `priorDay`,
`shadeCalendar`, `shiftedChoice`. The type itself is in
`modules/reminder-types.ts`, read at #151-new.

### Mac checks that hold today's behavior and will change

These are expected to change on purpose. Change them with the piece
that changes the behavior, and say so in the report.

- `scheduler/tests/wait.test.ts` line 316, "An early reminder on a One
  Time is an alert that can be snoozed" — the design now says it is not.
- `scheduler/tests/dailyreset.test.ts` line 36, "A new day takes
  yesterday's snooze off with it" — stands as it is since #155-new; the
  missed line for that snooze comes with piece 5.
- `scheduler/tests/dailyreset.test.ts` line 73, the overnight tick
  test, and `scheduler/tests/miss-candidates.test.ts` lines 395–451,
  the dated tick tests — changed in piece 3 (#156-new).
- `scheduler/tests/translatorcadence.test.ts` line 139 (Birthdays has
  no push-back source) and line 184 (Birthdays use appointmentsok).

---

## Part 3 — The pieces (Proposal)

Each piece is one go. Each names what it reads first, outside this
sheet.

### Piece 1 — The tree, alone, with its check table

**Built at #151-new.** What differs from the proposal below: stage one
moved to Piece 2, because it is the one step that touches existing
code. The full table prints when the check runs on its own with
`--table`; the full run prints one line per kind and the impossible
words by reason. The check's kind rows come from the design.

Build stage one and stage two in a new file, `scheduler/tree.ts`, and
its Mac check, `scheduler/tests/tree.test.ts`, added to `run-all.ts`.
Nothing calls the tree yet, so the app does not change.

- **The word** (proposal): a plain object of named yes-or-no fields,
  not a packed number — the standing rule for bits. Three groups, as
  stage one lists them: the kind's abilities (from the shaped item),
  the due day's facts, and the moment's facts.
- **The answer** (proposal): `showsOnDaily`, `setsUsualAlert`,
  `setsSnoozeAlert`, `calledMissed`, `hasSnoozeButton`. Two more are
  needed by Part 1 and are proposed here: `carriesNotDoneWarning`, and
  `tickShows`. A building session that finds those belong elsewhere
  says so.
- **Stage one** is a function of the saved item, one due day, and now.
  It calls `leadmoments.ts` for every calendar fact and decides
  nothing itself.
- **The check** walks every word, prints the table, fails if any word
  has no answer, and lists the impossible words. Proposal: walk each
  kind's own abilities with every combination of day and moment facts,
  so the table has one block per kind and names it.
- **Read first**: `modules/reminder-types.ts`.

### Piece 2 — Today's questions ask the tree

**First half built at #151-new.** Stage one is in `scheduler/tree.ts`:
`reminderFactsOf`, `dayFactsOf`, `controlWordOn`, and `alertWordOf`
for the alert in front. `shownOnDate` asks the tree's `belongsOnDaily`,
`onDailyToday` its `showsOnDaily`, `alertInFront` its
`hasSnoozeButton`, `missablesDueOnDays` its `calledMissed`, each day
seen from the morning after; `skippedOnDate` reads stage one's Skip
fact. Added on the way: the fact `livesOnDaily` (Daily and One Time keep
their place on their day after Done) and the answer `belongsOnDaily`.
The Snooze button no longer refuses a day ahead, so a One Time's early
reminder still opens Snooze until Piece 6. The Monthly holiday Skip
fault is fixed and has its own check. Differences found, all in line
with the design: after a Skip on a dated kind, Snooze stays away until
the next one (before, it came back the day after); a One Time done and
then a gap is no longer called missed; a One Time snoozed past midnight
shows on the new day.

**Fixed at #152-new.** On the phone, a Daily with no time had gone from
the Daily page: `fallsOnThisDay` comes from the calendar, which finds no
day without a time. `belongsOnDaily` in `scheduler/tree.ts` now answers
a Daily from its kind, every day, before it asks whether this is its
day; the day a snooze left is still quiet. The check's rule that nothing
belongs on a day not its own counts every day as a Daily's own. New
checks: "A Daily with no time stays on Daily every day" in
`tree.test.ts`, and "A saved Daily with no time is on Daily every day,
done or not" in `wait.test.ts`. TypeScript is clean and 515 Mac checks
pass.

**Second half, next: the alert loop.** It is built on the one live
firing (Decided at #151-new, items 5 and 8). What it has to carry:

- **Done covers the right day.** Stage one today takes any tick other
  than a Daily's as covering every day, which is how the morning roll
  always read it. The loop cannot: it would never arm the next one.
  Proposal: a Weekly Done covers the fire `weeklyDoneCovers` names; a
  dated Done covers the days before its new saved date, not the new
  date; a Daily's tick covers today; an ending Done covers every day.
  Daily's list and the missed notice must still pass unchanged.
- **The nearer test comes out.** `nextNearerThanLast` leaves the word
  and `alertWordOf`; the Snooze button follows the live firing. Checks
  in `wait.test.ts` that hold the nearer test change on purpose; find
  them by searching for "nearer". Proposal: on Daily the live firing
  moves to today's at midnight, so yesterday's Snooze ends then.
- **Today's arming, case by case**, each to come out the same through
  the tree: a Weekly Done arms the fire after the one it covers; a
  Daily Done arms tomorrow; a Skip arms the one after the skipped fire;
  a snooze alert stands beside the usual alert, and is armed only when
  still ahead; a promised snooze stands even when the time was cleared;
  the day a snooze left, and the day it moved to, drop the usual alert;
  a kind that waits arms nothing until near; a missing-day shift keeps
  its own banner set; one-offs keep their own branch, the soonest lead
  still ahead; a next fire whose leads have all passed arms nothing
  that run. **Proposal**: the snooze alert is asked separately on its
  own day, as today, rather than stopping the loop, so a short snooze
  and the next usual alert both stand.
- `isStillWanted`: say in the report whether it becomes the tree's
  first questions or is retired.
- **Read first**: `scheduler/remindersfor.ts`, `scheduler/stillwanted.ts`,
  and `scheduler/tree.ts`. Search the checks rather than reading them
  whole.

Re-point the existing answers at the tree, with no change in what the
app does, except the two fixes below.

- `shownOnDate`, `onDailyToday`, `alertInFront`, `skippedOnDate`, and
  `missablesDueOnDays` ask the tree. `shownOnDate` no longer tests
  kinds by name.
- `remindersFor`'s repeating branch becomes the alert loop: due days in
  calendar order, a snooze's new day added, the first yes armed, about
  ten steps at most. Lead times are worked out afterwards from the
  chosen due day. `isStillWanted` is then either the tree's first
  questions or is retired; the session says which.
- **Fixed by this piece**: the Monthly holiday Skip fault
  (`skippedThisTime`, line 216), because the tree works from the due
  day, holiday moves included.
- Every current Mac check passes unchanged, apart from any the session
  names as having held the holiday fault.
- **Read first**: nothing beyond this sheet and the scheduler files it
  changes. To find callers, search the app for each function's name
  rather than reading whole pages.

### Piece 3 — The morning roll and how long ticks last

**Built at #156-new.** What differs from the plan below:

- `doneAt`, the `prior…` fields and `doneOnDaily` are cleared with the
  tick once the tree says it no longer shows (Patrick, #156-new). The
  clean-up is `clearSpentTicks` in `scheduler/dailyreset.ts`, run by
  `runCycleReset` (was `runWeeklyReset`) in `scheduler/scheduler.ts` on
  every open, so a length that ends at a fire time is not missed.
- The tick's length counts from the day it was due (Patrick, #156-new).
  `tickShowsAt` in `scheduler/tree.ts` asks the tree about the day Done
  was for: a Daily or One Time the day Done was pressed, a Weekly the
  fire its Done covers, a dated kind its old date, carried by the
  translator as `priorSavedDate`.
- Every Done saves `doneAt`, Siri's included. "Done today" reads it on
  every kind.
- Also asked of the tree: the alert take-down (`doneItemIdsOf` in
  `scheduler/presented.ts`, Done covers today).
- `resetForNewCycle` keeps only the Weekly postpone, against the real
  latest fire (`fireBefore`).
- `missesForRollover` still reads the saved tick. It stays right because
  the clean-up runs on every open; piece 5 still takes it.
- The start-of-day fault now says "The app could not finish starting the
  day, so yesterday's missed reminders may not be listed. It will try
  again the next time it opens." The clean-up failing is quiet (Patrick,
  #156-new).

**Rewritten (Patrick, #155-new).** Nothing wipes the ticks. The tree
already answers, for any day, whether the tick shows (`tickShows`, from
the lengths in Part 1), and every kind saves what it needs to answer it.

- **The rows ask the tree for the ✓.** Today the ✓ is the saved
  `completed` (`components/ReminderItemRow.tsx`), and `tickShows` is used
  by nothing but its checks.
- **A Daily's Done saves its time**, as Weekly, Appointments and Bucket
  List already do. Today a Daily's tick has no time, so the tree takes it
  as covering whatever today is (`tickCoversDay`), and only the overnight
  clear keeps yesterday's Done from counting today.
- **The overnight clearing of ticks goes away**: `resetForNewDay` and
  `clearOvernightRepeatingTicks` (`scheduler/dailyreset.ts`) and
  `clearStartingOccurrenceTicks` (`scheduler/miss-candidates.ts`, the
  dated ticks and the `prior…` fields). A Daily snooze still waiting at
  the roll still comes off, as `resetForNewDay` does today (Patrick,
  #155-new, in place of "stays"); its missed line comes with piece 5.
- **What a row shows after Done asks the tree too**: the word Done on a
  visitor on Daily (`visitorDone` in `components/CadenceListPage.tsx`,
  from the saved `completed`), and Skipped giving way to Done (`if
  (item.completed) return false` in `skippedThisTimeOf`,
  `scheduler/shown-on-date.ts`).
- The Weekly snooze clean-up (`resetForNewCycle`, line 85, and
  `runWeeklyReset`) asks the tree for the next due day, holiday move
  included.
- The `prior…` fields and `doneAt` are dropped when the tick's time is
  up, so the advanceDate un-check still works while the tick shows. Open
  since #155-new: with nothing wiping, the build proposes where that
  happens, and Patrick decides.
- **Read first**: `modules/advance-dated-item.ts` (the un-check reads
  `prior…`).
- Note: tick lengths that depend on "still needs doing" use **no** for
  every item until Piece 4 adds the question, as decided at the end of
  this sheet.

### Piece 4 — The two new questions on Add and Edit

- *If missed, does it still need doing?* on Weekly, Monthly, Quarterly,
  and Yearly. Saved on the item. Proposal: one named field.
- *Fixed or flexible* on Weekly. Saved on the item; a Weekly saved
  before this reads as fixed. Flexible: the next one is a week from
  Done. Proposal: a code word, fixed or flexible, on the saved item and
  on the shaped item.
- **Decided (Patrick, #157-new): how they are asked.** Neither starts
  with an answer picked, and each must be answered. Save asks whatever
  is still unanswered, in the one pop-up that already asks to check AM
  or PM (`finishSave` in `app/item-edit.tsx`). Edit of an older
  reminder asks them the same way. No + Add pop-up on Weekly.
- **Decided (Patrick, #157-new): Holidays comes off Weekly**, fixed and
  flexible. The Weekly row's allowed Options become Time zone only, so
  Save and Restore drop an older Weekly's holiday move, and the
  translator no longer carries one. Replaces the #119-new Thanksgiving
  move on Weekly; Monthly, Quarterly and Yearly keep Holidays.
- The translator carries both to the shaped item; the tree reads them.
  **Found (#157-new)**: `reminderFactsOf` in `scheduler/tree.ts` already
  has `stillNeedsDoing`, written false for every item; piece 4 fills it.
  The tick lengths (`warningLasts`, `tickLasts`) already read it.
- A flexible Weekly's timing is built here, in the calendar code
  (`occursOn`, `fireAfter` and their helpers in
  `scheduler/leadmoments.ts`): the next one a week from its Done time;
  not marked done, a week after the one it missed (Patrick, #156-new).
  **Decided (Patrick, #157-new)**: before any Done, it falls on its
  picked weekday, as a fixed one does. `weeklyDoneCovers` and
  `tickShowsAt` read the same calendar.
- **Found (#157-new)**: since piece 3, `clearSpentTicks` in
  `scheduler/dailyreset.ts` clears `doneAt` once the tick no longer
  shows, so a flexible Weekly needs a lasting date to count from that
  the clean-up keeps. Done is saved in two places: `markReminderDone`
  (through `markedDone`) in `modules/reminder-items.ts`, which the row
  and the alert's Done both use, and Siri's "mark done" path in
  `app/_layout.tsx`, which Siri cannot reach today.
- **Built (#157-new).** Saved fields `stillNeedsDoing`, `weeklyTiming`
  (fixed or flexible) and `flexibleFrom`; on the shaped item
  `stillNeedsDoingBit` and `weeklyTimingCode`. `reminderFactsOf` reads
  the answer. A flexible Weekly is built in the translator, not the
  calendar code: `flexibleCountsFrom` gives its latest Done (`doneAt`,
  else `flexibleFrom`), and Weekly's weekday becomes that Done's weekday,
  so the calendar steps a week at a time from it. `clearSpentTicks`
  keeps that Done as `flexibleFrom`, so nothing at Done writes it and
  Undo needs nothing extra. A Done older than `timeSetAt` is not counted;
  Save sets `timeSetAt` when the day, time, or fixed or flexible changes,
  and drops `flexibleFrom`. `keepAnswersForKind` strips answers a kind
  does not ask, on Save and Restore. The form shows both questions with
  nothing picked; Save opens one "Before Saving" pop-up with the AM or
  PM check and whatever is unanswered, and will not save until it is
  answered. Weekly's Options are Time zone only. Edit still shows the
  weekday picked, not a flexible one's current weekday. Checks in
  `scheduler/tests/questions.test.ts`.
- Backup carries the item as it is, so both travel with it; Restore
  validates them like the other fields.
- **Read first**: `modules/reminder-types.ts`, `app/item-edit.tsx`,
  `modules/assemble-form-item.ts`, `modules/option-cases.ts`,
  `scheduler/leadmoments.ts`.

### Piece 4b — The missed-reminder question (Patrick, #159-new)

Built before 5a, because 5a's missed lines need the answer to know how
long they stay. It replaces the question piece 4 built.

- **Decided.** One question on every kind that has a day, worded by
  what it does, with three answers: hold it until I delete it; hold it
  until the next time it comes up, then let it go with the new one;
  drop it if it is missed. One Time and Appointments never come round
  again, so they are offered only the first and last. A reminder with
  no time is not asked, and neither is Bucket List. It is asked the way
  piece 4's questions are: nothing picked on New, and Save asks it in
  the "Before Saving" pop-up when it is unanswered, on New and on Edit.
  The words are under **Keep or clear** in `docs/reminder-shape.md`.
- **Decide before building**: the words on the form. Patrick's own
  sentences are the starting point.
- **Proposal**: one saved code word in place of `stillNeedsDoing`, with
  three values for the three answers. An old yes carries over as the
  middle answer, and an old no as drop; an unanswered one stays
  unanswered and is asked at Save.
- **The tree reads the answer, not the kind.** `warningLasts` in
  `scheduler/tree.ts`: hold, until it is dealt with or deleted; the
  middle answer, until the next one comes due; drop, never. A Daily's
  length comes from here too. `tickLasts` stands on the kind alone
  (Patrick, #159-new): Daily and One Time that day, Weekly three days,
  Monthly, Quarterly, Yearly and Birthdays a week, Appointments and
  Bucket List until deleted. `reminderImpossible` no longer limits the
  answer to Weekly, Monthly, Quarterly and Yearly.
- `keepAnswersForKind` in `scheduler/translators/translate.ts` strips
  the answer only where a kind is not asked, on Save and on Restore.
- Checks that change on purpose: search `scheduler/tests` for
  `stillNeedsDoing` (`questions.test.ts` and `tree.test.ts`).
- **Read first**: `modules/reminder-types.ts`, `app/item-edit.tsx` (the
  question and the "Before Saving" pop-up), `modules/assemble-form-item.ts`,
  `scheduler/inputshape.ts`, `scheduler/translators/translate.ts`, and
  `scheduler/tree.ts`.

### Piece 5 — Not done, after its day

Split into three parts at #157-new (Patrick), each one go, each small
enough to be done right with room left for the paperwork. Build 5a, then
5b, then 5c.

#### Piece 5a — Missed lines on Daily

**Split in two (Patrick, #164-new).** **First half, the engine, built
#164-new.** Each reminder keeps `missedDays` (noon of each missed day) and
`doneOrSnoozedAt` (the last Done or Snooze tap, written by `markedDone` in
`modules/reminder-items.ts` and `withWait` in `scheduler/shown-on-date.ts`);
the translator carries both. The tree's day facts `missedOnRecord` and
`doneOrSnoozedSince`: a warning needs the day on the record, not the
calendar's own day, so an Edit does not erase a held miss; Hold until the
next lasts until the new one is Done or snoozed; Drop on a reminder that
lives on Daily is never a line. The roll (`rollTheDayOver`) writes the days
through `withMissedDays`, logs "Missed" under each day's date on the item's
own log through `modules/history-log.ts`, and `missesForRollover` names
what the tree called missed, with no tick or gap rule. `clearSpentMisses`
in `scheduler/dailyreset.ts` runs in the roll and in `runCycleReset`;
`missedDaysShowing` in `scheduler/shown-on-date.ts` is what the screens
will draw. Siri's Done does not write `doneOrSnoozedAt` yet; 5b brings it
onto `markReminderDone`. **Second half, the screens, built #165-new:** the lines on
Daily and on a reminder's own page, seven misses then one folded line,
the bold red (theme colour `missed`), the two delete messages, and keeping
missed lines out of reordering. The lines come from `missedLinesOf` in
`scheduler/missed-lines.ts`; `MissedLineRow` in
`components/ReminderItemRow.tsx` draws them, with no buttons yet.

- The bold red warning on Daily, for the lengths in Part 1. A visitor
  carries the warning only.
- When the next one comes due, what happens to the missed one follows
  its answer to "If it is missed", as set out below.
- A missed Daily gets its own line per missed day, with the warning
  and no buttons, gone when deleted, and logged as missed (Patrick,
  #151-new). **Found**: the roll takes the Daily tick off, and the
  misses list is cleared when the notice's OK is tapped, so nothing
  saved today says a Daily was missed. **Decided (Patrick, confirmed
  #160-new)**: the roll writes the missed day on the item, and a delete
  of the line takes it off. A delete asks first (standing ruling,
  #148-new). How long the line stays follows the answer to "If it is
  missed" (Patrick, #160-new), and the answer decides, never the kind,
  the page or the day, so the app does not decide for the person what is
  important. On every answer a missed one stays live until the next one
  comes due, and Done on its own page marks it; then the new one is the
  live one and the missed one is live no longer. There is only ever one
  live one, which settles **One live firing**. On Daily the live time is
  the late Done on last night's alert, and a missed Daily's line never
  has buttons. When the new one comes due:
  - Hold it until I delete it: the missed one stays, not live, until it
    is deleted, whatever is done with the new one.
  - Hold it until the next one comes: the missed one stays, not live, as
    a missed line alongside the new one, and goes once the new one is
    marked Done or snoozed. Missed ones pile up, each with its own line:
    Monday and Tuesday missed, Wednesday shows both missed lines and
    Wednesday's usual line, and Done or Snooze on Wednesday's line takes
    both missed lines away.
  - Drop it: the missed one goes. A missed Daily is named in the missed
    notice when the app opens, and that is all, with no line.
  Built at #160-new: Drop it lasts until the next one comes due, and One
  Time and Appointments are not asked; a missed one stays, not active,
  until it is deleted. Left for 5a: the middle answer in `warningLasts`
  still gives `untilNextComesDue`, which lets the missed one go when the
  next one comes due; it must last until the new one is marked Done or
  snoozed.
- **Decided (Patrick, #163-new): where a visitor's missed line is
  deleted.**
  On its own page, a missed one gets a line of its own as soon as it is
  missed, beside the current reminder's row, which waits for its next time.
  A single line on its own page is always the current one. While the missed
  one is still live, before the next one comes due, its Done and Snooze are
  on its own line. Once the next one comes due, the missed line is not
  active. It carries "Missed Mon Dec 7". Every line can be swiped away, and
  a swipe deletes what that line is, after asking first. Swiping a missed
  line deletes that line only, and it goes from Daily as well. Swiping the
  current row deletes the whole reminder, and the ask-first says plainly
  that the whole reminder will be gone, not only the missed time. A
  Hold-until-the-next-one line also goes on its own once the new one is
  marked Done or snoozed (Patrick, #163-new).
- **Decided (Patrick, #164-new; named 166-new): seven misses, then one.**
  Every missed day stays on the record until deleted. The newest seven
  misses each keep their own line; older days fold into one bold red line, such as "Missed 7
  more days, Nov 30 to Dec 6". Swiping it asks first, then deletes every
  day in it. Built with the screens, in 5a's second half.
- **Decided (Patrick, #164-new): Undo after Done** does not bring back
  missed lines that Done let go; the person has already seen the miss.
- **Decided (Patrick, #163-new): the warning's words.** "Missed Mon Dec
  7", bold red, where the snoozed line goes, the same on every kind and
  page. A missed Daily line is its own label with that line under it,
  and no buttons.
- One Time and Appointments stay on Daily after their day until dealt
  with (`shownOnDate` keeps them on their date only today).
- **Missed at the morning roll (Patrick, #155-new).**
  `missesForRollover` in `scheduler/health.ts` decides again after the
  tree's `calledMissed`: no time is not missed, Done is not missed, and
  after a gap of more than a day every item is missed whatever its Done.
  The gap rule may call a done reminder missed (read, not run). The
  morning roll's misses ask the tree only.
- **Keep or clear (Patrick, #158-new and #159-new).** How long a missed
  reminder stays is one question on every kind with a day, worded by
  what it does: hold it until I delete it; hold it until the next time,
  then let it go with the new one; drop it if it is missed. It replaces
  the still-needs-doing question; an old yes or no is dropped, not
  carried over (Patrick, #160-new). The tree answers from the answer,
  not the kind. The words are under **Keep or clear** in
  `docs/reminder-shape.md`. The Done tick does not follow the answer
  (#159-new); `tickLasts` stands on the kind alone, built in piece 4b.
- **Checked (#163-new)**: a visitor comes onto Daily from midnight at
  the start of its day, by calendar day, not alert time (`fallsOnThisDay`
  in `scheduler/tree.ts`). A Daily page left open through midnight may
  not show it until the page draws again.
- **Found on a closer look (#159-new).** Three more things are built as
  part of 5a. A saved record of which Daily days were missed: today the
  only record is the notice's list, wiped when its OK is tapped. The
  log line for a missed day carries that day's date: `writeHistoryEntry`
  in `modules/reminder-items.ts` always stamps today's. Missed lines sit
  on Daily without upsetting reordering: `sortDailyVisible`,
  `placeVisible` and `dragVisibleTo` in `modules/reminder-items.ts`
  assume one row per reminder, and a missed line is not a reminder.
  Daily's list must also ask the tree about past days, not only today,
  so a missed One Time, Appointment, or a visitor carrying its warning
  shows.
- **Read first**: `components/CadenceListPage.tsx`,
  `components/ReminderItemRow.tsx`,
  `modules/reminder-items.ts` (`sortDailyVisible` and the log writer),
  `scheduler/scheduler.ts` (the morning roll, `rollTheDayOver` and
  `recordMisses`), `scheduler/shown-on-date.ts`, `scheduler/tree.ts`,
  `scheduler/health.ts`, and Part 1's "Not done, after its day".

#### Piece 5b — Done, Skip and the alert under the tree

**Split in two (Patrick, 166-new).** First half, the engine: Done saves
which time it marks, a late Done is taken, Siri's Done comes onto
`markReminderDone`, and the alert's Skip time and its check before acting
come under the tree. Second half, the screens: Done and Snooze on a live
missed line, and Skip in the Snooze pop-up.

**First half built (166-new), committed.** Done saves `doneFor`, the
time it marked; the tree reads it (`weeklyDoneFire`, `tickCoversDay`,
`doneDayOf`) in place of the nearest-time test, and a Done saved before it
reads as before. A flexible Weekly still counts from the Done itself.
`alertFireOf` and `rowFireOf` in `scheduler/tree.ts` say which time an alert
and a row are about; `alertActionApplies` in `scheduler/shown-on-date.ts`
replaces `itemCarriesBannerCategory`, and `thisCycleDueStamp` asks
`alertFireOf`. `markReminderDone` takes where it was tapped, takes a late
Done's day off `missedDays` and its "Missed" line off the log
(`takeBackMissedLine`), and on a time no longer live, or older than a saved
Done, does only that. `bannerDoneApplies` and its two checks are gone. Siri's
Done comes through `markReminderDone`. A Daily's tick needs the marked day to
be today. New checks in `scheduler/tests/donemarks.test.ts`; 551 pass.

**Second half built (167-new), not committed.** On its own page, a missed
line still live carries Done, and Snooze once its alert has come:
`liveMissedDay` in `scheduler/shown-on-date.ts` names it (never a Daily's,
never one that does not repeat), and `missedFireOf` in `scheduler/tree.ts`
gives the time its Done marks, through `markReminderDone` with
`{ missedDay }`. While it is live the row has no Snooze. Skip is in
`SnoozeSelector`, through one `skipReminder` door with the alert, saving
`withSkip`, which also takes back the miss. Done and Skip are logged under
the day tapped, with `due` when the marked day differs (`doneLogDays` in
`scheduler/done-log.ts`; Patrick, 167-new). 565 Mac checks.

- **Added (#165-new).** A missed line that is still active, before the
  next one comes due, gets its Done and Snooze on its own line, as
  decided at #163-new. They were held out of 5a because Done then marked
  the next one, not the missed one. Today `MissedLineRow` in
  `components/ReminderItemRow.tsx` has no buttons, and
  `components/CadenceListPage.tsx` draws it.

- **Done marks the missed one, not the next.** A fixed Weekly's warning lasted three days, so the missed fire was still
  the nearest, and `weeklyDoneCovers` marks it. The three days are gone.
  **Decided (Patrick, #160-new)**: on every answer the missed one stays
  live until the next one comes due, and Done on its own page marks it;
  5b makes `weeklyDoneCovers` follow that, not a nearness test. A flexible Weekly's Done goes
  with the one that was active, and the next is set from Done (Patrick,
  2026-12-05). **Found (#157-new)**: piece 4 sets a flexible Weekly's
  weekday from its last Done, so once Done is tapped, the day it missed
  is no longer on its calendar. Taking back that day's missed mark has
  to find the day another way, such as from the log or the saved miss.
- Done marks the one you tapped it on: a banner its own day, at any
  time; a row the firing it shows; the log shows that one with the tap
  time (Patrick, #151-new). A late Done is taken, not missed, and takes
  back a missed mark the roll already wrote. The banner's Done reaches
  `markReminderDone` through the alert handler in `app/_layout.tsx`; the
  row's goes there too.
- Siri's "mark done" path in `app/_layout.tsx` writes its own Done.
  Bring it onto `markReminderDone` (Patrick, #157-new: "we will take
  care of it there").
- **Decided (Patrick, 166-new): Skip is in the Snooze pop-up, not a
  button.** It is there wherever Snooze is: on an active missed line or
  the active current row. While a snooze waits there is no Snooze button,
  so no Skip either. Skip from the page saves the same stamp the alert's
  Skip saves.
- **Added (Patrick, #155-new).** Two places still decide outside the tree
  and come under it here: the alert handler's check before it takes Done,
  Skip or Snooze (`itemCarriesBannerCategory` in `app/_layout.tsx`, which
  reads the button set), and which time an alert's Skip marks
  (`thisCycleDueStamp` in `modules/reminder-items.ts`, which works out the
  Daily and Weekly due time itself, not through the calendar code).
- **Read first**: `app/_layout.tsx` (the alert handler and Siri's path),
  `modules/reminder-items.ts`, `scheduler/shown-on-date.ts`,
  `scheduler/tree.ts`, `scheduler/leadmoments.ts` (`weeklyDoneCovers`),
  and the Done and Skip saves wherever a search for `withDoneOnDaily` and
  `skippedCycleStamp` finds them.

#### Piece 5c — The new one wins

**Built (168-new), not committed.** In `scheduler/tree.ts`, `snoozeGivesWayAt`
is midnight starting the next one's day after the time a snooze moved, and
`givenWayFireOf` names that time once the day has started over a snooze that
runs into it. Such a snooze sets no alert and has no day of its own; from that
midnight its old time is past its next one, live no longer, and called missed.
The fact `snoozeFromAnotherDayWaits` is gone. The morning roll adds the old
time through `missablesGivenWay` and `joinMissables`
(`scheduler/miss-candidates.ts`); `clearGivenWaySnoozes`
(`scheduler/dailyreset.ts`) takes the snooze and its tap time off once the new
one has come due. Checks in `scheduler/tests/newonewins.test.ts`; 573 pass.

- **The new one wins (Patrick, #155-new).** At the start of the
  next due day, a snooze still waiting from the time before never goes
  off; the old one becomes a missed line with no buttons, logged as
  missed. The words are under **The new one wins** in
  `docs/reminder-shape.md`. It rides on 5a's missed lines. How long
  that line stays is the reminder's own keep-or-clear answer (Patrick,
  #158-new). The Settings choice once written here was a Claude
  placement against the tree, and is gone.
- **Read first**: `scheduler/tree.ts`, the alert loop in
  `scheduler/scheduler.ts`, and **The new one wins** in
  `docs/reminder-shape.md`.

### Piece 6 — Birthday Snooze and the OK-only early alert

- Birthdays: `canBePushedBackBit` true, banner set onetimeactions at
  the moment itself, a Snooze by minutes to later the same day only.
  **Found**: there is no Birthday snooze source. Proposal: add
  `birthdayssnooze` to `scheduler/sources.ts`, and to `PAGE_NAMES` in
  `scheduler/queueview.ts` as "Birthdays — snoozed".
- A before-chip alert, on a Birthday or a One Time, carries
  appointmentsok. Proposal: `remindersFor` gives a lead that is not the
  moment itself the appointmentsok set.
- `alertInFront`: an early reminder is not the alert; the Snooze waits
  for the moment itself.
- **Ahead-of-time reminders (Patrick, #159-new; settled 167-new).** On
  Appointments and Birthdays, an ahead-of-time reminder that has gone off
  and has not been answered with OK is highlighted. The app records the
  OK, and the OK clears it; one swiped away or never seen stays. It shows
  as a missed reminder does, a line on Daily and on its own page, bold red
  under the name: "Coming up Sat Dec 12, 2:00 PM", or "Coming up Sat Dec
  12" with no time. It stays until OK is tapped, the next early reminder in
  line goes off and takes its place, or the appointment or birthday itself
  arrives. The words are under **Ahead-of-time reminders** in
  `docs/reminder-shape.md`.
  **Found (167-new), not yet checked**: whether the app hears about an OK
  tap at all, or the alert simply closes; look first.
  **Found (167-new)**: One Time is gone, and an Appointment's before
  reminder already has only OK (#162-new), so piece 6's One Time lines
  now come down to Birthdays.
- **Read first**: `app/_layout.tsx` (the alert handler),
  `components/SnoozeSelector.tsx`, `modules/daily-snooze.ts`,
  `scheduler/remindersfor.ts` (the leads), and
  `components/CadenceListPage.tsx`.
- **Split in two (Patrick, 169-new).** **6a, the engine, is built
  (169-new).** The OK does reach the alert handler with the app closed, by
  Skip's road; it is now saved as `okedEarlyAt` through `recordEarlyOk`.
  Birthdays: Snooze on, source `birthdayssnooze`, `appointmentactions` at
  the birthday and `appointmentsok` before it; the alert loop now gives a
  repeating kind's early alert its before set. The tree has the moment fact
  `earlyAlertUnanswered` and the answer `showsComingUpLine`;
  `comingUpOf(item, now, clockTimes)` gives the moment the line names. Two
  rulings came with it: a Snooze button hangs on only as long as its missed
  line would, and a Birthday snooze over midnight is not saved, so the
  birthday is missed. **6b, the screens, is next**: the line on Daily and on
  the reminder's own page, and Snooze on a Birthday's row, with the clock
  times from `readClockTimes`.

### Piece 7 — Kind names become facts (Patrick, #155-new)

What a reminder is comes from the translator, not from its kind's name.
These are not about a day, so they are facts, not the tree's answers.

- Whether a reminder is a visitor on Daily, and with it which Daily rows
  have buttons and which open their own page: `isVisitor` and the
  `withButtons` and `onTap` tests in `components/CadenceListPage.tsx`.
  The fact `livesOnDaily` is already in the tree's facts.
- Which reminders get the short-minute snooze choices: `asksShortMinutes`
  in `components/CadenceListPage.tsx`.
- Which reminders the calendar leaves out: Daily and Bucket List by name
  in `app/calendar.tsx`.
- **Read first**: `components/CadenceListPage.tsx` and the translator's
  table in `scheduler/translators/translate.ts`.

---

## Decided at #151-new

The answers below are also written under **Not done, after its day**
in Part 1 and in both design documents.

1. A reminder saved before the "If it is missed" question keeps the
   length its kind had before until it is answered (Patrick, #160-new,
   in place of #151-new's reading it as no).
2. A listing with no time gets no warning. The tree's warning asks for
   a time, as the missed notice does. Built in Piece 1.
3. A missed one snoozed to another day shows the snoozed line on Daily
   for the rest of the day it was snoozed, then nothing until its new
   day. Nothing saved today says when a snooze was tapped, so Piece 5
   saves that.
4. Done marks the one you tapped it on, on every kind: a banner its own
   day, at any time; a row the firing it shows. A missed Daily line has
   no Done and is deleted. The log shows the one marked, with the tap
   time. No nearness test decides it. Built in Piece 5, as its own rule.
5. One live firing per reminder; Done, Snooze, Skip and the alert work
   on it. The second half of Piece 2 builds the alert loop on it.
   **Found** (#151-new, checked against the calendar): a Monthly,
   Quarterly, Yearly or Birthday has no fire before its saved date, and
   Done moves that date on. **Proposal**: a dated Done covers the days
   before its new saved date, not the new date.
6. A missed Daily gets its own line with the warning and no buttons,
   one per missed day, gone when deleted; the log keeps it as missed.
   A late Done is taken, not missed, and takes back a missed mark the
   roll already wrote. `warningLasts` in `scheduler/tree.ts` still
   says never for Daily; Piece 5 changes it.
7. With a missed Daily line showing, Done on today's row marks today's
   (Patrick, #151-new: Done marks the one you tapped it on).
8. The Snooze button follows the live firing, in place of the test of
   whether the next one is nearer than the last. The tree's
   `nextNearerThanLast` and its use in `alertWordOf` come out in the
   second half of Piece 2.

## Left alone, noted elsewhere

The handoff's other noted items (the previous-app name drawn wrong,
two alerts and a copy, Done from the watch, a Daily alert opening Home,
an old alert marking done, cancelling a wait, every so many weeks on
Quarterly and Yearly, automatic backup, a backup offer after a delete)
are not part of this sheet.
