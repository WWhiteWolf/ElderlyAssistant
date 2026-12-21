# In flight — the day's pad

A line or two goes in as soon as something happens that the next session
would go wrong without: a decision, a change built, a fault found, or
something left open. Not the talk along the way. At the close, what still
matters moves to the handoff, the designs, and the history, and this pad is
cleared for the next sitting.

## FIRST, FOR THE NEXT SITTING: two records are out of date

Patrick's word: these were left for the next sitting rather than done at the
close. Ask him for a go before changing either file. Everything else is
current — the hand-off, `pending.txt`, `pending.docx`, `rulings.md`, and
`check-docs.py` passes all three conditions.

Both are wrong for the same reason: they were written before he had finding
111 fixed and the test backup file made, which were the last two pieces of the
sitting.

1. **`App-Docs/master-handoff.md`**, the Daily Reminders entry. It says "8
   open — 26, 67, 70, 84, 93, 111, 115 and 124, of which only 111 and 84 wait
   on Patrick." It is now **7 open — 26, 67, 70, 84, 93, 115 and 124**, and
   **only 84** waits on him. It also says nothing about the one piece now
   waiting for a build.
2. **`docs/handoff-history.md`**, the 249-new entry only. Do not touch any
   older entry. Three things in it:
   - the open list, which names the eight including 111 — now seven;
   - its closing paragraph, which says "nothing is waiting for a build", "8
     open", "111 and 84 waiting on his word", and line counts of 291 for the
     hand-off and 2,056 for `pending.txt`. Finding 111's last part now waits
     for a build as Pending 23; the hand-off is 292 lines and `pending.txt`
     is 2,077;
   - and two whole pieces missing from the entry, each described further down
     this pad: **finding 111's last part written**, and **the test backup
     file written and proved**. They were the sitting's only code and its only
     deliverable, so the entry does not yet record what the day produced.

Once those two are right, the rest of this pad has reached the hand-off, the
designs and the history, and the pad can be cleared.

- **Patrick's decision: one word, one meaning for "build".** A build is only
  the numbered thing EAS makes, that goes on the phone or to the App Store,
  and he starts it. What Claude does with the code is a piece, and a piece is
  written, never built. He asked for it because one word doing both jobs made
  the replies hard to follow. What Claude writes in words rather than in code
  is a draft, and it is drafted (his decision). All three words are in rule 19
  of `Projects/CLAUDE.md`, at his word, as the first of that rule's bullets.
  **The words are for what comes next only; no history is edited to match
  them** (his decision). Brought in line: rule 19's own "After a build step"
  and "A build report" now read "After a piece" and "A piece's report"; this
  hand-off's closing-check ruling now reads "Every piece written" and "the
  piece's report"; and the master hand-off's note on that ruling reads "A
  piece's report". The finished-work lines saying "built on the Mac" are
  history and stay as they are.
- **Build 144 is on his phone**, carrying Pending 13 to 22 — parts two, three,
  four and five of the code analysis. `pending.txt` is brought current for it:
  the What's Next opening line, Pending 1, and items 13 to 22, which now read
  "On your phone in build 144" in place of "Built on the Mac; it needs a new
  build". Nothing is tried on the phone yet. The hand-off still says build 142
  throughout; it waits for the docs refresh and its own go.
- **What's Next 6, the code analysis, is rewritten for all five parts being
  done** (at his word). It went from about two hundred lines of
  sitting-by-sitting narrative to about sixty: the five parts each in a line,
  the faults it used to carry as still going wrong now named as fixed and on
  the phone, and what is left gathered in one place. The per-piece story is
  not lost — it is in What is done and in `handoff-history.md`.
- **What's Next and Pending are trimmed to what is not done** (at his word).
  `pending.txt` went from 2,291 lines to 2,062. Done lines 315 to 321 were
  written first, for sittings 242-new to 248-new, which had none; nothing was
  cut before its sitting had its line. What's Next lost item 8, the app's own
  log, which is built and on the phone, and items 9 to 11 became 8 to 10 — the
  hand-off's two references were corrected with them. Pending items 13 to 22
  were cut to the shape of 2 to 12: heading, which build, what he will see,
  and the steps to try. The Pending header no longer says the items wait on a
  build; it says they are on the phone and what is left of each is trying it.
  `pending.docx` is remade and `check-docs.py` passes all three conditions.
- **The "Decisions to make when you're ready" section is taken out** (at his
  word, asked first). Its one item was the dark startup flash, finding 61,
  which is fixed and on the phone under Pending 19, so the section was spent.
  Nothing outside the history refers to it.
- **The eight open findings are named, and they reconcile with the record's
  own count.** They are 26, 67, 70, 84, 93, 111, 115 and 124, and they are
  written out in What's Next 6 of `pending.txt`. The method: a finished
  finding says "Fixed, on the Mac." in its heading, a part-finished one says
  "Fixed … but for …". Counting the headings gives 109 fixed outright, plus 1
  dropped, 2 gone with the Time zone option, 95 settled, 3 built and 43
  finished — 114 finished, matching the hand-off; 1 withdrawn (121); 11 about
  the tests (20, 30 to 38, 59); and the 8 above. 134 in all.
  Of the eight, 124 is open only in the count: its remainder, the One Time
  turn, stays by Patrick's decision.
