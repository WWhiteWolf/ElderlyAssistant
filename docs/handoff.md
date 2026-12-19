# Session hand-off — Daily Reminders (iPhone)

Do not tag rules or notes with a name or a session number.

This file is for the next sitting. It says what still needs to be done.
Finished work is not kept here: the sitting goes to `handoff-history.md`,
which is opened when something needs tracing, and the design goes to
`docs/designed-implementation.md`. Standing rulings here are common work
that still governs, not specific tasks that are already done.

## Where things stand

**Daily Reminders** is the store name, the purchase name, and the name in
the app. The id stays `com.molliedog.ElderlyAssistant`. Version 1.1.0,
build 128, is on the App Store.
Version 1.2.0 stays off the App Store. The App Store pages, pictures and build history are in
`docs/connect-submit.md`.

**Expo has a deadline.** Build 128 was built with the iOS 26 tools, on
Expo's 54 set. The project is on Expo's 57 set, and build 142, made from
it, is on his iPhone. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Expo 57 is on his phone as build 142; 58 is next. Each step may need the
text-size patch fitted again. A clean install reports six security warnings,
all inside Expo's own packages; the report's fix is Expo 58's router, so they
go with that step.

**Build 142 is on his phone,** made from the 236-new commit. It carries the
whole engine and everything built up to Pending 12; what waits for the next
build is under **What is open in front of it**. He uses it daily and nothing
new has looked wrong; the designed tests of specific features are not yet
done. What it brought, what waits, and what to try on purpose are
listed for him under Pending in `docs/pending.txt`.

## Standing rulings

These are the rulings needed every session. The rest are in
`docs/rulings.md`, by subject.

- **Each closed-app notice has its own thread name.** This Expo does
  not yet hand that name to the phone. Do not poke the notification
  library to make it work early.
- **He makes the iPhone builds.** Android builds are started from the
  sitting. He does not start them.
- **Each Expo step is installed fresh, with every npm check on.**
  Delete `node_modules` and `package-lock.json`, then install.
  Installing over the old set stopped on a false conflict that a clean
  install does not have. Do not turn the checks off with
  `legacy-peer-deps` or `--force`.
- **Builds cost Patrick.** Several pieces go on the phone in one
  build, when he chooses; the Mac checks carry the testing in between.
- **Birthdays do not show the person's age. The feature is dropped.**
  The app does not work out an age; the person works it out from the
  birthdate. The age is out of the code: the reminder, the Calendar
  day's list and a Birthday on Daily say Birthday and the first name.
  Do not raise it again.
- **Do not worry about past saves.** Data saved by an earlier build of
  the app is not carried over, and no code reads it in its old form. Nor
  about alerts already on a phone: only Patrick's phone has these builds.
  Do not raise it again. **The two exceptions are the One Time turn and
  Birthdays saved by version 1.0** (his decisions). A One Time saved on a
  phone, or in a backup, still becomes an Appointment, on opening and on
  Restore. Build 128, on the App Store, still has One Time. A Birthday saved
  by version 1.0, its year of birth still in its saved year, still has it
  split off, on opening and on Restore. Version 1.0 was on the App Store
  before the year of birth had its own place, and build 128 does not split
  it.
- **The app code is to meet what he asked of it, "unless there's absolutely no
  way around it"** (Patrick). Every finding of the code analysis is to be done,
  not only the faults. One that cannot be goes to him with the reason.
- **Every piece of building ends with its own closing check** (Patrick): the
  piece's work is read again against his criterion — no easier way over the
  better or best way; any question goes to the options or to him; the same
  thing in more than one place only when that is the best alternative — and
  the build report says what the check found, or that it found nothing. He
  may ask for the check again; the answer is a real second look, not a
  repeat of "nothing found".
- **The fixes go part by part** (Patrick): the engine first, then Options, then
  each of the other parts and pages. A part is finished before the next is
  opened.
- **A build sheet is done only when the sitting after it can do the work
  from the sheet alone, reading nothing else** (Patrick). It carries the
  changes themselves, word for word, checked before it is called done.
  When Patrick is told a sheet is done, it is done, not half done.
- **The tests are left out of the cleanup** (Patrick). They are not in the
  app, and how they are arranged is Claude's to choose. They are no finding,
  no piece of work and no question for him. Tests for new work are still
  written and run.
