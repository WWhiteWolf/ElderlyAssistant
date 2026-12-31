# Guide changes still to make

Changes the User's Guide needs, gathered as other changes are decided.
They are made together, in `docs/user-guide.md` and in the in-app copy
(`constants/user-guide.ts`), which agree with it.

## One Time comes out of Daily (#161-new)

- Take out every One Time passage. Found in `docs/user-guide.md`:
  - Daily: "it also holds things that are only for today", the choice
    of every day or One Time for today, and the "One Time only" line.
  - The reminder chips: "A One Time for today has a shorter list".
  - Options: "Daily and One Time for today have Time zone only."
  - Done: "Daily, Weekly, and One Time for today: a second tap...".
  - Skip: "One Time for today, Appointments, and Bucket List have no
    next round".
  - Snooze: the Daily and One Time minutes, the banner delays, and "A
    One Time for today with no time has no Snooze button".
  - Banner buttons: "One Time for today: Done, OK, Delay 15 min...".
  - Tapping a banner: "A One Time for today opens Daily."
  - Logs: "One Time for today uses Daily's log."
- Helper: "Is this for today?" goes away. No to "Does this item
  repeat?" goes straight to Appointment or Bucket List. "Every day" in
  the how-often list becomes "Daily". Both the Helper section and the
  Helper pop-ups words at the end.
- Daily: New opens the Daily form straight away; there is no choice.
- Appointments: a time is required. Every alert, before and at its own
  time, has only OK, and there is no Snooze on its alert or its row
  (see "Snooze and Delay" below).
  Saved One Times became Appointments, with a warning where the time
  was set to 12 noon or the date to the day it came in.

## The Bucket List page came off the app

- Take out every Bucket List passage. Found in `docs/user-guide.md` and in
  the in-app copy, `constants/user-guide.ts`:
  - The opening: "There are two pages for a one-time event or item you
    want to be reminded of: Appointments and Bucket List..." Appointments
    is the one page for something that happens once.
  - Reminders that do not repeat: "or for something you want to keep on a
    list with no date" in its first paragraph, and the Bucket List
    paragraph.
  - Helper: No to "Does this item repeat?" opens the Appointment form
    straight away. The question "If it has a date and time, like a
    doctor's visit, that is Appointment. If it is something you want to do
    someday, with no date, that is Bucket List." and its two choices come
    out, in the Helper section and in the Helper pop-ups words at the end.
  - Options: "Bucket List has no Options."
  - Done: "On Appointments and Bucket List, Done means this one is
    finished" is true of Appointments alone; "Bucket List has no banner",
    in the Done section and again under Banners; and "One Time for today,
    Appointments, and Bucket List have no next round" under Skip.
  - Snooze: "Appointments, Birthdays, and Bucket List cannot be snoozed."

## Piece 4 (#157-new)

- Check whether the guide still says Weekly has Holidays. Holidays came
  off Weekly.

## The missed question's words (171-new)

- Where the guide names the question "If it is missed", it now reads
  "Choose how long a Missed & Done message should persist afterwards."
  (Patrick). The three answers are unchanged.

## Options is explained in Options (174-new)

- The User's Guide gives Options only a brief description of what it is
  and does not explain it (Patrick). The explanations live in the Options
  modal: its own Guide button for Options in general, and a link or button
  on each option for that option's detail. The Options redesign is in
  `docs/options.md`; not built yet.

## Holidays and the moon holidays (176-new)

- The Holidays explanation must make clear (Patrick): the six moon
  holidays (Ramadan, Eid al-Fitr, Eid al-Adha, Diwali, Holi, Lunar New
  Year) need their dates typed in by the person; a date is typed once
  and every reminder with that holiday ticked uses it; a notice comes up
  at the start of each year to ask for the new dates; and until a date
  is in, that holiday moves no reminder.
- Holidays comes off Birthdays. The guide gives Options a brief
  description only, and says which options work for which kinds; the
  details are in Options' own Guide button and each option's link
  (174-new, in `docs/options.md`).

## The missed answers: Drop it, and a fourth answer (179-new)

- Drop it: the opening message names a missed reminder, and then it is
  gone; it keeps no missed line, on any kind. With nothing chosen, a
  reminder is dropped (Patrick, 176-new and 179-new).
