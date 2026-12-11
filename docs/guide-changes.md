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
- Appointments: a time is required. A before reminder's alert has only
  OK. The alert at the Appointment's own time has Done, OK, Delay 15,
  Delay 30 and Delay 60. Its row on the Appointments page has Snooze.
  Saved One Times became Appointments, with a warning where the time
  was set to 12 noon or the date to the day it came in.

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

## A new time takes a waiting snooze away

- A new day or time saved while a snooze is waiting takes the snooze
  away, and so does taking the time off; the new time is the one that
  sounds. The guide's Snooze section says nothing of it, in
  `docs/user-guide.md` and in the in-app copy, `constants/user-guide.ts`.
  A sentence goes in at the end of its Snooze section.
