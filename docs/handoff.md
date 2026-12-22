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
Expo's 54 set. The project is on Expo's 57 set, and build 144, made from
it, is on his iPhone. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Expo 57 is on his phone as build 144; 58 is next. Each step may need the
text-size patch fitted again. A clean install reports six security warnings,
all inside Expo's own packages; the report's fix is Expo 58's router, so they
go with that step.

**Build 144 is on his phone.** It carries the whole engine and every one of
the five parts of the code analysis. He uses it daily and nothing new has
looked wrong; the designed tests of specific features are not yet done. What
each part brought and what to try on purpose are in `docs/pending.txt`: what
is on the phone is under Built & To Be Tested, items 1 to 22, and what is
written on the Mac and waits for the next build is under On the Mac, Waiting
to Be Built, items 1 to 8.

## Standing rulings

These are the rulings needed every session. The rest are in
`docs/rulings.md`, by subject.

- **He makes the iPhone builds.** Android builds are started from the
  sitting. He does not start them.
- **Builds cost Patrick.** Several pieces go on the phone in one
  build, when he chooses; the Mac checks carry the testing in between.
- **Do not worry about past saves.** Data saved by an earlier build of
  the app is not carried over, and no code reads it in its old form. Nor
  about alerts already on a phone: only Patrick's phone has these builds.
  Do not raise it again. Its two exceptions, the One Time turn and
  Birthdays saved by version 1.0, are in `docs/rulings.md` under the
  reminders and the engine.
- **The app code is to meet what he asked of it, "unless there's absolutely no
  way around it"** (Patrick). Every finding of the code analysis is to be done,
  not only the faults. One that cannot be goes to him with the reason.
- **Every piece written ends with its own closing check** (Patrick): the
  piece's work is read again against his criterion — no easier way over the
  better or best way; any question goes to the options or to him; the same
  thing in more than one place only when that is the best alternative — and
  the piece's report says what the check found, or that it found nothing. He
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
- **`docs/pending.txt` is his tracking list, not Claude's** (Patrick: "That
  file is for me to keep track of, not for you"). The index line is the rule:
  his plain-language list. Its sections are his: What's Next holds only what
  is next; Pending stays, and holds nothing right now; On the Mac, Waiting to
  Be Built holds what is written and waits for a build; and Built & To Be
  Tested holds what is on his phone to try. A piece written goes under
  Waiting to Be Built, and moves to Built & To Be Tested when its build is on
  his phone. Finding numbers, counts, file names and method have their own
  homes, and done work goes to What is done. Every sitting has its Done line.
- **His opener may name a What's Next item by its number**, as "Part 6" for
  What's Next 6.
- **When he asks what is next, Expo 58, the medicines log and the User's
  Guide rewrite are left out.** He knows about them and brings them up
  himself.

## What is open in front of it

**Build 144 is on his phone, and it carries everything.** He uses it daily
and nothing new has looked wrong; the designed tests of specific features are
not yet done. The fresh check of the engine's last fixes, findings 129 to
133, found they hold, by reading, by searching the whole app and by running. Still
not covered by any check: the phone, the pages, Done ahead of time, holiday moves
other than New Year's and Christmas, early reminders on Birthdays, and an alert
answered with the app closed.

**Eight items are written on the Mac and wait for a build**, each with what
to try, under On the Mac, Waiting to Be Built in `docs/pending.txt`: 1, the
form no longer flashing when adding waits for payment; 2, every pop-up
naming a reminder by its saved name; 3, Holidays' More about words; 4, the
drawing speed-up taking every page, where nothing he sees should change; 5,
the code checker's reports, where nothing he sees should change but one rare
case on Scheduled Reminders; 6, Settings saying so when it cannot read the
name and the three times, and reading them again each time it comes into
view; 7, a time un-checked after its day listed as missed and treated
as any miss; and 8, the three typed-date places working one way, with a
day of one's own a row whose draft has its own Save. The same build
carries the rest of the 250-new and 252-new sittings' code, where nothing he
sees changes. The account of each sitting is in `docs/handoff-history.md`.

**Two leads wait in `docs/code-analysis.md`, neither placed.** Under "Found
and not checked": the pop-up cover may put a pop-up on top of the others each
time its owner redraws, read and not run. Under "Seen in passing": the name
of each thing a page is sent is written once where it is sent and once where
it is read.

**The same fault on two more pages, seen while writing the Settings piece,
not placed.** The list pages read the three times, and Home reads the name,
and neither says so when the read fails. And a saved time that is damaged
reads as the app's own time, everywhere it is read. Seen while writing the
un-check piece: a second Un-check on a reminder already un-checked still
writes its line in the app's own log. All three are under "Seen in passing"
in `docs/code-analysis.md`.

