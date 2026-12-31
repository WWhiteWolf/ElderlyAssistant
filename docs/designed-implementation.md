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

This file is the guide. There is no password to open the app. The
phone being open is enough. Do not add another.

The app is self-contained. A person's data stays on the phone. The
app does not reach out to read or write from the outside world, except
the buy, which talks to Apple or Google and nowhere else. What is
already in App Store Connect stays there. There is no public
website for the user's guide.

## The free month

Decided #136-new. The iPhone part is #137-new. It is in the code. Which
build is on the iPhone and which is on the App Store is in
`docs/handoff.md`. On the Galaxy nothing waits: the free month is the
iPhone's only. Whether the Galaxy gets a free trial is still open.

The download is free. On the iPhone the app asks Apple for the day
that account first downloaded it, and counts one month from that day.
**The month is 31 days** (Patrick): no month is longer, so nobody gets
less than the store page's "1 month", and none is cut short. Built:
the free month ends 31 days on, at the same clock time.

**The free month ends at midnight, never in the middle of a day** (Claude's
suggestion, agreed by Patrick): at the end of the day the 31 days run out
on, so nobody loses any of the month. The payment notice shows at the first
opening of the app after that midnight. **One day before, a warning**
(Patrick): at the first opening of the app on the last free day, it says the
free month ends tonight. A New or Edit page open at that midnight is not
interrupted, under **New and Edit**. Not written: the midnight ending, the
notice at opening, and the warning, whose words are not drafted.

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
the phone. The switch is paying once, here in Daily Reminders, on this
phone. They meet it when they try to add or change. The notice's words
live in `components/PurchaseNotice.tsx`. Its sentence and its button name
the price Apple last gave, which Apple hands over ready to show in each
country's own money and which is saved on the phone beside the paid fact,
and $9.99 until Apple has ever given one; the rule is `priceShown` in
`modules/purchase-standing.ts`. The one opening sequence asks Apple at
launch and at every return, without waiting on the answer, and the notice
only shows.

Backup stays available from that notice. The Back up button opens
Backup. Replace and Merge wait until the purchase is on that phone.
Not now puts the notice away. Done and Snooze still work. Only adding,
changing, Replace and Merge wait (Patrick): un-checking a Done, deleting
a reminder, deleting a missed line, reordering a page's reminders,
deleting a Log line and Clear All, rearranging Home, and Settings all
keep working, and none of them brings up the notice. Pay buys
the one-time purchase `com.molliedog.ElderlyAssistant.full` at $9.99.
That purchase is in App Store Connect. Its display name and reference
name are Daily Reminders. The way to pay is on the notice.

The picture under Review Information on that purchase is the saved
screen of the notice. People who download the app never see it. It is
separate from the light-theme screenshots. It says Daily Reminders in
the title and in the notice. Pictures that say A Place To Remember or
My Reminders do not go on.

