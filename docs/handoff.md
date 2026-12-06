# Session hand-off — Daily Reminders (iPhone)

This file is for the next sitting. It says what was done and what
still needs to be done. It is not the whole history. History lives
in `handoff-history.md` and is opened when something needs tracing.
Design lives in `docs/designed-implementation.md`. Standing rulings
here are common work that still governs, not specific tasks that
are already done.

**A decision is written the moment it is made, in that turn — not
saved up for the end of a session.** Common work that still governs
goes here. Design goes to the designed implementation. The sitting
goes to history at close. That rule and the conditions around it are
`CLAUDE.md` rule 4, and `docs/check-docs.py` reports the three that
can be machine-checked. A failing condition is put in front of Patrick,
who decides. It is not a claim that the files were refreshed.

## Where things stand

The Daily change decided at #144-new is built, and Patrick has
committed it. Do not build it again. The words are under **Visitors** in
`docs/designed-implementation.md`. The code was read against those words
on 2026-12-04. It does what they say. The snooze work that followed is under What is
open, and it is not in build 128.
The version in the project is 1.2.0. Build 129 is on Patrick's iPhone,
from TestFlight, and it stays off the App Store. Build 128, 1.1.0, is on
the App Store. Apple approved it, and Patrick released it on 2026-12-05. Build 126 was a fix he did not put on the phone.
Build 127 was a mistake. He makes the iPhone build. The Daily picture
is on the 1.1 page in App Store Connect. The PNG had a transparent
layer, so the JPEG from Preview is the one that went on. The marks
on the row “10:00 AM 1st Text” are there on purpose. He submitted
1.1, build 128. Apple approved it, and he released it on 2026-12-05.
Release stays manual. Apple wrote the same day he submitted it. Delivery
of build 128 succeeded. It was built with the iOS 26 tools because
the project is on Expo’s 54 set. Starting April 2027, an upload has to
be built with the iOS 27 tools. Until then an upload on the 54 set is
still taken. The move to Expo’s 58 set, which is built with the iOS 27
tools, has to be done before the first upload from April 2027 on. Do not
switch only the JSON. On the 54 set that app would build and then not
open on iOS 27. This build does not have to be replaced for that.

The App Store shows version 1.1, build 128. Before that it showed 1.0,
build 100, and Apple would not take the in-app purchase on that revision. Build 125 is what the project
had reached before this load. The store name, the purchase name, and the name
in the app are **Daily Reminders**. The id stays
`com.molliedog.ElderlyAssistant`. This is not a new app and not a new
project. Apple would not take My Reminders.

The Expo App Awards form closed October 31. Patrick heard nothing
back and got nothing. Release of a store version stays manual.

Android number **5** (1.0.0) is the internal test on the Galaxy, and
it is working. The Play account is open. The public Android listing
still waits. The Galaxy free trial waits until the iPhone is in the
App Store. Whether the Galaxy gets a free trial is still open.

