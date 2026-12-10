# In flight — the day's pad

A line or two goes in as soon as something happens that the next session
would go wrong without: a decision, a change built, a fault found, or
something left open. Not the talk along the way. At the close, what still
matters moves to the handoff, the designs, and the history, and this pad is
cleared for the next sitting.

- **Decided: the Time zone option is dropped.** Patrick's reason: two
  people use the app, nobody uses the option, and it is not worth the
  trouble it carries. Every reminder follows the phone.
- **Built on the Mac: the Time zone option is out.** Its folder, its lines
  on the two lists, its saved fields, its name on the kinds' table, the
  engine's zone arithmetic and its tests. The design documents are brought
  into line, and the User's Guide change waits in `docs/guide-changes.md`.
  The TypeScript check is clean and 739 tests pass, 13 fewer: the option's
  own tests and the zone tests of the engine and the translator.
- **What goes with it.** Finding 2 in `docs/code-analysis.md` is met by the
  dropping and is not fixed on its own. Taking Time zone off Birthdays,
  decided earlier and not built, is no longer needed.
- **Decided with it: nothing is built to take a saved zone off existing
  reminders.** Nobody has one, so there is nothing in use to look after.
- **Still open inside the dropping:** whether the engine's calendar
  hand-off in `scheduler/leadmoments.ts` comes out as well. Every calendar
  sum there is told which calendar to use, and one calendar is left. A
  piece of its own, after Patrick's review of the dropping.
- **Found, and Patrick's to decide:** the design already has a place for
  saved fields nothing writes any more, `dropRetiredFields` in
  `scheduler/translators/translate.ts`, run by Save and Restore. The two
  zone fields are not on it, by the decision above, so a reminder that has
  a saved zone keeps it and nothing reads it. He asked what was
  recommended: to put the two fields on that list. He did not answer, so
  it is not decided and not built. The piece is written out in
  `docs/handoff.md`.
- **Finding 3, the saved day, was read for its fix and not fixed.** What
  the read found, the proposed better way, and the two questions waiting
  for Patrick are under finding 3 in `docs/code-analysis.md`. The first
  question, what is done with the two days the notice saves, was asked and
  not answered.
- **Not reviewed:** Patrick has not reviewed the Time zone drop.
- **The sitting ended early, without its close,** to save Patrick's model
  allowance; it ran on Fable 5.2 on extra high. Still owed: the entry in
  `docs/handoff-history.md`, written from this pad before the pad is
  cleared; `docs/pending.docx` made again from the text; and `docs/check-docs.py`.
  The master handoff is brought up to date. The order of
  what comes next is at the top of "What is open" in `docs/handoff.md`.
