# The shape of the reminder work

Brought current at #142-new, 2026-10-16. This is the live engine
detail. The designed implementation is the vocabulary for the whole
app, and each kind's buttons, form, and list behavior live there.

The heart of the app is the reminders. What follows is the machinery
the engine runs, written once against one shape.

## The engine's four pieces (Patrick, #152-new)

These are the names Patrick uses when he talks about the engine. A
session uses the same names. The engine is all four, from a saved
reminder to the alert on the phone:

- **The translator** turns a saved reminder into what it is: its kind,
  its bits, and its facts.
- **The decision tree** decides every yes or no about a reminder on a
  day, such as whether it shows on Daily, sets an alert, is missed, or
  has a Snooze button. It is the engine's one place for deciding, not
  a second system beside it.
- **The calendar code** works out the dates and times: the next due
  day, holiday moves, the last day of a month, and lead times. It does
  arithmetic and decides nothing.
- **The scheduler** acts on the phone. It arms the alerts, fits them
  into the phone's 64 places, and saves what Done, Skip, and Snooze
  change.

Before #152-new this file said the scheduler is the engine. It is one
of the four.

**One source translates (Patrick, #153-new; built #154-new).** The
translator runs once for a reminder and hands the tree everything it
needs. The tree reads only what the translator hands it, never the saved
reminder, and never translates for itself. Each way into the tree
translates once, at the real time, and hands that down. What the
translator hands over does not depend on the time: the Done tick, the
Done time, whether Done was tapped on Daily, the save time and the saved
date come across as saved. Which year a Birthday falls in next is the
calendar code's work, walked from its saved year.

## The path

One saved list holds every item. Each item has one kind. A page is a
filter on that list.

The path runs in one direction, and then it loops:

1. The translator reads the saved list and says what each item is.
2. The decision tree says whether that item should speak, and when.
3. The depth block says how many to arm. The answer is one.
4. The join writes the reminders the phone should hold.
5. The reconcile makes the phone match that set.

Done, Skip, and a push-back come back from a banner button or from a
tick on a page. They change the saved item. The next run reads that
item and goes around again. Nothing in the blocks goes by page.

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
set. The banner set is okonly.

**birthdays** — repeats every year. The birthdate stays with the name.
Done moves the derived next fire, not the birthdate. It can be pushed
back, from birthdayssnooze, by minutes only, under **Birthday Snooze**.
It waits sixty days. The lead list is the moment itself, then any
before-chips the person set. The banner set is birthdayactions, a
missing day's included. If no time is entered, 12:00 pm is the default.

**bucketlist** — a list, not a reminder. It does not repeat. Done
finishes the item, and it stays (Patrick). It cannot be pushed back. It has no time and an empty lead list, so it is never
armed. It has no banner set.

The code words, the option bits, and the exclusive group on the Monthly
row are written under **Three ways a difference is written** in
`docs/designed-implementation.md`.

## The common shape

The translator turns each saved item into one shape, in the groups
below. Which fields are set once for the kind and which change is under
**Option bits** in `docs/designed-implementation.md`.

**What the item is.** `sourceScreenCode` is the kind.
`itemIdText` is the item's id. `itemNameText` is the name the banner
shows.

**When it comes due.** `repeatUnitCode` and `repeatIntervalCount` say
the repeat. A one-off leaves them off. `repeatWeekdayList` is the
weekday, used by Weekly and by a Monthly weekday pattern.
`repeatAfterDayCount` is the numbered day a Wednesday-after pattern
uses. `quarterlyStepCode` is the Quarterly step, and every other kind
leaves it off. `hasDueTimeBit` says the item has a time.
`dueHour` and `dueMinute` are the clock time. `dueMonthDay` keeps a
31st as the 31st, under **monthly** above.
`dueMoment` is the one moment a one-off comes due, and the seed a
dated item steps from. Every reminder follows the phone: its date and
its clock time are read on the phone's own calendar, and no reminder is
held to a time zone. `holidayMoveCode` is
before or after one of the reminder's own chosen days (178-new):
`chosenHolidayIdList`, by id in
`modules/options/holidays/holiday-lists.ts`;
`customHolidayDayList`, up to three days of the person's own; and
`enteredHolidayDateList`, the dates the person typed, kept once for the
whole app. A set-date holiday also counts on the Friday or Monday its
place keeps for a weekend. With nothing chosen, nothing moves. If the
move lands on another chosen day, it goes the other way instead; the
same holiday's kept Friday or Monday is not another day. A saved
reminder with a holiday move is handed the 11 federal days by the
translator. A missing-day shift is left as it is, and is not also
moved for a holiday.

**What a person chooses in Options.** How each choice is saved, and why
in that shape, is under "What a person chooses in Options" in
`docs/designed-implementation.md`; the Options redesign is in
`docs/options.md`. Flexible is handed to the engine as
`countsFromDoneBit` (190-new), and, once there is a Done of this schedule
to count from, that Done as `countsFromDoneStamp`, with its weekday in
place of the one picked.

**What the kind is allowed to do.** `pushBackSourceCode`, left off when a
push-back is not allowed; the tree reads "can be snoozed" from whether it
is there. How it is made is under
**Code words** in `docs/designed-implementation.md`. `doneActionCode`,
the three words. `waitsUntilNearDays`,
left off when the kind does not wait. There is no group banner.
`livesOnDailyBit`, Daily only, rides on the shape: the tree's
`livesOnDaily` and the time a Daily's Done and alert mark read it.

**What the screens ask the table** (piece 7, built 170-new). What a
reminder is comes from the table, not from its kind's name. Each is true
where it holds and left off elsewhere, with a reader by kind:
`livesOnDailyOf` (Daily; every other kind is a visitor on Daily, with no
buttons, and a tap opens its own page), `asksShortSnoozeMinutesOf`
(Daily and Birthdays: the row's Snooze offers 1, 5 and 10
first), `leftOffCalendarOf` (Daily and Bucket List), and `hasNoDayOf`
(Bucket List: Daily draws no missed line for it). The tree reads no kind
name; it decides by facts (172-new). `tickLastsCode` carries the Done
tick's length below from the table to the tree. A kind with a day carries
`missedLineLastsCode`, its missed-line length, below; a kind with no day
carries `hasNoDayBit` in its place, for the tree's `hasNoDay`, and is never
missed.

**What has happened.** `isDoneBit` is done right now.
`pushedBackToStamp` is the one moment a push-back was set to.
Pushing back again moves that moment. `skippedCycleStamp` is the
set time that was skipped, before any holiday move, and the tree moves it by
the holidays as they are now; `skippedAtStamp` is when Skip was tapped, and a
Skip tapped before the schedule was last set belongs to the old schedule, under
`timeSetAt` in `docs/designed-implementation.md`.
`doneAtStamp` is when Done was pressed; every
Done saves it.

**How far ahead to speak.** `leadTimeList`. An offset carries an
amount and a unit: minutes, hours, or days. A clock lead carries how
many days before, and morning, midday, or evening. An empty list
means nothing to say. The engine does not guess that from the kind.
Each row writes its own leads. Each lead says whether it is an
early reminder, `leadIsEarlyBit`: yes on one of the person's chips,
no on the moment itself. The alert carries it as `earlyReminderBit`,
and an OK tapped on such an alert is written down. One function builds
the alerts of a due fire for every kind.

**The banner.** `bannerTitleText`, `bannerBodyText`, and
`bannerButtonsCode`. `shiftedBannerButtonsCode` is the Then / Next
Day set, left off when the kind has no missing-day banner. **Every early
reminder carries okonly, OK alone, on every kind.** An early
reminder is early for the reminder's own day, so a day moved for a missing
day does not change its buttons; the missing-day set is only ever on the
alert at the moment itself. The set is named once, in `scheduler/banneractions.ts`.

## The decision tree

Decided (Patrick, #147-new) and built. It took the place of the
still-wanted block, which is retired.

**Why a tree.** The bits depend on each other. The kind's abilities
gate its states: done only counts if it can be done, and a snooze only
counts if it can be snoozed. A tree tests those first and goes down
only the branches that exist. A flat table that matches the whole row
at once would be mostly impossible rows. Speed does not decide it.
What decides it is that there is one place, read top to bottom.

**Stage one, the control word.** One place works out the word for one
reminder on one due day, at one moment, once. Nothing else works these
out.

- What the reminder is, already on the translator's table: the kind
  itself, can be done, can be snoozed, repeats, what Done does (ends it,
  moves the date, or this time only), has a time, waits until near. The
  kind is there so the check's table can name each row, and for a
  decision no fact answers. A decision a fact answers uses the fact
  (Patrick, #149-new).
- What is true of this due day: a day it normally falls on, holiday
  moves included; the day a snooze moved it to; the day a snooze moved
  it away from; Done covers this day; Skip covers this day; past, today,
  or ahead; its time had gone by when it was saved; near enough to set an alert.
- What is true at this moment, for the Snooze button only: the alert
  has come; a snooze is waiting. (The next one being nearer than the
  last was a fact here until #151-new; the live firing replaces it.)

The calendar work behind those stays in `leadmoments.ts`. Stage one
calls it and writes down the yes or no.

**Stage two, the one tree.** It takes a word and gives one answer:
shows on Daily, sets the usual alert, sets the snooze alert, called
missed, has a Snooze button. Its first tests are on the abilities, not
on a kind's name. Daily, the alerts, the missed notice, and the Snooze
button all ask it, so they cannot disagree.

**The check prints the table.** A Mac check runs every possible word
through the tree and prints the result as a table. Every word must
reach an answer. Words that cannot happen are listed as impossible, so
they are seen.

**The alert loop.** The reminder's coming due days are listed in
calendar order, with a snooze's new day added. The tree is asked about
each. Skipped, done, or left by a snooze is no alert, and the loop goes
on. The first yes is the one alert set; depth stays one. On a snooze's
new day the answer also sets the snooze alert. About ten steps at most
guard against a fault. The question is about the due day. An early
reminder that sounds the day before is worked out afterwards, from the
lead times.

**The new one wins (Patrick, #155-new; built 168-new).** At the start of the
next due day, a snooze still waiting from the time before never goes off,
whether it would speak later that day, earlier that day, or on a later
day. The new one takes over at the start of its day: it goes on Daily,
and it is the only one that alerts, at its usual time. This holds on
every kind, Daily included. It takes the place of a snooze that lands on
the next due day speaking for that day and quieting its usual alert.

The old one is treated as missed. It gets its own line on Daily, saying
what it is and the day it came from, with the warning and no buttons,
the way a missed Daily does. The log records it as missed; the person can
delete that entry or clear the log.

How long this line stays is the reminder's own keep-or-clear answer,
under **Keep or clear** below (Patrick, #158-new).

Example: a Monthly due 16 September at 8, snoozed a month on the 18th to
18 October. Up to the 15th the row says Snoozed to Sun Oct 18. From the
start of 16 October, October's is on Daily and alerts at 8; September's
is a warning line with no buttons, logged as missed, and nothing sounds
on the 18th. A Daily at 11 PM snoozed to midnight does not sound at
midnight; it becomes the warning line. The snoozed line already goes on
the new day (#155-new).

**A snooze, judged once.** The tree alone says which time a saved
snooze belongs to and when it is over, the same way on every kind. It is
over once the next one after the time it moved has come due, or once a
new schedule was saved after it was tapped, under `timeSetAt` in
`docs/designed-implementation.md`, or the time taken off.
Every reader asks the tree: the rows, Daily, the alerts, the missed
lines, the row's Snooze and the alert's Delay. One clean-up takes off a
snooze the tree says is over; the new day itself clears none. An
Appointment has no next one, so its snooze is over only by a new day or
time, and Done takes it off. A snooze that would already have given way
when it is tapped is not saved: a Delay tapped after midnight on last
night's Daily, or a Snooze on the old one once the new one's day has
started. Nothing changes, and a held missed line stays.

**What stays outside it.** The calendar, holiday moves, and the
last-day-of-month rule. Lead times. Fitting into the
phone's 64 places. The saves for Done, Skip, and Snooze; the tree only
reads what they store, and the clean-up after them asks the tree what
has run its time. Which
holidays count only changes which days are due days, so the holidays
can come after the tree without undoing it.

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
every answer but Drop it, a missed one is the live one until the next one's
due date, under **One live firing**, and Done on its own page marks it.
Its four answers, in Patrick's words as its page shows them, and what each
does (Patrick, #160-new and 179-new):

- **Hold it until I delete it.** For things that matter, like pills.
  When the new one's due date comes, the missed one stays, not live, with
  its warning, until it is deleted, even once the new one is done. Each missed time keeps its own line.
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
seen the miss. Their days come off the record as the Done is taken back. It
does bring back a snooze that was waiting: Done sets it aside
with its own tap time, `priorSnooze`, and takes it away with the tick's other notes.
The time the Done itself was tapped comes off with it, so a Done taken back
does not count as the new one marked Done.

**Un-check after its day is a miss**, by ruling. A time un-checked after its
day has gone by does not move on as if nothing happened: it is listed as
missed and treated as any miss. The morning roll passed that day as done and
does not look at it again, so Un-check asks the roll's own question, the
tree's calledMissed seen from the morning after, of the reminder as
un-checked, about each day from the day of the time Done marked through
yesterday. A day called missed goes on the record, on the reminder's own
log, in the app's own log and in the notice at the next opening, as the roll
writes it, and from there
everything a miss has follows from the record: its line by the answer to "If
it is missed", and its Done and Snooze while it is live. This holds whether
the Done was on time, ahead of time or late, and on an Appointment as on a
kind that repeats. Un-checked on its own day or before it, nothing is
listed, and the morning roll decides as usual. A time a Skip covers, or one
that had gone by when its day and time were saved, is not listed, as it is
not called missed. It is `uncheckTapped` in `modules/taps.ts`. Replace's
put-back takes the Done back and lists no miss, under **A restored list
starts from the day Replace was tapped** in
`docs/designed-implementation.md`.

**The record of missed days** (built #164-new). Each reminder keeps its
own list of the days it was missed, saved on the reminder as
`missedDays`, noon of each day, so it goes with the reminder and travels
in a backup. The morning roll writes each missed day, under **The
morning roll**, and writes "Missed" on the reminder's own log under that
day's date. Un-check after its day writes one the same way, under
**Un-check after its day is a miss**. The tree gives a warning only for a
day on the list (`missedOnRecord`). Deleting a missed line takes its day off. The middle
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

**Early reminders** (Patrick, #159-new; settled 167-new; the
engine built 169-new, the line on the screens 170-new). On Appointments and Birthdays, the kinds with early
reminders, an early reminder that has gone off and has not been
answered with OK is highlighted, as a further reminder that it is coming up
and that the person wanted to be reminded at that time. Without an OK it
has in effect been missed, whatever it is called (Patrick, 167-new). It is
one rule for every early reminder, so no kind has to be remembered
on its own.

- **The OK is recorded.** The app keeps that OK was tapped on that early
  alert, and the OK clears the highlight. An OK on an older one, tapped after a
  newer one's, leaves the newer one's as it was. The OK is saved with the time of
  the appointment or birthday it was about, which the alert carries as its
  `dueAt`, so it counts for no other: not for a new day or time, and not for
  next year's Birthday. An OK from before an early reminder was put on was for
  another, and does not count for it. An early reminder swiped away or
  never seen stays highlighted.
- **One that never sounded is highlighted all the same,** since the line is
  its only warning: one put on after its moment, and one at the morning, midday
  or evening whose Settings time was changed to one already gone by. It is
  highlighted from the moment it has now. This is Patrick's decision, on
  Claude's recommendation. Each early reminder carries when it was put on,
  `setAt`, under `timeSetAt` in `docs/designed-implementation.md`. One at the
  morning, midday or evening otherwise goes by what Settings had when its moment
  came: changed in time, it sounds at the new time; one that had already
  sounded stays until its OK, and is not highlighted again for a time it never
  sounded at. When several early reminders come at the same moment, the OK
  clears the highlight only if it counts for each of them.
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
own page while the hanging one shows with its warning, the hanging one. A
dated kind's row is about today's, or else the latest to come due, or its
first one ahead, and the date it writes is that one's (`rowDateOf`).
That date is the day the one's time comes on, a holiday move included: a
one moved off a holiday shows the day it moved to, for that one time only,
and after it the next one's own day (Patrick). An Appointment's row reads
the same way. With an earlier one left undone, the row stays the earlier one's until the
next one's due date, and from that day it is the next one's (Patrick). The
missed line may stay under it, with no buttons; when the new one is marked
Done, all of it goes, except on "Hold it until I delete it", where the line
stays, with no buttons, until it is deleted (Patrick). Done on an old alert,
once the newer one's due date has come, marks the old one only: no tick
shows, and the newer one and its snooze stay. A Skip on an old alert does the same:
the old one is not missed, and the newer one keeps its own Skip or snooze.
On its own page, while the missed one is still live (its next one's due
date not yet come), its Done and Snooze are on its own line, and the reminder's
row has no Snooze; the row waits for its next time. A missed
Appointment's line has no buttons. How the log writes a Done is under
**Log** in `docs/designed-implementation.md`. Done ahead of time is
still allowed. It is a rule of its own in the machinery. No test of
which one is nearer decides it. His example is a Daily at 11 PM for
medication, often ticked off after midnight; with some medications,
knowing it was taken matters a great deal.

**A tap counts once.** Every tap on Done, Skip, Snooze or Delay says which
time it is for: a row, the time it was showing; a missed line, its own day;
the Snooze pop-up, the time it was opened for; an alert, the time it was
sent for, which a snooze does not move. One question, `tapTakenOn` in
`scheduler/shown-on-date.ts`, says whether that time is still there to act
on. A time already done or skipped is not, and neither is a day the
reminder has been moved off, so a second tap or an old alert changes
nothing and writes nothing on the log. Once a row shows its tick, a tap on
it is un-checking, under **What Done does** in
`docs/designed-implementation.md`. A Snooze or Delay on an old alert, once the
newer one's due date has come, changes nothing on any kind. Done on the list after a Skip is taken,
under **Skip finishes this time** there.

**One live firing** (Patrick, #151-new; built). Each reminder has
one firing alive at a time, never more. Done, Snooze, Skip and the
alert all work on that one. A past one still hanging is the live one;
once it is done, the next one comes alive. Nothing asks which one is
nearer or which comes next; that holds even when the hanging one has
been snoozed to the day before the next one is due. A hanging one that
is never done stays live until the next one's due date; from the start of
that day the new one is the live one, on every kind that repeats but Daily
(Patrick). Until the new one's alert comes there is nothing to snooze. A
Daily's stays live until the next one comes due, since last night's is often
ticked off after midnight. `fireIsLive` in `scheduler/tree.ts` is the one
place this is asked. On Daily, today's is the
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
- A Weekly marked done ahead of its day stays off Daily that day and is
  not called missed.

**A late Done is taken, not missed** (Patrick, #151-new; built 166-new).
Done on last night's banner after midnight records that one as taken,
at the time it was tapped, and no missed line stays on the page. If the
morning roll has already written it as missed, the Done takes that day off
the reminder's record. The log is not touched by that, under **A log keeps
every line** in `docs/designed-implementation.md`. Patrick's tap is the
final word: Done means taken, and deleting the missed line means missed. The banner is not
dropped at midnight, because a late dose could not then be recorded.

**Birthday Snooze** (Patrick, #149-new). A Birthday alert at the moment
itself gets a Snooze by minutes, to later that same day, never by days,
so a busy moment does not lose it. Its early reminders carry OK alone,
under **The banner**, and the row's Snooze waits for the alert at the moment itself. A snooze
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
day it finishes comes off the record, as with a late Done
(Patrick, 167-new). The pop-up's Skip is a gray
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
its notes: the Done time, the time it marked, the old date and the snooze kept for
Undo, and whether it was done on Daily (Patrick, #156-new).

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

The phone holds sixty-four reminders that have not yet fired. Three
places are held back: one for the change being made, and two spare
(Patrick). Changes go in this order: the reminders no longer wanted are
cancelled first, then each changed one is replaced, its new copy made
before the old one is cancelled, and then the new ones are made. So the
phone is never asked to hold more than one over what it holds (Claude's
suggestion, agreed by Patrick). Any reminder already on the phone that
this scheduler does not own takes a place as well. The soonest fill what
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
calledMissed answers it, and the time Done marked says whether Done
covered it, after a stretch away as on an ordinary morning. A skipped
reminder is not called missed, and the notice says nothing about it
(Patrick, #147-new). Neither is a time that had already gone by when the day
and time were saved, under `timeSetAt` in `docs/designed-implementation.md`. A
reminder snoozed to a later time the same day,
and not done, is still called missed. One snoozed to another day is not
called missed on the day it left (Patrick, #149-new). A snooze that gave
way to the new one is written as missed once, by the first roll after
it gave way, though it stays saved until its next one has come due.
Each day goes on the reminder's record, under **The record of missed
days**.

The roll looks at each day once. A day it passed as done is judged again
only when that Done is un-checked, under **Un-check after its day is a
miss**.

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
