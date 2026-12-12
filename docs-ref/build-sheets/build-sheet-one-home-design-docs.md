# Build sheet — one home for what the two design documents share (207-new)

Self-contained. A sitting doing this work starts here instead of the full
reads. It carries the aim, what was found, which copy is right where they
differ, what was not yet read side by side, and the steps in order. It
changes documents only; no code and no tests change.

## The aim

Patrick's rule: the same thing is not done in more than one place unless it
is absolutely necessary. The engine's design, `docs/reminder-shape.md`, and
the app's design, `docs/designed-implementation.md`, carry the same
passages, and the copies have drifted apart: every later change was made to
one copy and not the other. **Neither copy is the current one.** Each is out
of date in places where the other is right, so the rule that the engine
document wins where they disagree cannot be applied blindly.

When it is done, every passage is written once, in its one home, with the
current words, and the other document points to it.

## Where a passage belongs

By the index (`docs/index.md`):
- How the reminders behave goes in the engine document: the decision
  tree's rulings, missed lines, Done, Skip, snoozes, the ticks, each kind's
  behaviour.
- The whole app's vocabulary, its pages, buttons and forms, stays in the
  app document.

Where a passage moves, the app document keeps one line pointing to its
heading in the engine document.

## What was found (207-new)

Found by a word-by-word comparison of the two documents, paragraph by
paragraph, then the differing passages read side by side. The doubtful
points were checked against the code and the later rulings. Line numbers
are as read on 2026-12-11 and will drift; the bold titles are the anchors.
The comparison script is at the end of this sheet, to be run again.

### 1. The long shared run: the rulings on missed reminders and Done

In the engine document under "The decision tree", from **Not done, after
its day** to **How long the Done tick stays**, about lines 375 to 636. In
the app document under "Daily on the shared list", the same titles, about
lines 668 to 881. Its passages:

- **Not done, after its day**, and the kind-by-kind list under it: Daily,
  Appointments, Weekly to Yearly, Birthdays, Bucket List
- **Keep or clear**, and its four answers: Hold it until I delete it;
  Hold it until the next one comes, then let it go; The missed line stays
  a short while; Drop it
- **Seven misses, then one**
- **Undo after Done**
- **The record of missed days**
- The paragraph that begins "A reminder with no time never reminds", with
  the If it is missed question's history and its words
- **Ahead-of-time reminders**, with its five points
- The paragraph that begins "A listing with no time is not a reminder"
- **Done marks the one you tapped it on**
- **One live firing**
- **A late Done is taken, not missed**
- **Letting it go**
- **How long the Done tick stays**

Word for word in both: the kind-by-kind list, Hold it until I delete it,
the ahead-of-time passage with its five points, and A late Done is taken.
The rest differ, as below.

