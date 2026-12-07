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
  the app theme, the popup colors, Letters and Page for Light and for Dark, the morning,
  midday, and evening reminder times. Export saves them. Replace
  writes them from the file. Merge does not take them. The name is
  not a special case.
- **The home arrangement is the home page's own order** (Patrick,
  2026-10-06). It is not a Setting. Export asks the home page for it
  and saves it. Replace writes it back when the file has it. Merge
  leaves the arrangement on the phone. A backup made before this
  does not contain it, and it still loads.
- **Scrapped, decided not to happen (Patrick, #156-new):** whole-file
  backup encryption, the Watch List overhaul, and helping a user check
  why a reminder is not working — the run record on Scheduled
  Reminders, Check My Reminders, and the background task that tops the
  queue. They are not considered for any part of the build, and not
  raised.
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
  #129, #131, #133, #135, #140, #143 to #146 and #158 have no entry in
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

**Next session: piece 5 (Patrick, #162-new).** It starts with what is
under **Still to settle before piece 5**, below, then 5a.

**One Time is out of Daily (decided #161-new, built #162-new).**
Committed, not on the phone. TypeScript clean, 523 Mac checks. Something
that happens once is an Appointment. Appointments now need a time, open
at 12 noon today, can be snoozed, and have Done and the delays on the
alert at their own time; a before alert has OK only. Saved One Times
become Appointments on opening and on Restore. The design is under
**appointments** and **One Time came out of Daily** in
`docs/designed-implementation.md`; the build sheet is
`docs-ref/build-sheets/build-sheet-one-time.md`. The User's Guide, in
the app and in `docs/user-guide.md`, still describes One Time; its new
words wait in `docs/guide-changes.md`, to be done with other guide
changes.

**The decision tree is being built** (decided #147-new; the build sheet
is `docs-ref/build-sheets/build-sheet-decision-tree.md`, its pieces in
order, one go each). It comes before the Expo steps, and takes over the Skip and
visitor change without undoing it. Pieces 1 and 2, the Daily-with-no-time
fix and one source translating are committed and on Patrick's phone. The
snoozed line asking the tree (#155-new) is committed, not on the phone.
The story of each is in `docs/handoff-history.md`.

**Piece 3 is built (#156-new).** Committed, not on the phone.
Nothing wipes the ticks: every Done saves its time, the row's ✓ asks the
tree, and `runCycleReset` clears a tick and its notes once the tree says
it no longer shows. The details are in the history under #156-new.

**Piece 4 is built (#157-new).** Committed, not on the phone.
TypeScript clean, 514 Mac checks. "If missed, does it still need doing?"
on Weekly, Monthly, Quarterly and Yearly, and Fixed or flexible on
Weekly, start with nothing picked; Save asks whatever is unanswered in
one pop-up with the AM or PM check, on New and on Edit. The tree reads
the answer. A flexible Weekly counts a week from its last Done, and a new
one starts on the weekday picked. Holidays came off Weekly (Patrick,
#157-new, in place of the #119-new Thanksgiving move). The details are in
the history and the build sheet under #157-new. Open: the User's Guide
may still give Weekly Holidays; Edit shows a flexible Weekly's picked
weekday, not the one it now comes on.

**Piece 4b is built (#160-new).** Committed, not on the phone.
TypeScript clean, 520 Mac checks. "If it is missed" replaces "does it
still need doing?", with Patrick's words: Hold it until I delete it; Hold
it until the next one comes, then let it go; Drop it. It is asked on every
kind that repeats, when the reminder has a time; One Time, Appointments
and Bucket List are not asked. An old yes or no is dropped, not carried
over, and a reminder not yet answered keeps its kind's old length. The
tick goes by kind alone. **Left for 5a, its first step:** the middle
answer still lets a missed one go when the next one comes due; it must
last until the new one is marked Done or snoozed, which needs a new fact
in the tree. The details are in the history under #160-new.

**Decided at #160-new (Patrick); the words are under Keep or clear in
`docs/reminder-shape.md` and in the build sheet's 5a.** The answer
decides, never the kind, the page or the day, so the app does not decide
for the person what is important. On every answer a missed one stays live
until the next one comes due; then it is live no longer, and there is
only ever one live one. Then Hold keeps it until deleted; the middle
answer keeps it as a line alongside the new one until the new one is
marked Done or snoozed, missed ones piling up and going together; Drop
lets it go. The morning roll writes a missed Daily's day on the item, and
deleting the line takes it off. A missed One Time or Appointment stays,
not active, with no Done or Snooze, until it is deleted.

**Decided (Patrick, #163-new): where a visitor's missed line is
deleted.** On its own page, a missed one gets a line of its own as soon as it is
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
marked Done or snoozed (Patrick, #163-new). The warning reads "Missed Mon Dec 7", bold red, where
the snoozed line goes. The words are under **Keep or clear** in
`docs/reminder-shape.md` and in the build sheet's 5a.

**Nothing is left to settle before 5a (#163-new).** The out-of-date wording
in the build sheet and `docs/reminder-shape.md` was brought current. The
code check is done: a visitor comes onto Daily from midnight at the start
of its day. It goes by calendar day, not the alert time
(`fallsOnThisDay` in `scheduler/tree.ts`), and a holiday move or a snooze
onto another day counts the same way. One small gap: a Daily page left open
on screen through midnight may not show the new visitor until the page
draws again; leaving and coming back brings it in.

**Builds cost Patrick** (#156-new). Several pieces go on the phone in one
build, when he chooses; the Mac checks carry the testing in between. The
build sheet's line about trying each piece on the phone is his to handle.

**For 5a, found at #163-new.** The theme has no warning colour (#162-new
used the snoozed line's look), so the bold red needs one. 5a's Read first
still names `modules/daily-row.ts`, which #162-new removed.

**Then 5a** (#160-new). One Time is out of Daily (#162-new). It is in the
build sheet. Piece 5 is split into three parts, one go each,
small enough to be done right with room left for the paperwork
(Patrick, #157-new): 5a, missed lines on Daily; 5b, Done, Skip and the
alert under the tree; 5c, the new one wins. Each has its own Read first
list in the build sheet.

**Piece 5 as a whole**, not done after its day. It takes the alert handler's
check of which buttons a reminder has (`itemCarriesBannerCategory` in
`app/_layout.tsx`), which time an alert's Skip marks (`thisCycleDueStamp`
in `modules/reminder-items.ts`), and the morning roll's misses
(`missesForRollover`, which still reads the saved tick; it stays right
because the clean-up runs on every open). Then pieces 6 and 7.

**The new one wins. Decided (Patrick, #155-new), not built; piece 5.** At
the start of the next due day, a snooze still waiting from the time
before never goes off, whatever day or time it would speak. The new one
takes over, on Daily, and is the only one that alerts. The old one is a
missed line on Daily with no buttons, logged as missed. How long the
line stays is the reminder's own keep-or-clear answer (#158-new). The
words are under **The new one wins** in
`docs/reminder-shape.md`. Today a month delay can leave two alerts two
days apart, and a snooze landing on the next due day quiets that day's
usual alert; both go.

**A visitor has no buttons on Daily** (checked #153-new). Every design
document says so; a tap opens its own page. `doneOnDaily` means Done was
tapped while it was showing on Daily, from its own page or its alert.

**Built; do not build again, and do not ask again.** Snooze waits for the
alert (2026-12-04) and Skip finishes this time, and a visitor stays the
day (#147-new, built #148-new) are built and committed. The words are in
`docs/designed-implementation.md`. Nothing is left to ask Patrick for the
tree.

**Time on the add and edit pages (Patrick, #150-new, 2026-12-05).
Decided, not built.** When the time box is tapped, the keypad goes
away and the wheels sit at the bottom of the screen, so the page stays
in view. Today the wheels cover the page and the keypad stays up. The
two time boxes, one for AM and PM and one for 24-hour time, are easy
to mix up.

**Noted, not yet looked at (#150-new).** After Snooze, neither Skip
nor OK is offered. Where that happens is still to be found. Patrick
wants to be able to move a Weekly by more than one day.

**Wanted, not started (Patrick, #162-new).** When a visitor on Daily is
tapped and its own page opens, that row is outlined, the same as when an
alert is tapped. Today the tap in `components/CadenceListPage.tsx` opens
the page with no row named to outline.

**The order is decided (Patrick, 2026-12-04).**

1. The decision tree, above.
2. Expo goes up one version at a time, 55, 56, 57, 58. Expo matches the
   Xcode to each. He tries each one on his phone before the next.
3. The user decides which holidays Options uses. Now it is the US
   federal ones, fixed in `scheduler/leadmoments.ts`. Not designed and
   not started; talk it through first.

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
the Daily change that is built. In the code, a wait tapped on the due
day no longer leaves it hanging. Do not treat it as unsolved.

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
