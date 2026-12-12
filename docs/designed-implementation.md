# Designed implementation — Daily Reminders

This is the guide for the whole app. A sitting builds from this file. It
does not ask Patrick a design question. If an answer is not here, the
file is not finished (Patrick, #84-new).

`docs/reminder-shape.md` remains the live engine detail. This file is
the vocabulary those details sit in, and it is for the whole app, not
only the reminder engine.

## What this spec is supposed to be

It is the designed implementation of the whole app, not a layer of
decisions and rules, and not a photograph of the current code. Design
first, then make the changes from this file.

Daily is on the shared list. The banner finds the item by id. It does
not write by source. The job sheet is history:
`docs-ref/build-sheets/build-sheet-banner-housing.md`.

The engine stays. "Not in the engine yet" means a named code is not yet
on the translator's table at the boundary. It does not mean the
scheduler is unfinished or needs changing.

What is written now is the reminder-pages piece: the three ways a
difference is written, what already stands, what Done does, each kind,
Daily on the shared list, and the banner housing. Daily is built. The
banner housing is built.

This file is the guide. There is no password to open the app. The
phone being open is enough. Do not add another.

The app is self-contained. A person's data stays on the phone. The
app does not reach out to read or write from the outside world, except
the buy, which talks to Apple or Google and nowhere else. What is
already in App Store Connect stays there. There is no public
website for the user's guide.

## The free month

Decided #136-new. The iPhone part is #137-new. It is in the code.
Build 117, the code of 116 plus this iPhone part, is on the iPhone
(#138-new). The Galaxy free trial waits until the iPhone is in the
App Store and entered in the Expo competition. Whether the Galaxy gets
a free trial is still open.

The download is free. On the iPhone the app asks Apple for the day
that account first downloaded it, and counts one month from that day.
**The month is 31 days** (Patrick): no month is longer, so nobody gets
less than the store page's "1 month", and none is cut short. Built:
the free month ends 31 days on, at the same clock time.
Apple does not run the month. Deleting the app and installing it again
does not start another free month.

The App Store page says it before the download, in Promotional Text.
It is a free one month trial period. Then it is $9.99 once. The buyer
is not surprised with that later. Those words are on the store page
(#139-new).

The app knows free from purchased. Purchased means Apple says they
have paid $9.99 once. Free means they have not paid. The month may
still be running, or it may be over. A backup holds the lists.
Restoring those lists does not change free into purchased, and it
does not start another free month.

During the month the app works as it does now. The buyer is not asked
to pay during the month.

When the month ends and they have not paid, reminders already set keep
firing. Adding and changing waits until they pay. The list stays on
the phone. The switch is paying $9.99 once, here in Daily Reminders, on this
phone. They meet it when they try to add or change. The notice says:

Your free one month trial is over. This is when you pay. Pay $9.99 once, here
in Daily Reminders, to keep adding and changing. Your lists stay on this phone.
Reminders you already set keep going. You can back up what you already
have. If you install Daily Reminders again, or put it on another iPhone, you
can restore those lists after the purchase is on that phone.

Backup stays available from that notice. The Back up button opens
Backup. Replace and Merge wait until the purchase is on that phone.
Not now puts the notice away. Done and Snooze still work. Pay buys
the one-time purchase `com.molliedog.ElderlyAssistant.full` at $9.99.
That purchase is in App Store Connect. Its display name and reference
name are Daily Reminders. The way to pay is on the notice.

The picture under Review Information on that purchase is the saved
screen of the notice. People who download the app never see it. It is
separate from the light-theme screenshots. It says Daily Reminders in
the title and in the notice. Pictures that say A Place To Remember or
My Reminders do not go on.

The picture build showed the notice (#139-new). The fake date is out
of the code. Build 129 is on the iPhone, from TestFlight. Build 128, 1.1.0, is on the App Store, released 2026-12-05. The store revision in the project is 1.2.0. Build 126 was a fix he did not put on the phone. Build 127 was a mistake.
On that phone copy he can add and change, because it came through
TestFlight and Apple did not give the download day. That is not a
fault. The bundle id stays. This is not a new app. Apple would not
take My Reminders. The name is Daily Reminders.

The paid state comes back from their Apple account onto a new iPhone.
Nothing of his has to live on a server.

On Apple's practice store, a try shows the app after the free month
is over, because that store always says the app was first downloaded
on 1 August 2013. The real day comes from the real App Store.

On the copy that goes to buyers, if Apple gives no day, adding and
changing stay open and the notice stays hidden. Do not treat a missing
day as Apple having given one, except on that past picture build. Do
not put the picture build on the store.

There is no Siri. It is out of the app entirely, with no Shortcuts
and no voice commands.

The allowed turns are 0°, 90° counter-clockwise, and 270°
counter-clockwise. 180° upside-down is out.

## How to implement Daily (`app/daily.tsx`)

Built at #84-new. The engine was not changed. The extras are named
under **Daily on the shared list** below.

Weekly through Bucket List already use the shared list as a thin
route. `app/weekly.tsx` is the pattern:

    return <CadenceListPage kind="weekly" returnTo="weekly" />;

`app/daily.tsx` is that same kind of route, with kind `daily` and
returnTo `daily`. Daily's list, row, Done, and log live in
`components/CadenceListPage.tsx`. The Snooze popup lives in
`components/SnoozeSelector.tsx`; the shared list supplies the item and
accepts the chosen delay. None of those jobs stays as a second copy in
`app/daily.tsx`. Extra room under the last row keeps a Delete swipe
away from the bottom of the phone.

The shared page does Daily's extras. They are:

- **The visible list** is `sortDailyVisible` / `shownOnDaily`, not
  `kind === 'daily'` only. Visitors appear. Reorder uses
  `dragVisibleTo` / `placeVisible`, not `dragKindTo`.
- **The log key** is `daily_history`. The list does not show the log.
  Log in the header opens Daily’s log only.
- **+ Add** opens `item-edit` with kind `daily` and `returnTo` daily
  straight away, with no pop-up (Patrick, #161-new).
- **Edit** on a daily reminder uses that
  item and comes back to Daily. A reminder from another page is not
  edited on Daily. A tap opens its own page. It is not saved as Daily.
- **The row label** is the time, the name, and the from-line. The other
  pages keep the when-line as the subtitle.
- **Done** on Daily is only for a daily reminder. A reminder from
  another page has no buttons on Daily.

Keep `ReminderItemRow` and `applyReminderChange`. Done's three words
are on the translator's table in
`scheduler/translators/translate.ts`. The Done door reads them.
stillwanted still answers two ways: the item is finished, or this
occurrence is done.

The design answers are in this file. A sitting that still has to ask
Patrick a design question is not using it.

## Three ways a difference is written

A difference in the app is written in one of three ways. A rule that
has to be remembered at every place that might need it is the wrong
shape; the difference belongs here instead.

### Code words

A code word is one word from a named set of allowed words. Only one of
the set is in force. An impossible word cannot be written down at all.

The set is declared as a named list of words. A field holds one of
them, or is left off when it does not belong. The live sets at the
translator and banner boundaries are:

- **Which kind the item is** — daily, weekly, monthly,
  quarterly, yearly, appointments, birthdays, bucketlist.
- **The unit it repeats in** — day, week, month, year. Left off, it is a
  one-off. Yearly and Birthdays write year on the translator's table.
  The date-advance reads that word.
- **Which banner button set it carries** — routineactions,
  weeklyactions, cadenceactions, appointmentactions, appointmentsok,
  shifteddayactions.
- **What a banner action does** — acknowledge, Done, Skip, push back,
  keep the shifted day, or move the shifted occurrence to the next
  day.
- **How a push-back target is calculated** — 15, 30, or 60 elapsed
  minutes; 1 or 7 calendar days; 1 calendar month; or the next
  calendar day at the item's saved hour and minute.
- **How a kind is pushed back** — snooze on Daily, Weekly,
  Appointments and Birthdays; delay on Monthly, Quarterly and Yearly.
  The two differ only in their names, and both stay. The
  kind row leaves this off when push-back is not allowed. A pushed-back
  alert's source is the kind's word and this word, as dailysnooze and
  monthlydelay, made in one place. The sources the scheduler owns, and
  their names on Scheduled Reminders, are read from the rows: each
  kind's word, and each pushed-back word. One Time's old words are no
  longer owned: data from an earlier build is not carried over.
- **What Done does** — thisCycle, advanceDate, endItem. This code is
  on the translator's table. The two-way bit is not enough, because
  there are three actions. The code replaces that bit.
- **What Save writes for the date** — none, weekday, calendar, today,
  required. This code is on the translator's table. none drops year,
  month, and day. weekday writes the weekday number as day, and drops
  year and month. calendar always writes the pending date as the cycle
  anchor. A weekday pattern is written beside it and uses that anchor.
  today writes today’s date. required always writes the pending date.
- **What Save writes for the time** — none, ifPendingTime,
  alwaysPendingTime, alwaysPendingDate, ifTimeSet. This code is on the
  translator's table. none drops hour and minute. ifPendingTime writes
  from the pending time when it is there. alwaysPendingTime always
  writes from the pending time, noon if missing. alwaysPendingDate
  always writes from the pending date’s time. ifTimeSet writes from
  the pending date’s time when a time was set.
- **A holiday move** — before, or after. Left off when unused. It moves
  only for the reminder's own chosen days: the holidays ticked from the
  lists in `modules/options/holidays/holiday-lists.ts`, its custom days,
  and the dates the person typed for the app (178-new;
  `docs/reminder-shape.md`).
- **Day after the set day** — dropped (#119-new). A holiday in the
  same week no longer pushes the set day onto the next day. The
  holiday move, before or after the holiday itself, stays.
- **The form of a lead time** — offset from the due moment, or a clock
  time a number of days before. A lead time is one form, not half of
  each. When Save writes time only if a time was set, and no time is
  set, offset chips sit muted and inactive. Clock chips stay. Save
  drops the offset chips so they cannot stick.
- **The unit of an offset lead** — minutes, hours, days.
- **A named time of day** — morning, midday, evening.
- **A Quarterly step** — none, days30, days60, days90. None means every
  three months. One chip at a time. A second tap clears it. The list
  tile still shows the date. This is a code on the translator's table.
  The saved item still holds the day-count the engine already steps.
- **The date line on New and Edit** — left off, it is Due Date.
  Birthdays write Birthdate. The form reads the table.
- **Which options a kind may carry** — holidays, flexible,
  whenMissed, secondThursday, and wednesdayAfter: the names on the option
  list, `modules/options/all-options.ts`. Every kind's row on the
  translator's table carries its one list, `allowedOptionIds`. A
  Quarterly every 30, 60, or 90 days uses the same list as one every three
  months; the step never changes what is offered. The form and the
  saved-item translator read that row; no option keeps a kind switch of its own. See Options,
  at the end.

A code word is the right shape when the thing is a choice of names.

**What a reminder is comes from the table, not its kind's name** (piece
7, built 170-new). Whether it lives on Daily or visits there, whether its
Snooze offers 1, 5 and 10 first (Daily and Birthdays), whether the calendar leaves it out, and
whether it has no day are facts on the translator's table. The pages ask
those, never the kind's name. The facts are listed in
`docs/reminder-shape.md`.

### Option bits

An option bit is a named yes-or-no. Several can be on at once. They are
separate named fields, not one packed number. Packing buys nothing on a
phone that saves plain text, and it costs both readability and the
compiler's checking. That is how it is now, and it stays.

**Option bits say what this kind is allowed to do.** They are set once
for the kind, in the translator's table. After Done is a code, the
option bits that remain are:

- it can be marked done at all
- it can be pushed back
- Save keeps the reminders-before chips
- Save keeps a year of birth that Done does not move. That birthdate
  belongs with the name. The next fire date is derived from it.

**State bits say what has actually happened to this occurrence.** They
change. Done right now is one of them. A pushed-back stamp and a
skipped-cycle stamp are the same idea: one stamp, or nothing.

Due facts that are also bits — it has a time, it floats with the phone
— are not option bits.

The translator's table is where each kind's option bits and code words
are set. The rest of the engine, the row, and the banner read those
fields. They do not remember the page.

### Exclusive groups

An exclusive group is a set of choices that cannot be on together. Once
one is complete, the others go back to nothing chosen. There is no
both-on case.

This is for choices that each stand alone but must not combine. A code
word is the right shape when the thing is one choice among names.

**Same Day Nth Week and Day of First Full Week cannot both be on.**
Each says it shuts out the other, and a test checks that the two agree.
The rule is written once, in `modules/options/all-options.ts`, for any
option that shuts another out: when one becomes complete on the sheet,
the one it shuts out goes back to nothing chosen, and a saved reminder
with both complete keeps neither, rather than guessing which was meant.
The engine is handed at most one. The saved calendar date is not one of
them. It remains the cycle anchor whichever weekday pattern is on.

### What a person chooses in Options

**Each Options choice is saved in the shape that fits it.** A yes-or-no
is an on-or-off switch. A choice among names is a code word. Anything
else is whatever suits the tree and the rest of the engine. Every option
has a default, nothing chosen, so no reminder is left unanswered and the
decision makers read a plain value. This was Claude's recommendation,
agreed by Patrick at 174-new; at 190-new Patrick left the shape of each
choice to Claude.

As each option is saved on a reminder:

- **Flexible**: a switch, `flexible`, on or left off; off is Fixed
  (190-new). Its last Done is kept as `flexibleFrom` once the tick is
  cleared. The engine is handed the switch as `countsFromDoneBit`, and,
  once there is a Done of this schedule to count from, that Done as
  `countsFromDoneStamp`, with its weekday in place of the one picked.
- **If it is missed**: a code word, `whenMissed`, one of its four answers.
- **Holidays**: the move, `holidayMove`, before or after, which is there
  only while Holidays is on; the holidays ticked, `holidayIds`, a list by
  id, which says what a switch per holiday would say, with no list meaning
  the 11 federal days; the state, `holidayState`; and the custom days,
  `customHolidays`.
- **Same Day Nth Week**: two numbers, the week, `weekdayOrdinal`, 1 to 4
  or -1 for the last, and the weekday, `ordinalWeekday`.
- **Day of First Full Week**: two numbers, the weekday, `afterWeekday`,
  and the day it comes after, `afterDayCount`.

The Options redesign is in `docs/options.md`.

## What already stands

Keep these. A build does not replace them.

- One saved list. A page is a filter. An item has one kind. Its physical
  read-and-change path is `modules/reminder-list-storage.ts`.
- One save door: `applyReminderChange`.
- The shared list page: `components/CadenceListPage.tsx`. A route only
  names its kind.
- One edit form: `app/item-edit.tsx`.
- One row: `components/ReminderItemRow.tsx`.
- One log page: `app/log.tsx`. A reminder page only names its kind.
- The date-and-time control, and the page chrome.
- The engine, and the translator's table of kinds.

Layout, colors, and wording come from the page chrome and the theme
that already stand (`components/PageFrame.tsx`, `constants/Themes.ts`).
A sitting reads those. They are not questions for Patrick.

## How you leave a page

You do not slide a page away to go back. That was never part of the
design. Home takes you to Home. Back takes you to the page you came
from. The screen stack keeps that slide off.

The iPhone sliding the whole app away is the phone, not this app.

## List reorder

On a reminder list you hold a row and slide it. The row follows your
finger and stays in your hand until you let go. The neighbors make room
while it is sliding, the same way Home badges do. The new order is kept
when you let go. Built at #127-new.

Each row keeps its place in the list, and the list keeps how far it has
been scrolled. The row under the finger is that place, shifted by the
scroll. A short move on a long list lands a short distance away. While
a row is held, the list does not scroll. (#130-new)

## Saved-list boundary

`reminder_items` has one neutral storage module and one queued physical
transaction. A change waits its turn, reads the latest list, applies one
change, and writes that result before the next change starts. A read
waits for every transaction already in the queue, then returns the
finished list.

`applyReminderChange` completes the day roll and the clean-up of what
has run its time first. It
then puts the person's change through that transaction. Publishing the
Daily names and running the scheduler happen after the transaction has
released the queue. The day roll and the clean-up also make their
saved-list changes through this same transaction, with their calculation
inside it against the latest list.

Backup Export reads the saved list through the queued reader, so an
export requested during a list change receives the finished result.
The last-rolled day rides in the backup under `reminder_last_rolled_day`,
in the fixed form.

A list page keeps the result of that read. A successful read with no
items for the page is genuinely empty. A failed read is unknown, not
empty, and the page does not draw it as an empty list. It shows a
warning instead. The warning says that the reminders already on the
phone were left alone, tells the person to close and reopen Memory, and
offers Feedback if the warning remains. Feedback opens the existing
Feedback popup in Settings. There is no separate saved marker for an
empty page.

When a time or a date does not have to be picked, tapping a field to
set one still leaves a way back to none. That way back is No time on
the date-and-time control. The 12-hour and 24-hour spinners are popups.
Cancel puts the spinner away and restores the time from when it opened.
Done keeps the time and puts it away. You stay on the form. Daily Set
time opens the 12-hour popup. Quiet popup on Save when the time was last
set with the 12-hour spinner; no popup when it was last set with the
24-hour box or the digit spinner. When the time box is tapped, the
keypad goes away and the spinner sits at the bottom of the screen, so
the form stays in view (Patrick, #150-new; built 170-new). The form
behind is not darkened, and takes no taps while the spinner is open:
Cancel or Done puts it away. Settings' times share the control, and the
spinner sits at the bottom there too.

## What Done does

Done is a code, `doneActionCode`. The three words are:

- **thisCycle** — this occurrence is done. The item comes round again.
  A second tap the same day asks whether to mark it not done. Cancel
  leaves the tick. Mark not done takes the tick off. The tick lasts that
  day on Daily. On Weekly it lasts three days (Patrick, #159-new).
  Daily and Weekly. Weekly also
  keeps a spent-cycle stamp until the next speaking time, so this week's
  reminder does not fire again after the check is gone.
- **advanceDate** — this cycle is done, and the saved date moves to the
  next occurrence. On Monthly, Quarterly, Yearly, and Birthdays the
  tick lasts a week (Patrick, #159-new). A second tap while
  the tick is showing is un-check: this cycle was not done. The tick
  comes off, and the saved date is the cycle that had been due, not the
  next one. It is not Done for the newly armed cycle. Monthly,
  Quarterly, Yearly, and Birthdays. Yearly and Birthdays write year on
  the table. The date-advance reads that word. Birthdays keep the
  birthdate with the name. Done moves the derived next fire date, not
  the birthdate. Yearly and Birthdays look from the saved date, as a
  weekday monthly already does. The next fire is not this year's
  still-ahead time.
- **endItem** — the item is finished. It stays on its page. It no
  longer fires. Delete is how you get rid of it. Appointments and
  Bucket List. They are not the dated tick.

Done removes nothing for good, so it asks nothing extra (Patrick,
#148-new).

A Weekly's Done needs no stamp of its own. Every Done saves its time in
`doneAt`, and the tree reads which week's time it covers from the
existing field group: Done is thisCycle and the repeat unit is week.
The tick's own clean-up takes it off once the tree says the tick no
longer shows. Daily does not gain a cycle stamp.

Skip is not Done. Skip drops this cycle and arms the next. A one-off
has no next cycle, so Skip does not apply.

Done's saved state owns the phone cleanup. The scheduler takes the ids
of every item that is Done into the same reconciliation that already
compares the saved list with the phone. Every queued copy carrying one
of those ids is brought into line, including an old base, a push-back,
a duplicate, or a copy carrying a retired source word. The next
legitimate cycle is still kept or created. This is one engine answer,
not another job for the page or banner housing to remember.

Every already-delivered banner carrying that item id is taken down as
well. A cancellation is read back from the phone. Anything still there
is tried once more. If it remains, the run records a cancellation
fault and the notice says under **Some reminders need attention** that
the reminder may still arrive. Failure is not swallowed.

## How far ahead to arm

Depth is one. How far ahead a waiting kind looks is a number on the
translator's table. Monthly is thirty days. Quarterly, Yearly, and
Birthdays are sixty days, so a Month-before reminder can be armed.
The join measures from the due date. Daily, Weekly, Appointments, and
the rest do not wait. Several lead times on one item also use that
depth: only the soonest still ahead is armed. When it has fired, the
next run arms the next. The form can still have any and all Reminders
before chips on at once. That is what is set, not how many sit on the
phone.

## Each kind

The row and the banner read these fields. A page does not keep a
private copy of Done, Skip, or Snooze. When a delay is later today,
the row says “Snoozed till: 10:30 AM”. When it is another day, it says
“Snoozed to Tue Dec 8 at 8:00 AM”. If it crosses the year, the year
is there too: “Snoozed to Tue Jan 5, 2027 at 8:00 AM” (Patrick,
#148-new).

**daily** — page Daily. Repeats every day. Time is optional. New starts
with no time until Set time. After a time is set, there is a way back
to none. With a time, it speaks at that moment. With no time, it does
not speak. It is there so you can mark it done when you have already
done it. Done is thisCycle. It can be pushed back. Banner set
routineactions: Done, OK, Skip, Delay 15 / 30 / 60 min. Daily also
shows other kinds that fall today; those items are not this kind. Its
pushed-back source is dailysnooze.

**weekly** — page Weekly. Repeats every week on its weekday. Time is
always written. Noon if missing. Done is thisCycle. The mark applies
to the speaking time nearest the moment it is pressed. The next
speaking time is put on the phone then, and
stays while this week is spent. The visible check lasts three days (Patrick, #159-new).
A Weekly is Fixed unless Flexible is turned on in its Options, and Save asks nothing (the Options redesign, 176-new). Fixed stays on its
weekday, like trash day.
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
#157-new). When a fixed Weekly's snooze runs into
its next due day, the new one takes over and the snooze goes. The clean-up
that drops an old snooze asks the calendar code for the real latest fire,
not the plain weekday (Patrick, #149-new; built #156-new). That clean-up
is the one for every kind: it takes a snooze off once the tree says it
is over.
This week stays spent until that next speaking time arrives. It can be
pushed
back. Banner set weeklyactions: Done, OK, Skip, Delay 15 / 30 / 60 min,
and Delay 1 Day. Speaks at the moment itself. Its
pushed-back source is weeklysnooze.

**monthly** — page Monthly. Repeats every month. Date required. Done is
advanceDate. A 31st stays the 31st. A month with no such day uses the
last day that exists for that month only. It can be pushed back. Banner
set cadenceactions: Done, Delay 1 Day / 1 Week / 1 Month. A missing day
uses shifteddayactions: Then, Next Day. Speaks at the moment itself. A
Same Day Nth Week or Day of First Full Week is the occurrence. Daily
shows that day. The saved date does not also put it on Daily. Save
still writes the date, and Done still advances it.
Its pushed-back source is monthlydelay.

**quarterly** — page Quarterly. Repeats every three months when the
step is none, or every 30, 60, or 90 days when that chip is set. Done
is advanceDate. It can be pushed back. Banner set cadenceactions. A
missing day uses shifteddayactions: Then, Next Day. On Add, the chips
are selectable. No chip stays every three months. A chip counts that
many days from the date entered when it is set. One chip at a time.
The list tile still shows the date. Quarterly gets Holidays and If it
is missed, with or without a chip. Same Day Nth Week and Day of First Full Week are Monthly
only. Its pushed-back source is quarterlydelay.

**yearly** — page Yearly. Repeats every year. Date required. Done is
advanceDate. It can be pushed back. Banner set cadenceactions. A
missing day uses shifteddayactions: Then, Next Day. Yearly gets
Holidays and If it is missed. Same Day Nth Week and Day of First Full
Week are Monthly only. Its pushed-back source is yearlydelay.

**appointments** — page Appointments. No repeat. Something that happens
once is an Appointment (Patrick, #161-new). Date required. The form
does not offer to take the date off. Things with no date belong on
Bucket List. Time required: one cannot be saved without one, and the
form has no way to clear it. A new one opens at 12 noon on today's date,
as Monthly, Quarterly and Yearly do, and Save asks AM or PM (Patrick,
#162-new). Done is endItem: it marks it finished and does not delete it;
only Delete does. It has no Snooze, on its alert or its row: by its own
time it is too late to snooze, and the reminders before it are the ones
that matter (Patrick). The alert at its own time says when it is due in
the pages' own words, "Due: Dec 5, 2026 at 2:00 PM": the date as the lists
and Birthdays write it, and the 12-hour time. Every alert, before and at
its own time, carries appointmentsok: OK only, to make it go away, which
closes without opening the app (Patrick). The form can have
any and all Reminders before chips on at once. Save does not ask again
when none of them is on. Morning of is not the set time. The phone
holds only the soonest of those times still ahead.

**One Time came out of Daily** (Patrick, #161-new; built #162-new). Every
One Time saved before becomes an Appointment: on opening, before the
day roll, and on Restore, before the file is checked. Each keeps its id,
name, notes, date, time and before chips, except Time of, which is
dropped. One with no time gets 12 noon, and one with no date gets the
day it came in; an Appointment saved with no time gets 12 noon too. Each
filled-in time or date puts a line under its row on the Appointments
page: “Time set to 12 noon — change if needed” or “Date set to the day it
came in — change if needed”, both when both were missing. The lines come
off when it is opened and saved. A One Time marked Done comes in as a
finished Appointment. Once none is left, the change reads and writes
nothing.

**birthdays** — page Birthdays. Own kind. A copy of Appointments on the
screen, and a yearly reminder on the one list. Date required. The date
line is Birthdate. Time is optional. After a time is set, there is a
way back to none. If no time is entered, 12:00 pm is the default. Done is advanceDate. It
can be pushed back by minutes, to later that same day, never by days,
so a busy moment does not lose it. A snooze that would go over into the
next day is not saved, as on every kind: it never sounds, the birthday is
missed at midnight, and the next day its missed line shows with Done and
no Snooze, for the length the design sets (Patrick). The Snooze is on the
alert at the moment itself; a before-chip alert carries only OK (Patrick,
#149-new; the row's Snooze with Daily's 1, 5, 10, 15, 30 and 60
minutes). Banner set appointmentactions: Done, OK, Snooze 15 / 30 / 60
min. A before-chip alert uses appointmentsok (Patrick, #149-new). Same Reminders before chips as Appointments. The
form can have any and all on at once. The phone holds only the soonest
still ahead. Save does not ask again when none of them is on. A
February 29 birthday falls on February 28 in other years, with the same
buttons as any year: Done, OK and the snoozes, and Done moves it on to
next year. Then and Next Day are not on Birthdays. Decided, not built;
today it still uses shifteddayactions. An item on Birthdays is not
also on Appointments or Yearly. The birthdate belongs with the name, not
with the reminder setting. Done does not move it. The next fire date is
derived from that birthdate. A Birthday saved before the year of birth
was split off, its year of birth still in the saved year, gets it written
once: on opening, after the One Time turn and before the day roll, and on
Restore. The translator reads only the saved year of birth and never the
clock. The Birthdays row shows the name and the
birthdate. Calendar month cells say B-day and the first name. The
first name is the first word of Name. Nothing shows the person's age:
the app does not work out an age, and the person works it out from the
birthdate. The reminder, the day's list, and a Birthday on Daily say
Birthday and the first name.

**bucketlist** — page Bucket List. No date and no time. Done is
endItem. It cannot be pushed back. No banner to arm. It must never be
handed to the morning roll that clears a Daily tick. It says a thing
is not yet done, and it must survive the night. The keep-the-item
button says Save. It is not the Done tick on the list.

## Daily on the shared list

Daily is the shared list page with kind `daily`. It does not keep its
own list, row, Done, Snooze, or log. What Daily has extra is designed
here, not invented on the page.

**Daily is the one page that shows everything due that day** (Patrick,
172-new). Every other page shows only its own kind. So the page asks
whether it is Daily in two places in `components/CadenceListPage.tsx`:
which rows it shows, and whose missed lines and "Coming up" lines it
draws. On Daily the missed and "Coming up" lines are drawn for every
reminder with a day, visitors included; on another page, only for its own
kind. That is the page's job, not a special
rule in the engine, and it stays. The engine itself reads no kind name;
it decides by facts.

**Visitors.** This is one rule for every reminder that belongs to
another page. It is not a special case for one weekly reminder.

Daily only shows that reminder. It has no buttons there. A tap opens
its own page with its row outlined, the same as a tapped alert, and the
work happens there (Patrick, #162-new). A tap on its missed line does the
same. It still lives on that page.
Showing it is a filter, not a second saved kind. It is not saved as
Daily.

The reminder keeps its own schedule. Daily does not run that schedule.
A banner already belongs to that reminder. A weekly banner is the
weekly reminder's, and the same for every other page. Those banners
stay as they are. Their buttons act on that reminder.

A visitor due today stays on Daily until the day ends, whatever is
done with it (Patrick, #147-new). It still has no buttons there, and a
tap still opens its own page. What was done shows as words on its row:
Done, Skipped, or the snoozed line written under **Each kind**. Nothing vanishes from
the day's list.

A wait is done on its own page. The day it was showing on keeps it,
with the snoozed line, such as “Snoozed to Tue Dec 8 at 8:00 AM”, and that day does not call
it missed. The day it was moved to is only
for this time. When that day comes, Daily shows it again, the same way
it showed it the first time. Its usual day does not change. The next
time around, it comes on that usual day. The old day does not also
remind.

A real miss still shows a notice the next time the app is opened, as
it does now. That notice comes from the reminder's own page. Daily
does not decide the miss.

**Not done, after its day** (Patrick, #149-new; not built). A reminder
whose day has passed without Done stays on Daily with a warning that it
was not done, bold and in red, easier to notice than the line under a
row. A visitor carries the warning only, with no buttons, as every
visitor does. Its own page keeps its buttons: Done, and Snooze or the
day, week and month delays. Done marks the missed one, not the next.
Once a button is tapped, its words take over, Done or the snoozed line,
and the warning goes, on Daily as well. How long the warning stays is the reminder's answer under **Keep or clear** below. What else holds, kind by kind:

- Daily (Patrick, #151-new, in place of the no-warning ruling of
  #149-new): a missed Daily gets its own line on the Daily page, marked
  with the day it was from and the red warning. The line has no
  buttons. It tells that a dose was missed; it is not a way to take it
  late. Deleting it takes away only that notice, not the Daily itself,
  and the log keeps that day as missed. Each missed day gets its own
  line. Today's row stands beside it as usual.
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

**Keep or clear** (Patrick, #158-new to #160-new; the question built
#160-new, the engine half of the missed lines #164-new, the screens not
yet). How long a missed reminder stays is one question, the same on every
kind that repeats, and never a Setting. It is worded by what it does, not
by what kind it is, so it also covers cases nobody has thought of. The
tree answers it from the answer, not from the kind. On every answer but
Drop it, a missed one stays live until the next one comes due, and Done on its own
page marks it; then the new one is the live one. On Daily the live time is
the late Done on last night's alert, and a missed Daily's line never has
buttons. The words on the form: the heading **If it is missed**, and under
it **Hold it until I delete it.**, **Hold it until the next one comes, then
let it go.**, **The missed line stays a short while.** (179-new), and
**Drop it.** In the Options redesign the question moves into Options
(`docs/options.md`).

- **Hold it until I delete it.** For things that matter, like pills.
  When the new one comes due, the missed one stays, not live, with its
  warning, until it is deleted. Each missed time keeps its own line.
- **Hold it until the next one comes, then let it go.** For things in
  between, like feeding the dog, and for bills. When the new one comes
  due, the missed one stays as a line beside it, and goes once the new
  one is marked Done or snoozed. Missed times pile up, one line each, and
  all go together.
- **The missed line stays a short while.** Added at 179-new (Patrick). The
  kind's own short length: 3 days on Daily and Weekly, a week on Monthly,
  Quarterly, Yearly and Birthdays. On every kind but Daily the line also
  ends when the next one comes due, and that includes a snooze that runs
  into the next one's day and gives way to it; that is why the rule stays,
  though the next regular one never comes inside the short while. Daily
  keeps its 3 days past the next day's one, since its next one comes the
  very next day.
- **Drop it.** For things that do not matter if missed, like the daily
  text to the family. The missed notice names it when the app opens, and
  then it is gone: no missed line on any kind (Patrick, 179-new,
  correcting the earlier build). With nothing chosen, a reminder reads as
  this (Patrick, 176-new).

**The record of missed days** (#164-new). Each reminder keeps its own list
of the days it was missed. The morning roll writes a day when the tree
calls it missed, and writes it on the reminder's own log under that day's
date. A warning shows only for a day on that list; deleting a missed line
takes its day off. A day whose warning no longer shows is cleared from the
list.

**Seven misses, then one** (Patrick, #164-new; named 166-new). The newest
seven misses each keep their own line. Older days fold into one line in the same
bold red, such as "Missed 7 more days, Nov 30 to Dec 6". Swiping it asks
first, then deletes every day in it. Nothing drops off on its own.

**Undo after Done** (Patrick, #164-new) does not bring back missed lines
that Done let go: the person has already seen the miss.

The warning reads "Missed Mon Dec 7", bold red, where the snoozed line
goes (Patrick, #163-new). Where a visitor's missed line is deleted is under
**Keep or clear** in `docs/reminder-shape.md`.

A reminder with no time never reminds, so it is never missed and the
question is not asked (Patrick, #159-new). Bucket List has no day and is
not asked. Appointments happen once and are not asked: a missed one stays,
not active, until it is deleted (Patrick, #160-new). The question replaces
*If missed, does it still need doing?*; an old yes or no is dropped, not
carried over (Patrick, #160-new). A reminder made before the question,
until it is answered, kept the length its kind had before; since 179-new
it reads as Drop it, and those lengths are the short-while answer. It is chosen in
Options: nothing is picked on New, and Save does not ask it. The Done tick does not follow these answers (#159-new).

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
A week was weighed for a missed one-off and turned down: nothing comes
after it, so it would vanish undone (Patrick, #151-new). A missed one snoozed to another day
shows the snoozed line on Daily for the rest of the day it was snoozed,
then nothing until its new day (Patrick, #151-new).

**Done marks the one you tapped it on** (Patrick, #151-new; the
engine built 166-new, the missed line's Done 167-new). On every kind, so that anyone can predict it. A banner belongs
to its own day: Done on yesterday's banner marks yesterday's, whatever
time it is tapped, 12:30 at night, 9 in the morning, or noon. A row
shows one firing, and Done marks that one: on today's row, today's; on
a Weekly's own page while the hanging one shows with its warning, the
hanging one. On its own page, while the missed one is still live (its
next one not yet due), its Done and Snooze are on its own line, and the
reminder's row has no Snooze; the row waits for its next time (built
167-new). A missed Daily line has no Done; it is deleted, and neither a
missed Appointment's line nor a visitor's missed line on Daily has
buttons. The log shows the one marked as done, under the day it was
tapped, with the time it was tapped (Patrick, 167-new; see **Log**). Done ahead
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
is never done is ended by its warning length. On Daily, today's is the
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

**Letting it go** (Patrick, #149-new; Skip in the pop-up built 167-new). A missed
Appointment is let go by deleting it, which asks first. A repeating one
has no Skip button on its own page. Skip is one of the choices in the
Snooze pop-up, there wherever Snooze is: on an active missed line or the
active current row. While a snooze waits there is no Snooze button, so no
Skip either (Patrick, 166-new, in place of #149-new's Skip button). Skip finishes this time, the warning goes, and the
next one stands. It is not called missed: a missed day it finishes comes
off the record, and its "Missed" log line comes off, as with a late Done
(Patrick, 167-new). The pop-up's Skip is a gray button above Cancel,
worded "Skip" as on the alert, shown when the reminder repeats. The alert
and the pop-up save the same stamp through one door, `skipReminder` in
`modules/reminder-items.ts`.

**How long the Done tick stays** (Patrick, #149-new; built #156-new, the
lengths on a yes wait for piece 4's question). On its
own page the tick shows that it was done, for a length set by kind:
Daily that day; Weekly three days; Monthly, Quarterly,
Yearly, and Birthdays a week. Appointments and Bucket List stay
finished until deleted. The tick does not follow the missed-reminder
answer: Done is only a matter of its being done, and what matters by
priority is a miss (Patrick, #159-new, in place of #150-new's tick
lasting as long as the warning). A visitor marked done stays
on Daily with the word Done until the end of that day only. This
replaces the one-day tick of #127-new. The length counts from the day it
was due, not the day Done was tapped (Patrick, #156-new). Nothing wipes
the ticks; once a tick no longer shows, it is cleared with its notes
(Patrick, #156-new).

Once it is marked done, Daily keeps it until the day ends, with the
word Done. Its own page still has it, and it can show that this time
is done. It comes again on its usual day.

Done remembers whether it was on Daily when it was tapped. If it was,
it stays the rest of that day with the word Done on its row. Done
ahead, from its own page, does not bring it onto Daily (Patrick,
#148-new).

**Skip finishes this time** (Patrick, #147-new). Skip comes from the
alert. A skipped visitor stays on Daily until the day ends, with the
word Skipped. On its own page, and on Daily for a Daily reminder, the
skipped row stays and shows Skipped where a snoozed time shows. It says
Skipped on the day that was skipped only, every kind alike (Patrick,
#148-new). Then it goes back to its usual day. Done is
still there after a Skip, and it takes the place of Skipped with the
tick. A skipped reminder is not called missed, and the notice on
opening says nothing about it. It was not missed. It was skipped.

Which day it shows on follows the day its own schedule chose,
including a holiday move and a day after the set day. The from-line
names its page. A Birthday on Daily says Birthday and the first name,
with no age, and does not add a from-line.

**Daily's own add.** + Add on Daily opens the Daily form straight away
(Patrick, #161-new). It does not ask which page the item belongs on.
Save comes back on Daily. Something that happens once is an
Appointment; Daily no longer offers One Time.

**Same-day undo.** Done is thisCycle. A second tap asks whether to
mark it not done.

**Daily Snooze selector.** Daily, an Appointment on its own page
(#161-new), and a Birthday on its own page (170-new) ask for 1, 5, 10,
15, 30, or 60 minutes. There is no minute
wheel. The buttons are the same side-by-side buttons as the other snooze
modals, on two rows: 1, 5, and 10, then 15, 30, and 60. The banner
button sets keep 15, 30, and 60. The other reminder pages do not gain
the 1, 5, and 10.

**Snooze waits for the alert** (Patrick, 2026-12-04). A reminder comes up
to say something is due. Then you look at it and choose: half an hour, or
tomorrow. Before it comes up there is nothing to choose. This is one rule
for every kind that can be pushed back, Daily and Appointments included. It
replaces the early Snooze kept after build 106, where both alerts fired.

- The row has no Snooze button until the alert has come. It comes while
  the page is open, without leaving the page.
- Each alert gets one Snooze. While it waits there is no button, so it is
  not pushed further ahead. When it fires again, that alert can be
  snoozed.
- The delay starts at the tap, on the day or late.
- Where it is snoozed to is where it shows and fires, and nowhere else.
  Its usual day does not change. That is under Visitors, above.
- To change when a coming reminder shows, change its time.
- A snooze belongs to the time it was made on. A new day or time saved
  while it waits takes its place, and taking the time off takes it away
  too.
- Done can be marked ahead of time. Once it is done there is no Snooze
  button, and a delay tapped on an old alert does nothing. A Weekly
  marked done ahead of its day stays off Daily that day and is not called
  missed.
- A snooze that could never sound is not saved: a Delay tapped after
  midnight on last night's Daily, or a Snooze on the old one once the new
  one's day has started. The new one has already won, so nothing
  changes, and a held missed line stays.
- Skip finishes this time too. There is no Snooze button after it until the
  reminder comes up again.
- An undone reminder keeps its button while it hangs, and loses it when
  it is done or skipped; then the next one comes alive (Patrick,
  #151-new, in place of the nearer-the-next test). Once its day is past,
  only a Delay, by days, keeps it, for as long as the missed line lasts:
  a Snooze, by minutes, ends at midnight (Patrick).
- An early reminder on a Birthday is not the alert. It carries only OK,
  from the appointmentsok set, and the row's Snooze waits for the alert
  at the moment itself (Patrick, #149-new; piece 6). An Appointment has
  no Snooze at all (Patrick).

Save writes `timeSetAt` when the day or time is new or changed, or an
option that is part of the schedule changes, as Flexible and the Monthly
pair are. Anything at or before it belongs to the old schedule: a moment
before it never spoke, so a reminder added after its time has no Snooze
until it comes up, and a Done, a Skip or a snooze from before it belongs
to the old time, so a flexible Weekly does not count from that Done. The
rule is written once, `belongsToThisSchedule` in `scheduler/inputshape.ts`,
and the tree and Flexible's file read it. Save sets the stamp before the
options are kept, so an option drops what belonged to the old schedule
there, as Flexible drops its kept Done. The options are compared as the engine reads them, both
reminders kept by the same rule Save and Restore use, so a reminder saved
unchanged keeps its stamp, damaged or stray saved fields included.

The popup's words remain **remind me again**.

`components/SnoozeSelector.tsx` owns the whole popup: the ordinary
choices, and Daily's 1, 5, and 10 on the first row. The shared list does
not carry that machinery. It opens the selector and applies the one
choice returned. The 1, 5, and 10, their delay, and their words live
together in `modules/daily-snooze.ts`.
`alertInFront` in `scheduler/shown-on-date.ts` is the one answer to
whether there is an alert to snooze. The row's button, the list and the
alert's delay all use it, and `withWait` saves the Snooze for both. The
one app-facing `snoozeReminder` door saves the list's choice and runs the
scheduler. The shared page supplies only the item and chosen delay.
`snoozeStandingOf` in `scheduler/tree.ts` is the one judgment of a saved
snooze: which time it moved, whether it has given way to the new one, and
whether it is over. The tree's answers, `withWait`, the missed lines and
the one clean-up, `clearSpentSnoozes`, all ask it.

The log is one piece. Daily, the shared list, and the banner all write
it. They do not each write their own. The list does not show it. Log in
the header opens that page’s log only. Daily’s list writes a visitor on
Daily’s log, and also on that other page’s log. A banner Done writes
the item’s own log. A Skip, from the alert or the Snooze pop-up, writes
Skipped on the item’s own log only, never on Daily’s for a visitor
(Patrick, #148-new).
Deleting one line asks first: Remove this log entry? (Patrick, #148-new).
Cap 50.

## Log

Log is not a Home page and not a kind of its own. The visible name is
Log. Each reminder page carries Log in the header, beside + Add. That
opens `app/log.tsx` for that page’s log only. There is not one log for
everything. Back returns to the list. Clear All is in the header when
there are entries. Swipe deletes one entry. A tap opens a note on that
entry.

**Done and Skip are logged on the day they were tapped** (Patrick,
167-new; built 167-new), early, on time or late, with the time they were
tapped. When the time it marked is on a different day, the line carries
that day too, on the same line, wrapping to a second line only when there
is not room: `12/07 | 09:15 | Trash | Due 12/05`, the first date the day
it was tapped. A Done ahead of time shows its due day as well. The two
dates show that a time went by before it was answered, so nothing is lost
when the "Missed" line comes off. The due day is saved as `due` on the
log line (`modules/history-log.ts`), and `doneLogDays` in
`scheduler/done-log.ts` decides both days.

**The time on a log line is to be the 12-hour time**, "9:15 AM", the
same as every other time the app writes, with no leading zero. Decided,
not built; today it is the 24-hour "09:15". The typed 24-hour box and
the stored Settings times keep the 24-hour form.

## New and Edit

The one form is `app/item-edit.tsx`. Cancel and Save stay at the top
while the form scrolls. Name, then the
date-and-time control for that kind, then Note. The date line comes
from the table. Birthdays say Birthdate. Options in the header
opens the sheet. Applied options show on the form. Daily’s every-day
New and Edit have plenty of room between Name, the time, and Note.

After Save succeeds for a new item, Memory asks whether to back up its
data. Back Up Now opens the existing Backup & Restore process. Not Now
finishes the ordinary return to the list. The question is for a newly
added item, not an edit and not a Done tick.

This design uses that question, not automatic backup. A second copy
inside Memory would be lost with the app or the phone. A useful
automatic backup would have to write outside the phone, which would
change the standing self-contained design. Automatic backup was
considered and is not part of this change.

## Banner housing

One plain typed catalog is the only definition of the allowed action
codes, visible button titles, whether the action leaves Memory closed,
the effect, and the named push-back calculation. The housing and the
list popup do not keep copies. Expo registers every catalog row
sequentially; concurrent category writes can lose a row on a cold
first launch.

The six registered sets, and no others, are:

**Each push-back is named by its word** (Patrick). A Snooze moves a
reminder by minutes and ends at midnight; a Delay moves it by days and
stands. Each push-back in the catalog carries its word, and its name is
built from it: "Snooze 15 min", "Delay 1 Day". The alerts and the list's
pop-up read the same names. The pop-up shows the Snooze choices on their
lines and the Delay choices on theirs, and offers only the choices a tap
would save.

- **routineactions** — Done, OK, Skip, Snooze 15 / 30 / 60 min.
- **appointmentactions** — Done, OK, Snooze 15 / 30 / 60 min. No Skip.
  The alert at a Birthday's own time and its snooze alert (piece 6). Its
  name is older than the ruling that Appointments have no Snooze; the
  name is the phone's category name, so it was left.
- **weeklyactions** — Done, OK, Skip, Snooze 15 / 30 / 60 min, and
  Delay 1 Day.
- **cadenceactions** — Done, Delay 1 Day / 1 Week / 1 Month. **Delay 1
  Month moves the reminder 30 days** (Patrick), at the same time of
  day. Built. Tapped on January 30 or 31, it comes up on March 1 or 2.
- **February 29 in a year that is not a leap year goes to February 28**
  (Patrick), wherever a date lands on it.
- **appointmentsok** — OK, which closes without opening the app. Every
  Appointment alert, and a Birthday's before-reminder alerts.
- **shifteddayactions** — Then, Next Day. For a missing day of the
  month. Then keeps the last day that exists. Next Day is a one-day
  push-back for this occurrence only. Dated rows name this set for
  that occurrence. It is not an Options choice.
- **Every early reminder gets only OK**, meaning "I've seen it", on
  every kind, a missing day's included. Decided, not built: today a
  missing day's early reminders carry Then and Next Day.

A response is looked up in the category carried by that notification.
Before an effect changes anything, the housing loads the item by id
and confirms that its current row can carry that category. An old or
impossible action changes nothing. Done, Skip, push-back, and the log
go through the same change door the pages use. A banner Done from an
earlier day is the old reminder. It is thrown away and does not mark
the current occurrence. A banner Done from today marks today. The
list’s Done is the current occurrence. OK acknowledges. Then
keeps the shifted last day. Next Day moves that occurrence to tomorrow
at the item's saved clock time. The list popup takes its push-back
choices and words from this same catalog.

A banner naming a set the phone does not know shows no buttons at all.
That has bitten this app before. New sets are added to the named list
and registered; they are not invented at the housing.

Each closed-app notice has its own thread name, the reminder's key.
This Expo does not yet hand that name to the phone. Do not poke the
notification library to make it work early.

## Opening sequence

The root housing owns one opening sequence for launch and every return
to the foreground. It waits until the saved appearance, root
navigation, and launch preparation are ready. It then awaits the
scheduler, which completes the day roll and the clean-up before bringing
the phone reminders up to date.

One scheduler run has one shared promise. A caller arriving during the
run requests one final rerun and waits for the active run and that
rerun. After scheduling, the opening awaits the health and
missed-reminder notice. Notice callers share one presentation. No
notice resolves at once; a real notice resolves only after OK and its
acknowledgement writes have been attempted.

A banner body destination is released only after that sequence. With
nothing to say, its item opens without another stop. With a notice,
the correct page and highlighted item wait behind OK. The persisted
notification-id and action pair prevents an old response from replaying
after a cold launch. Banner action buttons still perform their catalog
effect. A save runs scheduling but does not present the opening notice.

**The days the app saves for itself** — the last day the list was rolled,
the day on each miss waiting to be told, and the day the notice was tapped
away — are saved in one fixed form, 2026-12-10, never in the phone's own
way of writing a date, so a change of the phone's region setting changes
nothing. The form is written and read back in `constants/dates.ts`, where
the Holidays day key lives too. The unopened days are counted by
arithmetic, none when the saved day is today or later. A saved day that
cannot be read means nothing has been rolled yet, so no misses are claimed
that once. The last-rolled day is kept under `reminder_last_rolled_day`,
and a backup carries it under that name in the same form. Days saved by an
earlier build are not read (Patrick: do not worry about past saves).

**What the notice calls the missed day.** "from yesterday" only when it
was yesterday; otherwise the most recent day it was missed, as the pages
write it, "Pills from Mon Dec 9 is hanging!", with the year when it is not
this year's. A day that cannot be read is left out: "Pills is hanging!".

**Dates the pages write** — "Dec 5, 2026", "Mon Dec 9", "Dec 9", and the
12-hour time — are the app's own words, each written once in
`constants/dates.ts`, and do not follow the phone's region; only the log
lines' short date follows the phone. A day in another year carries its
year: "Mon Dec 9, 2027". A day past its month's end is written as the
month's last day. The reminder lists, Birthdays, the Calendar's day title,
the missed and Coming up lines, the snooze line, the Holidays date row, the
Appointment alert and the notice all read them there.

## Home

The Home grid in `app/home.tsx` is the badges for the pages a person
opens from Home. Options is not on that grid. There is no Options page.
The gear in the header stays where it is. It is not a badge.

The ten sit in five rows of two when the phone is upright. When the
phone turns, that same group turns with it, so you see two rows of
five. Each badge stays where it is on the phone, next to the same
neighbors. They do not shuffle into a new arrangement. The pictures
take a comfortable size in the space they have. That size is not how
the places are kept. The turn is the same fill-and-rotate as the
landscape header (`components/PageFrame.tsx`). Built at #112-new.

Options lives on the individual item form. `app/item-edit.tsx` carries
Options. That opens `ScreenOptionsSheet` for the cases that belong to
that item's kind. That is the only place Options needs to be reached
from.

Home badges move the way iOS already does, because people are already
familiar and comfortable that way. You hold a badge. It comes up. It
gives you the option to edit the screen. Then you slide a badge to the
slot you want. The others make room. You leave edit with Done. The new
order is remembered the next time Home opens.

A tap still opens the page when you are not editing.

The first time Home opens, a popup shows the User's Guide. Got it puts
it away and it stays away. Deleting the app and installing it again
brings it back. The words are
the four paragraphs from the Settings page, then a fifth: You should
start with the User's Guide. Tap the gear at the top of Home to open
Settings, then tap User's Guide at the bottom of that page.

Appointments is the check-mark. Birthdays is a cake. Bucket List is a
smiling face. They do not share a picture. Yearly keeps the telescope.
Quarterly is a maple leaf. Monthly is a first-quarter moon. Those
three do not share a picture. Weekly is a calendar. Calendar is a
month grid. Daily is a sun. Helper is the thinking face.

On launch and on every return to the front, a popup speaks if a
reminder did not reach you. It does not speak after a Save. OK takes it
away. That tap silences those faults until the next day, and clears the
misses it told.

## Helper

Helper is from Home and from Calendar. The visible name is Helper.
The Home badge is the thinking face. The route is `app/where.tsx`. It is a
transparent screen so New can sit above it.

Helper does not save an item. It asks which kind, then opens
`app/item-edit.tsx` with that kind and `viaHelper`. Cancel on the form
comes back to Helper. Save on the form pops Helper as well, and opens the
page where the item lives.

The first question is: Does this item repeat? The choices are Yes and
No. Cancel closes.

Yes asks: How often does this come round? The choices are Daily,
Weekly, Monthly, Quarterly, Yearly, and For a birthday reminder.
Birthday opens Birthdays’ New, not Yearly. Cancel goes back one step.

No says: If it has a date and time, like a doctor's visit, that is
Appointment. If it is something you want to do someday, with no date,
that is Bucket List. The choices are Appointment and Bucket List.
Cancel goes back one step. Those words are in `docs/user-guide.md`
and in `app/where.tsx` (#104-new).

## Calendar

Calendar is a month view of the one list, not a kind of its own. The
page is `app/calendar.tsx`. Home opens it as `/calendar`.

Daily every-day items and Bucket List stay off the month. Other items sit on the days the engine already
shades. The names in a day cell are not taps. The whole day is. A tap
opens that day's list, time then name. The time is the same 12-hour
clock as the other pages. A Birthday on the month says B-day and the
first name. On the day’s list it says Birthday and that name, with no
age. A tap on a row opens the
one edit form, `app/item-edit.tsx`. After you make the
edit, the save walk back brings you back to the item list. Hitting the
Back button brings you back to the calendar.

There is no + Add. New items from Calendar go through Helper, which sits
in the month header, the same Helper as from Home. Helper only chooses
the kind. The save-the-item popup, New, sits above it.

Arrows change the month. They sit next to the month name in the
middle, not against Home and Helper. Home is in the header. The month
fills the screen.

## Settings

Settings is not a kind of its own. The page is `app/settings.tsx`. Home
opens it from the gear in the header. The gear is not a badge. Helper is
not on this page. Home is in the header.

It holds the person's name, Light or Dark, and popup colors — Match App
or Follow iPhone. Letters and Page sit under Appearance. Middle is the
look the app ships with. Middle sits far enough from white and from black
that every plus and minus tap still changes the look. Light's page Middle
was lowered so the lightest Page setting is the old page. Dark's cream
writing was lowered so the lightest Letters setting is the old cream.
Plus is more — darker letters, a darker page.
Minus is less — lighter. Each step is a smooth, even move in how light or
dark it looks, the same size toward lighter and toward darker. Each of Light and Dark keeps its own Letters and Page. They stay on the
phone. Built at #111-new and #117-new.

The writing size is the phone's text size. Memory reads it when the app
becomes active, and the first writing uses that size. It is not a
Setting. A restore or a new download follows that same open (#128-new).

It holds the three named times of day: morning,
midday, and evening. Those times are the clock for Morning of, Day
Before, and Night Before. A tap opens the time with the same
date-and-time control as the rest of the app.

Scheduled Reminders and Backup & Restore are doors off this page. They
are not this page. User's Guide is a tile on this page. A tap opens the
longer Guide that lives in the app (#104-new). The first two headed
sections mark the page names so it is easy to see which page is being
discussed. The first-load popup on
Home has the four short paragraphs and then a fifth that suggests
opening this page. It does not go to a website.
Feedback is its own tile on this page. It opens the same popup Mystery
Clues Tracker uses. Send opens the phone's Mail. The person reaches
out; the app does not send the mail.

There is no Reset All Data (Patrick, #106-new). To start with a clean
copy, delete the app from the phone, then install it again. Export a
Backup first if you want to keep what is entered.

## Backup

Backup is not a kind of its own. The visible name is Backup & Restore.
The page is `app/backup.tsx`. Settings opens it. Back is in the header.
Helper is not on this page.

There are three acts: Export Backup, Replace from Backup, and Merge
from Backup. You choose Replace or Merge first, then pick a file, then
confirm. Export saves a file you can keep. On Android, Export asks for
a folder on the phone and writes the backup file there. The iPhone
keeps the share screen.

Replace puts the backup's reminders in place of what is here, and takes
off the missed-reminder notes. Merge keeps what is here and adds from
the backup only what is not already here. A backup reminder is already
here when it has the same identity the app wrote into the backup file.
The person's name, the app theme, the popup colors, Letters and Page for Light and for Dark,
the morning, midday, and evening reminder times are saved. Replace
writes those from the file when the file has them. Merge does not take
them. The name is not a special case. The home arrangement is the home
page's own order, not one of those Settings. Export asks the home page
for it and saves it. Replace writes it back when the file has it. Merge
leaves the arrangement on the phone. A backup made before this does not
contain it, and it still loads. The writing size is not in the backup.
It is the phone's text size, read when Memory becomes active. Before confirmation, Replace and Merge
validate the whole saved list against the current kind table and strip
live Options fields that the kind's row does not allow. When that row
keeps a birthdate, they
write the year of birth and derive the next fire date from it, so an
older backup still keeps the birthdate. One unknown kind rejects the whole file
and changes nothing. After Replace or Merge, OK lands on Home.

## Scheduled Reminders

Scheduled Reminders is not a kind of its own. The page is
`app/reminders.tsx`. Settings opens it. Back is in the header. Helper is
not on this page.

It shows what the phone is holding, not the saved list. The count sits
under the header, with how much room the phone has on the line beneath.
Rows are grouped Today, Tomorrow, This Week, Later, and Time not known.
A heading with nothing under it is left out. A tap opens a details
popup: where it comes from, when it fires, last due, next due, the
banner words, and its buttons. The time is the same 12-hour clock as
the other pages. Close puts the popup away. A line at the foot names
how many the phone is holding that this list does not show.

## Options

Options is not a Home page and not a kind of its own. The visible name
is Options. Add and Edit, `app/item-edit.tsx`, carry an Options button in
the header, shown only when the kind has options. It opens
`ScreenOptionsSheet`. That is the only place Options is reached from. Add
shows only the button. Edit also shows the options already chosen as one
quick list, a line each, with an Edit button beside it that opens the
sheet. Scheduled Reminders shows the same quick list in a reminder's
details. Both read a saved reminder's options the one way,
`optionValuesOfSaved` in `modules/chosen-options.ts`: the reminder itself
kept to what its kind offers, then each option read from it. The design
and its reasons are in `docs/options.md`.

Nothing is on until the person opts in, one reminder at a time, and each
option shows only the side a person opts into. A kind shows only the
options that work for it, from its row on the translator's table, and an
option may add a condition of its own:

- Daily: If it is missed, once it has a time.
- Weekly: Flexible and If it is missed.
- Monthly: Holidays, Same Day Nth Week, Day of First Full Week, and If
  it is missed.
- Quarterly and Yearly: Holidays and If it is missed. A Quarterly that
  steps by 30, 60, or 90 days has the same two.
- Appointments: Holidays.
- Birthdays: If it is missed.
- Bucket List: none, and no Options button.

There is no Time zone option: every reminder follows the phone. It was
dropped because nobody used it.

The options:

- **Holidays** moves the reminder off the holidays ticked for it, to the
  day before, or to the day after when Day after is chosen. Its lists,
  the states, the three custom days, the dates typed once for the whole
  app, the New Year notice, and the check that stops Save while a ticked
  holiday has no date this year are in `docs/options.md`. A reminder
  saved before the redesign, with no list, has the 11 federal holidays
  ticked.
- **Flexible**, Weekly only, counts the next one from when this one is
  marked done. Left alone, the Weekly is Fixed and stays on its day.
- **If it is missed**: Hold it until I delete it; Hold it until the next
  one comes, then let it go; The missed line stays a short while; or Drop
  it. With nothing chosen, a missed reminder is dropped. What each answer
  does is in "Daily on the shared list", above.
- **Same Day Nth Week**, Monthly only: the same weekday of one week of
  each month, the 1st, 2nd, 3rd, 4th, or Last.
- **Day of First Full Week**, Monthly only: a set weekday a number of
  days into the month, such as the Wednesday after the 6th.

On Monthly, Same Day Nth Week and Day of First Full Week cannot both be
on (Exclusive groups, above). Once either is complete it picks the day,
so the date control on Add and Edit asks only the time, and a new date
clears it. With neither on, the item uses its numbered date. The saved
date remains the cycle anchor: Save writes it and Done advances from it.
Daily shows the occurrence, not the saved date beside it.

The sheet lists the reminder's options, and a tap opens one. Each
option's page has its short line and a "More about" link to its own
explanation. The sheet's Guide button explains Options in general, with
one line per option saying which kinds have it. A change goes to the form
as it is made, and the reminder keeps it when the form is saved. Back
steps out of an explanation, then out of an open option, then closes the
sheet. Done closes it.

Save writes every option, then takes off each one the reminder is not
offered, by its kind or by the option's own condition, and keeps the rest
in a shape that can be read: a saved value of the wrong shape is dropped
rather than guessed at. Restore keeps a saved reminder the same way, and
the engine reads each option by the same rule. Calendar shading is not an
option; its saved field stays as inert history. Fields nothing writes any
more are dropped on Save and on Restore, by the translator's
`dropRetiredFields`: Float, Then or Next Day, the same-week move
(#119-new), and the old "does it still need doing?". Then and Next Day
are the missing-day banner, not an option.

### How an option is built

An option goes in or comes out whole (Options made plug-in, 185-new to
190-new). The record of how it was built is
`docs-ref/build-sheets/build-sheet-options-plugin.md`.

- **Its folder.** Each option is a folder under `modules/options/`,
  holding `meaning.ts`, what it means, which the Mac tests can reach, and
  `page.tsx`, its page on the sheet. A folder may hold more: all of
  Holidays is in `modules/options/holidays/`, its lists, its typed dates
  and their screen, the date row that screen shares with the Holidays
  page, the New Year notice, and the holiday move.
- **The shape.** Every meaning fills the same shape,
  `modules/options/option-shape.ts`: its words (the icon, the name, the
  short line, the More about text, and its Guide line; an option that
  shuts others out does not name them in its own words, and the list adds
  the sentence "It cannot be used together with …" from what it shuts
  out); its saved fields;
  read, write, and keep valid; its line for the quick list; any condition
  on being offered; whether it is complete, what it shuts out, and
  whether it picks the day; whether a change starts the schedule again,
  asked of its own two values as the engine reads them, never of the
  saved fields; anything that stops Save; what it hands the engine; and
  what it keeps when the daily roll clears a spent tick. Taking an
  option off a reminder is written once, from its saved fields.
- **Two lists.** `modules/options/all-options.ts` lists the meanings. The
  sheet's rows, its Guide, the quick list, Save, Restore, the translator
  and the daily roll go through it instead of naming options; its work is written
  once, for any list it is handed. `modules/options/all-option-pages.ts`
  lists the pages. It is apart because the Mac tests cannot open a page.
- **Its own name.** An option's name, such as `whenMissed`, is its own. The
  kinds' table and the pages list take only names on the list, so the
  TypeScript check refuses a misspelling.
- **One direction.** An option never asks the kinds' table or the
  translator; they ask the options. Which options a kind offers is the
  table's to say. The one exception is Holidays' New Year notice, which
  asks the table which kinds offer Holidays; nothing the engine uses
  reaches it. Nor is an option told a reminder's kind: its page and its
  quick-list line are handed what the table says about the kind, whether
  it comes once and its missed-line length, which is If it is missed's
  short while (`kindFactsOf` in `translate.ts`), so no option can name a
  kind. Only a kind that offers options is asked.
- **Its entry in the engine.** Where an option acts in the engine, the
  spot carries a comment naming it as that option's entry: the Monthly pair
  in `scheduler/leadmoments.ts`, If it is missed and
  Flexible in `scheduler/tree.ts`. The daily roll,
  `scheduler/dailyreset.ts`, asks the options list what each option keeps
  when a spent tick is cleared, and Flexible keeps the Done it counts
  from. Holidays' move is in its own folder,
  `holiday-move.ts`, called from `scheduler/leadmoments.ts`.
- **The tests.** A guard test fails when a folder lacks either file, when
  the folders and the two lists disagree, or when an option shuts out one
  that does not shut it out in return. Another checks each Guide line
  against the kinds' table, each kind's one list, and another checks If it
  is missed's More about words against each kind's short while. A proof puts pretend options on the list, a sixth and a pair
  that shut each other out, and shows they go everywhere a real one goes,
  using every part of the shape: `scheduler/tests/optionproof.test.ts`.

**Adding an option** is its folder, with its two files; one line in each
of the two lists; its saved fields named in `modules/reminder-types.ts`;
its name on the kinds that offer it, on the translator's table; and, if
it does something new, its engine fields in `scheduler/inputshape.ts` and
its entry in the engine. Taking one out is the same, the other way.