- **The Bucket List page comes off the app for good** (his decision).
  Nothing on it is corrected, and no finding about it is worked on. When and
  how it comes out is not yet said.

## What is open in front of it

**Build 142, which carries the whole engine, is on his phone.** He uses it daily
and nothing new has looked wrong; the designed tests of specific features are
not yet done. The fresh check of the engine's last fixes, findings 129 to
133, found they hold, by reading, by searching the whole app and by running. Still
not covered by any check: the phone, the pages, Done ahead of time, holiday moves
other than New Year's and Christmas, early reminders on Birthdays, and an alert
answered with the app closed.

**Waiting for the next build: Pending 13 to 22.** Links and outlined buttons on the
option pages take the card heading color, `link` in `constants/theme-colors.ts`; the
Holidays More about sentence on days of one's own is written by the app; and Holiday
Date Needed puts a comma before "and" when it names three or more. A day of one's own
on February 29 comes on February 28 in a year without one, for the move and on the
Holidays page (finding 42). Typed holiday dates that cannot be read are not known,
never empty, and damaged ones are kept the log's way (finding 120), under **Typed dates
that cannot be read** in `docs/options.md`. A flexible Weekly's row names the day it
now comes on (finding 48, Patrick's ruling, under **The row label** in
`docs/designed-implementation.md`). The reminders file hands on nothing but
the pages' read shape, kept with its reason beside it; every other thing is
asked at its one home (finding 134). Also findings 45, 49, 52, 53, 55 and 56, with nothing he sees changing;
what was done for each is at its heading in `docs/code-analysis.md`. And the
app's own log (Pending 18), under its own heading below. And part four's
last two pieces (Pending 20 and 21): the payment notice's price from
Apple, and the shared-piece cleanup, whose swipes ride a replacement part
and are worth trying on the phone. And part five's ten pieces
(Pending 22), described at part five below.

- **What build 142 carries that build 141 did not.** What to try is Pending 5
  to 12 in `docs/pending.txt`.
  - Restore, which leaves out a reminder it does not know and keeps the rest; the
    design is under **Backup** in `docs/designed-implementation.md`.
  - A save that fails says so, and pages that could not read the reminders say so.
  - Done on the dated kinds, a Monthly no longer silent after years, and one left
    undone giving way to the next on its due date, under **One live firing** in
    `docs/reminder-shape.md`.
  - Un-check, an older alert, and a new reminder called missed.
  - "Coming up" where nothing sounded, under **Early reminders** there.
  - A reminder moved off a holiday shows on Daily, and is called missed, on the day
    it moved to (finding 128); its row shows that day for that one time only, then
    its own date (Patrick), under **Done marks the one you tapped it on** there.
  - The engine's cleanup, with nothing he sees changing: findings 11, 18, 22, 23,
    28, 29, 40, 124, and 129 to 133.
  - A skipped Monthly, Quarterly or Yearly stays skipped when that holiday's date is
    changed on the Holidays page (finding 129).
  - A change to Holidays on Edit starts the schedule again, as a new day or time
    does (Patrick), in `docs/rulings.md`; what counts is under `timeSetAt` in
    `docs/designed-implementation.md`.
  - Save's Weekly with no time picked takes noon from the dates file, with
    nothing he sees changing.
- **Do not tell him a part is finished on the word of a document.** He had been
  told the engine was finished, and it was not.
- **Do not go looking for more rare "Coming up" cases.** "We're going backwards
  instead of forwards" (Patrick).
- **His concern, that the fixing breaks more than it fixes,** is answered in
  `docs/fault-origins.md` and by the fresh check of every Mac fix, in
  `docs/handoff-history.md`. Not traced: the fixes already on build 141, and the
  open findings. His leave to read git ended with the tracing; a later sitting
  that needs it asks again (Patrick).
- **Settled at 247-new:** restored older reminders are usable as they are
  (the ruling is in `docs/rulings.md`); the "Time set to 12 noon" warning
  keeps its words, tied to the fact by a test; and Restore keeps naming
  the left-out reminders before the tap.
