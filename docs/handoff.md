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
Expo's 54 set. The project is on Expo's 57 set, and build 141, made from
it, is on his iPhone. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Expo 57 is on his phone as build 141; 58 is next. Each step may need the
text-size patch fitted again. A clean install reports six security warnings,
all inside Expo's own packages; the report's fix is Expo 58's router, so they
go with that step.

**Build 141 is on his phone,** installed after he deleted the app, so it
started empty. It carries everything built except Restore, the failed saves,
the pages that could not read the reminders, Done on the dated kinds, and
un-check, answering an older alert, a new reminder called missed, "Coming
up" where nothing sounded, the engine's last old-save readers, and Restore
leaving out a reminder it does not know, which are fixed on the Mac only and
wait for the next build. On build 141 the
old Restore still runs, a save that fails says nothing, Edit can open blank,
and Done can show no tick on a Monthly, Quarterly, Yearly or Birthday. On a
Monthly set by weekday, a Done can also be called missed the next morning; the
fixing brought that fault in, and `docs/fault-origins.md` traces it. He has not yet said what he found on 141. What it brought, what
waits, and what to try on purpose are listed for him under Pending in
`docs/pending.txt`.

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
  Do not raise it again. **The one exception is the One Time turn** (his
  decision): a One Time saved on a phone, or in a backup, still becomes an
  Appointment, on opening and on Restore. Build 128, on the App Store, still
  has One Time.
- **The app code is to meet what he asked of it, "unless there's absolutely no
  way around it"** (Patrick). Every finding of the code analysis is to be done,
  not only the faults. One that cannot be goes to him with the reason.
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

**Patrick's concern: the fixing breaks more than it fixes.** His words: "The
errors are with your work." He has asked for no patchwork and no easier way
over the right way, and says the work has done the opposite. He asked two
things: whether the problems behind the fixes on the Mac are old or recently
brought in, and whether those fixes work and were done properly instead of
patched.

- **The first is answered in `docs/fault-origins.md`,** from the git history
  and by running older copies of the engine.
  - Most were already in build 128.
  - The no-tick on the dated kinds, and the early-reminder OK and "Coming up"
    faults, came with the engine rebuild of December 5 to 7.
  - The fixing of December 13 brought in a Done called missed on a Monthly set
    by weekday, which is on his phone in build 141. It also took the "Coming
    up" warning away in two places, now put back on the Mac.
- **The second is answered too.** A fresh sitting checked every fix that is on
  the Mac and not on his phone, by reading the changes in git and by runs written
  for the check. Each run was also made on build 141's code, or on build 141's own
  steps where they lived in a page, and failed there, so it can catch a fault.
  Every fix works, and none was found to break anything else. The verdicts are in
  `docs/handoff-history.md` under that sitting. Four small spots done the easier
  way are in `docs/code-analysis.md`: three under "Seen in passing", and one
  added to finding 124.
  - Not checked: the phone; Done ahead of time; holiday moves other than New
    Year's; early reminders on Birthdays; how the pages look, since they cannot
    run on the Mac; and that the iPhone's storage keeps showing a value it
    failed to save, which the put-back after a failed save is built on.
- **Not traced:** the fixes already on build 141, and the open findings.
- **Reading git.** Patrick: "I give you permission to read all the Gits, just
  don't write them." He gave it for the tracing, and again, read-only, for the
  check of the Mac fixes. It runs against the root rule that Claude runs no git
  commands, so whether it stands for later sittings is his to say. It was used
  read-only, with git's optional locks off.

**Finishing the engine,** the order agreed before this concern. Patrick had been
told it was finished, and it was not. Do not tell him a part is finished on the
word of a document.

- **"Coming up" is back in both places, built on the Mac and waiting for a phone
  build.** An early reminder that never sounded, because its Settings time was
  changed to one already gone by or because it was put on after its moment, shows
  the line, since it is its only warning (his decision, on Claude's
  recommendation). The rule is under **Early reminders** in
  `docs/reminder-shape.md`. What to try is Pending 10.
- **Do not go looking for more rare "Coming up" cases.** "We're going backwards
  instead of forwards" (Patrick).
- **The engine has been checked against the code, and what is left is a closed
  list, now one, 128,** at the head of part one in `docs/code-analysis.md`, with
  the proof at each finding. 11, 18, 23, 29, 40 and 124 are fixed on the Mac.
  Nothing he sees changes, but an early reminder some days before no longer comes
  an hour off on the night the clocks change; no Edit page choice makes one today.
