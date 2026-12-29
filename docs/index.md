# Where the Memory documents live

One line per file: its name, what goes into it, and what comes out of
it. No history. A file added, retired, or renamed changes its line at
the same time. If there is no home here for a thing, ask Patrick. Do
not invent one.

The opening read is `handoff.md`, then this file. Before anything is
written into `docs`, find its home here. `pending.txt` is read down to
**What is done** and no further.

`docs` is the live desk. `docs-ref` holds history, including the build
sheets.

## The desk — in `docs`

- **`handoff.md`** — In: where the work stands, what is open, and only the standing rulings needed every session. Out: the opening read for every session.
- **`rulings.md`** — In: the standing rulings needed only when their subject comes up, sorted by subject; a new one goes under its subject. Out: checked before working on that subject.
- **`in-flight.md`** — In: a line or two as each thing happens in a sitting. Out: what moves to the handoff, the designs, and the history at the close; then it is cleared.
- **`pending.txt`** — In: Patrick's plain-language list, kept up to date by Claude as things happen: what is pending, what is put off till later, then what is done. Out: `pending.docx`.
- **`pending.docx`** — In: made from `pending.txt` at the close, never hand-edited. Out: the copy Patrick reads.
- **`make-pending-docx.py`** — In: `pending.txt`. Out: `pending.docx`. Run `python3 docs/make-pending-docx.py`.
- **`check-docs.py`** — In: the docs. Out: a report on the record. It changes nothing. Run `python3 docs/check-docs.py`.
- **`guide-changes.md`** — In: changes the User's Guide still needs, gathered as other changes are decided. Out: the guide edits, made together in `user-guide.md` and the in-app copy.
- **`user-guide.md`** — In: the words of the Settings User's Guide and the Helper pop-ups. Out: the in-app copies, which agree with it; a Mac test fails when the Guide's own words differ from the app's copy.
- **`Memory features.docx`** — In: what the app is and does. Out: the substance of the store description.
- **`testing.md`** — In: what testing has covered and will cover. Out: `testing.docx`.
- **`testing.docx`** — In: made from `testing.md` when Patrick asks, Arial at 14 point, headings in bold, never hand-edited. Out: the copy Patrick reads.
- **`clock-tests.md`** — In: Patrick's follow-along for the Clock tests in Reminders Test: ten parts in date order, each line one thing to tap or one thing to see, every line checked against the app's code. Out: what he follows on his phone when the Clock tests are run; a line the phone does not match is a fault to write down.
- **`merge-tests.md`** — In: Patrick's follow-along for file B of the Merge files and the two tests made by hand, C1 and C5: parts by the clock for the day of the Merge and the morning after, each line one thing to tap or one thing to see, every line run through the app's code. Out: what he follows on his phone when file B is run; a line the phone does not match is a fault to write down.
- **`rfc-eval.md`** — In: the app weighed against RFC 5545 and RFC 8984. Out: reference for calendar-standard questions.
- **`code-analysis.md`** — In: the shortcuts found by reading the code against the design, part by part, each with its place and the better way. Out: what Patrick chooses the fixes from.
- **`fault-origins.md`** — In: where each problem behind the fixes waiting on the Mac came from, traced in the git history and by running older copies of the engine, with how to make the run again. Out: whether the fixing is breaking things, and the starting point for checking each Mac fix.

## Live design — in `docs`

- **`reminder-shape.md`** — In: the engine's design: its four pieces, the decision tree, and how each kind behaves. Out: what engine work is built from. It wins where documents disagree.
- **`designed-implementation.md`** — In: the whole app's design and its vocabulary. Out: what a sitting builds from without asking Patrick a design question.
- **`spec-pages.md`** — In: the spec for the reminder pages. Out: what page work is built from.
- **`options.md`** — In: the Options redesign, its reason, what is decided, what is planned, and what is open, holidays included. Out: what Options work is built from.
- **`holidays.md`** — In: each state's own holidays, and the customary and religious lists, each tagged fixed, formula, or table. Out: the lists Options chooses from.

## History — in `docs`

- **`handoff-history.md`** — In: one entry per sitting, written at its close, newest on top. Out: the trace when something finished needs looking into. Never read whole; its headings are its index.
- **`automated-test-load.md`** — In: the design of the temporary test load, no longer in the app. Out: tracing only.
- **`test-load-sitting.md`** — In: Patrick's follow-along for that load. Out: tracing only.
- **`outside-review.md`** — In: Grok's reading of the reminder code, each point marked true or not. Out: tracing only.
- **`grok-review-2026-09-05.md`** — In: Grok 4.6 High's read-only review of the live app. Out: tracing only.

## Quiet — in `docs`

Opened only when needed.

- **`connect-submit.md`** — In: the App Store Connect journey, beginning to end, with Patrick's own EAS build-and-submit commands and his answers to their prompts, and the draft of the Daily Reminders privacy page. Out: what to follow instead of Apple's missing-items list, and where his build steps are.
- **`expo-awards.md`** — In: the Expo App Awards form and its words. Out: reference only.

## Reference and retired — in `docs-ref`

- **`chalendar.md`** — In: the RFC note and the calendar page picture. Out: reference for `build-sheet-chalendar.md`.
- **`easiest-and-best.md`** — In: a retired sitting brief. Out: nothing; not needed.
- **`pending.rtf`** — In: an old reading copy, not kept current. Out: nothing; do not edit.
- **`clock-places.md`** — In: the old list of where the app asked the phone's clock, not kept current; the app asks it in one place now, `constants/app-clock.ts`. Out: tracing only; do not edit.
- **`parked-items.md`** — In: the old backlog of deferred work, not kept current. Out: tracing only; do not edit.
- **`roadmap.md`** — In: the old step-back milestones and tool list, not kept current. Out: tracing only; do not edit.