- A fourth answer, "The missed line stays a short while": 3 days on
  Weekly, a week on Monthly, Quarterly, Yearly, and Birthdays, none on
  Daily. Its words come back to Patrick with the Options page words.
- Wherever the guide lists the three answers or says what Drop it does,
  it is brought in line; the answers now live in Options.

## Birthdays without the age

- The app no longer works out an age. The reminder, the Calendar day's
  list and a Birthday on Daily say Birthday and the first name. The
  guide's Birthdays passage still says "The reminder tells you the age
  they turn", in `docs/user-guide.md` and in the in-app copy,
  `constants/user-guide.ts`; that sentence comes out.

## The Time zone option is dropped

- There is no Time zone option any more; every reminder follows the
  phone. The guide still describes it, in `docs/user-guide.md` and in the
  in-app copy, `constants/user-guide.ts`. All of it comes out:
  - "Time zone" in the list of choices.
  - The paragraph that begins "Time zone is for when the reminder should
    fire."
  - Its name in each line that says which kinds have which choices: Daily
    and One Time for today, Weekly, Appointments and Birthdays, Monthly,
    and Quarterly and Yearly.

## The Options page's own words (180-new, drafts awaiting Patrick)

- Built at Step 3 as drafts. Each option's words are in its own folder's
  `meaning.ts` under `modules/options/`: its short line, its "More about"
  explanation, and its line in the sheet's Guide. The Guide is built from
  those lines, between its opening and closing words in
  `modules/options/all-options.ts`. Since 190-new the Monthly pair has a
  Guide line each instead of one shared line. The answers to "If it is
  missed" are in `modules/options/when-missed/meaning.ts`
  (`whenMissedWordsOf`). The short-while answer reads "The missed
  line stays a short while: 3 days." on Weekly and "...: a week." on the
  others.
- Each is changed there once Patrick has read it; the User's Guide then
  gives Options its brief description only.
- The sheet's Guide lines — "Holidays: Monthly, Quarterly, Yearly, and
  Appointments." and the rest — are typed by hand in each option's
  `meaning.ts`, and a test checks every line against the kinds' table, so a
  kind added to or taken off an option fails the test until its line is
  fixed. Patrick's decision: they stay typed until the Guide is rewritten.
  At the rewrite, the kind names in each line can be made from the table
  as the other Options sentences now are; the one thing with no home is
  "(once it has a time)" after Daily, which is the option's own condition
  meeting the way a Daily can be saved with no time. Making the lines whole
  needs a fact on each kind's row — whether a saved reminder of that kind
  can have no time — for the Guide to read.
- Already made from their one home, so the rewrite need not retype them:
  If it is missed's short-while paragraph, from each kind's own length on
  the table; Holidays' "up to 3 days of your own", from the number the
  page keeps; and Holidays' "These holidays follow the moon: …", from the
  holiday list's own names, as the Holidays page shows them.

## A time is not typed any more