- **Un-check after its day, decided and not built:** it does not move on to the next
  one as undone; it is listed as missed and treated as any miss (Patrick). Today a
  Weekly done on Monday and un-checked on Wednesday shows no missed line and is never
  called missed, even on "Hold it until I delete it", since the morning roll has passed
  Monday as done. A late Monthly un-checked from its row comes back as not done
  without its missed line. Both checked by running. Not yet placed in the order.

**Suggested to him and not answered:** each finding carries what was
checked and what was found, with a test where one can be written; he gets one
thing to try where it shows on his phone; and what was not checked is said first.

**Not placed, at his word:** Expo 58; the medicines log; backups that
carry the logs. They are ordered when the time comes; do not press them.

**The app's own log is built on the Mac and rides the next build** (Pending 18). It was
built from its sheet, `docs-ref/build-sheets/build-sheet-app-log.md`; what it is for is
in `docs/rulings.md`, and its design is in `docs/designed-implementation.md` under
**The app's own log**. Not reachable by the Mac tests, so the phone tries them:
Export's rescue file and its warning, and the lines written from real alerts. Noted
at the build, in `docs/pending.txt`: test reminders loaded through Restore and read
back from the log (What's Next 10), and the log eventually recording every save,
failed saves included (What's Next 11).

**The code analysis: every file read against the design, for shortcuts.**
What Patrick asked for is an analysis that tells him what code was built
the easy way rather than the right way. Its findings, its method and the order of the fixes
are in `docs/code-analysis.md`; a session fixing any of them starts there.
Every part is read. There are 134 findings: 114 finished, 1 withdrawn, 11 about the tests and
left out, and 8 open. Each finished one says so at its heading, and one with
something left says what.

- **Part one, the engine and its tests.** Every finding is fixed on the Mac, and the
  fresh check found the fixes hold; none is tried on the phone. The leads under
  "Found and not checked" wait until later. Seen in the check and not placed: a day
  of the person's own goes to the engine with its name, and nothing there reads it.
- **Part two, the option folders and the rest of `modules/`,** findings 42
  to 56, 120 and 134: finished, every finding fixed, and no fault is left in
  it. The last, 134, took the passing on out of `modules/reminder-items.ts`:
  each file asks each thing at its one home. The one hand-on kept is the
  pages' read shape, `SavedReminderListRead`, its reason beside it in the
  code (Claude's recommendation, Patrick agreed): the guard test keeps every
  page from naming the list's storage file. Part four is next in his order.
  - A finding's own account of the code is checked before it is built on: finding
    45 said the engine already asked `optionsOfferedFor`, and it did not.
  - A new code file is brought to Patrick before it is made; the index has no home
    for code files. `modules/row-lines.ts` holds the lines a row shows that are made
    from the reminder itself (Patrick chose it).
  - Waiting on Patrick, from the checks of 45 and 48: a Weekly saved with a day
    and no time shows a blank when-line, not its weekday (Save never writes one);
    and the when-line shows a date where the kind's table says Save writes a
    picked date, Claude's chosen fact.
  - Found while fixing 48, settled in part four's piece five: the row's Skipped
    and Snoozed words now live with the row's other lines in
    `scheduler/missed-lines.ts`, and the warning lines are asked of every row,
    where only an Appointment has any to answer with.
  - Found while fixing 50, not placed: the Options Guide lines, If it is missed's
    short-while paragraph and Flexible's More about each name kinds by hand, where
    Holidays' sentence is now made from the kinds handed in; "up to three days of
    your own" is typed where `MOST_OWN_DAYS` holds the number; and the six moon
    holidays are named by hand where the holiday list marks them.
  - Found while fixing 120, not placed: Replace from Backup writes the typed
    holiday dates outside their queue (`replaceWith` in `modules/backup-restore.ts`).
    It reads them again straight after, so nothing goes wrong, but it is not the
    proper road.
- **Part three, `constants/`,** findings 57 to 70: finished, built on the
  Mac in eight pieces in the order Patrick approved, riding the next build.
  What he sees change: the faint small headings and gray hint lettering on
  Light are darker, to small print's 4.5 to 1 at Middle (his decision, a
  test holding the condition, the look his to judge on the phone); the
  foot of Settings says the real version through `expo-constants` instead
  of a typed "v1.0" (60); and with Dark on, the launch picture now stays up
  until the saved look is read, so the app cannot flash light at launch
  (61) — not reachable by a Mac test, the phone tries it. Under the hood:
  the tuner page, the fallback colors file and the glow's code are gone
  (68); the themes' colors and the Letters-and-Page sums are
  `constants/theme-colors.ts` (Patrick's name choice), plain, tested on the
  Mac, with the three-step limit named once (69, 63); the pop-up shade and
  the pictures' drop shadow are the theme's own (65); the app's name is
  `APP_NAME` in `constants/page-names.ts` and every typed copy of it and of
  the page names reads that file (64); the dates file takes a moment one
  way, as a number (66); and the design says Delay 1 Month's days once,
  with the wrong comments put right and `progressTrack` renamed
  `logRowBorder` (57, 70). Still open from 70: the two `constants/dates.ts`
  comments, which come right with two strays listed under "Seen in
  passing". Fixed earlier: 58 (with 71) and 62 (with 99); 59 is a test
  matter, left out; 67, the User's Guide kept twice, waits for the Guide
  rewrite.
- **Part four, `components/`,** findings 71 to 94, and 119: finished, all
  seven pieces built on the Mac in the order Patrick approved, riding the
  next build. The last two: the purchase (79, 92) — the notice's price
  from Apple, saved on the phone, $9.99 until Apple has given one, the
  asking in the one opening sequence — and the shared pieces (85, 88,
  94's Bridge comment) — the one swipe with Delete behind it
  (`components/SwipeDelete.tsx`, on ReanimatedSwipeable), the shared
  lettering (`components/lettering.tsx`), the chip and the option card in
  `components/OptionPageParts.tsx`, the header bands on
  `rotateToFillStyle`, and the bottom-edge room, the row buttons, the
  keep-the-old-answer line and the pop-up's Skip each written once. What
  the earlier pieces brought is in `docs/handoff-history.md` under
  246-new and before. Decided and not built, each a piece of its own:
  every pop-up calls a reminder by its saved name alone (settles 84); the
  three typed-date places work one way — a day of one's own becomes a
  draft with its own Save, and one approved message serves everywhere:
  "The typed date is not a real one. Fix the box outlined in red, then
  save."; and the card look typed out in Settings, Scheduled Reminders
  and the Log page folds onto the one `SettingCard`, later. Still his:
  how Home's title sitting a touch lower looks on the phone — put back
  if he dislikes it.
- **Part five, `app/`,** findings 95 to 118: finished, all ten pieces
  built on the Mac in the order Patrick approved, riding the next build;
  what to try is Pending 22. What he sees change: every pop-up stays on
  the screen and scrolls inside its card; Save takes one tap until it
  finishes; AM or PM is asked only when the 12-hour wheels set the time
  on this visit, or a new reminder is saved still at its opening noon; a
  date picked on Edit means the day it shows (April 30 on a 31st Monthly
  means the 30th, his decision), and one left alone keeps the series'
  own day; the dated kinds' date line says "Due Date"; Cancel, Back and
  Save go back to the page underneath, still as the person left it, and
  from Helper, Save still opens the item's own page; with notifications
  off, every launch shows the one health notice, the bare "Permission
  Needed" message gone; a reminder's details
  say When it fires once, the moment alone; the Backup, morning-hint and
  Letters-and-Page wordings he settled one at a time are in; and the
  Helper page's inside name is Helper, an arrangement or backup saved
  under the old word translated at the one reading. Under the hood: the
  Edit form opens, checks and draws from the kinds' table; what a tapped
  banner does is `scheduler/bannertap.ts`, ten Mac tests holding it, the
  startup file only passing the tap along; the small copies each have
  one home, `modules/page-params.ts` among them; and returnTo, pathFor
  and the startup file's page list are gone. Still open from part five:
  who asks whether adding waits for payment, his to say because what he
  sees changes either way (the list page pre-checks; Calendar and Helper
  leave it to Edit, so the form shows for a moment and goes), recorded
  at finding 111; and finding 115, the drawing speed-up's reports,
  mostly dissolved as the fixes landed, weighed on its own.

Of parts two to five, what is fixed is on build 141 or in the phone build above;
the rest are not built.

**Protection for a Replace cut off partway is not to be built.** It was built
and taken out: a restore is over before anyone could leave it, and tapping
Replace again puts a failed one right (Claude's recommendation, Patrick
agreed).

Before a part's findings are called checked, each one is searched across the
whole app and its sources are quoted from the file that says them. Each piece
is checked on the Mac and stops for his review; the phone build waits for
several. The test set runs 1047 of 1047.

**The model is Patrick's choice at each opening.** He has an upgraded plan with
bandwidth to spare, and the earlier instruction to keep this work on Opus 5.5
on high was just for its time (Patrick). Name the load and the setting before
each piece, unasked. Say so as soon as a sitting has grown too long, before
the next piece is started.

**His idea, not yet weighed: the year's dates worked out once** (What's
Next 7). Everything whose dates change with the year, such as the holiday
dates and the typed moon dates, worked out once, in one place, at the
start of the year, with everything else reading the answer. In part
already there: `appDateIn` in `holiday-lists.ts` keeps each holiday's
date per year, worked out the first time it is asked, while the app is
open. Checked: it does not reach the engine's year step, since Yearly
reminders and Birthdays each have their own date, moved by Done and Save.
Recommended, not yet agreed: in its own sitting,
laid out as what it would take, what it costs, and whether it is the
better way. To read for it: Holidays' own files, the New Year notice, and
every place that asks for a year's dates.

**Also waiting, not placed in the order.** `docs/options.md` compared with
`docs/reminder-shape.md` and `docs/designed-implementation.md`, for
passages that could drift into a conflict, as the two design documents
were with each other.

**Also waiting, not placed in the order: approved words quoted in the design
documents.** His ruling, in `docs/rulings.md`, is that they live in the code only
and the design points to them. Only the typed-dates passage in `docs/options.md`
is brought in line; the other design documents are not yet searched.

**Also waiting, not placed in the order: the Bucket List page in the
documents.** The page comes off the app, so the design documents and the code
analysis are to be checked for what they say about it, and brought in line.
Not read for it yet.

**A flexible Weekly's Edit page, decided and not built** (What's Next 2): the page
shows the day it now comes on, asked of Flexible's file, and Save starts the
schedule again only when a different day is picked (Patrick). Today it shows the
weekday first set, and Save writes the weekday shown. The Edit page and Flexible's
file have not been read for it.

**Seen in passing, not placed.** The phone reports an alert's moment in
seconds, and the app turns it into milliseconds the same way in two places:
`deliveredAt` in `scheduler/scheduler.ts` and the tap's `deliveredAt` in
`app/_layout.tsx` (seen checking finding 49). A Birthday's "has a month and day" is written
by hand in four places. The row's date line and the Edit page name the dated
kinds by hand rather than asking the kinds' table. Holidays still reads reminders saved before its redesign, against "do not
worry about past saves". Then and Next Day stay on a Monthly,
Quarterly or Yearly reminder's own alert on a missing day of the month.
Found by reading, not run: Then changes nothing on any kind, since the last
day that exists is already kept; Patrick had never heard of the two
buttons. "A day at a set time" is still put together by hand in
`app/item-edit.tsx`, where `timeOn` in `constants/dates.ts` is the home. The Edit page's own noon, where its picker opens for a new
reminder, is a different fact from the engine's noon and is in finding 111.
The missing-day mark an alert carries is read back by the reconcile and by
nothing else.

**Survey findings not built, for later.**
- The reminder kinds: the kinds' table in `translate.ts` holds most of
  each kind, but not the log name for each kind, in
  `modules/history-log.ts`. The page for each kind is settled: a kind's
  page is its name, said once in `modules/own-page.ts` (findings 100 and
  109, fixed). Small gain unless a new kind comes.
- The backup: every saved name is one entry of `SAVED` in
  `constants/saved-names.ts`, marked with what a backup does with it. The
  logs are marked not carried; carrying them, What's Next 5, changes their
  mark and needs the Replace and Merge rules still undecided.
- Banners and their buttons are one catalog already, and each kind's page
  is five lines onto the shared list page. Nothing to gain there.

**The User's Guide rewrite is a project of its own.** Everything the guide
needs, the Options page's own words among it, is gathered in
`docs/guide-changes.md`.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The code checker is silent on `scheduler/`, `modules/` and
`constants/`.** Its reports on `components/`
are in finding 93 of `docs/code-analysis.md`, and those on `app/` in
finding 115. None is a fault seen in use.
Changing them is a piece of its own, if Patrick wants it.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
