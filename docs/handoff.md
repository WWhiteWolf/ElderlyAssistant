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

**Expo has a deadline, and the move is on his phone.** Build 128 was built
with the iOS 26 tools, on Expo's 54 set. From April 2027 an upload has to
be built with the iOS 27 tools, which is Expo's 58 set. Build 151, from the
58 set, is on his iPhone; the move's own tries are under Built & To Be Tested
34 in `docs/pending.txt`. Build 128 does not have to be replaced for it.

**Expo goes up one version at a time, in a session of its own.** Expo
matches the Xcode to each. He tries each one on his phone before the next.
Each step is installed fresh, with every npm check on, under the ruling in
`docs/rulings.md`, and may need the text-size patch fitted again; it fitted
58 unchanged. A fresh install reports advisories inside Expo's own build
tools, none in code that goes on the phone; npm's offered fixes are
downgrades and are not taken.

**Build 151 is on his phone, installed fresh.** On 2026-12-22 he deleted the
app and installed 151 on the emptied phone. It carries everything written:
the three pieces that had waited, every rounded card drawn by the one `Card`
in `components/Card.tsx`, the App's log taking in every save and every failed
save, and the Bucket List page off the app, are Built & To Be Tested 37 to 39
in `docs/pending.txt`. One piece waits for a build: Home and the Chalendar
page brought to the one header, Waiting to Be Built 1 in `docs/pending.txt`,
under his ruling in `docs/rulings.md` that every page opens with the one
header, at one height and in one band. Build 144 was in daily use with
nothing new looking wrong; 147, 150 and 151 have their tries under Built & To
Be Tested.

**The test set has run, and the app passed it.** On the evening of
2026-12-22 and the morning after, every alert came at its set time and each
of the seven reminders did what the design says; what it covered and found is
in `docs/testing.md`. Replace and Merge were tried on the phone the same day,
with his real backup and the exports, and did as designed. What is left of it
is on his list, What's Next 1 in `docs/pending.txt`: Test 7's tick looked at
the next morning, and the test reminders deleted when he is done with them.
What is still to be tried, and the two ways of trying it, are under **What
is open** below.
The large changes, the User's Guide rewrite and the medicines log, are set
aside for now, under Pending in `docs/pending.txt`.

**The code analysis is finished, the leads it noted included.** Its
findings, its method and its record are in `docs/code-analysis.md`, and none
is open. The test count is in `docs/testing.md`.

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
- **A build sheet is done only when the sitting after it can do the work
  from the sheet alone, reading nothing else** (Patrick). It carries the
  changes themselves, word for word, checked before it is called done.
  When Patrick is told a sheet is done, it is done, not half done.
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
  after it.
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

**The header piece waits for a build.** Home's title drawn by the one
header, the gear in the header's right corner, the face and the greeting on
the page under the Bridge, and the Bridge under the Chalendar's band, so the
bottom of the band sits at one place on every page. To try on the phone once
it is built: open each page in turn and watch the bottom of the header stay
put; tap the gear; turn the phone on Home and on Chalendar.

**Built & To Be Tested's items 1 to 22 are to be rewritten around the two
ways of trying them, and that is the next piece.** The ways are settled and
written as build sheets. The same-evening lines, which need an alert to
arrive, use three Merge files of test reminders, A1 to C8, brought in with
Merge from Backup so his real reminders stay: `build-sheet-merge-files.md`.
The long-run and mid-run lines, the leap year, the spring clock change, a
month away, a week-old backup, use a test clock build, a second app on his
phone named Reminders Test whose clock he sets: `build-sheet-test-clock.md`.
Both sheets are in `docs-ref/build-sheets` and are done; neither is built.
In the cleanup, each item names the test reminders it uses and what he
sees; the lines proved on 2026-12-22 go to What is done; items 15, 17 and
20 have nothing to try. The banners are not tested in the test build, and
it hands the phone its alerts as the real app does (his word).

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

The other noted items, and the tester's join link, are on
`docs/pending.txt`.