- The time boxes on New, Edit and Settings open spinners; only a date can
  be typed. The guide's Save section still speaks of typing a time: "If a
  date or time you typed is not a real one..." is true of the date alone
  (the app's words are now "The typed date is not a real one"), and "If
  you last set the time with the 24-hour box or the digit spinner" is one
  thing now — the 24-hour box opens the digit spinner. In
  `docs/user-guide.md` and in the in-app copy, `constants/user-guide.ts`.

## A new time takes a waiting snooze away

- A new day or time saved while a snooze is waiting takes the snooze
  away, and so does taking the time off; the new time is the one that
  sounds. The guide's Snooze section says nothing of it, in
  `docs/user-guide.md` and in the in-app copy, `constants/user-guide.ts`.
  A sentence goes in at the end of its Snooze section.

## Snooze and Delay

- Every push-back is named by its word: a Snooze moves it by minutes,
  "Snooze 15 min", and a Delay by days, "Delay 1 Day". The guide's
  banner-button lines still say "Delay 15 min", "Delay 30 min" and
  "Delay 60 min", in `docs/user-guide.md` and in `constants/user-guide.ts`.
- The Snooze pop-up shows the Snoozes on their lines and the Delays on
  theirs, and offers only what a tap would save.
- A snooze does not carry a missed reminder past its day. A Snooze ends
  at midnight: one that would run past it is not offered, and the day
  after, a missed line keeps no Snooze. A Delay stays as long as the
  missed line does. On Weekly, the day after, only Delay 1 Day is left.
- Appointments have no Snooze: their every alert has OK alone. The
  guide's Snooze section already says "Appointments, Birthdays, and Bucket
  List cannot be snoozed"; that is right again for Appointments, but not
  for Birthdays, whose alert at the birthday itself has Snooze by minutes.

## Early reminders and Then and Next Day

- Every early reminder offers only OK, meaning "I've seen it", on every
  kind.
- The app's word is "early reminder". The guide says "before-reminders"
  in its Done section and "reminded ahead of time" in its Birthdays
  passage.
- Then and Next Day are not on Birthdays. The guide's two passages on them
  say "when a month has no such day"; they are on Monthly, Quarterly and
  Yearly only. A February 29 birthday comes on February 28 in a year
  without one, with the same buttons as any year.

## The places the app leaves free

- The app now leaves 3 of the phone's 64 places free, not 8, so it keeps
  to 61. The guide's Scheduled Reminders bullets still say "This app
  leaves 8 free, so it keeps to 56", in `docs/user-guide.md` and in
  `constants/user-guide.ts`.
- In the in-app copy, both numbers are taken from the engine, `CEILING`
  and `PLACES_HELD_BACK` in `scheduler/reconcile.ts`, as the Scheduled
  Reminders page already takes `CEILING`, so the guide cannot drift from
  them again. `docs/user-guide.md` says the same sentence with the
  numbers and notes that the app takes them from the engine.

## Alerts while New or Edit is open

- Banners: while New or Edit is open, a reminder that comes due makes its
  sound and does not drop down. It waits in the phone's notification list,
  with its buttons. The rule is in `docs/designed-implementation.md`, under
  New and Edit.

## Leaving New or Edit with a change not saved

- Save, Cancel and Back: the guide says "Cancel leaves everything as it
  was." With a change not saved, Cancel or Back first brings a pop-up that
  offers Leave or Save. With nothing changed, they leave at once. The pop-up's
  words are Claude's drafts until Patrick approves them, and the pop-up is
  not in a build yet.
- Banners: a tap on an alert, on its words or on one of its buttons, does
  nothing while New or Edit is open, and the alert stays on the phone's list
  to be acted on afterward. Not in a build yet. The rule is in
  `docs/designed-implementation.md`, under New and Edit.

## Backups carry the logs, and Replace and Merge each have a job

- A backup now carries each page's log, with the reminders, the Settings,
  the home arrangement and the typed holiday dates. The guide's Backup
  passage lists the reminders and the Settings only.
- Replace is for a fresh start, such as after the app is installed again:
  it puts the whole backup in place of what is here, the logs included, and
  nothing done on the phone since the backup was made is kept.
- Merge is for a phone that already has reminders: it keeps everything here
  and adds from the backup only what is not already here, reminders and log
  lines alike. It leaves Settings and the home arrangement as they are.
- The Backup page says this in its own words, in `app/backup.tsx`; the
  guide's passage follows them.

## Passages that do not match the app

Each is in `docs/user-guide.md` and in `constants/user-guide.ts`, except
the one on Skip.

- **How long the Done tick stays.** The Done section says the morning takes
  a Weekly's tick off, and that on Monthly, Quarterly, Yearly, and Birthdays
  "The tick lasts that day only." Daily's lasts that day; Weekly's three
  days; the other four a week, counted from the day it was due.
- **The buttons on a Birthday alert.** The Done and Banners sections say a
  Birthday has only OK. Its alert at the birthday itself has Done, OK, and
  Snooze 15, 30, and 60 min; only its early reminders have OK alone.
- **Tapping an alert.** The Banners section says tapping the banner "or a
  button" opens that reminder's page. Only a tap on the banner itself goes
  to the page. OK and Skip leave the app closed, and the other buttons open
  the app without going to the page.
- **Deleting from Daily.** The Delete section says a reminder from another
  page can be deleted on Daily. It cannot: it has no buttons or swipe there,
  and a tap opens its own page.
- **The log for a reminder from another page.** The Log section says it
  writes on Daily's log and on its own page's. It writes on its own page's
  log only.
- **Where Skip is.** The first-open pop-up on Home, whose words are only in
  `constants/user-guide.ts`, says Done, Skip, and Snooze sit on the row. The
  row has Done and, once the alert has come, Snooze; Skip is inside the
  Snooze pop-up. Not every alert has Skip or Snooze either.
- **Feedback.** It says the app opens the phone's Mail "and sends it." The
  person sends it from Mail.
- **Deleting a log line** asks first, "Remove this log entry?" The Log
  section leaves that out.
- **A note on a log line** goes at the end of the line and leaves Missed or
  Skipped where it is. The Log section does not say so, nor that a damaged
  log starts again with "Earlier log entries could not be read."
- **What a backup carries.** The dates a person typed for holidays are
  saved in the backup too. The Backup passage leaves them out.
- **What Replace does with the days since the backup.** The restored list
  starts from the day of the Replace, so those days are not called missed, and
  one really missed on them is not reported. The Backup passage does not say
  so.

## The guide kept in one place (finding 67)

- The guide's words are kept twice by hand: in `docs/user-guide.md` and in
  `constants/user-guide.ts`. The Helper questions are also in
  `app/helper.tsx`, with a copy at the end of the document. A Mac test,
  `scheduler/tests/userguide.test.ts`, fails when the guide's own words
  differ between the two, piece by piece and in order. Nothing checks the
  Helper copies.
- At the rewrite, the in-app words become the one source, and the document
  is made from them by a script that proves the two match, as `pending.docx`
  is made from `pending.txt`. The better way is at finding 67 in
  `docs/code-analysis.md`.
- The Backup page says what Replace and Merge do in its own words, and the
  guide says it again. "Merge leaves Settings, and the home arrangement, as
  they are on this phone." is in both, word for word. Seen, not weighed:
  whether one is made from the other belongs to the rewrite.

## What the guide does not say yet

- Nothing explains the bold red lines under a reminder: "Missed Mon Dec 7",
  for one that was missed, and "Coming up Sat Dec 12, 2:00 PM", for an early
  reminder not yet answered with OK.
- **Un-check after its day.** The Done section says a second tap on the
  tick marks it not done. It does not say that when the day has gone by,
  un-checking lists that day as missed, with its red "Missed" line as its
  answer to "If it is missed" keeps it.

## Patrick writes the updated guide, with an overview and links

- He will write the updated guide himself, with an overview whose links
  open the more detailed descriptions and explanations (Patrick).
- The guide's page opens at a section by its name, an ability that comes
  with sending the App's log; the overview's links use the same one.

## Sending the App's log from Feedback

The new section is in both copies, `docs/user-guide.md` and
`constants/user-guide.ts`, as Claude's draft, and is his to rewrite with the
rest of the guide. The design is in `docs/designed-implementation.md` under
**The App's log**, and his decisions are in `docs/rulings.md` under the app's
design.

- A new section on sending the App's log. The Feedback pop-up carries a link
  that opens the guide at this section, so the section is where the detail
  lives (Patrick).
- It tells the person, in detail, that the names and the typed notes are
  X-ed out before the log leaves the phone, so a reminder they write about
  is matched by its kind and its time. It says how to describe a reminder so
  that it can be matched (Patrick).
- It says what to do when Mail is not set up on the phone. The app says so
  plainly and points here (Patrick).
- The section is in the guide with the button, since the pop-up's link and
  the message when Mail is not set up both open it. The guide's other changes
  wait for the rewrite (Claude's reading of his decision on the link).
- Its heading is "Sending the App's log", and it says four things (Claude's
  draft, and he agreed):
  - How to send it: Settings, Feedback, then Send with App's Log; and that
    nothing goes until Send is tapped in Mail.
  - What is X-ed out, and that a reminder named Take pills is written as its
    kind and a number, such as Daily 3.
  - How to describe a reminder so it can be matched: by its kind, its time
    and the day, such as "my Daily reminder at 9:00 AM did not ring on
    Tuesday".
  - What to do when Mail is not set up: add an email account to the iPhone's
    Mail app, then tap the button again. Where the iPhone keeps its mail
    accounts was not looked at, so the section names no taps for it.
- The link on Feedback reads "What is sent, and how to describe a reminder".
- He opened the section from the link on 2026-12-30 and said: "The wording
  needs some editing but it works." Which words, he has not said.
