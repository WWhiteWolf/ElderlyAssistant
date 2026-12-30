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
build 128, is on the App Store. Version 1.2.0 stays off the App Store. The
App Store pages, pictures and build history are in `docs/connect-submit.md`.

**Build 155, from Expo's 58 set, is on his phone, and it carries the header
piece, the Home badges' fix and the sending of the App's log. Reminders Test,
the test clock build, is not on it: its Clock tests were run on 2026-12-26,
every one matched, and he deleted it from his phone that evening.** From April 2027 an
upload has to be built with the iOS 27 tools, which is that set; build 128,
from the 54 set, does not have to be replaced for it. What is on his phone
to try is Built & To Be Tested in `docs/pending.txt`, the Expo move's own
tries under its item 26. The first part of his design for New and Edit is
written on the Mac and is to be reworked, under On the Mac, Waiting to Be
Built. What is open is under **What is open** below.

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
- **Every piece written ends with its own closing check** (Patrick): the
  piece's work is read again against his criterion — no easier way over the
  better or best way; any question goes to the options or to him; the same
  thing in more than one place only when that is the best alternative — and
  the piece's report says what the check found, or that it found nothing. He
  may ask for the check again; the answer is a real second look, not a
  repeat of "nothing found".
- **A common practice is built as it is, not reinvented** (Patrick: "there is
  a common practice for this that I run into all the time. It should not need
  to be reinvented"). When he names a behaviour he meets everywhere, such as
  a page that must be finished before anything else, it is built whole, with
  what the installed parts already offer for it, and he is not walked through
  its cases one question at a time.
- **A build sheet is done only when the sitting after it can do the work
  from the sheet alone, reading nothing else** (Patrick). It carries the
  changes themselves, word for word, checked before it is called done.
  When Patrick is told a sheet is done, it is done, not half done.
- **One build sheet is one session** (Patrick). The session that writes a
  sheet ends with its close. The next sheet is not read or raised in it.
- **The road is told at the opening** (Patrick: "I was never made aware of
  how this would progress"). Before the work starts, a few plain lines say
  what the session will do, how it ends, and what he will have on his phone
  or Mac at the end.
- **A phone test is handed to him whole before it starts.** His words,
  running file A: "You did not tell me there are instructions in the
  reminder edit", and "I am getting tired of having to ask." What follows
  from them is Claude's shaping, not his wording: before the file is made
  or the first alert comes he has, in the chat, every test's steps, one
  line for each thing he does; where on the phone its instructions show, a
  test reminder's note being on its Edit page; and what to do with each
  test reminder when its test is over: delete it, keep it until a named
  time, or leave it alone. At his asking the steps are also a file he
  opens and follows, as `docs/merge-tests.md` is.
- **The tests are left out of the cleanup** (Patrick). They are not in the
  app, and how they are arranged is Claude's to choose. They are no finding,
  no piece of work and no question for him. Tests for new work are still
  written and run.
- **`docs/pending.txt` is his tracking list, not Claude's** (Patrick: "That
  file is for me to keep track of, not for you"). The index line is the rule:
  his plain-language list. Its sections are his: What's Next holds only what
  is next; Pending holds what is put off till later, the two large changes
  now; On the Mac, Waiting to Be Built holds what is written and waits for a
  build; and Built & To Be Tested holds what is on his phone to try. A piece written goes under
  Waiting to Be Built, and moves to Built & To Be Tested when its build is on
  his phone. Finding numbers, counts, file names and method have their own
  homes, and done work goes to What is done. Every sitting has its Done line.
- **His opener may name a What's Next item by its number**, as "Part 5" for
  What's Next 5.
- **When he asks what is next, the User's Guide rewrite and the medicines
  log are left out.** They are set aside for now, under Pending in
  `docs/pending.txt`; he knows about them and brings them up himself.
- **The testing is done once, on the finished app, which build 151 is**
  (Patrick: "I do not want to keep retesting"). The test set goes on through
  Replace from Backup and the results come back in the App's log. No second
  round is proposed; the Mac checks carry the proving of anything written
  after it. Before a phone test is laid out, each of its steps is held
  against what the earlier tests have already shown, in `docs/testing.md`,
  `docs/clock-tests.md` and the history, and only what is left is proposed.
  He had to ask how much of file C the Clock tests had already done; it was
  nearly all of it.
- **What is next is read from What's Next in `docs/pending.txt`, and
  nothing is called next, finished, or still his to say on the word of a
  document** (Patrick). Each item is checked against the code, the Done list,
  the history and `docs/rulings.md` before it is named; this handoff's open
  items are not that list, and go stale. An item that cannot be checked is
  said to be unchecked. He had been told the engine was finished, and it was
  not; a finding said a question was still his when he had already answered
  it.
- **An answer he has given for a like case covers the new one** (Patrick:
  "How many times have I been asked the same question about similar
  issue?"). Before a question goes to him, his answers for the other pages
  and parts are checked, and where one covers it he is told so, not asked.
- **A number he says in the chat may belong to either list.** He has What's
  Next and Built & To Be Tested in front of him at once. Which list he means
  is asked before anything is searched or said.
- **The model is his choice at each opening** (Patrick). The load, heavy or
  light, and the setting it wants are named before each piece, unasked. When
  a sitting has grown too long, it is said before the next piece is started.

## What is open in front of it

**The design document was held against the code, and is a little behind.**
His question, of `docs/designed-implementation.md`: "is the Design doc / file
falling behind?" On 2026-12-30 every part of it was read against the code on
the Mac, the unsaved-change piece included. Nearly all of it matched. Nothing
in the document or the code was changed, and nothing was run on the Mac or a
phone. It is What's Next 1 on his list. What is left:

- **Checking the work, in a fresh session.** He asked whether the check of the
  work against his rule belongs now or in a fresh session, was told a fresh
  one, and closed the session. Each line below is taken to the code again, not
  on trust.
- **Searched for what the document says of them, not read whole; whether they
  are read whole is his to say:** `scheduler/tree.ts`, `leadmoments.ts`,
  `reconcile.ts`, `remindersfor.ts` and the second half of `inputshape.ts`;
  the Holidays folder apart from its meaning's rules for Save and the New Year
  notice; the five options' pages; `constants/theme-colors.ts`; the Guide's
  words in `constants/user-guide.ts`; `components/SwipeDelete.tsx`; and the
  text-size build step in `plugins`. The Mac tests the document names were
  seen to exist, and were not read or run.
- **His to say, for each line: whether the document or the app is right.**
  None is decided. Then the document is brought in line.

The document and the code differ:

1. The old name. The document says Memory in six places: Saved-list boundary,
   New and Edit (twice), Banner housing, Settings, Backup. The warning in
   `components/ReadFailure.tsx` and the back-up question in
   `app/item-edit.tsx` say Daily Reminders.
2. The free month: "The fake date is out of the code." The date and its switch,
   off, are in `modules/purchase-standing.ts`.
3. Three ways: "none" is listed among the words for what Save writes for the
   time. `scheduler/inputshape.ts` has four words and no "none".
4. Three ways: three option bits are said to remain. The kinds' table in
   `scheduler/translators/translate.ts` has five more: lives on Daily, no
   from-line on Daily, asks the short snooze minutes, left off Calendar, the
   roomy form. Being pushed back is a code word there, not a bit.
5. Three ways: the list of live code words leaves out how long the Done tick
   and the missed line last, which the same table carries.
6. Calendar says Save from Edit goes to the item list and Back to the
   calendar. New and Edit says both go back to Calendar with its day open, and
   `app/item-edit.tsx` does that.
7. Daily on the shared list says the row's Snooze, the list and the alert all
   use `alertInFront`. In `scheduler/shown-on-date.ts` only the Mac tests call
   it; the three ask the same tree answer other ways.
8. Each kind, Quarterly: the day chips are "On Add". `app/item-edit.tsx` shows
   them on Edit as well.

The document is behind on where things stand:

9. What this spec is supposed to be: "What is written now is the
   reminder-pages piece." The document covers the whole app.
10. The free month says build 129 is on the iPhone, and that the Galaxy trial
    waits for the iPhone to be in the App Store.
11. Sending it from Feedback is marked "Written", with the letter and its file
    listed as not proved. He sent one on 2026-12-30 and the file came. The
    other three things listed there are his to say.

In the code and not in the document:

12. The test clock: `constants/app-clock.ts`, `modules/test-clock.ts`, its
    rows in `app/settings.tsx`, and the opening's wait in `app/_layout.tsx`.
13. An Android phone holds the app upright: `components/AppOrientation.tsx`
    and `app/_layout.tsx`.
14. A backup marked with another backup version than 3 is turned away, "Not a
    current backup": `modules/backup-file.ts`, `app/backup.tsx`. Which version
    older builds wrote was not checked.
15. Replace first finishes the day for the list that is there:
    `replaceWith` in `modules/backup-restore.ts`.
16. The App's log gets a line when a missed line is deleted:
    `deleteMissedTimes` in `modules/reminder-items.ts`.
17. Opening sequence does not name the App's log line, the read of the typed
    holiday dates, or the New Year notice after the missed-reminder notice:
    `completeOpening` in `scheduler/opening.ts`.
18. How an option is built: each option also names its saved fields that hold
    the app's own words, `appsOwnText` in `modules/options/option-shape.ts`.

Wording only:

19. New and Edit: Back Up Now "opens the existing Backup & Restore process".
    `app/item-edit.tsx` starts an Export at once, with no Backup page.
20. New and Edit: "Applied options show on the form." On Edit only.
21. Banner housing: the list under "The six registered sets" has a paragraph
    before it and a seventh bullet, on February 29. The six sets match
    `scheduler/banneractions.ts`.

**The files of test reminders are finished, and no test reminder is left
on his phone.** The morning of 2026-12-28 matched its steps, and the
results are in `docs/testing.md`. B6 and 1st Test are off his phone, at his
word on 2026-12-29. B6 showed as two lines on Scheduled Reminders, its moved
alert and its own next date, which is one reminder shown as the page is
designed to show it, and no fault. File C is not run.

**Built & To Be Tested holds only what no test has shown and he has not
said he tried.** Every line of it was held against the tests on 2026-12-28,
and the result is in `docs/testing.md`. What is left under each item is his
to try, or to say he already has; when he says a line works, it comes off
and goes to his Done line. Items 4, 7 and 9 have nothing left to try on
purpose and stay for the things each tells him; whether they come off is his
to say. Items 15 and 24 wait for the free month to end. Whether Test 7's
tick showed the morning after was never said, and Test 7 is off his phone.

**Sending the App's log from Feedback is on his phone, and he sent one.**
Its purpose, his: "The App Log can be employed by the user to email me
errors/problems/faults, so I can get them diagnosed and fixed." On 2026-12-30
the letter came with its file, and the file was held on the Mac against his
Export of the same morning: no name or note in it, every reminder whole, the
Settings and the phone's details there, a changed reminder kept as saved and
as it was. What is left to try is on his list under Built & To Be Tested 33,
taken from `docs-ref/build-sheets/build-sheet-send-app-log.md`, under "What
Patrick tries on his phone". How it is met is in
`docs/designed-implementation.md` under **The App's log**. Still his to say,
each on his list: the words written after he agreed to the drafts; the Mail
message's iPhone wording on an Android phone; whether each page's Log and the
order of the Home badges belong in the sent file, which a backup has and the
sent file does not; and the privacy page, which is What's Next 2.

**New and Edit are finished before anything else: his design, partly
written.** It is What's Next 3 on his list, and the design is in
`docs/designed-implementation.md` under **New and Edit**, with what is
written, what is not, and what is not settled. He asked for it to be done in
a fresh session. What the session writing it needs, read from the code on
2026-12-30 and not run on a phone:

- On the Mac, committed at his word, and not in a build: `components/LeavingUnsaved.tsx`, the stop on
  leaving and its pop-up of Leave and Stay; `formChangedSinceOpened` in
  `modules/assemble-form-item.ts`; the form's parts, the form as it opened and
  the guard in `app/item-edit.tsx`; `PopupWords` in
  `components/lettering.tsx`; and nine tests in
  `scheduler/tests/assembleform.test.ts`. The Mac tests pass and the type
  check is silent. None of it has been seen on a phone.
- The rework: the pop-up offers Leave and Save, with Save the form's own
  Save, and Stay goes. Claude's draft words, his to change: the title "Save
  Before Leaving?"; on Edit, "Your changes are not saved yet."; on New, "This
  reminder is not saved yet."
- Three things can put a page over Edit or clear it without a tap on Edit's
  own buttons: a tap on an alert's words, which opens the reminder's page on
  top, in `app/_layout.tsx`; the New Year notice's Enter dates, which opens
  Holiday Dates on top; and the payment notice's Back up, which opens Backup
  on top. The reminder's page has Home and no Back, and Home is two moves, in
  `components/PageFrame.tsx`. With a page over Edit, the guard as written
  would ask over the wrong page; under his design nothing opens over Edit.
- The payment notice's Back up button is his to say. The design's section on
  the free month says Backup stays available from that notice. "No Back up
  over Edit" was Claude's reading, listed for him and not changed by him, but
  the two were never put side by side for him.
- `modules/alert-showing.ts` already knows whether New or Edit is in view.
- A tap on an alert is written down as handled before its work is done, and
  only the last one is kept, in `scheduler/opening.ts`. A tap made to wait
  must not be lost if the phone closes the app while Edit is open.
- A late Done is taken as a late Done, in `modules/taps.ts`.
- Edit fills its form once and Save writes the reminder from that copy, so a
  Done, Snooze or Skip from an alert on the same reminder while Edit is open
  is written over by Save. With the alert's taps waiting, that way goes.
- His sentences on the alert, to be squared with him and not assumed: "The
  alert should time out and go off the screen while staying on the list to be
  pulled down and acted on"; then, asked what he wanted to see, "It should
  drop down, time out, and stay on the list"; then "I never said to change my
  earlier ruling." His ruling of 2026-12-13 stands: an alert does not drop
  down over New or Edit.

**His Weekly for Friday at noon carries an old word for Flexible.** It has
`weeklyTiming: 'flexible'` from an earlier build and no `flexible` switch, so
the app treats it as not Flexible, and the sent file X-es the old word out as
text it does not know, which is the file's rule working. He was told how to
turn Flexible on again; whether he has is his to say.

**Seen, not touched.** Expo's own check,
`npx expo install --check`, lists five parts one small step behind the set:
expo, expo-linking, expo-router, expo-sharing and expo-splash-screen. None is
one of the three new parts. He has been told.

**Daily Reminders has no privacy page of its own.** Read on 2026-12-29: the
store page says "Data Not Collected", and its privacy link goes to
`elyfont.com/privacy-policy.html`, which is the Mystery Clues Track Sheet
policy and says it covers that app only. He asked for a draft of a page for
Daily Reminders; it is in `docs/connect-submit.md` under **Privacy page, a
draft**, not approved, with the paragraph for the App's log button set
apart and four points that are his to say. The site's pages are not in
this project. The same day every page of elyfont.com was found closed
behind a Cloudflare sign-in that let no one through; he deleted that gate
and the site is open. The detail is in the Clues Tracker Sheet hand-off.

**Calendar is to show the holidays that are in play** (Patrick, 2026-12-27).
Nothing shows holidays on Calendar now. What "in play" takes in, and how a
holiday would look on the month, were not asked and are his to say. It is
Noted, Not Started 13 on his list.

**Whether an Appointment keeps the Holidays option is his to think over**
(Patrick: "I want to think more about whether I want to remove it or not").
It stays as it is, and he brings it up; it is Noted, Not Started 14. A
Birthday already offers no Holidays. The User's Guide inside the app still
says Appointments and Birthdays have Time zone and Holidays, which waits for
the guide rewrite.

**Delay 1 Month is to go by the date, not by 30 days** (Patrick, after B6
said January 26 where its own next date is January 27). It takes the place
of his answer of 2026-12-10. The app still moves it 30 days; the change is
not written, and is Noted, Not Started 12 on his list. Open for when it is
written: what a date that the next month does not have becomes; and a
Monthly delayed a month by date lands on its own next date, where the rule
as it stands has a waiting delay give way to the new one and the old one
called missed. That second point is read from the rule, not run.

**The header piece is on his phone to try.** It came in build 152. Home's title
drawn by the one header, the gear in the header's right corner, the face and
the greeting on the page under the Bridge, and the Bridge under the
Chalendar's band, so the bottom of the band sits at one place on every page.
To try: open each page in turn and watch the bottom of the header stay put;
tap the gear; turn the phone on Home and on Chalendar. It is Built & To Be
Tested 32.

**The Clock tests are done, and Reminders Test is off his phone.** The
follow-along, `docs/clock-tests.md`, stays as the record of what was run,
and as the lines to run again on a new Reminders Test build. The tool is let
in at Apple with a team key from App Store Connect, not the Apple ID, whose
sign-in in the tool has been broken since 2026-12-23; the key, its file's
place and the build's lines are in `docs/connect-submit.md`.

**Seen once in the Clock tests, not a fault yet.** Two reminders named
Clock 4 were on Monthly, where one was made. The app makes one reminder for
each opening of the New page, so the page was opened twice; whether a
second tap or the app did it is not known. He had forgotten the name, been
told "Missing Name", typed it and saved. If it is seen again, the App's log
in a backup shows each reminder made and when.

**A fault in Reminders Test waits for its fix.** Save in the Test Clock
window sets the clock, and he confirmed it on the phone; it is Noted, Not
Started 11 on his list. The row on Settings
keeps the words and time the page first drew, and the Back to the phone's
time row stays hidden, because the drawing speed-up cannot see the clock
change; leaving Settings and coming back shows both right. The fix is in
`app/settings.tsx`, is not written, and needs a new Reminders Test build.
The follow-along carries the one more step it costs.

**Claude's to add, not yet written:** a fourth condition for
`docs/check-docs.py`, that every sitting in the history has a Done line in
`pending.txt`, so a gap of several sittings shows itself.

**Also waiting, not placed in the order.**
- `docs/options.md` compared with `docs/reminder-shape.md` and
  `docs/designed-implementation.md`, for passages that could drift into a
  conflict, as the two design documents were with each other.
- Approved words quoted in the design documents. His ruling, in
  `docs/rulings.md`, is that they live in the code only and the design points
  to them. Only the typed-dates passage in `docs/options.md` is brought in
  line; the other design documents are not yet searched.
- `docs/spec-pages.md` and `docs/rfc-eval.md` still describe the old set of
  pages, One Time and Extended among them. Whether each is brought in line or
  retired to `docs-ref` is not decided.
- Whether a Replace or a Merge that fails leaves its reason in the App's log,
  as a sending and an Export now do. Not looked at.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.
