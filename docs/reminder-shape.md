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
2. The still-wanted block says whether that item should speak.
3. The depth block says how many to arm. The answer is one.
4. The join writes the reminders the phone should hold.
5. The reconcile makes the phone match that set.

Done, Skip, and a push-back come back from a banner button or from a
tick on a page. They change the saved item. The next run reads that
item and goes around again. Nothing in the blocks goes by page.

## The translator

There is one translator. A table has one row per kind, and the row is
set once at the boundary. The nine kinds are Daily, One Time, Weekly,
Monthly, Quarterly, Yearly, Appointments, Birthdays, and Bucket List.

The row says the repeat, what Done does, whether a push-back is
allowed and from which source, whether the kind waits and for how many
days, what it puts on the lead list, and which button set the banner
carries. The rest of the engine reads those fields. It does not
remember the page.

**daily** — repeats every day. Done is this occurrence. It can be
pushed back, from dailysnooze. It does not wait. The lead list is the
moment itself. The banner set is routineactions. With no time, it is
not armed.

**oneTime** — does not repeat. Done is this occurrence. It can be
pushed back, from oneTimesnooze. It does not wait. The lead list is
the moment itself, then any before-chips the person set. The banner
set is onetimeactions. A before-chip alert carries only OK, with no
Done and no Snooze. The row's Snooze waits for the alert at the moment
itself (Patrick, #149-new; not built). With no time, it is not armed.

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
#157-new). When a fixed Weekly's snooze runs into its next due
day, the new one takes over and the snooze goes (on every kind since
#155-new: The new one wins, under the decision tree). The clean-up that drops
an old snooze asks the calendar code for the real latest fire, not the
plain weekday (Patrick, #149-new; built #156-new). That clean-up is the
one for every kind: it takes a snooze off once the tree says it is over,
under A snooze, judged once.

**monthly** — repeats every month. Done moves the date. It can be
pushed back, from monthlydelay. It waits thirty days. The lead list
is the moment itself. The banner set is cadenceactions. A missing day
uses shifteddayactions.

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
be pushed back. It does not wait. The lead list is the moment itself,
then any before-chips the person set. The banner set is
appointmentsok. If no time is entered, 12:00 pm is the default.

**birthdays** — repeats every year. The birthdate stays with the name.
Done moves the derived next fire, not the birthdate. It can be pushed
back by minutes, to later that same day only (Patrick, #149-new; not
built). It waits sixty days. The lead list is the moment itself,
then any before-chips the person set. The banner set is
onetimeactions; a before-chip alert uses appointmentsok (Patrick,
#149-new; not built). A missing day uses shifteddayactions. If no time is
entered, 12:00 pm is the default.

**bucketlist** — does not repeat. Done finishes the item. It cannot
be pushed back. It has no time and an empty lead list, so it is never
armed. It has no banner set.

A code is one word from a named set, so an impossible word cannot be
written down. The repeat unit is day, week, month, or year, and a
one-off leaves it off. What Done does is this occurrence, move the
date, or finish the item. A holiday move is before or after, or left
off. A lead is an offset or a clock time, not half of each.

Option bits are separate named fields, not one packed number. Packing
buys nothing on a phone that saves plain text, and it costs both a
clear reading and the compiler's checking. The bits that remain are:
it can be marked done, and it can be pushed back.

Same Day Nth Week and Day of First Full Week cannot both be true.
That is one exclusive group, on the Monthly row. The translator
writes at most one. If both saved fields are complete, it writes
neither.

## The common shape

The translator turns each saved item into one shape. The fields fall
into four groups. The capability bits say what this kind is allowed
to do, and they are set once. The state fields say what has happened
to this occurrence, and they change.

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
31st as the 31st when a shorter month uses the last day that exists.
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

**What a person chooses in Options.** Each choice is saved in the shape
that fits it, and every option has a default, so the engine reads a
plain value and never an unanswered one. A yes-or-no is a switch:
Flexible is saved as `flexible`, on or left off, and handed to the engine
as `countsFromDoneBit` (190-new), with the Done it counts from,
`countsFromDoneStamp`, and that Done's weekday in place of the one picked. A
choice among names is a code word,
such as "If it is missed". This was Claude's recommendation, agreed by
Patrick at 174-new; at 190-new Patrick left the shape of each choice to
Claude. How each option is saved is listed in
`docs/designed-implementation.md`, under "What a person chooses in
Options". The Options redesign is in `docs/options.md`.

**What the kind is allowed to do.** `canBeDoneBit`.
`pushBackSourceCode`, left off when a push-back is not allowed; the tree
reads "can be snoozed" from whether it is there. The translator makes it
from the kind and the row's push-back word, snooze or delay, as
"dailysnooze" and "monthlydelay". `doneActionCode`, the three words. `waitsUntilNearDays`,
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
cycle that was skipped. `doneAtStamp` is when a Weekly Done was
pressed.

**How far ahead to speak.** `leadTimeList`. An offset carries an
amount and a unit: minutes, hours, or days. A clock lead carries how
many days before, and morning, midday, or evening. An empty list
means nothing to say. The engine does not guess that from the kind.
Each row writes its own leads. Each lead says whether it is a
reminder-before, `leadIsBeforeBit`: yes on one of the person's chips,
no on the moment itself. The alert carries it as `reminderBeforeBit`,
and an OK tapped on such an alert is written down. One function builds
the alerts of a due fire for every kind.

**The banner.** `bannerTitleText`, `bannerBodyText`, and
`bannerButtonsCode`. `shiftedBannerButtonsCode` is the Then / Next
Day set, left off when the kind has no missing-day banner.

## Is this still wanted

The block asks in this order. The order is the rule.

**Done, first.** The capability bit gates the state. An item that
cannot be marked done is never treated as done. Finish the item, and
nothing further is armed. Move the date, and the tick is only a mark,
because the date has already moved, so this occurrence still stands.
This occurrence, and later ones still stand. The push-back that
belonged to the dropped occurrence is not carried forward. The
morning roll is not this block's job.

**Skip, next.** This cycle is dropped and the next event is armed.
Skip is not Done. A stamp on an item with no repeat is ignored. The
stamp holds through the end of that calendar day.

**A push-back, next.** The stamp adds a reminder. It does not move
the base occurrence. A stamp already in the past is spent. A kind
that cannot be pushed back ignores the stamp. A snooze belongs to the
time it was made on: a new day or time saved after it, or the time
taken off, takes it away, and the new time is the one that sounds.

**A time, last.** An item with no time has nothing to arm. No promised
snooze is left on it, since taking the time off took that away too.

## The decision tree

Decided, not built (Patrick, #147-new). It is built before the Expo steps (Patrick, #148-new).
Until it is built, the block above stands as written.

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
  or ahead; near enough to set an alert.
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
under **Keep or clear** below (Patrick, #158-new). It is not a Setting.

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
new day or time was saved after it was tapped. Every reader asks the
tree: the rows, Daily, the alerts, the missed lines, the row's Snooze
and the alert's Delay. One clean-up takes off a snooze the tree says is
over; the new day itself clears none. An Appointment has no next one, so
its snooze is over only by a new day or time, and Done takes it off. A
snooze that would already have given way when it is tapped is not saved:
a Delay tapped after midnight on last night's Daily, or a Snooze on the
old one once the new one's day has started. Nothing changes, and a held
missed line stays.

**What stays outside it.** The calendar, holiday moves, and the
last-day-of-month rule. Lead times. Fitting into the
phone's 64 places. The saves for Done, Skip, and Snooze; the tree only
reads what they store, and the clean-up after them asks the tree what
has run its time. Which
holidays count only changes which days are due days, so the holidays
can come after the tree without undoing it.

**Not done, after its day** (Patrick, #149-new; not built). A reminder
whose day has passed without Done stays on Daily with a warning that it
was not done. The warning is bold and red, easier to notice than the
line under a row today. On Daily a visitor carries the warning only,
with no buttons. Its buttons stay on its own page: Done, and Snooze or
the day, week and month delays. Once one is tapped, its message takes
over, Done or Snoozed to, and the warning goes, on Daily as well. Done
marks the missed one, not the next.

How long the warning stays is the reminder's answer under **Keep or clear** below. What else holds, kind by kind:

- Daily (Patrick, #151-new, in place of the no-warning ruling of
  #149-new): a missed Daily gets its own line on the Daily page, marked
  with the day it was from and the red warning. The line has no
  buttons. It tells that a dose was missed; it is not a way to take it
  late. Deleting it takes away only that notice, not the Daily itself,
  and the log keeps that day as missed. Each missed day gets its own
  line. Today's row stands beside it as usual.
- One Time: gone from Daily (Patrick, #161-new; built #162-new).
  Something that happens once is an Appointment.
- Appointments: they do not repeat; a yearly physical goes on Yearly.
- Weekly, Monthly, Quarterly, and Yearly: Weekly also has Flexible.
  Fixed stays on its day, like the garbage; flexible moves
  around, like the laundry or the yard work. If it is missed and
  Flexible are chosen in Options. Nothing is picked on New, and Save
  asks neither; its one pop-up is the AM or PM check. Left alone, a
  Weekly is Fixed and a missed reminder is dropped. Weekly's + Add has no pop-up of its own. On Yearly, a warning still
  up shows on Daily and on its own page; on its own page Snooze and
  Done sit with the warning, and on Daily it has no buttons. On a fixed
  Weekly, Done while the warning is up marks the missed one. On a
  flexible Weekly, Done goes with the one that was active, because the
  next one is set from Done (Patrick, 2026-12-05).
- Birthdays: they always pass, and If it is missed is offered as on
  every kind with a day.
- Bucket List: never. It has no day.

**Keep or clear** (Patrick, #158-new to #160-new; built #160-new). How long
a missed reminder stays is one question, the same on every kind that
repeats (Patrick, #160-new), and never a Setting. It is worded by what it does, not by what
kind it is, so it also covers cases nobody has thought of. The tree
answers it from the answer, not from the kind. Its four answers, in
Patrick's words, and what each does (Patrick, #160-new and 179-new). On
every answer but Drop it, a missed one stays live until the next one comes due: Done on its
own page marks the missed one. Then the new one is the live one, and the
missed one is live no longer; there is only ever one live one. On Daily
the live time is the late Done on last night's alert, as already
decided, and a missed Daily's line never has buttons.

- **Hold it until I delete it.** For things that matter, like pills.
  When the new one comes due, the missed one stays, not live, with its
  warning, until it is deleted. Each missed time keeps its own line.
- **Hold it until the next time it comes up, then let it go with the new
  one.** For things in between, like feeding the dog, and for bills: a
  bill shows through until the next one comes, then the new one takes
  over, because the company bills for both anyway. When the new one
  comes due, the missed one stays, not live, as a missed line alongside
  the new one, and goes once the new one is marked Done or snoozed.
  Missed times pile up, one line each, and all go together.
- **The missed line stays a short while.** Added at 179-new (Patrick). The
  missed line keeps the kind's own short length: 3 days on Daily and
  Weekly, a week on Monthly, Quarterly, Yearly and Birthdays. Apart from
  Daily's 3 days, these are the lengths a reminder with no answer kept
  before 179-new.
- **Drop it if it is missed.** For things that do not matter if missed,
  like the daily text to the family. The missed notice names it when the
  app opens, and then it is gone: no missed line on any kind, and so no
  late Snooze from one (Patrick, 179-new, correcting the earlier build,
  where the line stayed until the next one came due). With nothing
  chosen, a reminder reads as this (Patrick, 176-new).

**Where a visitor's missed line is deleted** (Patrick, #163-new).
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
marked Done or snoozed (Patrick, #163-new). The reminder's own row deletes
the whole reminder whether it is active or waiting for its next time; a
missed line deletes only that miss whether it is active or inactive. The
whole reminder is never deleted from a missed line (Patrick, #165-new).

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

**The record of missed days** (built #164-new, the engine half of 5a).
Each reminder keeps its own list of the days it was missed, saved on the
reminder as `missedDays`, noon of each day, so it goes with the reminder
and travels in a backup. The morning roll writes a day when the tree's
calledMissed says so, after a stretch away as on an ordinary morning, and
writes "Missed" on the reminder's own log under that day's date. The tree
gives a warning only for a day on the list (`missedOnRecord`). The middle
answer reads `doneOrSnoozedAt`, the last Done or Snooze tap, which is not
cleared with the tick (`doneOrSnoozedSince`). A day whose warning no longer
shows is taken off by `clearSpentMisses`, at the roll and on every open.
The missed notice names what the tree called missed and decides nothing
again.

**The answer decides, never the kind, the page or the day** (Patrick,
#160-new). Each answer works the same way on every kind, as on Daily, so
the app does not decide for the person what is important and what is
not.

A reminder with no time never reminds, so it is never missed and the
question is not asked (Patrick, #159-new). Bucket List has no day and is
not asked. One Time and Appointments happen once and are not asked: a
missed one simply stays, not active, until it is deleted, because there
is no use in bringing it up again (Patrick, #160-new). An Appointment has no recovery:
the only answer to a miss is to make a new one, and whether to leave it
hanging is the person's choice. The question replaces *If missed, does
it still need doing?*, built in piece 4. An old yes or no is not carried
over; it is dropped at the next Save or Restore (Patrick, #160-new). A
reminder made before the question, until it is answered, kept the
length its kind had before: Daily goes at once, One Time and Appointments
stay until dealt with, Weekly three days, and Monthly, Quarterly, Yearly
and Birthdays a week (Patrick, #160-new). **Since 179-new** a reminder
with nothing chosen reads as Drop it, and those lengths are the answer
"The missed line stays a short while"; Appointments, which are not asked,
keep their own. That is one fact in the kinds table (172-new), each kind's
own missed-line length, `missedLineLastsCode`, read by the engine and by
the words of the answer alike. A kind with no day states none, and a
reminder with no time is not asked and is never missed.
It is chosen in Options:
nothing is picked on New, and Save does not ask it. The words on its
page (Patrick, #160-new): the heading
**If it is missed**, and under it **Hold it until I delete it.**, **Hold
it until the next one comes, then let it go.**, **The missed line stays a
short while.** (179-new; its words come back to Patrick with the Options
page), and **Drop it.** The Done
tick does not follow these answers (#159-new).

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

A listing with no time is not a reminder and does not fire, so it
carries no warning and is never called missed (Patrick, #151-new).
A week was weighed for a missed One Time and turned down: nothing comes
after a One Time, so it would vanish undone (Patrick, #151-new). A missed one snoozed to another day
shows the snoozed line on Daily for the rest of the day it was snoozed,
then nothing until its new day (Patrick, #151-new).

**Done marks the one you tapped it on** (Patrick, #151-new; the
engine built 166-new, the missed line's Done to come in 5b's second half). On every kind, so that anyone can predict it. A banner belongs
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

**A late Done is taken, not missed** (Patrick, #151-new; built 166-new).
Done on last night's banner after midnight records that one as taken,
at the time it was tapped, and no missed line stays. If the morning
roll has already written it as missed, the Done takes that mark back,
so the log never says both. Patrick's tap is the final word: Done means
taken, and deleting the missed line means missed. The banner is not
dropped at midnight, because a late dose could not then be recorded.

**Birthday Snooze** (Patrick, #149-new). A Birthday alert at
the moment itself gets a Snooze by minutes, to later that same day,
never by days. A before-chip alert still carries only OK. A snooze that
would go over into the next day is not saved, as on every kind: it never
sounds, the birthday is missed at midnight, and the next day its missed
line shows with Done and no Snooze, for the length the design sets
(Patrick).

**Appointments have no Snooze** (Patrick). By an Appointment's own time
it is too late to snooze; the reminders before it are the ones that
matter. Every Appointment alert, before and at its time, has OK alone,
to make it go away. Done does not delete it; only Delete does.

**Letting it go** (Patrick, #149-new; not built). A missed One Time or
Appointment is let go by deleting it, which asks first. A repeating one
has no Skip button on its own page. Skip is one of the choices in the
Snooze pop-up, there wherever Snooze is: on an active missed line or the
active current row. While a snooze waits there is no Snooze button, so no
Skip either (Patrick, 166-new, in place of #149-new's Skip button). Skip finishes this time, the warning goes, and the
next one stands. It is not called missed.

**How long the Done tick stays** (Patrick, #149-new; built #156-new, by
kind alone since #160-new). On its
own page the tick shows that it was done, for a length set by kind:
Daily and One Time that day; Weekly three days; Monthly, Quarterly,
Yearly, and Birthdays a week. Appointments and Bucket List stay
finished until deleted. That length is a fact in the kinds table,
`tickLastsCode` (172-new). The tick does not follow the missed-reminder
answer: Done is only a matter of its being done, and what matters by
priority is a miss (Patrick, #159-new, in place of #150-new's tick
lasting as long as the warning). A visitor marked done stays
on Daily with the word Done until the end of that day only. This
replaces the one-day tick of #127-new. The length counts from the day it
was due, not the day Done was tapped (Patrick, #156-new). Once the tick no
longer shows, it is cleared with its notes: the Done time, the old date
kept for Undo, and done-on-Daily (Patrick, #156-new).

## How far ahead

Depth is one, for every item. Opening the app rebuilds the whole set
from the saved list, and that is what the second copy used to do.
Rock solid is for when you use it.

A repeating kind puts a lead of nothing-before on its list, so it
speaks at the moment itself. An Appointment or a Birthday puts that
same moment on the list and then the before-chips the person chose,
so an empty chip list still speaks at the time. One Time does the
same when a time is set. Bucket List puts nothing on the list.

A lead is counted back from the next due moment. An offset subtracts
its minutes, hours, or days. A count of zero is the moment itself. A
clock lead steps back that many calendar days and then uses the named
time from Settings. A moment already past is dropped.

Several leads arm only the soonest still ahead. When that one has
fired, the next run arms the next. A Birthday does this, and it also
waits until the birthday itself is within sixty days. An Appointment
does the same soonest-one step, and it does not wait. Monthly waits
thirty days. Quarterly and Yearly wait sixty. Daily, Weekly, and One
Time do not wait. The wait is measured from the due date, so a
before-chip can be armed while the due date is inside the window.

While a Weekly week is spent, the next speaking time stays on the
phone. The visible check comes off after three days. The spent week
ends when that next speaking time arrives.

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

A miss is written for an item that fell on a day since the last roll,
other than Bucket List, and only when that item has a saved hour and
minute. One miss per item, the most recent. If the app was closed
for a whole day or more, the old checkmarks are ignored and every
such item counts. The sentence is "<name> from yesterday is hanging!"
A skipped reminder is not called missed, and the notice says nothing
about it (Patrick, #147-new; not built). A reminder snoozed to a later
time the same day, and not done, is still called missed. One snoozed to
another day is not called missed on the day it left (Patrick, #149-new).
A snooze that gave way to the new one is written as missed once, by the
first roll after it gave way, though it stays saved until its next one
has come due.

Daily's tick no longer shows on the new day. A snooze still waiting
from the time before no longer sounds: the new one wins at the
start of its day, and the old one becomes a missed line (Patrick,
#155-new, in place of #149-new's one still waiting stays). The visible
check no longer shows on One Time either. On Weekly and the dated kinds it comes
off when its time is up: three days on Weekly, a week on the
dated kinds (Patrick, #149-new and #159-new). Nothing
wipes the ticks: the row asks the tree whether its tick shows, and every
Done saves its time so the tree can tell (Patrick, #155-new; built
#156-new). Nothing wipes a snooze either, on any kind: it comes off when
the tree says it is over, once its next one has come due, so a Daily
snooze comes off at the new one's time rather than at midnight.
Appointments and Bucket List stay finished.
The Weekly spent-week stamp stays until the next speaking time.

On opening, one notice says what failed and what was missed. A fault
tapped away is quiet until the next day. A miss tapped away is gone.

## What Done does to the phone

Saved Done is part of the same reconcile that compares the saved list
with the phone. Every queued copy carrying that item's id is brought
into line, including an old copy whose source word is retired. The
next legitimate cycle is still kept.

A banner already showing for that item is taken down, and so is a
banner from before today. Each is tried again when it is still there.
A queued reminder that remains is spoken: it may still arrive. A
banner already showing that cannot be taken down stays quiet.

## Bucket List and a Daily tick

A Bucket List item says something is not done yet. It has no day. Its
finished mark lasts, and it must survive the night.

A Daily tick says today's occurrence was done. It keeps that
occurrence from speaking again, and the morning roll clears it.

The roll hands the Daily clear only to Daily items. Bucket List never
enters it, and Bucket List is never a miss. Anything that gives a
Bucket List item a daily clear, or lets a Daily tick carry into
another day, has confused them.