Daily and One Time ask for 1, 5, 10, 15, 30, or 60 minutes, on two
rows of the same buttons as the other snooze modals. There is no wheel
(#134-new). Daily Snooze, Backup, and Birthday list reorder work on
the iPhone and on the Galaxy.

The saved-list read warning is on both phones. It stays out of the Guide.

The purchase id stays `com.molliedog.ElderlyAssistant.full`. Its
display name and reference name are Daily Reminders. The picture under
Review Information is the saved screen of the notice with Daily
Reminders. People who download the app never see that picture. Six
light-theme page pictures that say Daily Reminders are on the version
page, in the iPhone with Dynamic Island large-display slot
(1320 × 2868). Promotional Text says: It is a free one month trial
period. Then it is $9.99 once. The fake date is out of the code.

The Paid Applications Schedule was accepted on 2026-10-17. The Small
Business Program enrollment was submitted the same day and is waiting
on Apple. The lower rate has not started. The price stays $9.99.

## Standing rulings

These are common work that still governs. They are not the design of a
finished task.

- **These Settings go in the backup** (Patrick, #116-new): the name,
  the app theme, the popup colors, Letters and Page for Light and for Dark, and the morning,
  midday, and evening reminder times. Export saves them. Replace
  writes them from the file. Merge does not take them. The name is
  not a special case.
- **The home arrangement is the home page's own order** (Patrick,
  2026-10-06). It is not a Setting. Export asks the home page for it
  and saves it. Replace writes it back when the file has it. Merge
  leaves the arrangement on the phone. A backup made before this
  does not contain it, and it still loads.
- **The run record on Scheduled Reminders, Check My Reminders, and
  the background task that tops the queue are nice-to-have.** He is
  not doing them now. Do not raise them in reports.
- **The old-page scrub preserves nothing for backward compatibility.**
  An old-named identifier still used by the current build is changed
  through its whole live path. There is no old page data to clean up.
- **Reminders being rock solid is the top goal — but not the only one,
  and consistency is another high priority.**
- **"Rock solid is for when you use it."**
- **When something has to give, the old reminder is thrown away and the
  new one kept.**
- **The reminders should follow established practice** rather than a
  private arrangement that happens to work.
- **A rule that has to be remembered at every place that might need it
  is the wrong shape.** Build it into the machinery instead.
- **Engine facts belong in the one description of each kind.** What the
  add screen shows stays on the form. A special extra rule for one type
  of item is the other thing.
- **The separate Reminder Engine folder is history at Reminder Engine
  4.** Students-Assistant is going away, so Memory's own documents are
  the one live engine design. Do not maintain a second current copy in
  that folder.
- **The design description of the app is the designed implementation.**
  A specific task that is already done belongs there, or in history,
  not in this live handoff.
- **The build sheets are the pattern for a new page** — each
  self-contained, carrying the answers themselves rather than pointing
  at other documents.
- **Exclusive groups cannot both be true.** Turning one on turns the
  others off. There is no both-true case for the translator to handle.
- **Landscape is an optional view.** The allowed turns are 0°, 90°
  counter-clockwise, and 270° counter-clockwise. 180° upside-down is
  out.
- **Android stays upright** (Patrick, #122-new). The phone does not
  turn. That is verified on the Galaxy. The landscape ruling above is
  the iPhone.
- **Siri is out of sight.** Do not raise the later Siri.
- **Do not connect `floatDay`** unless Patrick says otherwise.
- **Each closed-app notice has its own thread name.** This Expo does
  not yet hand that name to the phone. Do not poke the notification
  library to make it work early.
- **Anything deleted for good asks first** (Patrick, #148-new).
- **`pending.txt` is Claude's, and is kept up to date as things happen.
  `pending.docx` is Patrick's, made from it at the close** (Patrick,
  #152-new, in place of #149-new).
- **Missing history is not rebuilt** (Patrick, #152-new). Sessions
  #129, #131, #133, #135, #140 and #143 to #146 have no entry in
  `handoff-history.md`, and they stay that way. `check-docs.py` no
  longer reports them.
- **There is no password to open the app.** The phone being open is
  enough. Do not add another.
- **The Android name is `com.molliedog.ElderlyAssistant`.** It is the
  same id as the iPhone (Patrick, #121-new).
- **The Android path is Google Play** (Patrick, 2026-10-01). The
  account was submitted on 2026-10-01. It is open (#128-new). Android
  number **5** (1.0.0) is the internal test on the Galaxy, and it is
  working (#134-new). The App Store shows version 1.1, build 128.
  Build 129 (1.2.0) is on the iPhone. Build 126 was a fix he did
  not put on the phone. Build 127 was a mistake. Build 125 is what
  the project had reached before that (#144-new). The
  public Android listing still waits.
- **Commit names and the session number are not one series.** Do not
  try to line them up. The App Store shows version 1.1, build 128.
- **Play Console and the phone use two different sign-ins** (Patrick,
  #134-new). Play Console on the Mac is the Comcast account. The
  Galaxy's Play Store is the iCloud account. The internal-test link
  is opened on the phone only after the Play Store is on the iCloud
  account.
- **An internal tester is added by the Google email in the Play Store
  on that Android phone** (Patrick, #134-new). A mailbox that receives
  mail is not enough, and Play Console says that address does not
  exist. The join-on-the-web link is emailed to them, or sent in a
  text (Patrick, #135-new). Up to 100 can
  join. Do not use the closed test.
- **He makes the iPhone builds.** Android builds are started from the
  sitting. He does not start them (Patrick, #130-new).
- **Do not raise the closed-test count** (Patrick, #122-new).
- **Do not file a trademark on the name** (Patrick, #123-new). Use it.
  The copyright line is his name and the year. File later only if
  someone else starts using the same name on a similar app, or if he
  asks. Apple would not take My Reminders (#139-new). The store name
  is Daily Reminders.
- **Do not take up Xcode Cloud** (Patrick, #123-new). Stay with the Expo
  build steps.
- **What testing has covered and will cover lives in `docs/testing.md`**
  (Patrick, #52-new; written #124-new). A during-build sitting is
  thrown away. A run is not kept.
- **Do not re-enter banking or tax, and do not make a second in-app
  purchase.** Apple's confirmation email lists them. They were already
  done. There is one developer account. The free agreement and the
  paid agreement are that same account.

## What is open in front of it

**One source translates (Patrick, #153-new). Built (#154-new).**
Committed, and on Patrick's phone (#155-new). The words are under the
engine's four pieces in `docs/reminder-shape.md`. It went on the phone
together with the alert loop (Patrick, #154-new). TypeScript clean, 499 Mac checks. What differed from
the plan below is on the pad, `docs/in-flight.md`. The translator still
takes a time and ignores it, so `modules/reminder-items.ts` and
`app/_layout.tsx` did not change. The calendar's skip ahead from an old
year also gives a Yearly saved more than eight years back its alert.
Found by reading: the old code could lose a missed Birthday whose saved
year had gone by, at noon or earlier.

The plan as it was built, from #153-new's read of `scheduler/translators/translate.ts`,
`scheduler/inputshape.ts`, `scheduler/tree.ts` and its callers:

1. The translator hands over what the tree now reads from the saved
   reminder: the Done tick as saved (`completed`), `doneOnDaily`,
   `timeSetAt`, and the saved year, month and day. The kind is already
   there as `sourceScreenCode`; the Done time as `doneAtStamp`.
2. The translator stops depending on the time it is handed.
   `withWeeklySpentCycle` comes out: it only sets `isDoneBit`, and
   nothing reads `isDoneBit` since `isStillWanted` went. The Birthday
   year (`dueOf` in `birthdaysCadenceRules`, through `nextBirthdayYear`)
   moves to the calendar code in `scheduler/leadmoments.ts`. This is the
   delicate step: translated once at the real time, a birthday asked
   about yesterday would point at next year's, and the missed notice
   could lose it. Not checked whether today's code already loses one.
   Add a Mac check for a Birthday on a past day.
3. The tree reads only the translated reminder. `controlWordOn`,
   `alertWordOf`, `answerOn`, `dayFactsOf` and `reminderFactsOf` take
   it, not the saved one, and never call the translator. Each way in
   (`scheduler/shown-on-date.ts`, `scheduler/miss-candidates.ts`,
   `scheduler/remindersfor.ts`) translates once, at the real time, and
   hands it down. The saves (`withWait`, `withDoneOnDaily`) still take
   the saved reminder and translate once at their entry.

TypeScript clean and every Mac check passing, 496 before. Left out on
purpose (#153-new): `modules/reminder-items.ts` and `app/_layout.tsx`
translate for themselves too. The light read is done (#155-new); the
sorting is on the pad. **Decided (Patrick, #155-new): the three that
decide outside the tree come under it** — the alert handler's check of
which buttons a reminder has, before it takes Done, Skip or Snooze
(`itemCarriesBannerCategory` in `app/_layout.tsx`); which time an
alert's Skip marks (`thisCycleDueStamp` in `modules/reminder-items.ts`);
and whether the snoozed line shows under a row (`snoozeLineOf`, same
file). **The order (Patrick, #155-new):** the snoozed line is built now;
the alert check and the alert's Skip time go into piece 5 of the build
sheet, which reworks that same code, so it is reworked only once. The
snoozed line is built (#155-new), not committed, not on the phone.

**The new one wins. Decided (Patrick, #155-new), not built.** At the
start of the next due day, a snooze still waiting from the time before
never goes off, whatever day or time it would speak. The new one takes
over, on Daily, and is the only one that alerts. The old one is a missed
line on Daily with no buttons, logged as missed. A Settings choice keeps
these lines, and the missed Daily lines, until deleted, or clears them
when a new one comes in. The words are under **The new one wins** in
`docs/reminder-shape.md`. Today a month delay can leave two alerts two
days apart, and a snooze landing on the next due day quiets that day's
usual alert; both go.

**Eleven places decide outside the tree (sweep, #155-new).** Each is now
in the build sheet (Patrick): piece 3 is rewritten so nothing wipes the
ticks (the rows ask the tree, a Daily's Done saves its time) and takes
the row's words after Done; piece 5 takes the alert check, the alert's
Skip time and the morning roll's misses (`missesForRollover`, which may
call a done reminder missed after a gap; read, not run); a new piece 7
turns kind names into translator facts. The full list is on the pad. Check at what hour a visitor
comes onto Daily on its day (seen at noon only).

**A visitor has no buttons on Daily** (checked #153-new). Every design
document says so; a tap opens its own page. `doneOnDaily` means Done was
tapped while it was showing on Daily, from its own page or its alert.

**Time on the add and edit pages (Patrick, #150-new, 2026-12-05).
Decided, not built.** When the time box is tapped, the keypad goes
away and the wheels sit at the bottom of the screen, so the page stays
in view. Today the wheels cover the page and the keypad stays up. The
two time boxes, one for AM and PM and one for 24-hour time, are easy
to mix up.

**Noted, not yet looked at (#150-new).** After Snooze, neither Skip
nor OK is offered. Where that happens is still to be found. Patrick
wants to be able to move a Weekly by more than one day.

**Skip finishes this time, and a visitor stays the day. Decided
(Patrick, #147-new, 2026-12-05).** The words are under **Visitors** in
`docs/designed-implementation.md`. It is built in two pieces.

Piece 1, Skip, is built (#148-new) and committed. It is not yet tried
on the phone. A skip is not called missed, and the row says Skipped on
the skipped day only, every kind alike. `skippedOnDate` and
`skippedThisTimeOf` in `scheduler/shown-on-date.ts` are the answers;
the missed filter and `snoozeLineOf` use them. A Skip from the alert
also writes a line on the item's own log, with Skipped in the note, at
the fire time; never on Daily's log for a visitor. That is in the alert
handler in `app/_layout.tsx` and has no Mac check. TypeScript is clean and
486 Mac checks pass.

Piece 2, a visitor stays the day, is built (#148-new) and
committed. It is not yet tried on the phone. `onDailyToday` in
`scheduler/shown-on-date.ts` is Daily's answer; the missed notice still
asks `shownOnDate`. Done saves `doneOnDaily` through `withDoneOnDaily`,
and now writes `doneAt` on Appointments and Bucket List too. A visitor
row on Daily says Done. The snoozed line to another day reads "Snoozed
to Tue Dec 8 at 8:00 AM". TypeScript is clean and 490 Mac checks pass.

**Snooze waits for the alert. Decided and built (Patrick, 2026-12-04).**
Do not build it again, and do not ask him again. The words are under
**Snooze waits for the alert** in `docs/designed-implementation.md`. It
takes the place of the early Snooze on Daily and One Time that he kept
after build 106. A Weekly marked done ahead of its day now stays off
Daily and is not called missed. TypeScript is clean and 484 Mac checks
pass. It is in build 129, not 128. Patrick has committed it. On 2026-12-04 Patrick tried it on his
phone with a Daily reminder and it works: no button before the alert, the
button when it comes, gone while a snooze waits, back when it fires again,
gone when done. Weekly and the dated pages have only the Mac checks so
far.

Where the built change lives: `scheduler/shown-on-date.ts` is the one
answer for which day a reminder shows. The Daily page
(`components/CadenceListPage.tsx`) and the missed notice
(`scheduler/miss-candidates.ts`) both use it. `scheduler/remindersfor.ts`
keeps the old day quiet.

**What Patrick wants next (2026-12-04).** The finished snooze work goes in
the next build, and that build stays on his phone. The App Store stays
at what it is now. The Expo move is stepped through one version at a
time: 55, 56, 57, then 58. Expo matches the Xcode to each. The holidays
are another upgrade: the user decides which holidays Options uses. Now
it is the US federal ones, fixed in `scheduler/leadmoments.ts`. The
holidays are not designed and not started.

**The order is decided (Patrick, 2026-12-04).**

1. Done. The finished snooze work is build 129, version 1.2.0, on Expo 54,
   and it is on his phone.
2. The decision tree, below. Pieces 1 and 2 are built (#151-new to
   #153-new); one source translating is built (#154-new); the rest comes
   before the Expo steps (Patrick, #148-new). It takes over the Skip
   and visitor change without undoing it.
3. Expo goes up one version at a time, 55, 56, 57, 58. He tries each one
   on his phone before the next.
4. The user decides which holidays Options uses. Talk it through first.

**Patrick's idea, not designed and not started (2026-12-04).** Out of the
ordinary things handled the way the kinds already are, with code words
and bits. When something out of the ordinary is going on, there is a list
of solutions, hardwired into the machinery. It is not a patch, and it is
not a list of things to remember. It is not a second system beside the
engine. As it stands, the answers for done, skipped, snoozed and moved by
a holiday are worked out in separate places, among them
`scheduler/remindersfor.ts` and `scheduler/shown-on-date.ts` (and
`scheduler/stillwanted.ts`, retired at #153-new).

He took it further the same night: a decision tree, the way high-speed
comparison chips work. **The tree is decided (Patrick, #147-new,
2026-12-05). Not built.** The words are under **The decision tree** in
`docs/reminder-shape.md`, the live engine design.

**The tree is being built.** Piece 1 and the first half of piece 2
(#151-new) and the Daily-with-no-time fix (#152-new) are committed, and
on Patrick's phone (#155-new). The Dailies with no time came back. The story is in `docs/handoff-history.md`.

**The alert loop, the second half of piece 2, is built (#153-new,
2026-12-05).** Committed, and on Patrick's phone (#155-new). `remindersFor`
takes the saved reminders and arms the first due day the tree says yes
to (`answerOn` in `scheduler/tree.ts`). `isStillWanted` is retired and
deleted. TypeScript clean, 496 Mac checks. The details and the
differences are in `docs/handoff-history.md` under #153-new. The first
half of piece 2, the Daily fix, the loop and one source translating went
on the phone together (#155-new).

Decided at #151-new, and written in both design documents and the
sheet: one live firing per reminder, and Done, Snooze, Skip and the
alert work on it; Done marks the one you tapped it on; the Snooze
button follows the live firing, in place of the nearer-the-next test; a
missed Daily gets its own line with the warning and no buttons, one per
missed day, gone when deleted and logged as missed; a late Done is
taken, not missed; a listing with no time gets no warning; a missed One
Time keeps its warning until dealt with; a missed one snoozed to another
day shows the snoozed line the rest of that day, then nothing until its
new day. Nothing is left to ask Patrick for the tree.

Noted, and not started. The name of the previous app in the upper
left is drawn wrong and does not respond. Two alerts came, Done on one
made a copy of the other appear. From the watch, Done opened and closed
the app and the missed notice waited for another open. A Daily alert
opened the Home page. An old alert can still mark a reminder done. A
way to cancel a wait. Every so many weeks on Quarterly and Yearly. An
automatic backup. A backup offer after a delete.

The tester gets the copy already on Play. Send the join link. A text
is fine. They open it on the Android phone and install from the Play
Store. Do not build a separate file to email. It is Pending 1. The
Galaxy keeps the internal test already there.

The guide remains `docs/designed-implementation.md`.

App Store release is manual. The journey is `docs/connect-submit.md`.
What is already in App Store Connect stays there.

The public Android listing still waits. The Galaxy free trial waits.

The Small Business Program is submitted. Wait for Apple's email. Do
not send it again.

The weekly reminder that was waited one day (#140-new) is answered by
the Daily change that is now built. It was on Daily, it was waited one
day, it left Daily, and the next day the notice still said it was
hanging from yesterday. A newer one waited the same day stayed on Daily.
It was not a mistaken Done tap. In the code, a wait tapped on the due
day no longer does this. Do not treat it as unsolved.

## Facts worth carrying

**The hour fix leaves a tail.** Any time set by spinning through noon or
midnight before #27-new is stored in the wrong half of the day and needs
re-setting.

**A Bucket List item and a Daily Done tick are opposites and must never
be merged.** A Bucket List item says a thing is *not yet done* and must
survive the rollover, so those items must never be handed to
`runDailyReset`. A Daily Done tick says today's occurrence *was done*
and is cleared by the rollover on purpose. The full reasoning is in
`docs/reminder-shape.md`.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).

**The drawing of the shape is not in this folder.** It lives at
`Projects/Reminder Engine/docs-ref/reminder-shape.drawio`. At #136-new
the Siri box and its arrow were removed, the last two boxes were
moved apart so the words between them can be read, and
`reminder-shape.png` in that folder was exported again. The change
is written in `docs/expo-awards.md`.

**Working documents live in `docs`.** History lives in `docs-ref`,
including the build sheets. `docs/index.md` says which file is the home.
He calls them working documents; live desk means the same thing.
