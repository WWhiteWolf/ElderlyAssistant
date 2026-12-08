# Session rules — read before anything else

1. How Claude conducts itself lives in `Projects/CLAUDE.md`, at
   the root of the parent folder, which arrives on its own at
   every session start. None of it is repeated here — with one
   exception, which Patrick asked to stand in every rules file:

   > **Instead of spending my time and money on proving yourself
   > right, work much harder to understand what I tell you**
   > (Patrick, SA-17).

   This file arrives on its own too, whenever this project's
   folder is connected.

2. This project's opening read is `docs/handoff.md`, then
   `docs/index.md`, so every session knows what goes where before
   it writes anything (Patrick, #152-new). `docs/pending.txt` is Patrick's plain-language list
   and **is brought up to date at every update from now on**
   (his instruction, #31-new) — it is how he tracks the work,
   so it is never left for a later pass. `pending.txt` runs in
   Patrick's order: what is pending, then what is put off till
   later, then the history under **What is done**. A session
   reads down to that heading and stops; it reads only the top
   of the Done list when it adds a line (Patrick, #152-new).
   `docs/handoff-history.md` is opened only when something
   finished needs tracing.

   `docs/index.md` says what every file in `docs` and in
   `docs-ref` holds, and whether it is live or history. `docs`
   is the live desk. History, including the build sheets,
   lives in `docs-ref`. **Each line of the index says only the
   file's name, what goes into it, and what comes out of it. It
   carries no history** — not when a file was written, built,
   touched or retired (Patrick, #152-new; he has asked for this
   many times). A stale index is worse than none, so a file
   added, retired or renamed changes its line at the same
   refresh.

   **Before anything is written into `docs`, read the index for
   its home.**

   **`docs/in-flight.md` is the day's pad** (Patrick, #152-new).
   A line or two goes in as soon as something happens that the
   next session would go wrong without: a decision, a change
   built, a fault found, or something left open. Not the talk
   along the way. It is saved as it is written, so a sitting that
   ends suddenly loses nothing. At the close, what still matters
   moves to the handoff, the designs and the history, and the pad
   is cleared for the next sitting.

   `docs/reminder-shape.md` is the live engine detail. The
   designed implementation is the vocabulary for the whole app.

   **`docs/pending.docx` is the copy Patrick actually reads**,
   generated from the txt by `docs/make-pending-docx.py` and
   never hand-edited. The txt stays because plain text is what
   Claude can edit precisely; the Word copy is his. **A Word
   copy is what he wanted originally** — one existed at session
   0, was replaced by an rtf at #12-new, and is restored at
   #31-new at his word. `docs-ref/pending.rtf` is history and
   is not kept current.

   **The txt is Claude's and is kept up to date as things
   happen. The Word copy is Patrick's, made from the txt at the
   close of a session** (Patrick, #152-new, in place of his
   #31-new ruling that it was made only when he asked).
   `docs/check-docs.py` reports whether it differs
   from the txt, so a stale copy is visible rather than silent.
   That watching is the point: the first Word copy went missing
   unnoticed because this rule said there was none, and nothing
   was looking.

3. At a session start, ask Patrick whether the previous
   session's work was committed — he prefers being asked. Never
   pre-assert a commit in his voice. When he says he has
   committed, mark it committed at once; do not hedge or ask
   him to verify.

4. **Keeping the record** (settled with Patrick, #31-new, after
   half a dozen earlier attempts that did not hold). Every one
   of those attempts added, moved or removed a file, and a file
   does not change behaviour, which is why each one had to be
   done again. What follows are conditions, not ceremonies: a
   condition is either true or it is not, and `docs/check-docs.py`
   reports the three that can be machine-checked in one command.
   **A failing condition is not an instruction to act** — it is
   something to put in front of Patrick, who decides.

   - **A decision is written the moment it is made, in that turn.**
     Not saved for the end. Writing at the end is what loses things:
     a conversation gets compressed to its conclusion, so the
     headline survives and the reasoning and the open questions
     behind it do not. Patrick cannot be expected to remember at
     the end of a day what he decided at the start of it, and
     neither can a session. **A ruling needed every session goes
     into `docs/handoff.md` standing rulings; one needed only when its
     subject comes up goes into `docs/rulings.md`, under that subject.**
     **Design of the app goes
     into `docs/designed-implementation.md`. A specific task that is
     already done does not stay in the live handoff** (Patrick,
     #116-new).
   - **`handoff.md` holds live work, open questions, and the rulings
     needed every session, and stays under 400 lines.** Over that it
     stops being read whole and starts being skimmed, and what is
     being carried there is finished work.
   - **Nothing is deleted from `handoff.md` until it exists in
     `docs/handoff-history.md` or in `docs/designed-implementation.md`,
     as the case requires.** At #31-new a prune done on trust would
     have destroyed five whole sessions, none of which had ever been
     written into the history.
   - **Every session has an entry in `handoff-history.md`**, written
     at its close, **newest on top**. The new section goes above the
     rest, never under them and never above the Appendix. That is
     the one write the end of a session still owes, because the
     handoff is already current.
   - **The test for a block being pruned**: a specific task already
     done goes to history for the sitting and to the designed
     implementation for the design; a ruling that still governs
     stays in the handoff if it is needed every session, and goes to
     `docs/rulings.md` if not; undone or unanswered
     stays in where things stand and what is open. A block answering
     none of those is already gone.
   - **Write the condition, not the ceremony.** A rule that says
     what to perform does the work whether or not it is needed and
     fails silently the once it is skipped. A rule that says what
     must be true can be checked.

# Working notes for this project

- **The name is "Daily Reminders".** The store name, the purchase
  name, and the name in the app are those same words. The name under
  the icon is Daily Reminders. Apple would not take My Reminders
  (#139-new). Bare session numbers mean the old shared chain; this
  project's own chain is written "#1-new, #2-new, …". No old
  reference is ever edited.
- **Patrick's EAS build-and-submit steps**, in his own words,
  live at the end of `docs/publishing.md` under "Build steps".
- **TypeScript checks (npx tsc) are fine here.** Git never is —
  that rule lives in App-Docs.
- **The quiet files** — `docs/parked-items.md`,
  `docs/publishing.md`, `docs/roadmap.md` — are from before the
  transition (153 > 0). They stay in place, quiet until needed,
  and belong to no reading order. A change to one of them is
  noted in `docs/handoff.md` for the next one session only,
  then dropped.