The picture build showed the notice (#139-new). Its made-up download
day, 1 August 2013, is still in `modules/purchase-standing.ts`, behind
the switch `PICTURE_BUILD`, which is off; a Mac test holds it off. A copy
that Apple gives no download day for, as his TestFlight copy was when the
notice's picture was saved, can add and change. That is not a fault. The bundle id stays. This is not a new app. Apple would not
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
counter-clockwise. 180° upside-down is out. An Android phone stays
upright and does not turn (Patrick); the ruling is in `docs/rulings.md`
under **The app's design**.

## How to implement Daily (`app/daily.tsx`)

Built at #84-new. The engine was not changed. The extras are named
under **Daily on the shared list** below.

Weekly through Birthdays already use the shared list as a thin
route. `app/weekly.tsx` is the pattern:

    return <CadenceListPage kind="weekly" />;

`app/daily.tsx` is that same kind of route, with kind `daily`.
Daily's list, row, Done, and log live in
`components/CadenceListPage.tsx`. The Snooze popup lives in
`components/SnoozeSelector.tsx`; the shared list supplies the item and
accepts the chosen delay. None of those jobs stays as a second copy in
`app/daily.tsx`. Extra room under the last row keeps a Delete swipe
away from the bottom of the phone.

The shared page does Daily's extras. They are:

- **The visible list** is `sortDailyVisible` / `shownOnDaily`, not
  `kind === 'daily'` only. Visitors appear. Reorder uses
  `dragVisibleTo`, not `dragKindTo`; the move itself is written once, for
  every list, in `modules/list-move.ts`.
- **The log key** is `daily_log`. The list does not show the log.
  Log in the header opens Daily’s log only.
- **+ Add** opens `item-edit` with kind `daily` straight away, with no
  pop-up (Patrick, #161-new).
- **Edit** on a daily reminder uses that
  item and comes back to Daily. A reminder from another page is not
  edited on Daily. A tap opens its own page. It is not saved as Daily.
- **The row label** is the time, the name, and the from-line. The other
  pages keep the when-line as the subtitle. On a Monthly, Quarterly, Yearly
  or Birthday left undone, its date is the undone one's until the next one's
  due date, and then the next one's (Patrick). A Weekly's when-line names the
  weekday it now comes on, so a flexible Weekly's follows the Done it counts
  from (Patrick). A day an option picks is written in that option's own words,
  as "2nd Thu".
- **Done** on Daily is only for a daily reminder. A reminder from
  another page has no buttons on Daily.

Keep `ReminderItemRow` and `applyReminderChange`. Done's three words
are on the translator's table in
`scheduler/translators/translate.ts`. The Done door reads them.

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
  quarterly, yearly, appointments, birthdays.
- **The unit it repeats in** — day, week, month, year. Left off, it is a
  one-off. Yearly and Birthdays write year on the translator's table.
  The date-advance reads that word.
- **Which banner button set it carries** — one of the registered sets,
  listed under **Banner housing**.
- **What a banner action does** — acknowledge, Done, Skip, push back,
  keep the shifted day, or move the shifted occurrence to the next
  day.
- **How a push-back target is calculated** — so many elapsed minutes; so
  many calendar days; or the next calendar day at the item's saved hour
  and minute. The counts, Delay 1 Month's among them, are under
  **Banner housing**.
- **How a kind is pushed back** — snooze on Daily, Weekly and
  Birthdays; delay on Monthly, Quarterly and Yearly. What each does is
  under **Banner housing**. The
  kind row leaves this off when push-back is not allowed. A pushed-back
  alert's source is the kind's word and this word, as dailysnooze and
  monthlydelay, made in one place. The sources the scheduler owns, and
  their names on Scheduled Reminders, are read from the rows: each
  kind's word, and each pushed-back word. One Time's old words are no
  longer owned: data from an earlier build is not carried over.
- **What Done does** — thisCycle, advanceDate, endItem. This code is
  on the translator's table. The two-way bit is not enough, because
  there are three actions. The code replaces that bit.
- **What Save writes for the date** — none, weekday, pickedDate. This
  code is on the translator's table. none drops year, month, and day.
  weekday writes the weekday number as day, and drops year and month.
  The Edit page shows the day the reminder now comes on, so a flexible
  Weekly's is the weekday of the Done it counts from (Patrick). Save
  writes the day shown when the schedule starts again. A Save that goes
  on with the schedule keeps the day it was set on, and the Done goes on
  moving it, as a date left alone keeps the series' own day; that keeps
  an Un-check after it finding what it would have found.
  pickedDate always writes the date picked: an Appointment's day, a
  Birthday's date, and the day a Monthly, Quarterly or Yearly starts from.
  On those three, a weekday pattern is written beside it, and its first
  time is the first one on or after that date.
- **What Save writes for the time** — ifPendingTime,
  alwaysPendingTime, alwaysPendingDate, ifTimeSet. This code is on the
  translator's table. ifPendingTime writes
  from the pending time when it is there. alwaysPendingTime always
  writes from the pending time, noon if missing. alwaysPendingDate
  always writes from the pending date’s time. ifTimeSet writes from
  the pending date’s time when a time was set.
- **A holiday move** — before, or after. Left off when unused. Which
  days it moves for is under the common shape in `docs/reminder-shape.md`.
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
  three months. One chip at a time. A second tap clears it. This is a
  code on the translator's table. The saved item still holds the
  day-count the engine already steps.
- **The date line on New and Edit** — left off, it is Due Date.
  Birthdays write Birthdate. The form reads the table.
- **Which options a kind may carry** — holidays, flexible,
  whenMissed, sameDayNthWeek, and dayOfFirstFullWeek: the names on the
  option list, `modules/options/all-options.ts`. Every kind's row on the
  translator's table carries its one list, `allowedOptionIds`. The form
  and the saved-item translator read that row; no option keeps a kind
  switch of its own. Which kind has which is under Options, at the end.

A code word is the right shape when the thing is a choice of names.

**What a reminder is comes from the table, not its kind's name** (piece
7, built 170-new). The pages ask the table's facts, never the kind's
name. The facts are listed under **What the screens ask the table** in
`docs/reminder-shape.md`.

### Option bits

An option bit is a named yes-or-no. Several can be on at once. They are
separate named fields, not one packed number. Packing buys nothing on a
phone that saves plain text, and it costs both readability and the
compiler's checking. That is how it is now, and it stays.

**Option bits say what this kind is allowed to do.** They are set once
for the kind, in the translator's table:

- Save keeps the reminders-before chips
- Save keeps a year of birth that Done does not move
- the facts the screens ask the table, listed under **What the screens
  ask the table** in `docs/reminder-shape.md`

Whether a kind can be pushed back is not a bit. It is the code word
**How a kind is pushed back**, above, left off when it cannot.

**State bits say what has actually happened to this occurrence.** They
change. Done right now is one of them. A pushed-back stamp and a
skipped-cycle stamp are the same idea: one stamp, or nothing.

A due fact that is also a bit, such as having a time, is not an option
bit.

The translator's table is where each kind's option bits and code words
are set.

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
The engine is handed at most one.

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
  cleared. What the engine is handed for it is under **What a person
  chooses in Options** in `docs/reminder-shape.md`.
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

- One saved list, as under **The path** in `docs/reminder-shape.md`. Its
  physical read-and-change path is `modules/reminder-list-storage.ts`.
- One save door: `applyReminderChange`.
- The shared list page: `components/CadenceListPage.tsx`. A route only
  names its kind.
- One edit form: `app/item-edit.tsx`.
- One row: `components/ReminderItemRow.tsx`.
- One log page: `app/log.tsx`. A reminder page only names its kind.
- The date-and-time control, and the page chrome.
- The engine, and the translator's table of kinds.

Layout, colors, and wording come from the page chrome, the one card and
the theme that already stand (`components/PageFrame.tsx`,
`components/Card.tsx`, and the theme: its colors and the Letters and Page
sums in `constants/theme-colors.ts`, the saving and live switching in
`constants/Themes.ts`). Every page opens with the one header, at one
height and in one band; the ruling is in `docs/rulings.md` under the app's
design.
A sitting reads those. They are not questions for Patrick.

## How you leave a page

You do not slide a page away to go back. That was never part of the
design. Home takes you to Home. Back takes you to the page you came
from. The screen stack keeps that slide off.

The iPhone sliding the whole app away is the phone, not this app.

## How a page is sent somewhere

A page sent somewhere opens fresh, and reads what it was sent as it opens:
the reminder to open or to outline, the kind, and a yes such as "opened
from Helper" or "open Feedback". Every page reads these through
`modules/page-params.ts`, and the yes one page sends another is written
once there, `YES_PARAM`, read by `isYesParam`.

Every page name the app sends someone to is held by the TypeScript check
against the list of pages Expo makes from the files in `app/`, and nothing
sets that check aside. A kind's page is the kind's own name, said in
`modules/own-page.ts`, and a Home badge's page is its id, from the one list
in `modules/home-badges.ts`, so the check also holds that every kind and
every badge has a page. Expo makes its list only when it is asked, and a
test, `scheduler/tests/pagelist.test.ts`, fails when the list is behind the
pages and says how to make it.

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
finished list. The queue itself is `modules/saved-list-store.ts`, and each
log is kept through the same one.

`applyReminderChange` completes the day roll and the clean-up of what
has run its time first. It
then puts the person's change through that transaction. Running the
scheduler happens after the transaction has released the queue. The day roll and the clean-up also make their
saved-list changes through this same transaction, with their calculation
inside it against the latest list.

Backup Export reads the saved list through the queued reader, so an
export requested during a list change receives the finished result.

A successful read with nothing in it is genuinely empty. **A failed read is
unknown, not empty**, and it gives no items at all, so the TypeScript check
stops any code that uses a read without asking whether it failed.

**No page draws a failed read as an empty one.** The list pages, Calendar,
Edit and Holiday Dates show one warning in its place, `RemindersUnread`. It
says that the reminders already on the phone were left alone, tells the person
to close and reopen Daily Reminders, offers Feedback if the warning remains, and says
that Replace from Backup is the way back. Feedback opens the existing Feedback
popup in Settings. There is no separate saved marker for an empty page. The New
Year notice says nothing when the list cannot be read, and comes again at the
next opening.

**A page reads when it comes into view, and again when the app comes back to
the front**, so the warning goes once the list can be read. This is
`useReadWhenSeen` in `components/SavedReminders.tsx`, beside the warning.

**A page that shows the reminders also hears of every change to the list**,
from the page itself, an alert or the morning roll, and draws it at once. It
hears of a change that failed too, so a list that can no longer be read turns
the page to the warning. The list pages, Calendar and the details on Scheduled
Reminders get this from `useSavedReminders`, and a Log page hears of its own
log the same way. Hearing only reads: a page that answered a change with
another would never stop.

Edit and Holiday Dates are filled in by the person, so they stop reading once
they have the list, and what is being filled in does not change underneath.

## A save that fails

**When something the person did could not be saved, the app says so**, in one
message for every page and every alert button (Claude's recommendation,
Patrick agreed). Its title is Not Saved and its buttons are Try Again, which
does the same save again, and OK. The words are in `modules/not-saved.ts`:

- On a page: "Your change could not be saved on this phone. Nothing was
  changed."
- From an alert, whose button may have been tapped long before: "Done on
  "Pills" could not be saved on this phone. Nothing was changed."
- When the reminders cannot be read: "Your change could not be saved. Your
  reminders on this phone could not be read, so nothing was changed.", and
  then that Replace from Backup is the way back.
- When a Done or a Skip was saved and only its log line was not: "Done on
  "Pills" was saved, but its line could not be added to the log." The alerts
  are set without waiting for the answer.

**Every save the person makes goes through `savedOrSaid`**, inside the file
that saves the thing, so no page has to remember to. Each save names what it
saves, by the name it is saved under, and the door writes a line in the App's
log for every try, saved or not (**The App's log**). A page is told whether it
was saved, and stays as it was when it was not: the Edit form, a Settings
time, a holiday date or a log note is still there to save again. Replace and
Merge say what happened in their own words, on the Backup page.

**What the app shows is only what is saved.** The iPhone's storage goes on
handing back a value it could not save until the app is closed. So the whole
app uses the phone's storage through `modules/phone-storage.ts`, which puts
back what was there when a save fails, and lets nothing be read in between.

**From an alert, the message waits** until the app is in front of the person
and the opening has finished. If the iPhone has closed the app by then, the
message is lost. The reminder is as it was, so it still shows as not done. The
iPhone does not hand a tap back after the app is closed, so the tap itself is
not tried again. **Try Again keeps the time of the tap** (Patrick). A Done or a
Skip is saved, and logged, at the time it was first tapped, however late Try
Again saves it. A Snooze or a Delay counts from Try Again, or a short one could
be over before it is saved. When midnight passes in between, the reminder comes
out as if the tap had been saved when it was made. The log then has a Missed
line for that day as well, as it does for any late Done.

**One message at a time.** When two saves fail together, the second message
comes when the first is answered.

**The look in Settings shows at once**, before it is saved, so each tap on +
or − moves from the one before. When it cannot be saved, the look goes back to
the saved one.

**What stays quiet** is what the app saves for itself, when it simply comes
again or is tried again, and the mark that an alert's tap was handled, which
never stops the tap. Home's first pop-up comes again the next time the app is
started. Which ones are quiet, and why each is, is kept in one place,
`scheduler/tests/notsaved.test.ts`. It reads the app's own code, and fails when
a page saves by itself, when any other save says nothing and is not on that
list, or when a second file uses the storage library.

## Picking a time or a date

When a time or a date does not have to be picked, tapping a field to
set one still leaves a way back to none. That way back is No time on
the date-and-time control. A time is set with the spinners only: the
12-hour time opens the 12-hour wheels, and the 24-hour box opens the
digit spinner; a time cannot be typed. The two sets of wheels are one
pop-up, handed the wheels to show, and it works on its own draft: only
Done hands the time to the form. Cancel puts the wheels away with
nothing changed — the form keeps the time from when they opened, and
wheels opened from no time leave it none. You stay on the form. Daily
Set time opens the 12-hour pop-up. Quiet popup on Save when the time
was last set with the 12-hour wheels; no popup when it was last set
with the digit spinner. That goes by this visit only: a saved time
opened and left alone is not asked about, and a new reminder saved
still at its opening noon is asked (Patrick, part five of the code
analysis). When the time box is tapped, the keypad goes
away and the wheels sit at the bottom of the screen, so the form stays
in view (Patrick, #150-new; built 170-new). The form behind is not
darkened, and takes no taps while they are open: Cancel or Done puts
them away. Settings' times share the control, and the wheels sit at
the bottom there too.

The control holds the time as an hour and a minute, apart from any day,
as the saved reminder holds it, so a time of day that one calendar day
skips — 2:30 in the morning on the day the clocks go ahead — can always
be picked, and opening a reminder saved at such a time never shifts it.

The typed date box takes MM/DD/YY, zeros added when the box loses
focus, and only a real calendar day; a box holding anything else goes
red, and the page blocks Save until it is fixed. Every Save beside a
typed date gives the one warning, and the messages a Save gives when it
cannot save are in `components/save-messages.ts`. On a kind that keeps a
year of birth, the box shows and asks for the year in all four digits
and does not take two, since 45 could be 1945 or 2045 and nothing is
guessed. A birthdate still to come is not saved: Save says so and
stops; its words are in `app/item-edit.tsx`.

## What Done does

Done is a code, `doneActionCode`. The three words are:

- **thisCycle** — this occurrence is done. The item comes round again.
  A second tap the same day asks whether to mark it not done. Cancel
  leaves the tick. Mark not done takes the tick off. Daily and Weekly.
- **advanceDate** — this cycle is done, and the saved date moves to the
  first time after the one done, holiday move included. One walk in the
  calendar code says which that is, for Done and the alerts alike. A second tap while the tick is showing is un-check:
  this cycle was not done. The tick comes off, and the saved date is the
  cycle that had been due, not the next one. It is not Done for the
  newly armed cycle. Monthly, Quarterly, Yearly, and Birthdays. Yearly
  and Birthdays look from the saved date, as a weekday monthly already
  does. The next fire is not this year's still-ahead time.
- **endItem** — the item is finished. It stays on its page. It no
  longer fires. Delete is how you get rid of it. Appointments. It is not
  the dated tick.

How long each tick shows is under **How long the Done tick stays** in
`docs/reminder-shape.md`, and what un-check does with a snooze that was waiting is
under **Undo after Done** there. Un-checked after its day has gone by, the
time is listed as missed, under **Un-check after its day is a miss** there.
Done removes nothing for good, so it asks nothing extra (Patrick, #148-new).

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

**quarterly** — page Quarterly. On Add and Edit, the 30, 60 and 90 day
chips are selectable. No chip stays every three months. A chip counts that many
days from the date entered when it is set. The list tile still shows
the date.

**yearly** — page Yearly. Date required.

**appointments** — page Appointments. Something that happens
once is an Appointment (Patrick, #161-new). Date required. The form
does not offer to take the date off. Time required: one cannot be saved
without one, and the form has no way to clear it. A new one opens at 12 noon on today's date,
as Monthly, Quarterly and Yearly do, and Save asks AM or PM (Patrick,
#162-new). The alert at its own time says when it is due in the pages'
own words, "Due: Dec 5, 2026 at 2:00 PM": the date as the lists and
Birthdays write it, and the 12-hour time. The form can have any and all
Reminders before chips on at once. Save does not ask again when none of
them is on. Morning of is not the set time.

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
way back to none. Same Reminders before chips as Appointments. The form
can have any and all on at once. Save does not ask again when none of
them is on. A February 29 birthday falls on February 28 in other years,
with the same buttons as any year: Done, OK and the snoozes, and Done
moves it on to next year. Then and Next Day are not on Birthdays. An item on
Birthdays is not also on Appointments or Yearly. A Birthday saved before
the year of birth was split off, its year of birth still in the saved
year, gets it written once: on opening, after the One Time turn and
before the day roll, and on Restore. The translator reads only the saved
year of birth and never the clock. The Birthdays row shows the name and
the birthdate. Every pop-up names it by its saved name alone, "Mary
Jones", since its own row carries the rest (Patrick); so do Scheduled
Reminders and the App's log, which read the name the app writes onto
the phone's alert. Calendar month cells say B-day and the first name. The
first name is the first word of Name. Nothing shows the person's age:
the app does not work out an age, and the person works it out from the
birthdate. The reminder, the day's list, and a Birthday on Daily say
Birthday and the first name.

**The Bucket List came off the app** (Patrick). A Bucket List line still
saved on a phone is deleted on opening, before the One Time turn and the
day roll, and the page's log with it; each deleted line is written in the
App's log as the app's own deletion, by its id and name, with no kind. A
backup's Bucket List lines are left out by Restore's check, which names
them before Replace or Merge. Once none is left, the change reads and
writes nothing.

## Daily on the shared list

Daily is the shared list page with kind `daily`. It does not keep its
own list, row, Done, Snooze, or log. What Daily has extra is designed
here, not invented on the page.

**Daily is the one page that shows everything due that day** (Patrick,
172-new). Every other page shows only its own kind. So the page asks
whether it is Daily once, in `components/CadenceListPage.tsx`, and works
its whole way of drawing out of the answer: which rows it shows, whose
missed lines and "Coming up" lines it draws, what a row is called, the
line that says when it is, and where a finished drag lands. On Daily the
missed and "Coming up" lines are drawn for every reminder, visitors
included; on another page, only for its own kind. That is the
page's job, not a special rule in the engine, and it stays. The engine
itself reads no kind name; it decides by facts.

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
with the snoozed line, such as “Snoozed to Tue Dec 8 at 8:00 AM”. The
day it was moved to is only for this time. When that day comes, Daily
shows it again, the same way it showed it the first time. Its usual day
does not change. The next time around, it comes on that usual day. The
old day does not also remind.

How a missed reminder shows and how long it stays, and how Done, Snooze
and Skip work on it, are under **The decision tree** in
`docs/reminder-shape.md`, from **Not done, after its day** to **How long
the Done tick stays**. What Daily draws for them is above.

Done remembers whether it was on Daily when it was tapped. If it was,
it stays the rest of that day with the word Done on its row. Done
ahead, from its own page, does not bring it onto Daily (Patrick,
#148-new).

**Skip finishes this time** (Patrick, #147-new). Skip comes from the
alert or the Snooze pop-up. On its own page, and on Daily for a Daily
reminder, the skipped row stays and shows Skipped where a snoozed time
shows. It says Skipped on the day that was skipped only, every kind
alike (Patrick, #148-new). Then it goes back to its usual day. Done is
still there after a Skip, and it takes the place of Skipped with the
tick. While the row says Skipped, its Done is for the skipped time, on
every kind alike, and the next one's alert still comes.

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

Save writes `timeSetAt` when the day or time is new or changed, or an
option that is part of the schedule changes, as Flexible, the Monthly
pair and Holidays are. A weekly reminder's day is new only when it differs
from the day its Edit page showed: a flexible Weekly saved on the day it
moved to keeps its schedule, and one started again for a new time goes on
that day (Patrick). Holidays changes it when what moves the reminder
changes: the side, the holidays ticked, or the date of a day of the
person's own. A date typed for a holiday is not a Save, and a Skip moves
with it. Anything at or before it belongs to the old schedule: a moment
before it never spoke, so a reminder added after its time has no Snooze
until it comes up and is not called missed for it, and a Done, a Skip, a snooze
or an early reminder's OK from before it belongs
to the old time, so a flexible Weekly does not count from that Done. The
rule is written once, `belongsToThisSchedule` in `scheduler/inputshape.ts`,
and the tree and Flexible's file read it. Save sets the stamp before the
options are kept, so an option drops what belonged to the old schedule
there, as Flexible drops its kept Done. The options are compared as the engine reads them, both
reminders kept by the same rule Save and Restore use, so a reminder saved
unchanged keeps its stamp, damaged or stray saved fields included.

Each early reminder has a stamp of its own, `setAt`, written by the Save that
puts it on and left alone by later ones, since changing the early reminders
does not start the schedule again. The tree reads it by the same rule, for
whether the early reminder sounded and whether an OK counts for it.

Each Settings time is saved with when it was changed and what it was until
then, in the one saved value (`scheduler/clocktimes.ts`), and a backup carries
them together. The alerts to come go by the time it is now. "Coming up" takes
each early reminder's moment by the time it is now, whether it sounded there or
not, and its moment by an earlier time where it sounded before the change:
`leadMomentsAsTheyCame` in `scheduler/leadmoments.ts`. Which of them is
highlighted is under **Early reminders** in `docs/reminder-shape.md`.

The popup's words remain **remind me again**.

`components/SnoozeSelector.tsx` owns the whole popup: the ordinary
choices, and Daily's 1, 5, and 10 on the first row. The shared list does
not carry that machinery. It opens the selector and applies the one
choice returned. The 1, 5, and 10, their delay, and their words live
beside the banner's own push-backs in `scheduler/banneractions.ts`; they
are page choices only, so the banner button sets keep 15, 30, and 60.
Whether there is an alert to snooze is the tree's one answer,
`hasSnoozeButton`. In `scheduler/shown-on-date.ts` the row's button reads
it in `rowShownAt`, and the list's pop-up and the save of a Snooze ask it
through `shapedAlertInFront`; `withWait` saves the Snooze for the list
and the alert alike. The
one app-facing `snoozeReminder` door saves a Snooze or Delay from the list
and from an alert, and runs the scheduler.
`snoozeStandingOf` in `scheduler/tree.ts` is the one judgment of a saved
snooze: which time it moved, whether it has given way to the new one, and
whether it is over. The tree's answers, `withWait`, the missed lines and
the one clean-up, `clearSpentSnoozes`, all ask it.

The log is one piece. Daily, the shared list, and the banner all write
it. They do not each write their own. The list does not show it. Log in
the header opens that page’s log only. A Done, from the list or the alert,
writes the item’s own log. A Skip, from the alert or the Snooze pop-up,
writes Skipped on the item’s own log only, never on Daily’s for a visitor
(Patrick, #148-new). The line is written once the Done or the Skip is
saved, so nothing is logged that was not saved.
Every read and change of a log is made in `modules/history-log.ts`, through
the log's own queue, to the log as it is then. The Log page only shows what
it is handed, and draws again whenever its log changes.
Deleting one line asks first: Remove this log entry? (Patrick, #148-new).
Cap 50.

## Log

Log is not a Home page and not a kind of its own. The visible name is
Log. Each reminder page carries Log in the header, beside + Add. That
opens `app/log.tsx` for that page’s log only. There is not one log for
everything. Back returns to the list. Clear All is in the header when
there are entries. Swipe deletes one entry. A tap opens a note on that
entry. The note stands at the end of the line, after Missed or Skipped, and
never takes the word's place.

**A log keeps every line**, whatever its word (Patrick). Something new that
happens adds its own line and takes none off: a late Done or Skip leaves
the "Missed" line and its note where they are, and un-checking a Done
leaves its line. Lines go only when the person deletes them, or past the
newest 50.

**What a line saves** is what happened, the reminder's name then, the day,
the time, the day it was due when that differs, and the note. `logLineText`
puts it into words when the page shows it.

**A log that cannot be read.** A damaged log starts again with the next
Done, Skip or Missed. Any lines that can still be read are kept, and where
the rest were one line says "Earlier log entries could not be read."
(Patrick). When the phone only fails to hand the log over, the log is left
alone and the page shows the list pages' own warning,
`components/ReadFailure.tsx`.

**Done and Skip are logged on the day they were tapped** (Patrick,
167-new; built 167-new), early, on time or late, with the time they were
tapped. When the time it marked is on a different day, the line carries
that day too, on the same line, wrapping to a second line only when there
is not room: `12/07 | 9:15 AM | Trash | Due 12/05`, the first date the day
it was tapped. A Done ahead of time shows its due day as well. The due day is saved as `due` on the
log line (`modules/history-log.ts`), and `doneLogDays` in
`scheduler/done-log.ts` decides both days.

**The time on a log line is the 12-hour time**, "9:15 AM", the
same as every other time the app writes, with no leading zero. The control's 24-hour box and
the stored Settings times keep the 24-hour form.

## The App's log

**Built**, in `modules/app-log.ts`; the record of the build is
`docs-ref/build-sheets/build-sheet-app-log.md`. What the log is for, and who looks
in it, is the ruling in `docs/rulings.md`, under **The app's design**. It has no
page, and it is not one of the logs under **Log** above.

**What happened to a reminder** is kept 13 months, so a Yearly still has its last
one. A line is written when a reminder is made, changed or deleted, when it is
called missed, when a missed line is deleted, and for each Done, un-check,
OK, Skip, Snooze and Delay. An OK is
written on every alert, early or not. Each line holds:

- which reminder it was, by its own id, with its kind and its name then;
- the time it was due;
- what happened, and when;
- whether it came from an alert or from a page;
- the reminder whole, as it was saved, on a made or a changed line, and as it
  was until then, on a changed line and a deleted one.

**What the app itself did** is kept two weeks, long enough to notice something odd,
or to do a set of steps, and send the file (Patrick: these do not have to stay
long). A line is written when the app is opened; for each alert it sets or takes
off, and which reminder the alert is for; for every save the person makes, by the
name it is saved under; for every save that failed, with the words the person was
shown and what went wrong; for a Replace, a Merge, an Export and a sending of the
log; for an Export or a sending that failed, with what went wrong; and for a fault
in the engine's run. The save lines come from the one door every save passes
through (**A save that fails**), so no save can be left out, and a page writes
none of its own. What went wrong is put into words in one place, `problemText` in
`modules/app-log.ts`.

Older lines drop off by themselves. The phone does not tell a closed app that an
alert came up, so no line can say so; what was seen and heard is asked of the person.

**When the log cannot be read or written,** the app carries on as it does without
it, and nothing the person does is held up.

**How it reaches the Mac.** Export Backup carries the whole log in the backup file,
gathered under the one name `app_log`. Patrick exports from Backup & Restore on his
iPhone, sends the file to his Mac with AirDrop, and says it is in Downloads. It is
also how steps Claude asks him to try are looked at afterward. When the reminders
cannot be read, Export still makes the file, carrying everything else it could read,
warns plainly that the reminders are not in it, and Restore refuses that file, so a
rescue file can never wipe a phone's list (Patrick).

**How it is saved.** What happened to the reminders lives one month to a pocket, so a
tap rewrites at most one month of lines; what the app itself did lives in one pocket,
trimmed as it is written; and pockets past thirteen months come off at each opening.

### Sending it from Feedback

**Built**, in `modules/app-log-file.ts`, `modules/app-log-send.ts` and
`app/settings.tsx`; the record is
`docs-ref/build-sheets/build-sheet-send-app-log.md`. His decisions are in
`docs/rulings.md` under the app's design. What follows is how they are met,
Claude's to work out, and what was read for it.

- **One door.** A button on the Feedback form sends the App's log, by itself, as
  a file with the letter. Export stays the backup and is not a second door.
- **One letter carries the person's words and the log** (Claude's suggestion,
  and he agreed). The button's letter holds the form's five answers, as Send
  Feedback's letter does, with the log attached as a file. The file holds the
  log and nothing of the form. The person's own words are not X-ed out; they
  read them in Mail before sending. Send Feedback stays a `mailto:` letter
  without the file, which any mail app on the phone can open, where the
  button's letter needs the iPhone's own Mail.
- **The file for sending is made in one place.** That place gathers the log,
  X-es out the names, and adds the app and phone details at that moment: the
  build, the phone and its iOS version. It adds the app's settings at that
  moment too, as they stand then, such as the three reminder times and whether
  notifications are allowed (Patrick). The log never holds those details or
  those settings. The log on the phone, and Export, keep the names.
- **The new code is two files, beside the backup's two and split the same
  way** (Claude's suggestion, and he agreed). `modules/app-log-file.ts` makes
  the file's text, and is plain so the Mac tests load it.
  `modules/app-log-send.ts` gathers the details on the phone, writes the file
  and opens the letter.
- **The reminders as they stand are added at the sending** (Claude's
  suggestion, and he agreed), X-ed out the same way, beside the settings as
  they stand. The log shows how a reminder was set on the day of a fault;
  this shows every reminder as it is now, one made long before the log's
  thirteen months included. A reminder's stand-in name counts along its own
  page, so "Daily 3" is the third reminder on the person's Daily page at the
  sending.
- **Writing a file into the app's own storage is in one place,**
  `modules/cache-file.ts`, which Export and the sending both use (Claude's
  suggestion, and he agreed).
- **The phone's model is read through `expo-device`,** added in the same new
  build as `expo-mail-composer` (Claude's suggestion, and he agreed).
- **Typed text is X-ed out unless it is the app's own** (Claude's suggestion,
  and he agreed). In the file, a piece of text on a reminder is X-ed out
  unless its field is listed as holding the app's own words, such as the
  kind, so a typed field added to a reminder later is X-ed out with nobody
  having to remember it.
- **A name becomes its kind and a count,** such as "Daily 3", the same on every
  line, since every line already carries the reminder's own id. A name sits in
  three places in the log, and each is X-ed out: on a reminder's line, on an
  alert's line, and inside the words a failed save showed, such as Done on
  "Take pills".
- **The typed notes are X-ed out with the names** (Patrick). In the file that
  is the note on a reminder. His ruling on names and notes also covers the
  other words a person types: the name of a day of their own under Holidays,
  and their own name among the settings (Claude's reading of his ruling, told
  to him). A note on a page's log line never reaches the App's log, the page
  logs being separate, so there is none to X out.
- **A setting's earlier value is not added** (Claude's suggestion, and he
  agreed). A save's line says which setting was saved and when, not its value,
  so the file shows each setting as it stands at the sending. Each alert's
  line already holds the moment the alert was set to speak, which shows what
  the app did under the setting as it was.
- **A person's own words are matched to a reminder by its kind and its time**
  (Patrick). Nothing is added to the file or the form for it. The User's Guide
  tells the person so in detail, in a section of its own, and the Feedback
  pop-up carries a link that opens the Guide at that section.
- **When Mail is not set up on the phone,** the app says so plainly and points
  the person to the Guide (Patrick). Nothing is sent another way. Its message
  has two buttons, OK and Open the Guide, and the second opens the Guide at
  the section on sending the log.
- **The words are agreed** (Claude's drafts, and he agreed). On Feedback,
  under the rating: a heading, two sentences saying the app's record can be
  sent and that the names and notes are X-ed out first, the link to the
  Guide's section, and the button, Send with App's Log. The message when Mail
  is not set up. The letter's subject, and one line in the letter saying the
  log is attached with the names and notes X-ed out. They are in
  `app/settings.tsx`; the Guide's section is in `constants/user-guide.ts`,
  with `docs/user-guide.md` kept the same.
- **The log carries each reminder whole.** A made or changed line holds the
  reminder as saved at that moment, its kind, settings and options, and a
  changed or deleted line also holds it as it was until then. So how a
  reminder was set on the day of a fault is the earlier copy on the first
  change after that day, or the reminder as it stands when there has been
  none, one made before the log began holding reminders included. Replace
  writes no line for the reminders it takes off the phone, being a fresh
  start (Patrick). The app's own removal of a Bucket List line holds the
  reminder as it was, as Delete does. A reminder as saved is about 230
  characters on average, the largest about 1,000.
- **Restore refuses the file,** so names X-ed out can never be put over a
  person's real ones. A file not marked as a backup already gets "Not a backup
  from this app", in `modules/backup-file.ts` and `app/backup.tsx`, so the
  file for sending is made without the backup's mark and nothing new is
  needed.
- **The Guide opens at any section by its name.** The Guide's page,
  `app/user-guide.tsx`, is one long scroll of headings, and opens with a
  section's heading at the top when another page hands it that section. The
  sections another page opens are named once, `GUIDE_SECTIONS` in
  `constants/user-guide.ts`, and the heading and the link are both written
  from it. Handed none, the Guide opens at its beginning.
- **The Feedback pop-up steps aside for the Guide.** A pop-up is drawn over
  every page, so Feedback shows only while Settings is the page in view. The
  Settings page keeps the form's answers, so they are there again on the way
  back, and empties them when the form is closed. No other pop-up stays open
  while another page comes up.
- **A sending that fails leaves why in the log** (Claude's suggestion, and he
  agreed). When the file or the letter cannot be made, a line says so with
  what went wrong, so the next log that is sent carries it. Export does the
  same. On Android, Export saves into a folder the person picks, and what goes
  wrong there may name that folder; those words go in a field of their own,
  `folderProblem`, which the file for sending X-es out and a backup carries
  whole.
- **What the file adds beside the log:** how far the phone's clock stands from
  UTC, since every moment in the log is the phone's count and a reminder's
  hour is the phone's own clock; what the phone answers about the app's
  notifications; and an empty place where the reminders or the Settings could
  not be read, the log being worth sending without them.
- **Each thing the sending shares with the rest of the app has one home:** the
  name of a file the app makes, for Export and the sending, `appFileName` in
  `constants/page-names.ts`; a pop-up button that says "Please wait" and takes
  no tap while it works, for Pay and the new button, in `components/Popup.tsx`;
  the app's version and the build's number, in `constants/build-variant.ts`;
  and the look of underlined words a person taps, `LinkWords` in
  `components/lettering.tsx`, for Feedback's link, "More about…" on Options
  and the date under Holidays.

What the log cannot say, however much it holds: whether an alert sounded with the
app closed, and anything that only looked wrong. The questions already on the
Feedback form stay as the person's chance to say so.

Read for the design:

- Feedback is a `mailto:` letter, made in `app/settings.tsx`, and cannot carry a
  file. Export's share screen, `expo-sharing`, cannot be given an address. On
  Android, Export saves into a folder the person picks and has no share screen.
- `expo-mail-composer`: by Expo's page for the 58 set, read
  again on 2026-12-29, it opens the phone's own letter with the recipients, the
  subject, the body and the attachments filled in, the attachments being files
  inside the app's own storage; the person sends it; `isAvailableAsync` is true
  when the phone has mail set up for sending; on the iPhone the person must be
  signed in to the Mail app; on Android the result always reads as sent; and
  `getClients` lists the mail apps on the phone. It carries its own native
  part. The page names version ~58.0.4 for
  the 58 set and has no section on configuration.
- `expo-device`: Expo's own list for the 58 set,
  `node_modules/expo/bundledNativeModules.json`, names version ~58.0.5, and
  its page for the set has no section on configuration. It gives the phone's
  model, its system's name and its system's version.
- `expo-constants` gives the phone's model and the iOS version only through
  fields Expo marks as retired, and has no `nativeApplicationVersion`. The
  binary's version and the build's number come from `expo-application`.
- `expo-mail-composer` carries a build plug-in its page does not mention. It
  lists 22 mail apps' link names in the iPhone's settings for the app, for a
  question the app never asks. Its line is in `app.json`, written by hand,
  since Expo's installer does not write into a project that has
  `app.config.js`.
- The Feedback pop-up, in `app/settings.tsx`, holds an invitation, a Yes,
  Mostly or No question, three boxes to type in, a rating, the block for
  sending the log, and two buttons, Cancel and Send Feedback. Send Feedback's
  letter holds those five answers and nothing else.
- The code reaches the internet nowhere, and has no tracking, no advertising
  and no sign-in. Read on 2026-12-29 for the privacy page draft.
- His backup of 2026-12-26 was 80,862 characters, 45,833 of them the App's log.
- Apple's page on App Store privacy answers says data from an optional feedback
  or support request may not need listing when all four of its conditions hold:
  no tracking; no advertising; rare, optional and not the app's main job; and
  sent from the app's own form, with it clear what is sent, the person's name
  shown, and their choice each time. It does not speak of a letter sent from the
  person's own Mail.

Open:

- A privacy page for Daily Reminders, and whether "Data Not Collected" can
  stand once the button exists. The store page reads "Data Not Collected",
  and its privacy link goes to the Mystery Clues Track Sheet page, which says
  it covers that app only. What is on the store page, a draft of a page for
  Daily Reminders, and the paragraph for the button are in
  `docs/connect-submit.md`.

Which text is the app's own is said beside the thing it belongs to: each
option says its own, in its folder; the reminder's own fields are listed
beside its shape, in `modules/reminder-types.ts`; a log line's beside the
lines, in `modules/app-log.ts`; and each Settings name says whether it holds
the person's own words, in `constants/saved-names.ts`, where the type check
refuses one that does not say.

Shown on his phone (Patrick): the letter opens with the file attached; the
link opens the Guide at the section; and Back from the Guide returns to
Feedback. Not proved: that the section's heading sits at the top of the
screen; that Feedback comes back with what was typed; what each way of
closing the letter answers; and the two lines for a failed sending and a
failed Export, which no Mac test runs and which show only when one fails.

## New and Edit

The one form is `app/item-edit.tsx`. Cancel and Save stay at the top
while the form scrolls. Name, then the
date-and-time control for that kind, then Note. The date line comes
from the table. Birthdays say Birthdate. Options in the header
opens the sheet. Applied options show on the form on Edit, under
**Options**. Daily’s every-day
New and Edit have plenty of room between Name, the time, and Note.

Edit opens its form only for a reminder it has read. When the reminders cannot
be read it shows the warning (**Saved-list boundary**), and when the reminder
is not there it says "This reminder is no longer on this phone." Either way
there is no form and no Save.

**A date set on this visit means the day the form shows** (Patrick, finding
118 of the code analysis): April 30 picked for a reminder on the 31st is the
30th. A date left alone keeps the series' own day when the picker could only
show a short month's last day, so an untouched 31st stays the 31st. The form
hands Save whether the date was set; the rule and its tests are in
`modules/assemble-form-item.ts`.

**Cancel, Back and Save go back to the page underneath, still as the
person left it** (finding 106 of the code analysis): a long list keeps
its place and Calendar keeps its month and its open day, because the
page was never taken down; it reads the saved list again as it comes
back into view. From Helper the page underneath is the Helper pop-up,
so Save goes to the item's own page instead, with its row outlined.

**New and Edit are finished before anything else** (Patrick: "Many moves
are block for me when something important is still open. I am telling you I
want that here"; and "there is a common practice for this that I run into
all the time. It should not need to be reinvented"). While the form is open:

- Save keeps the change and leaves.
- Cancel or Back, with nothing changed, leaves at once.
- Cancel or Back, with something changed, brings a pop-up that offers Leave
  or Save (Patrick), so the person does not go back into the form to save.
  Save there is the form's own Save, with every check it makes; the page
  then leaves as after any Save, and when a check stops it the person is on
  the form. The pop-up's title and its two sentences are Claude's drafts,
  written in the code, and are his to change.
- Nothing else covers the form or takes it away. A tap on an alert, on its
  words or on one of its buttons, does nothing until the form is closed, and
  the alert stays on the phone's list to be pulled down and acted on
  (Patrick). Nothing of the tap is carried out later; the person acts on the
  alert afterward. The New Year notice waits until the form is closed
  (Claude's reading of his rule, shown to him and left as it was); that is
  not written.
- Leaving the app in the middle of New or Edit ends it (Patrick: "If I close
  the app in the middle of an edit or Add, it does not open in that edit. It
  opens on the Home page"; and of the app coming back to an open form, "THIS
  CAN NOT HAPPEM"). So nothing that comes at an opening of the app meets an
  open form.
- After the free month, with the app not paid for, no change is allowed
  (Patrick; **The free month**), and the form does not open. A form already
  open when the free month ends is not interrupted (Patrick: "the End
  expiration should wait untill the save is finished, being blocked like
  other interuptions"): its Save is kept, and the payment notice waits until
  the form is closed, so the notice never comes up over the form. After a
  Save made once the free month has ended, the notice shows when the form is
  closed (Claude's reading of those words, told to him).

A change is what Save would write differently from the form as the page
opened it, asked of `formChangedSinceOpened` in
`modules/assemble-form-item.ts`, so leaving and Save cannot disagree. A
choice made and put back is no change. The stop on leaving is the router's
own, `usePreventRemove`, used in `components/LeavingUnsaved.tsx`. It stops
every move that would take the page away, an Android phone's back button
included, and hands back the stopped move to carry on with. The page draws
the pop-up and hands it its own Save.

**Whether New or Edit is open is known in one place**,
`modules/new-or-edit-open.ts`. The root housing tells it which pages are
open. The form is open while it is the page in view, and a see-through page
over it, such as Holiday Dates, leaves it in view. Three things ask it: how
an alert shows, what a tap on an alert does, and when the payment notice
shows.

**A tap on an alert while the form is open** is in `scheduler/bannertap.ts`.
The tap is written down as handled first, as every tap is, so a later start
of the app does not carry it out. Then nothing is done but keeping the alert
on the phone's list. A tap on an alert's words waits for the opening under
way before its page opens, and is asked about again at that moment, so a
form opened in between is not covered. Keeping the alert is
`keepTappedAlertOnList` in `scheduler/scheduler.ts`: the alert is posted
again, with its words, what it carried and its buttons, and with no sound,
and the tapped one is then taken down if it is still there. Whether the
iPhone takes a tapped alert off its list is not confirmed; Apple's pages did
not say. This is right either way, and the alert left on the list is a new
one, so a later tap on it is its own and is not taken for the tap that did
nothing. It shows the time of that tap (Claude's shape, told to him).

**The one way into the form** is `openNewOrEdit` in
`modules/open-new-or-edit.ts`: + Add, a tap on a reminder on its page or on
Calendar, and Helper all come through it. It asks the payment question, and
the form does not open while adding and changing wait. The form itself does
not ask before Save. What the form is told as it opens is written there and
read back there.

Not written: the New Year notice waiting. By his word the app does not come
back to an open form for it to meet. As the code reads, only a fresh start
of the app goes to Home, and nothing sends it there when it is brought back
after being put aside; what a phone does then was not checked.

**An alert that comes due while New or Edit is open does not drop down
over it** (Patrick). It goes to the phone's notification list with its
buttons, and waits there until the person goes looking for it. Its sound
still plays. The same holds while Holiday Dates is open on top of New or
Edit. On every other page an alert drops down as well. Built for the
iPhone, in `modules/alert-showing.ts`; how to do it on Android is not
worked out.

After Save succeeds for a new item, Daily Reminders asks whether to back
up its data. Back Up Now starts Export Backup at once, the same export as
on Backup & Restore, with no Backup page, and then finishes the return.
Not Now finishes the ordinary return to the list. The question is for a
newly added item, not an edit and not a Done tick.

This design uses that question, not automatic backup. A second copy
inside the app would be lost with the app or the phone. A useful
automatic backup would have to write outside the phone, which would
change the standing self-contained design. Automatic backup was
considered and is not part of this change.

## Banner housing

One plain typed catalog is the only definition of the allowed action
codes, visible button titles, whether the action leaves the app closed,
the effect, and the named push-back calculation. The set names are its
rows' names and are written nowhere else. The housing and the
list popup do not keep copies. Expo registers every catalog row
sequentially; concurrent category writes can lose a row on a cold
first launch. Then the phone is asked to forget any set it still holds
that is not a catalog row, so a renamed or retired set does not
linger.

**Each push-back is named by its word** (Patrick). A Snooze moves a
reminder by minutes and a Delay by days; how long each stands is under
**One live firing** in `docs/reminder-shape.md`. Each push-back in the
catalog carries its word, and its name is built from it: "Snooze 15
min", "Delay 1 Day". The alerts and the list's pop-up read the same
names. The pop-up shows the Snooze choices on their lines and the Delay
choices on theirs, and offers only the choices a tap would save.

The six registered sets, and no others, are:

- **routineactions** — Done, OK, Skip, Snooze 15 / 30 / 60 min.
- **birthdayactions** — Done, OK, Snooze 15 / 30 / 60 min. No Skip.
  The alert at a Birthday's own time and its snooze alert (piece 6).
- **weeklyactions** — Done, OK, Skip, Snooze 15 / 30 / 60 min, and
  Delay 1 Day.
- **cadenceactions** — Done, Delay 1 Day / 1 Week / 1 Month. **Delay 1
  Month is to go by the date, not by 30 days** (Patrick): delayed on
  December 27, it comes up on January 27. That is not written. As built,
  it moves the reminder 30 days, at the same time of day, so tapped on
  January 30 or 31 it comes up on March 1 or 2.
- **okonly** — OK, which closes without opening the app. Every
  Appointment alert, and every early reminder, under **The banner** in
  `docs/reminder-shape.md`.
- **shifteddayactions** — Then, Next Day. For a missing day of the
  month. Then keeps the last day that exists. Next Day is a one-day
  push-back for this occurrence only. Dated rows name this set for
  that occurrence. It is not an Options choice.

**February 29 in a year that is not a leap year goes to February 28**
(Patrick), wherever a date lands on it.

A response is looked up in the category carried by that notification; an
action that category does not hold changes nothing. Each alert carries the
time it is for, `dueAt`, and the housing hands that time on. Done, Skip,
push-back, and the log go through the same change door the pages use. Which
time a tap marks, and when it changes nothing, are under **Done marks the
one you tapped it on** and **A tap counts once** in
`docs/reminder-shape.md`. OK acknowledges. Then
keeps the shifted last day. Next Day moves that occurrence to tomorrow
at the item's saved clock time. The list popup takes its push-back
choices and words from this same catalog.

A banner naming a set the phone does not know shows no buttons at all.
That has bitten this app before. New sets are added to the named list
and registered; they are not invented at the housing.

Each alert has its own thread name, the reminder's key, set where every
alert's contents are put together, `alertContent` in
`scheduler/scheduler.ts`. The ruling in `docs/rulings.md` says this Expo
does not yet hand that name to the phone, and that the notification library
is not to be poked to make it work early. As the installed part's code now
reads, it hands the name over. Nothing was changed to make it so, and what
the phone's list does with the name was not looked at.

## Opening sequence

The root housing owns one opening sequence for launch and every return
to the foreground. It waits until the saved appearance, the app's clock
(**The test clock build**), root navigation, and launch preparation are
ready. Its steps, in order, are `completeOpening` in
`scheduler/opening.ts`:

- it asks Apple about the purchase, without waiting on the answer (**The
  free month**);
- it writes the opening on the App's log (**The App's log**);
- it reads the typed holiday dates again, while the app could not read
  them, so the alerts set next are set with them;
- it awaits the scheduler, which completes the day roll and the clean-up
  before bringing the phone reminders up to date;
- it awaits the health and missed-reminder notice;
- it awaits the New Year notice (**Options**).

One scheduler run has one shared promise. A caller arriving during the
run requests one final rerun and waits for the active run and that
rerun. Notice callers share one presentation. No
notice resolves at once; a real notice resolves only after OK and its
acknowledgement writes have been attempted.

A banner body destination is released only after that sequence. It is the
reminder's own page, known from what the alert carries (`pageOfAlert` in
`modules/own-page.ts`) and not from the saved list. So the page opens when the
list cannot be read, and shows its warning, and it opens when the reminder has
been deleted, with no row outlined. With
nothing to say, its item opens without another stop. With a notice,
the correct page and highlighted item wait behind OK. The persisted
notification-id and action pair prevents an old response from replaying
after a cold launch; a pair that cannot be saved does not stop the tap. Banner action buttons still perform their catalog
effect. A save runs scheduling but does not present the opening notice.

**The days the app saves for itself** — the last day the list was rolled,
the day on each miss waiting to be told, and the day the notice was tapped
away — are saved in one fixed form, 2026-12-10, never in the phone's own
way of writing a date, so a change of the phone's region setting changes
nothing. The form is written and read back in `constants/dates.ts`, where
the Holidays day key lives too. The unopened days are counted by
arithmetic, none when the saved day is today or later. A saved day that
cannot be read means nothing has been rolled yet, so no misses are claimed
that once. The last-rolled day is kept under `reminder_last_rolled_day`.
A backup does not carry it (**Backup**). Days saved by an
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

## The test clock build

A second build of the same code, named Reminders Test, whose clock Patrick
sets, so a day months away can be lived through now. The record of how it
was built is `docs-ref/build-sheets/build-sheet-test-clock.md`. Which build
it is, is read in one place, `TEST_CLOCK_BUILD` in
`constants/build-variant.ts`, set by the build settings in `app.config.js`.

**The app asks the time in one place,** `appNow` in
`constants/app-clock.ts`. In the real app that is the phone's clock. In the
test clock build it runs ahead of the phone's clock by an offset kept on the
phone, in `modules/test-clock.ts`. A Mac test,
`scheduler/tests/appclock.test.ts`, fails when the phone's clock is asked
anywhere else.

**In that build only, Settings has a Test Clock section.** A row shows the
app's clock, and a tap opens a pop-up for the day and the time. The clock
can only be set ahead of the phone's time. Once it is set, the day rolls
over and the alerts are set, as after a Settings time. While the clock runs
ahead, a second row, "Back to the phone's time", puts it back.

**The opening waits for the saved clock to be read,** so nothing draws or
asks the time before it. In the real app there is nothing to read, and the
rows are not drawn.

## Home

The Home grid in `app/home.tsx` is the badges for the pages a person
opens from Home. Options is not on that grid. There is no Options page.
The gear sits in the header's right corner. It is not a badge. The face
and the greeting line sit on the page under the header's Bridge, above the
badges, in the badges' lettering color, so Home's band is every page's band.

The nine sit in five rows of two when the phone is upright, the last row
holding one. When the phone turns, that same group turns with it, so you
see two rows of five places. Each badge stays where it is on the phone, next to the same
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

The others make room by standing aside, the same way the rows do on a
list, and the order itself is written when the badge is let go. Nothing
is rearranged under the finger: the newer finger reading of Gesture
Handler 3 ends a hold when the view under the finger is taken out of the
screen and put back, which a grid rearranged mid-slide would do. The one
rule for who stands aside is `neighborPlace` in `modules/list-place.ts`,
shared with the lists; the cell under the finger is `cellUnderPlace`
there; and how far a badge steps is `gridStep` in `modules/home-badges.ts`,
in badges across and rows down, which the badge turns into its own width
and height. The Home tiles' and the rows' hold, slide and tap are written
the hook way of Gesture Handler 3, with `scheduleOnRN` for the way back to
the page.

A badge's hold, tap and slide stay on it for its whole life, joined into the
one gesture its detector is handed, as a row's are. Edit turns the slide on
and the hold and the tap off, each by its own `enabled`. A detector is never
handed a different gesture: Gesture Handler 3.3.0 then keeps the first one's
listener on the animation thread, so the new one is never heard. That is why
no badge would slide while Home handed over the slide in place of the hold
and the tap.

A tap still opens the page when you are not editing.

The first time Home opens, a popup shows a short welcome. Got it puts
it away and it stays away. Deleting the app and installing it again
brings it back. Its words are the popup's own, `FIRST_OPEN_PARAGRAPHS`
in `constants/user-guide.ts`: four short paragraphs, then a suggestion
to open the User's Guide from Settings.

Appointments is the check-mark. Birthdays is a cake. They do not share
a picture. Yearly keeps the telescope.
Quarterly is a maple leaf. Monthly is a first-quarter moon. Those
three do not share a picture. Weekly is a calendar. Calendar is a
month grid. Daily is a sun. Helper is the thinking face.

On launch and on every return to the front, a popup speaks if a
reminder did not reach you. It does not speak after a Save. OK takes it
away. That tap silences those faults until the next day, and clears the
misses it told.

## Helper

Helper is from Home and from Calendar. The visible name is Helper.
The Home badge is the thinking face. The route is `app/helper.tsx`. It is a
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

No opens Appointments’ New: something that happens once is an
Appointment, so there is nothing left to ask. The questions' words are
in `docs/user-guide.md` and in `app/helper.tsx` (#104-new).

## Calendar

Calendar is a month view of the one list, not a kind of its own. The
page is `app/calendar.tsx`. Home opens it as `/calendar`.

Daily every-day items stay off the month. Other items sit on the days the engine already
shades. The names in a day cell are not taps. The whole day is. A tap
opens that day's list, time then name. The time is the same 12-hour
clock as the other pages. A Birthday on the month says B-day and the
first name. On the day’s list it says Birthday and that name, with no
age. A tap on a row opens the
one edit form, `app/item-edit.tsx`. Save, Cancel and Back all come back
to Calendar, its month and its day's list still open, under **New and
Edit**.

There is no + Add. New items from Calendar go through Helper, which sits
in the month header, the same Helper as from Home. Helper only chooses
the kind. The save-the-item popup, New, sits above it.

Arrows change the month. They sit next to the month name in the
middle, not against Home and Helper. Home is in the header. The month
fills the screen under the header and its Bridge.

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

The writing size is the phone's text size. The app reads it when it
becomes active, and the first writing uses that size. It is not a
Setting. A restore or a new download follows that same open (#128-new).

It holds the three named times of day: morning,
midday, and evening. Those times are the clock for Morning of, Day
Before, and Night Before. A tap opens the time with the same
date-and-time control as the rest of the app.

**The name and the three times are read as the other pages read theirs**:
when the page comes into view, when the app comes back to the front, and
after each save, through `useReadWhenSeen`. A name being typed is not written
over by a read. **When the phone cannot hand them over, Settings says so**,
with the could-not-read warning in place of the name, and the three times
are not shown, so the app's own times never stand in for the person's. Its
Feedback opens the Feedback popup on this page. The words live in
`app/settings.tsx`.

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

**What a backup carries:** the reminders; the person's name, the app theme,
the popup colors, Letters and Page for Light and for Dark, the morning,
midday and evening reminder times, and the typed holiday dates; the home
arrangement, which is the home page's own order and not one of those
Settings; each page's log; and the App's log, for fault-finding on the
Mac, under **The App's log**. The writing size is not in the backup. It
is the phone's text size, read when the app becomes active. Each thing is in
the file under its saved name, and what a backup does with each is marked
beside that name in `constants/saved-names.ts`.

**Replace is for a fresh start** (Patrick): the app has just been installed
and holds nothing, and the backup fills it. It puts the backup in place of
everything on the phone: the reminders, each page's log, and the Settings and
the home arrangement when the file has them. It takes off the missed-reminder
notes. Nothing done on the phone since the backup was made is kept. The one
thing Replace leaves alone is the App's log, which is the app's account of
this phone and never shown. Replace stays available on a phone that already
holds reminders; its question says it is for a fresh start and that everything
here comes off.

**Merge is for a phone that already has things** (Patrick). It keeps
everything on the phone and adds from the backup only what is not already
here: the reminders, and the lines on each page's log. A backup reminder is
already here when it has the same identity the app wrote into the backup
file, and a log line the same way, by its own id. A merged log is newest on
top, by day and time, with the newest fifty kept, and a line already on the
phone is left as it is, its note included. Merge does not take the Settings
or the home arrangement.

A file is turned away, and changes nothing, when it cannot be read as a
backup, when it is not this app's, or when it is marked with another backup
version than the one the app writes, `BACKUP_VERSION` in
`modules/backup-file.ts`. The words for each are in `app/backup.tsx`.

Before confirmation, Replace and Merge check the saved list one reminder at a
time against the current kind table and strip live Options fields that the
kind's row does not allow. When that row keeps a birthdate, they write the
year of birth and derive the next fire date from it, so an older backup still
keeps the birthdate. A reminder the app does not know is left out and the
rest are kept: the question before Replace or Merge says how many are left
out and names each one, and one with no name is counted. A file whose list
cannot be read is turned away and changes nothing. A log in the file is read
the way the Log page reads a saved one: a damaged one starts again, with the
line saying earlier entries could not be read, and one the file carries empty
is empty. A backup made before the logs or the home arrangement were carried
does not contain them, and it still loads: what the file has no answer for is
left as it is on the phone. After Replace or Merge, OK lands on Home.

**A restored list starts from the day Replace was tapped.** A backup does
not carry the day the list was last rolled, and Replace writes that day as
the day of the restore. The days since the backup was made are not called
missed, since what was done on them is not in the file. A reminder really
missed on one of them is not reported either, and neither is one listed as
missed by an Un-check on one of them. A missed day already on a
reminder when the backup was made comes back only if its line would still
show on the day of the restore, by the reminder's answer to "If it is
missed". A miss after the restore is told as usual.

**What Replace does, in order.** It first finishes the day for the list
that is there, so what that list missed is on the logs; a list that cannot
be read does not stop it. Then everything it will put on the phone is
worked out, and then it is all saved: the list first, in the saved list's
own turn, with the Settings and the home arrangement; then each page's log,
in that log's own turn; and the typed holiday dates last, in their own turn,
with the app's copy of them set from what was written. The saving never asks
for the list, the logs or the dates that are there, so it can mend ones that
are damaged. The alerts are set once, after everything is in, so they follow the
restored reminder times and holiday dates. If something cannot be saved, the
page says some of the backup may not be in place and to tap Replace from
Backup again, and the alerts are set from what is there. A log that cannot be
saved does not keep the other logs from going in.

Merge is one change to the saved list, and then one change to each log the
file carries lines for. It needs the list that is there, and when that cannot
be read or saved it changes nothing, the logs included, and says that Replace
is the way back. The warning on a page whose reminders could not be read says
the same, in the same sentence, `REPLACE_IS_THE_WAY_BACK`. A log that cannot
take its lines is named in Merge's answer, and the rest are merged.

**When Export cannot read something.** When the reminders cannot be read,
Export still makes the file, carrying everything else it could read, warns
plainly that the reminders are not in it, and Restore refuses that file
(Patrick). A log the phone would not hand over is left out of the file the
same way, and Export names its page.

The file itself, written and read back, is `modules/backup-file.ts`. Export
is `modules/backup-export.ts`. Checking a file, Replace and Merge are
`modules/backup-restore.ts`. The logs' side of all three is in
`modules/history-log.ts`, and a test holds that every log marked for a backup
is one it carries. The page only asks and says what happened. Export and
Replace each have to give an answer for every thing a backup carries its own
way, through `ownWayByName` in `constants/saved-names.ts`: one left out of
either does not pass the TypeScript check.
## Scheduled Reminders

Scheduled Reminders is not a kind of its own. The page is
`app/reminders.tsx`. Settings opens it. Back is in the header. Helper is
not on this page.

It shows what the phone is holding, not the saved list. The count sits
under the header, with how much room the phone has on the line beneath.
Rows are grouped Today, Tomorrow, This Week, Later, and Time not known.
A heading with nothing under it is left out. The headings and each row's
day are worked out at one moment, the moment the page reads what the phone
holds, so a row always agrees with its heading. A tap opens a details
popup: where it comes from, when it fires, the banner words, and its
buttons. When it fires is the moment alone, "Friday, August 21 at
4:15 PM" (Patrick, finding 107); the phone holds only each reminder's
next moment, so there is nothing else to say about when. The time is
the same 12-hour clock as the other pages. Close puts the popup away. A line at the foot names
how many the phone is holding that this list does not show.

When the phone does not answer, the page shows a warning in place of the count
and the rows, never "0 reminders set". When only the buttons or the saved
reminders cannot be read, the rows still show, and the details say "This could
not be read." for the buttons or the options.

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

There is no Time zone option: every reminder follows the phone. It was
dropped because nobody used it.

The options:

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
- **Same Day Nth Week**, Monthly only: the same weekday of one week of
  each month, the 1st, 2nd, 3rd, 4th, or Last.
- **Day of First Full Week**, Monthly only: a set weekday a number of
  days into the month, such as the Wednesday after the 6th.

On Monthly, Same Day Nth Week and Day of First Full Week cannot both be
on (Exclusive groups, above). Once either is complete it picks the day,
so the date control on Add and Edit asks only the time, and a new date
clears it. With neither on, the item uses its numbered date. The saved
date is where the reminder starts: no time before it is one of its own. Save
writes it, and Done moves it to the next day the option picks.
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
option; its saved field stays as inert history. Then and Next Day are
the missing-day banner, not an option.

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
  out); its saved fields, and which of them hold the app's own words, for
  the file sent with the App's log (**Sending it from Feedback**);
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
