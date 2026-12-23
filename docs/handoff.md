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
in `docs/pending.txt`. Nothing waits for a build. Build 144 was in daily use
with nothing new looking wrong; 147, 150 and 151 have their tries under Built
& To Be Tested.

**The test set is made.** It is `docs-ref/test-set.json`, written by
`docs-ref/make-test-set.ts` for the moment it is loaded, so its times are
counted from then: seven reminders built by the Save form's own code and a
Bucket List line, the list alone, so the phone's own settings and logs stay.
Its Mac check is `scheduler/tests/testset.test.ts`. What he does with each
reminder, that evening and the next morning, is under What's Next 1 in
`docs/pending.txt`. He loaded it at about 7:40 PM on 2026-12-22, onto the
emptied phone with build 151: the question named Hawaii as the one line left
out, and Replace finished. The alerts were to come from 8:20 to 10:00 PM, with
the midnight roll after them. He brings the exported backup, with the App's
log, the next day; the next session asks him what he saw before reading
anything. The large changes, the User's Guide
rewrite and the medicines log, are set aside for now, under Pending in
`docs/pending.txt`.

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

**The test set's results are to be read.** When he brings the exported
backup: each test reminder's lines in the App's log, by its id, `test-1` to
`test-7`, with whether each tap came from an alert or a page; the midnight
roll's missed line for `test-4` and for nothing else; and what he saw on the
phone, asked of him. The set does not cover a move off one of the listed
holidays other than New Year's and Christmas, or the pages, which his daily
use carries.

**His to judge on the phone:** how Home's title looks sitting a touch lower,
where every page's sits. Put back if he dislikes it.

**Built & To Be Tested's items 1 to 22 are not yet cleaned.** They still
carry lines written for Claude, and two of them, 17 and 21, have nothing to
try. It waits for his word.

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