## The test sets — in `docs-ref`

- **`make-test-set.ts`** — In: the moment the set will be loaded, typed on the command line, and the name of a Merge set, or none for the Replace set. Out: that set's file, and a printed line per reminder with the times the engine says it speaks. Run `node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-22 21:00"` or `… "2026-12-23 19:00" evening-one`.
- **`test-set.json`** — In: made by `make-test-set.ts`, never hand-edited. Out: the backup file Patrick loads on his phone with Replace from Backup, for the test no Mac check covers.
- **`merge-evening-one.json`**, **`merge-evening-two.json`**, **`merge-coming-days.json`** — In: made by `make-test-set.ts`, never hand-edited. Out: the files Patrick brings onto his phone with Merge from Backup, for the same-evening tests under Built & To Be Tested, his real reminders kept.

## Build sheets — in `docs-ref/build-sheets`

In: one piece of work each, carrying its own answers. Out: the record of what was built and why. History, not the road, except where a line says a session starts there.

- **`build-sheet.md`** — the three shape files.
- **`build-sheet-daily.md`** — Daily, and the one list.
- **`build-sheet-pages.md`** — Weekly through Options, and + Add.
- **`build-sheet-automated-load.md`** — the test-load job.
- **`build-sheet-translator-myday.md`** — the My Day translator.
- **`build-sheet-translator-pets.md`** — the Pets translator.
- **`build-sheet-translator-table.md`** — the one translator and its table.
- **`build-sheet-translator-myweek.md`** — a withdrawn sheet, kept as evidence only.
- **`build-sheet-lead-moments.md`** — lead moments.
- **`build-sheet-optional-date.md`** — a To-Do with no date and no time.
- **`build-sheet-input-page.md`** — the one Input page, a plan that was dropped.
- **`build-sheet-chalendar.md`** — the calendar page.
- **`build-sheet-where-helper.md`** — the Where? helper from Home and the calendar.
- **`build-sheet-calendar-fire-time.md`** — 24-hour fire time on the calendar day list.
- **`build-sheet-notification-names.md`** — current source and category names through the notification road.
- **`build-sheet-cleanup.md`** — leftover cleanup.
- **`build-sheet-one-door.md`** — one apply-then-schedule door.
- **`build-sheet-birthdays.md`** — the Birthdays page.
- **`build-sheet-banner-housing.md`** — banner housing onto the bits.
- **`build-sheet-table-doors.md`** — Done as the three-word code, exclusive groups as one group, the Quarterly step on the table, and the row and banner reading the button set.
- **`build-sheet-save-form.md`** — the save form writing from the table.
- **`build-sheet-designed-machine.md`** — one banner-action machine and One Time Delay; one opening sequence for the missed-reminder popup; the Options, Weekly Done, and saved-list boundaries.
- **`build-sheet-decision-tree.md`** — the decision tree: the design carried whole, where today's answers live by file and line, and its pieces in order. Out: a session building the tree starts here instead of the full reads.
- **`build-sheet-one-time.md`** — One Time coming out of Daily: the decisions, where the code stands, and its three steps in order. Out: a session building it starts here.
- **`build-sheet-options.md`** — the Options redesign, holidays included: the decisions, where the code stands, its steps in order, and its open questions. Out: a session building it starts here.
- **`build-sheet-options-plugin.md`** — Options made plug-in, each option going in or coming out whole: the aim, the proposed shape, where the code stands, its steps in order, and its open questions. Out: a session building it starts here.
- **`build-sheet-one-home-design-docs.md`** — one home for each passage the engine's design and the app's design both carry: every edit word for word, what was checked against the code, what it does not cover, the steps, the script that applies the edits, and the comparison script. Out: a session doing it starts here and reads nothing else.
- **`build-sheet-app-log.md`** — the App's log: the decisions, the line shapes, how it is saved, every change word for word, the put-back, and the tests to prove. Out: the session building the log starts here and reads nothing else.
- **`build-sheet-test-clock.md`** — the test clock build, a second copy of the app whose clock Patrick sets, for the long-run and mid-run tests: the decisions, every change word for word, the second app's build settings, the Mac check, and the phone tests by item. Out: the session building it starts here and reads nothing else.
- **`build-sheet-send-app-log.md`** — sending the App's log from Feedback: the decisions, what the person sees, what the file holds, the three Expo parts to install, every change word for word in blocks a script applies, the script, the Mac checks, the words still to be approved, what Patrick tries on his phone, and the record to bring current. Out: the session writing the code starts here and reads nothing else.
- **`build-sheet-merge-files.md`** — the three Merge files of test reminders for the same-evening tests, his real reminders kept: the decisions, what each file holds, the test-set script whole, the Mac check whole, the index lines, and what Patrick does with each file. Out: the session building them starts here and reads nothing else.

## Elsewhere

- **`reminder-shape.drawio`** and **`reminder-shape.png`** — the drawing and the picture of the reminder path. They live at `Projects/Reminder Engine/docs-ref/`.
- **`Publishing-Strategy.docx`** — In: the publishing and business picture for all of Patrick's apps. Out: the north star for publishing sessions. It lives in `Projects/App-Docs/`.
- **`master-handoff.md`** — In: where every project stands, one line of status each, what is true across them all, and the loose ends belonging to no project; this project's line is brought current at its docs refresh. Out: the opening read for a session whose goal is outside the projects. It lives in `Projects/App-Docs/`.