- **124 on the Mac:** which time a Done was for is read from the time it marked
  alone, and the dropping of fields nothing writes is gone. A full saved date is
  asked of `savedDayOf` in `constants/dates.ts`, in nine places. The One Time turn
  stays, by his decision, and reads noon and the day from `constants/dates.ts`.
- **Restore leaves out a reminder it does not know, and keeps the rest,** built on
  the Mac (Claude's recommendation, Patrick agreed). The question before Replace or
  Merge names each one left out. The design is under **Backup** in
  `docs/designed-implementation.md`.
- **Built on the Mac, and waiting for a phone build:** 41 and 123,
  Done ignored on some dated reminders, and a Monthly going silent after four
  years. One walk now says when the next one is. With them 22, a tap translating
  its reminder twice, and 80, Un-check. What to try is Pending 8.
- **Also built on the Mac:** a Monthly, Quarterly, Yearly or Birthday row left undone
  writes the next one's date from its due date on. From that day the older missed line
  has no buttons, on Weekly too, and on "Hold it until I delete it" it stays after the
  new one is done. The rule is under **One live firing** in `docs/reminder-shape.md`.
- **Also built on the Mac:** 122, a new reminder is not called missed for a time before
  it was made; 125, un-check brings back a waiting snooze; and 126, an OK, Skip, Snooze
  or Delay on an older alert leaves the newer one alone. An OK on an early reminder
  counts only for that one, and only for that day: not for one put on in its place, and
  not for next year's Birthday. What to try is Pending 9.
- **28 is built on the Mac:** the "can be marked done" setting is gone, since every
  kind has a Done. Nothing he sees changes. **121 is withdrawn:** it was no fault.
- **127 is built on the Mac,** and is one of the two places above. An early reminder
  that sounded before its Settings time was changed keeps its line until its OK.
- **128 is open, and new:** an Appointment a holiday moves shows on Daily, and is called
  missed, on the holiday and not the day it moved to. It changes a day he sees, so it
  needs his word before it is built. Claude told him it would wait for later.
- **The order, agreed with him, with 128 not placed in it:** 11, 18, 23, 29, 40 and
  124 are built. Next is the last check over the whole engine, in a fresh sitting
  (Claude's recommendation, Patrick agreed), then one phone build that carries the
  whole engine. They come before the app's own log (Claude's recommendation,
  Patrick agreed). Expo 58 and the app's own log are not in that build.
- **Waiting on Patrick, from 124:** a reminder with no saved "time set" mark is
  read as having one schedule, the rule early reminders share, and only its comment
  changed; whether that is enough is his to say. And the warning "Time set to 12
  noon" repeats the noon fact in words he sees.
- **Waiting on Patrick, from Restore:** the names left out are said before the
  tap, since Replace cannot be undone; whether he wants them after instead.
- **Waiting on Patrick, and meant for that build:** what he wants to see when he
  un-checks something a day or two later. Today a Weekly done on Monday and un-checked
  on Wednesday shows no missed line and is never called missed, even on "Hold it until I
  delete it", since the morning roll has passed Monday as done. Checked by running.
  The same question covers a late Monthly showing its missed line: Done from its row
  takes the line off, and Un-check brings the Monthly back as not done but does not
  bring the line back. Checked by running.

**Suggested to him and not answered:** a fresh sitting, not the one that did the
work, checks it before it is called finished; each finding carries what was
checked and what was found, with a test where one can be written; he gets one
thing to try where it shows on his phone; and what was not checked is said first.

**Not placed against that order, and his to say:** Expo 58; the medicines log;
backups that carry the logs.

**The app's own log is ready for its build sheet.** None of it is built until the phone
build above is on his phone and tried (Claude's recommendation, Patrick agreed). What it
is for is in `docs/rulings.md`, and its plan, with what is still to be worked out, is in
`docs/designed-implementation.md` under **The app's own log**. The build sheet is a
piece with no code.

**The code analysis: every file read against the design, for shortcuts.**
What Patrick asked for is an analysis that tells him what code was built
the easy way rather than the right way. Its findings, its method and the order of the fixes
are in `docs/code-analysis.md`; a session fixing any of them starts there.
Every part is read. There are 128 findings: 54 finished, 1 withdrawn, 11 about the tests and
left out, and 62 open. Each finished one says so at its heading, and one with
something left says what.

- **Part one, the engine and its tests.** Open: the closed list. The leads under
  "Found and not checked" wait until later.
- **Part two, the option folders and the rest of `modules/`,** findings 42
  to 56, and 120. Three are faults: 42, a February 29 day of the person's own on
  Holidays, 51, a damaged log, and 120, typed holiday dates that cannot be read.
- **Part three, `constants/`,** findings 57 to 70. Three things in it are
  his to say: whether he still uses the color tuner page, whether the glow
  behind the Home tiles is gone for good (finding 68), and whether the faint
  lettering on Light bothers him on the phone.
- **Part four, `components/`,** findings 71 to 94, and 119. Eight are
  faults, 71 to 77 and 119. What is his to say is at the end of the part,
  and in finding 84.
- **Part five, `app/`,** findings 95 to 118. Nine are faults, 95 to 103.
  What is his to say is at the end of the part.

Of parts two to five, on his phone in build 141: 46, 47, 51, 58, 71, 74, 75,
95, 110 and 119. Built on the Mac and not on his phone: Restore, findings 54,
96, 97, 98 and 113; the failed saves, findings 62 and 99; and the pages that
could not read the reminders, findings 100 and 102, with part of 109 and 111;
Un-check, findings 80 and 125; and an OK or a Skip on an older alert, finding 126;
"Coming up", 127; and Restore leaving out a reminder it does not know.
The rest are not built.

**Protection for a Replace cut off partway is not to be built.** It was built
and taken out: a restore is over before anyone could leave it, and tapping
Replace again puts a failed one right (Claude's recommendation, Patrick
agreed).

Before a part's findings are called checked, each one is searched across the
whole app and its sources are quoted from the file that says them. Each piece
is checked on the Mac and stops for his review; the phone build waits for
several. The test set runs 952 of 952.

**Patrick wants this work done on Opus 5.5 on high.** A Fable 5.2 trial on
extra high used most of his model allowance; do not suggest a higher
setting on trust. The judgment given him, not his ruling: the pieces are
routine on high. Name the load and the setting before each piece, unasked.
Say so as soon as a sitting has grown too long, before the next piece is started.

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

**Also waiting, not placed in the order: the Bucket List page in the
documents.** The page comes off the app, so the design documents and the code
analysis are to be checked for what they say about it, and brought in line.
Not read for it yet.

**Waiting on Patrick: Birthdays saved by older builds.** The app still
rescues them, at opening and on Restore, and the design says to. Whether
"do not worry about past saves" covers them too is his to say (finding 43).

**Waiting on Patrick: a flexible Weekly's Edit page** shows the weekday it
was first set to, not the one it now comes on; the reminder itself comes on
the right day. Save writes the weekday shown, and a new one starts the
schedule again, so what the page shows and what Save does with it is his to
say (What's Next 2). Claude's suggestion, not his ruling: the page shows the
day it now comes on, asked of Flexible's file, and Save starts the schedule
again only when a different day is picked. The Edit page and Flexible's
file have not been read for it.

**Seen in passing, not placed.** A Birthday's "has a month and day" is written
by hand in four places. The row's date line and the Edit page name the dated
kinds by hand rather than asking the kinds' table. Save writes today's date by
hand. Holidays still reads reminders saved before its redesign, against "do not
worry about past saves". Then and Next Day stay on a Monthly,
Quarterly or Yearly reminder's own alert on a missing day of the month.
Found by reading, not run: Then changes nothing on any kind, since the last
day that exists is already kept; Patrick had never heard of the two
buttons. "A day at a set time" is still put together by hand in the Appointments row
of `translate.ts` (finding 40) and in `app/item-edit.tsx`, where `timeOn` in
`constants/dates.ts` is the home. The Edit page's own noon, where its picker opens for a new
reminder, is a different fact from the engine's noon and is in finding 111.
The missing-day mark an alert carries is read back by the reconcile and by
nothing else.

**Survey findings not built, for later.**
- The reminder kinds: the kinds' table in `translate.ts` holds most of
  each kind, but not the page for each kind (finding 109), or the log name
  for each kind, in `modules/history-log.ts`. Small gain unless a new kind
  comes.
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

**The code checker reports older findings.** Run on the files Options
plug-in touched, eslint reports some that predate it: the
two test-file warnings; the reminder list file's
imports out of order; and in `scheduler/tree.ts` a name,
`doneAction`, given a value and never used. Its reports on `components/`
are all in finding 93 of `docs/code-analysis.md`, and those on `app/` in
finding 115. None is a fault seen in use.
Changing them is a piece of its own, if Patrick wants it.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
