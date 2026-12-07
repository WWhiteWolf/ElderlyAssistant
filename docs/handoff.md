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

**Daily Reminders** is the store name, the purchase name, and the name in
the app. The id stays `com.molliedog.ElderlyAssistant`. Version 1.1.0,
build 128, is on the App Store; Patrick released it on 2026-12-05.
Version 1.2.0, build 129, is on his iPhone from TestFlight and stays off
the App Store. The App Store pages, pictures and build history are in
`docs/connect-submit.md`.

**Expo 54 has a deadline.** Build 128 was built with the iOS 26 tools,
because the project is on Expo's 54 set. From April 2027 an upload has to
be built with the iOS 27 tools, so the move to Expo's 58 set must be done
before the first upload from then on. Do not switch only the JSON: on the
54 set that app would build and then not open on iOS 27. Build 128 does
not have to be replaced for it.

**Android number 5** (1.0.0) is the internal test on the Galaxy, and it is
working. The public Android listing still waits. The Galaxy free trial
waits until the iPhone is in the App Store; whether the Galaxy gets one is
still open.

**The Small Business Program** was submitted on 2026-10-17 and waits on
Apple. Wait for Apple's email; do not send it again. The price stays
$9.99.

**Built and in the design; do not build again, and do not ask again:**
the Daily change (#144-new), Snooze waits for the alert, Skip finishes
this time, a visitor stays the day, and One Time out of Daily. The Weekly
that was waited one day (#140-new) is answered by the Daily change: a wait
tapped on the due day no longer leaves it hanging.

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
- **The saved-list read warning stays out of the User's Guide.** It is on
  both phones.
- **App Store release is manual.** The journey is `docs/connect-submit.md`.
  What is already in App Store Connect stays there.
- **There is no password to open the app.** The phone being open is
  enough. Do not add another.
- **The Android name is `com.molliedog.ElderlyAssistant`.** It is the
  same id as the iPhone (Patrick, #121-new).
- **The Android path is Google Play** (Patrick, 2026-10-01). The
  account is open (#128-new).
- **Commit names and the session number are not one series.** Do not
  try to line them up.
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

**The decision tree is being built** (decided #147-new). Its build sheet
is `docs-ref/build-sheets/build-sheet-decision-tree.md`, one go per piece.
It comes before the Expo steps. Pieces 1 and 2 are on Patrick's phone.
Pieces 3, 4 and 4b, One Time out of Daily, all of 5a, and all of 5b are
built and not on the phone. All of them are committed, 5b's screens included (168-new). Each is in `docs/handoff-history.md`.

**5b is in two halves (Patrick, 166-new).** The first half, the engine, is
built and committed (166-new): Done marks the time it was tapped
on, a late Done is taken, Siri's Done goes the same way, and the alert's
checks ask the tree. TypeScript is clean and 551 Mac checks pass.

**The second half, the screens, is built and committed (167-new),**
with the log rulings below. TypeScript is clean and 565 Mac checks pass.
- On a reminder's own page, a missed line still live (its next one not yet
  due) carries Done, and Snooze once its alert has come. Done marks that
  missed time. A missed Daily, a missed Appointment, and a visitor's missed
  line on Daily have no buttons.
- While a missed line holds the live time, the reminder's own row has no
  Snooze; it waits for its next time.
- Skip is a gray button in the Snooze pop-up, above Cancel, worded "Skip"
  as on the alert, when the reminder repeats. The alert and the pop-up save
  it through one door, `skipReminder` in `modules/reminder-items.ts`.

**A Done is logged on the day it was tapped (Patrick, 167-new).** This holds
whether the Done is early, on time, or late. When the day it was due is a
different day, the line shows the name, the day it was due, and the day it
was done, all on one line, running onto a second line only when there is
not room. **A Skip is logged the same way, exactly like a Done** (Patrick,
167-new): under the day it was tapped, with the time it was tapped, its due
day when that differs, and the "Missed" line comes off the log. The two
dates show it went by first, so nothing is lost. Built (167-new): the log
line reads `12/07 | 09:15 | Trash | Due 12/05`, the first date the day it
was tapped. A Done ahead of time shows its due day too.

**5c, the new one wins, is built and not yet committed (168-new).** When the
next one's day starts, a snooze still waiting never sounds; the next one
sounds at its usual time; the old one is recorded and logged as missed, with
no buttons, and its line lasts by its "If it is missed" answer. A Daily
snoozed past midnight never sounds, and that day is missed. The old rule that
a snooze landing on the next due day spoke for it is gone. TypeScript is
clean and 573 Mac checks pass. **Next: pieces 6 and 7**, as the build sheet
lays out.

**Piece 6's open question is settled (Patrick, 167-new).** An early
reminder on Appointments or Birthdays that has gone off without an OK shows
as a missed one does, bold red "Coming up Sat Dec 12, 2:00 PM", until OK,
the next early reminder in line, or the day itself. The app records the OK.
The design is under **Ahead-of-time reminders** in both design documents
and in the build sheet's piece 6. Not yet checked: whether the app hears an
OK tap at all.

**The User's Guide** still describes One Time, and may still give Weekly
Holidays. Its new words wait in `docs/guide-changes.md`. Edit shows a
flexible Weekly's picked weekday, not the one it now comes on.

**Builds cost Patrick** (#156-new). Several pieces go on the phone in one
build, when he chooses; the Mac checks carry the testing in between.

**Time on the add and edit pages (Patrick, #150-new). Decided, not
built.** When the time box is tapped, the keypad goes away and the wheels
sit at the bottom of the screen, so the page stays in view. Today the
wheels cover the page and the keypad stays up. The two time boxes, one
for AM and PM and one for 24-hour time, are easy to mix up.

**Noted, not yet looked at (#150-new).** After Snooze, neither Skip nor OK
is offered. Where that happens is still to be found. Patrick wants to be
able to move a Weekly by more than one day.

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

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The hour fix leaves a tail.** Any time set by spinning through noon or
midnight before #27-new is stored in the wrong half of the day and needs
re-setting.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