- **Finding 111's last part is written on the Mac** (at his word), the one
  thing now waiting for a build, recorded as Pending 23. It had been held as
  his decision; he asked what the app's routine already is, and it has one —
  the control looks normal, and tapping it raises the payment notice through
  the one door `addingAndChangingWaits`, which both checks and raises it.
  Backup's Replace and Merge use it, and so do the list page's two routes into
  the form. `openItem` in `app/calendar.tsx` and `openForm` in `app/helper.tsx`
  were the only routes that skipped it, which is why the form flashed there;
  both now call it. Searched across the whole app: those four are every route
  into the form. Edit keeps its own check, since it can be reached directly.
  No Mac test: the tests do not stand in for the router in a page file, so the
  phone tries it, once his free month is over. TypeScript silent, 1047 of 1047.
  **The lesson:** the finding said it was his to say, and the app had already
  settled it. A finding's claim about what needs deciding is checked the same
  way its claim about the code is.
- **The test backup file is written and proved** (at his word). Nine
  reminders, one for each page that stays, aimed at what no check covers: an
  alert answered with the app closed, a Snooze from an alert, Done tapped days
  ahead, a holiday move by a day of his own that is neither Christmas nor New
  Year, an Appointment's OK-only early reminders with the Coming up line, and
  a Birthday's early reminder. Each carries a note in the app saying what to do
  with it. It carries **only** `reminder_items`: every Setting is left out on
  purpose, so Replace leaves his name, colours, times, typed holiday dates,
  Home arrangement and logs exactly as they are. Written by the app's own
  `backupFileText`, so the format cannot drift, and proved by reading it back
  through `readBackup` and asking `remindersFor` what it would arm: 9 kept, 0
  left out, 9 alerts wanted, at the intended moments.
  **The closing check found two faults in Claude's own work, both fixed**: the
  Weekly had no weekday — a Weekly keeps it in `day` — so it never armed, and
  with no weekday it was not even offered the missed-reminder answer, which is
  finding 45's behaviour showing itself; and the Done-ahead Monthly had landed
  on Christmas Day, where the holiday machinery would have muddled a test that
  is not about it, so it moved to six days out.
  **Still open and his to say:** where the file lives. It is in the session
  scratchpad, which a reboot clears, and the generator with it. The times are
  worked out from the moment the generator runs, so the set must be made again
  shortly before he loads it, or the first four will already have passed.
  Keeping the generator means a new code file, which is his to approve.
- **The hand-off is brought current for build 144 and all five parts** (at his
  word). It went from 400 lines, its own cap, to 323. Out: the "waiting for
  the next build" block, the list of what build 142 carried that 141 did not,
  and the per-finding accounts inside the five part summaries — all of it in
  `handoff-history.md` and under Pending in `pending.txt`. In: build 144
  carrying everything, the eight open findings named and sorted by what each
  waits on, and each part reduced to its finding range and what it left
  behind. Kept deliberately: every "not placed" and "waiting on Patrick" item
  inside the parts. The master hand-off's entry for this project is brought
  current with it, at 249-new.
- **Three finished blocks cut from the hand-off** (at his word), now 314 lines.
  Out: the three decisions settled on 2026-12-18, which are in the history; the
  account of where his concern about the fixing was answered; and the app's own
  log's sheet, design and purpose. Kept out of those blocks, because they still
  govern or are still open: his leave to read git having ended, and the two
  things the phone has to try for the log.
- **Two rulings were nearly cut as spent, and he caught it.** "The fixes go
  part by part" and "a finding is searched across the whole app before it is
  called checked" say how work is done, not which work. Eight findings are open
  across four parts, so both still govern. They stay. The lesson: a ruling is
  not over because one job it governed is.
- **Five rulings moved from the hand-off to `rulings.md`** (at his word),
  written there first and only then cut. Under the reminders and the engine:
  the closed-app notice's thread name, and the two exceptions to "do not worry
  about past saves". Under publishing: installing each Expo step fresh. Under
  scrapped: Birthdays not showing the age, and not rebuilding the protection
  for a Replace cut off partway. The hand-off keeps "do not worry about past
  saves" itself and points at its exceptions. The hand-off is 291 lines,
  `rulings.md` 228.
- **`docs/publishing.md` is gone, and its pointers are corrected** (at his
  word). This project's `CLAUDE.md` named it twice and `docs/index.md` once;
  the file is nowhere in the project. His EAS build-and-submit commands
  survive, with his own answers to their prompts, in `docs/connect-submit.md`,
  so all three pointers now lead there or were dropped. The quiet-file note
  about `publishing.md` went with it. Nothing was lost: the commands were the
  only thing those pointers promised.
- **The checks before the next build are clean.** `npx tsc` prints nothing,
  and the test set runs 1047 of 1047 on the committed code.