**Where the engine copy is out of date:**
- It still names One Time as a kind, in five passages: the translator's
  opening ("The nine kinds are Daily, One Time, …"), the "A reminder with
  no time" paragraph, the "A listing with no time" paragraph, **Letting it
  go**, and **How long the Done tick stays** ("Daily and One Time that
  day"). The code has eight kinds and One Time is not one
  (`ReminderKind` in `modules/reminder-types.ts`). The kind-by-kind line
  "One Time: gone from Daily … Something that happens once is an
  Appointment" says it rightly, as history.
- **Done marks the one you tapped it on** says the missed line's Done is
  "to come in 5b's second half". It was built at 167-new.
- **Letting it go** says "not built". The pop-up's Skip was built at
  167-new.
- **The missed line stays a short while** lacks Patrick's answer to
  question B: on every kind but Daily the line also ends when the next one
  comes due, including a snooze that runs into the next one's day and
  gives way, which is why the rule stays; Daily keeps its 3 days. Only the
  app copy has it. Question B is in `docs/code-analysis.md`, under "What
  Patrick has decided".

**Where the app copy is out of date:**
- **How long the Done tick stays** says "the lengths on a yes wait for
  piece 4's question". That was settled; the length is by kind alone, a
  fact on the kinds' table, `tickLastsCode`.
- **One live firing** says a missed one never done "is ended by its warning
  length". The engine copy, both copies of **Keep or clear**, and the code
  say it is live until the next one comes due, then the new one is the
  live one (the test "Once the next one comes due, the missed line is not
  live", `scheduler/tests/donemarks.test.ts`).
- The Weekly paragraph, under 2 below.

**Only in the app copy, so it is carried over:**
- "A real miss still shows a notice the next time the app is opened … Daily
  does not decide the miss."
- The missed line's words: "Missed Mon Dec 7", bold red, where the snoozed
  line goes (#163-new).
- **Done marks the one you tapped it on**: on its own page, while the missed
  one is still live, its Done and Snooze are on its own line and the row has
  no Snooze; neither a missed Appointment's line nor a visitor's missed line
  on Daily has buttons; the log shows the Done under the day it was tapped
  (167-new, see **Log**).
- **The record of missed days**: deleting a missed line takes its day off.
- **Letting it go**: a missed day it finishes comes off the record, with
  its "Missed" log line, as with a late Done; the pop-up's Skip is a gray
  button above Cancel, worded "Skip", shown when the reminder repeats; the
  alert and the pop-up save the same stamp through one door,
  `skipReminder` in `modules/reminder-items.ts`.
- **Keep or clear**: in the Options redesign the question moves into
  Options (`docs/options.md`).

**Only in the engine copy, so it stays there:** **Where a visitor's missed
line is deleted**; **The answer decides, never the kind, the page or the
day**; the code names in **The record of missed days**.

**Differences in detail, not disagreements:** Hold it until the next one
comes has the bill reason only in the engine copy; Drop it has "and so no
late Snooze" only there; Seven misses, then one has a sentence in each the
other lacks. Each merged passage keeps both. Inside the engine document,
the If it is missed words are written once already, in the "A reminder with
no time" paragraph; the merge must not bring a second copy in from the app
copy of **Keep or clear**.

### 2. The Weekly paragraph

The engine document's **weekly**, under "The translator", about lines 83 to
101, and the app document's **weekly**, under "Each kind", about lines 497
to 515. The shared part runs from "A Weekly is Fixed unless Flexible is
turned on" to the end, including the sentence 207-new added to both copies
("A new day or time starts it again in the same way …").

The openings differ by design. The engine copy says how it behaves: pushed
back from weeklysnooze, does not wait, the lead list is the moment itself,
the banner set is weeklyactions. The app copy says its page facts: time
always written, noon if missing, the next speaking time put on the phone,
the visible check lasting three days. **The app copy's "The mark applies to
the speaking time nearest the moment it is pressed" is out of date**: since
151-new Done marks the one it was tapped on, and nothing asks which time is
nearer.

The shared part goes to the engine document; the app document keeps its
page facts, drops the "nearest" sentence, and points to the engine's.

### 3. Not yet read side by side

The comparison matched these only in part, and they were not read side by
side. Each pair is read whole before anything moves, and anything both say
gets one home:
- The other kinds' paragraphs: the engine's under "The translator", the
  app's under "Each kind" (Daily, Monthly, Quarterly, Yearly,
  Appointments, Birthdays, Bucket List). Yearly matched about half.
- The engine's **Birthday Snooze** and the app's **birthdays**; the engine's
  **Appointments have no Snooze** and the app's **appointments**. Read in
  part: they agree.
- The engine's opening on the one translator and the app's list of kinds;
  the engine's option bits and the app's **Option bits**.
- The engine's "What Done does to the phone" and the app's "What Done
  does". Read in part: they agree; the app copy has more (the cancellation
  fault and the notice).
- The two documents' first paragraphs each say what the other is for. That
  is a pointer each way, and is right.

### 4. Finding 24 folds in

Finding 24 in `docs/code-analysis.md` is the engine document saying the
tree is "Decided, not built", and its words "not built" at other places
unchecked. Several of those sit in the passages this work rewrites: **Not
done, after its day**, **One live firing** and **Letting it go** each say
"not built". Each "not built" in a passage the merge writes is checked
against the code, and finding 24's other points are fixed in the same
piece, since the same documents are open.

## The steps

One piece, one go. Heavy work, on Opus 5.5 on high.

1. Read this sheet, then the sections named above in both documents,
   whole: the engine's "The translator" and "The decision tree", and the
   app's "Each kind" and "Daily on the shared list". Run the comparison
   below again, since the line numbers drift.
2. Read the pairs under 3 side by side. Anything new goes into this sheet's
   lists before any writing.
3. Write each shared passage once, in the engine document: the current
   words, from whichever copy is right; what only the app copy says carried
   over; each "not built" checked against the code. Where the two copies
   differ and neither the code nor a ruling settles it, stop and bring it
   to Patrick.
4. In the app document, take the run out and leave one pointer to the
   engine document's headings. Keep the app's page facts in the Weekly
   paragraph and in any kind paragraph step 2 settles.
5. Repoint every reference to a moved passage. Search all of `docs`, and
   the code's comments, for the moved headings, such as "under **Keep or
   clear** below" in the app document, and point each one to the passage's
   one home.
6. Take the One Time leftovers out of the engine document.
7. Check: run the comparison again; no passage is left in both but the
   pointers. Run `python3 docs/check-docs.py`. Then read the finished
   documents for anything still said twice, inside the engine document as
   well as across the two, and for anything the merge lost.
8. Finding 24 marked fixed in `docs/code-analysis.md`; the handoff's line
   on the ahead-of-time passage written in both comes out; `pending.txt`
   brought current. Stop for Patrick's review.

## The comparison

Run from the project folder; the script goes in the scratch folder, not the
project. It prints each engine paragraph that has a near copy in the app
document, with how alike they are, from 0 to 1. Above about 0.6 is a copy.

```python
import re, sys, difflib
def paras(p):
    lines=open(p).read().split('\n')
    out=[];cur=[];start=None
    for i,l in enumerate(lines,1):
        if l.strip()=='' or l.startswith('#'):
            if cur: out.append((start,i-1,' '.join(x.strip() for x in cur)))
            cur=[];start=None
            continue
        if re.match(r'\s*[-*] |\s*\d+\. ',l) and cur:
            out.append((start,i-1,' '.join(x.strip() for x in cur))); cur=[];start=None
        if start is None: start=i
        cur.append(l)
    if cur: out.append((start,len(lines),' '.join(x.strip() for x in cur)))
    return out
A=paras(sys.argv[1]); B=paras(sys.argv[2])
norm=lambda t: re.sub(r'\W+',' ',t.lower()).strip()
for a in A:
    na=norm(a[2])
    if len(na)<60: continue
    best=None
    for b in B:
        nb=norm(b[2])
        if len(nb)<60: continue
        sm=difflib.SequenceMatcher(None,na,nb,autojunk=False)
        if sm.real_quick_ratio()<0.5 or sm.quick_ratio()<0.5: continue
        r=sm.ratio()
        if best is None or r>best[0]: best=(r,b)
    if best and best[0]>=0.45:
        print(f"{best[0]:.2f}  engine {a[0]}-{a[1]}  <->  app {best[1][0]}-{best[1][1]}  | {a[2][:90]}")
```

Run as `python3 <scratch>/dupes.py docs/reminder-shape.md
docs/designed-implementation.md`.