**The test backup file is written and proved, and two things about it are
his to say** (What's Next 9). Nine reminders, reminders only, aimed at what no
check covers. It is in a folder a restart clears:
`/private/tmp/claude-501/s/970301616121/scratchpad/`, as `test-backup.json`,
with `make-test-backup.ts`, which makes it, and `verify-test-backup.ts`, which
proves it. His to say: where it should live, and whether the maker becomes a
code file, which is his to approve. Its times are worked out when it runs, so
it is made fresh shortly before he loads it.

**Built & To Be Tested's items 1 to 22 are not yet cleaned.** What's Next is
cut to what he reads; these items still carry lines written for Claude, and
two of them, 17 and 21, have nothing to try. It waits for his word.

**Offered and not answered:** a fourth condition for `docs/check-docs.py`,
that every sitting in the history has a Done line in `pending.txt`, so the
gap that hid 242-new to 249-new shows itself.

- **Do not tell him a part is finished on the word of a document.** He had been
  told the engine was finished, and it was not.
- **Do not tell him a thing is still his to say on the word of a document.**
  Finding 124 said so of a question he had already answered. The Done list in
  `docs/pending.txt`, the history and `docs/rulings.md` are checked first.
- **An answer he has given for a like case covers the new one.** Two
  questions about Settings were put to him for three sessions, though he had
  answered the same for six other pages: "How many times have I been asked
  the same question about similar issue?" Before a question goes to him, his
  answers for the other pages and parts are checked, and where one covers it
  he is told so, not asked.
- **A number he says in the chat may belong to either list.** "Number 6 & 7
  should be already done" was taken as What's Next 6 and 7, and he had the
  list of what is on his phone in front of him too. Which list he means is
  asked before anything is searched or said.
- **Do not go looking for more rare "Coming up" cases.** "We're going backwards
  instead of forwards" (Patrick).
- **His leave to read git ended with the tracing.** A later sitting that
  needs it asks again (Patrick).

**Suggested to him and not answered:** each finding carries what was
checked and what was found, with a test where one can be written; he gets one
thing to try where it shows on his phone; and what was not checked is said first.

**Not placed, at his word:** Expo 58; the medicines log; backups that
carry the logs. They are ordered when the time comes; do not press them.

**The app's own log is on his phone in build 144** (Built & To Be Tested
18). Not reachable by the Mac tests, so the phone tries them: Export's rescue
file and its
warning, and the lines written from real alerts. Still noted in
`docs/pending.txt`: test reminders loaded through Restore and read back from
the log (What's Next 9), and the log eventually recording every save, failed
saves included (What's Next 10).

**The code analysis: every file read against the design, for shortcuts.**
What Patrick asked for is an analysis that tells him what code was written
the easy way rather than the right way. Its findings, its method and the order of the fixes
are in `docs/code-analysis.md`; a session fixing any of them starts there.
**All five parts are finished, and all of it is on his phone in build 144 but
what Waiting to Be Built 1 to 8 carry, which waits for a build.** There are
135 findings: 122 finished, 1 withdrawn, and 12 about the tests and left out.
None is
open. Each finished one says so at its heading, and one with something kept
says what.
What each part brought is under Built & To Be Tested in `docs/pending.txt`,
and each sitting's account is in `docs/handoff-history.md`.

Finding 26 is counted with the tests: everything it names is in the tree's
check, `scheduler/tests/tree.test.ts`, and the app never makes the word.

The five parts, and what each one left behind:

- **Part one, the engine and its tests.** Every finding is fixed, and the
  fresh check found the fixes hold. The leads under "Found and not checked"
  wait until later. Seen in the check and not placed: a day of the person's
  own goes to the engine with its name, and nothing there reads it.
- **Part two, the option folders and the rest of `modules/`,** findings 42
  to 56, 120 and 134. No fault is left in it. The one hand-on kept is the
  pages' read shape, `SavedReminderListRead`, its reason beside it in the
  code (Claude's recommendation, Patrick agreed): the guard test keeps every
  page from naming the list's storage file.
  - A finding's own account of the code is checked before it is built on: finding
    45 said the engine already asked `optionsOfferedFor`, and it did not.
  - A new code file is brought to Patrick before it is made; the index has no home
    for code files. `modules/row-lines.ts` holds the lines a row shows that are made
    from the reminder itself (Patrick chose it).
  - Waiting on Patrick, from the checks of 45 and 48: a Weekly saved with a day
    and no time shows a blank when-line, not its weekday (Save never writes one);
    and the when-line shows a date where the kind's table says Save writes a
    picked date, Claude's chosen fact.
- **Part three, `constants/`,** findings 57 to 70 in eight pieces in the
  order Patrick approved, and 135 in a piece of its own. Still his to judge
  on the phone: the darker small headings and gray hint lettering on Light,
  at small print's 4.5 to 1 at Middle, with a test holding the condition.
- **Part four, `components/`,** findings 71 to 94, and 119, in seven pieces
  in the order Patrick approved. The three typed-date places now work one
  way, written and waiting for a build (Waiting to Be Built 8): a day of
  one's own is a row whose draft has its own Save, and the Save messages
  live in `components/save-messages.ts`. Decided and not written, a piece of
  its own: the card look typed out in Settings, Scheduled Reminders and the
  Log page folds onto the one `SettingCard`, later. Still his:
  how Home's title sitting a touch lower looks on the phone — put back
  if he dislikes it.
- **Part five, `app/`,** findings 95 to 118, in ten pieces in the order
  Patrick approved. What to try is Built & To Be Tested 22.

Before a part's findings are called checked, each one is searched across the
whole app and its sources are quoted from the file that says them. Each piece
is checked on the Mac and stops for his review; the phone build waits for
several. The test set runs 1078 of 1078.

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
buttons. Replace writes the reminder list as raw text in the list's own
turn, the same shape the typed dates' store now has for theirs; one shared
door could serve both, but the list's turn wraps every other setting in the
restore, so it is a piece of its own. The Edit page's own noon, where its picker opens for a new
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

**The drawing speed-up takes every component and hook in the app,** 83 of
them, asked of the tool itself over every file that draws. The code checker
does not show a piece the tool leaves for one of its own limits, so only
that run says whether a changed page is still taken.

**The code checker gives nothing over the whole project,** `npx eslint .`,
and no report is switched off by hand.

**The page check reads a list that Expo makes only when it is asked.** The
TypeScript check holds every page name the app sends someone to against
`.expo/types/router.d.ts`, which is not kept in git. A test,
`scheduler/tests/pagelist.test.ts`, fails when that list is behind the files
in `app/` and says how to make it. The design is under **How a page is sent
somewhere** in `docs/designed-implementation.md`.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
