# Build sheet — the Options redesign, holidays included (176-new)

Self-contained. It carries the decisions and where the code stands, so a
sitting builds from it without the full reads. The steps go in order, one
go each. Everything is built and checked on the Mac; it goes on the phone
with a later Expo build, not a build of its own (Patrick, 174-new). The
design behind it is `docs/options.md`, and the holiday lists are
`docs/holidays.md`. Where this sheet and those disagree, those win, and
this sheet is corrected.

Its three open questions were settled with Patrick at 176-new and are in
the decisions. The weekend lookup was done at 177-new. The editable
dates, question marks for a missing date, and the New Year notice
naming every ticked question-mark day were settled at 178-new. Nothing
is open.

## The decisions

From 174-new, 175-new, and 176-new, all Patrick's.

**Nothing is on by default.** A new reminder has no option on. Every
option is opted into, one reminder at a time.

**Each option shows only the side a person opts into.**
- Time zone shows only "Keep this zone". Left alone, the reminder follows
  the phone.
- Weekly shows only "Flexible". Left alone, it is Fixed.
- Holidays shows only "Day after". Left alone, it is Day before.

**Where Options lives.** Options is reached only through the Options
button on Add and Edit. It knows which kind it serves. An option that does
not work for a kind is not shown.

**Add and Edit get simpler.**
- "Fixed or flexible" (Weekly) and "If it is missed" leave the form and
  move into Options.
- Add shows only the Options button. The list of the kind's options at
  the bottom of Add goes away.
- Edit shows the options already chosen as one quick list, with an edit
  button by it, as well as the Options button.
- Save no longer asks either question. The AM or PM check at Save stays.

**"If it is missed."** Four answers, longest first (Patrick, 179-new): Hold
it until I delete it; Hold it until the next one comes, then let it go;
The missed line stays a short while (3 days on Weekly, a week on the
others, none on Daily); and Drop it. Drop it means the opening message
names it, and then it is gone: no missed line on any kind. With nothing
chosen, a missed reminder is dropped. The other three are opted into.
Saved reminders with no answer are dropped too.

**Holidays.**
- Holidays is on Monthly, Quarterly, Yearly, and Appointments. It comes
  off Birthdays; a birthday stays on its date. Weekly stays without it.
- Everything is chosen per reminder: the state, the holidays ticked, and
  the three custom days. Every holiday starts unticked, the 11 federal
  ones included.
- A reminder on a chosen holiday moves to the day before. Day after is
  the person's choice, for things like trash pickup.
- If the move lands on another holiday the person selected, the reminder
  goes the other way instead. A Christmas reminder on Day before, with
  Christmas Eve also selected, goes to December 26.
- The lists: federal; the person's state, picked first, then that state's
  own days; customary; religious. Washington, D.C. and the five
  inhabited territories are picked like states. The state and federal
  lists have Select all, with a tick box on each holiday.
- A state's own day follows that state. Where the state keeps it on an
  observed Friday or Monday, the reminder does too. There are three ways
  a state treats a set-date day on a weekend (see Step 1), and each
  place's answer is its Weekend line in `docs/holidays.md`.
- Holidays lasting several days are listed by their first day only.
- Six holidays follow the moon: Ramadan, Eid al-Fitr, Eid al-Adha,
  Diwali, Holi, and Lunar New Year. They stay on the list, and the person
  fills in their dates. The app does not look them up. A date is entered
  once for the whole app, and every reminder with that holiday ticked
  uses it. Until a year's date is entered, that holiday moves no
  reminder that year.
- **Any date that is not set, or that the sources cannot pin down, is
  the person's to edit** (Patrick, 178-new): the worked-out days and the
  unsettled ones. Where the app knows the date it fills it in, and the
  person can change it; where it does not, the date shows question marks,
  and that holiday moves no reminder until a date is typed. A date is
  typed once for the whole app. The cases known now are in
  `docs/options.md`: South Carolina's Confederate Memorial Day from 2028,
  Election Day in odd years, and the primaries, Return Day, Lundi Gras,
  and Virginia's half day in every year.
- **Every missing date shows question marks, the moon holidays
  included** (Patrick, 178-new: be consistent).
- **The New Year notice.** It comes up at an opening whenever a holiday
  showing question marks for the current year is ticked on some reminder,
  moon holiday or not (Patrick, 178-new); in practice, the first opening
  in January. It names only the ticked ones: "It's a new year. Please
  enter this year's dates for: Ramadan, Lundi Gras." Two buttons: "Enter
  dates" opens a short page with a date box for each; "Later" puts it off
  until the first opening on the following day (Patrick, 181-new). It
  stops once every ticked one has this year's date.
- **A ticked holiday needs its date before Save** (Patrick, 182-new). Save
  is stopped while a ticked holiday shows question marks for this year,
  with a warning to pick its date or untick it.
- **Reminders saved before the redesign** that move for holidays, Day
  before or Day after, get the 11 federal holidays ticked, so they keep
  behaving the same.
- Three custom days, each with a name and a date, for a day that matters
  to the person. The page decides the kind of day, with nobody asked:
  every year on Monthly, Quarterly, and Yearly; once on an Appointment.
- No cap on how many are selected. A holiday move shifts the reminder's
  own alert and adds none.

**Where Options is explained.** The User's Guide gives Options a brief
description only, and says which options work for which kinds. The
Options page has its own Guide button, explaining Options in general. Each
option has its own link to a detailed explanation of that option.

**Scheduled Reminders**, opened from Settings, shows the same quick list
of chosen options in a reminder's details.

**How a choice is stored.** A bit where it fits, otherwise whatever suits
the engine (`docs/designed-implementation.md`, "What a person chooses in
Options").

## Where the code stands (read 176-new)

**The form.** `app/item-edit.tsx` is Add and Edit for every kind.
- The Options button sits at the top right, shown only when the kind has
  options. It opens `components/ScreenOptionsSheet.tsx`.
- "Fixed or flexible" is `TimingChoices` and "If it is missed" is
  `WhenMissedChoices`, both on the form. Both start with nothing picked
  (`whenMissed` and `weeklyTiming` state). `finishSave` opens the
  "Before Saving" pop-up with the AM or PM check and whichever question
  is unanswered.
- On Add, the bottom of the form lists every option of the kind with its
  short description. On Edit, it lists only the options set, one row
  each.
- `assembleFormItem` in `modules/assemble-form-item.ts` builds the saved
  item from the form.

**The Options sheet.** `ScreenOptionsSheet.tsx` lists the kind's cases
and opens one in `components/OptionCaseBody.tsx`.
- Holidays is two chips, Day before and Day after. Either can be lit, or
  neither.
- Time zone is two chips, Float with phone and Keep this zone.
- The two weekday patterns ("Same Day Nth Week", "Day of First Full
  Week") stay as they are.

**The cases and the saved fields.** `modules/option-cases.ts`.
- `OPTION_CASES` holds each case's name, icon, and short description.
- `OptionSettings` is what the sheet edits. `optionsFromItem`,
  `applyConnectedOptions`, and `keepOptionsForCodes` move it to and from
  the saved item.
- `appliedOptionRows` makes the rows Edit shows; the new quick list can
  be built from it.
- The saved item's fields are in `modules/reminder-types.ts`. Holidays is
  one field today, `holidayMove`, `'before'` or `'after'`.

**The kinds' table.** `scheduler/translators/translate.ts`, `rulesByKind`.
- `allowedOptionCaseCodes` per kind: Daily and Weekly have time zone
  only; Monthly has holidays, time zone, and both weekday patterns;
  Quarterly, Yearly, Appointments, and Birthdays have holidays and time
  zone; Bucket List has none.
- `asksWhenMissedBit` is on Daily, Weekly, Monthly (and so Quarterly and
  Yearly), and Birthdays. Appointments are not asked; one stays until it
  is deleted. A Daily with no time is not asked.
- `asksWeeklyTimingBit` is on Weekly. `weeklyTimingOf` already reads a
  missing answer as Fixed.
- `withSavedOptions` writes `holidayMoveCode` onto the shaped item.

**The engine.** `scheduler/leadmoments.ts`.
- Every holiday question goes through one function, `applyHolidayMove`:
  next fire, calendar shading, Weekly Done, and the day-after carry
  (`carriedHolidayFire`). Changing that one function changes them all.
- It asks `isUsFederalHoliday`: the 11 federal days, with the Friday or
  Monday observed for a fixed-date one on a weekend. It does not check
  whether the moved day is itself a holiday.
- The file reads nothing and knows nothing of the phone, so Node tests it.

**"If it is missed" in the tree.** `scheduler/tree.ts`.
- `whenMissed: shaped.whenMissedCode ?? 'unanswered'`. An unanswered one
  keeps the warning length its kind had before the question,
  `unansweredWarningLastsCode` on each kind's row.
- `drop` on a reminder that lives on Daily gives no line at all; on the
  others the line lasts until the next one comes due. **Corrected at
  179-new:** `drop` gives no line on any kind, and `holdAWhile` keeps the
  kind's own short length.

**Scheduled Reminders.** `app/reminders.tsx`. Tapping a row opens a
details pop-up. Each row comes from `scheduler/queueview.ts` and carries
`itemId`, so the details can load the saved reminder and show its quick
list.

**Opening.** `scheduler/opening.ts` holds the order of work at each
opening: the scheduler first, then the health notice. The beginning-of-
year notice would go in that order.

**Checks.** `node --experimental-strip-types scheduler/tests/run-all.ts`
runs every scheduler test in about a second; a new test file gets its line
in `run-all.ts`. `npx tsc` checks the types. No git.

## Step 1 — Holidays as a list, in the engine

**Built at 178-new.** `scheduler/holidays.ts` and `holidays.test.ts`;
`applyHolidayMove` asks `chosenDaysOn`. The shaped item gained
`chosenHolidayIdList`, `customHolidayDayList`, and
`enteredHolidayDateList`. Changed at 180-new, at Patrick's word:
Arizona's three set-date offices-open days keep their date in a weekday
year and show question marks in a weekend year; Delaware's Return Day
shows question marks in even years and is not held in odd ones. A day not
held in a year is told by `holidayIsHeldIn`: the Options page and the New
Year notice skip it in that year.

- A new file, `scheduler/holidays.ts`, plain TypeScript like
  `leadmoments.ts`. It holds the catalogue from `docs/holidays.md`: each
  holiday's id, name, list (federal, a state, customary, religious), and
  how its date is found.
  - fixed: a set date, or a set weekday such as the third Monday;
  - formula: worked out each year. Easter and the days that hang on it
    (Ash Wednesday, Mardi Gras, Holy Thursday, Good Friday, Easter
    Monday), Orthodox Easter, and the four Jewish holidays from the
    Hebrew calendar's own arithmetic;
  - table: the six moon holidays, whose date is the one the person
    entered.
  - A holiday lasting several days is the first day as calendars print
    it, so Rosh Hashanah 2026 is September 12, not the evening before.
  - Every date that is not set can be overridden by a date the person
    typed, held once for the whole app by holiday and year. Where the
    catalogue has no date for a year (the question-mark cases), only a
    typed date moves a reminder.
- Each state day with a set date carries how its state treats it on a
  weekend, one of three, taken from its place's Weekend line in
  `docs/holidays.md`:
  - Friday or Monday: Saturday to the Friday before, Sunday to the
    Monday after, as the federal days are;
  - Monday only: Sunday to the Monday after; Saturday stays;
  - not moved: it stays where it falls.
  A day set on a weekday never falls on a weekend and carries none.
- `applyHolidayMove` asks the reminder's own chosen days in place of
  `isUsFederalHoliday`, and keeps the federal observed days. When the
  moved day is another chosen day, it goes the other way.
- Tests: a new `holidays.test.ts` checks each formula against published
  dates for several years; `leadmoments.test.ts` gains the other-way
  case, a custom day, an entered moon date, and a reminder with nothing
  ticked that never moves, and one state day of each of the three
  weekend kinds on a Saturday and on a Sunday.

## Step 2 — What is saved, and the translator

**Built at 179-new.** The saved fields are `holidayState`, `holidayIds`,
and `customHolidays`; a reminder set up on the new page saves its ticked
list even when empty. The typed dates are in `modules/holiday-dates.ts`,
key `holiday_entered_dates`, carried in a backup, read at launch and after
Replace; a save writes storage and the in-memory copy together. The
federal carry-over is only where Holidays is on and no list is saved.
Drop it was corrected in the tree, and the fourth answer added. 631 of 631
tests pass.

- The saved item gains: whether Holidays is on and Day after; the state;
  the ticked holiday ids; and up to three custom days (name and date). The
  field names and shapes are settled when coded.
- The entered moon dates are saved once for the whole app, by holiday and
  year, not on each reminder. A backup must carry them.
- `withSavedOptions` hands these to the shaped item. Birthdays loses
  `holidays` from its row, and `keepOptionsForCodes` already strips a
  field a kind does not allow.
- Saved reminders with today's `holidayMove` get the 11 federal holidays
  ticked, so they keep behaving the same. **Done at 178-new**, in
  `withSavedOptions`, for every reminder with a holiday move. Once a
  reminder saves its own ticked list, this becomes: only where none is
  saved.
- "If it is missed": where the kind asks it and the reminder has no
  answer, the translator writes `drop`. Kinds that are not asked keep
  their own length, as now.
- Restore from a backup goes through `sanitizeCurrentReminderItems`; the
  new fields must survive it.
- Tests: `translatorcadence.test.ts`, `assembleform.test.ts`, and
  `questions.test.ts` cover the new fields, the carry-over, and Drop it
  for an unanswered reminder.

## Step 3 — The Options sheet

**Built at 180-new.**

- Two new cases: "Flexible" on Weekly, and "If it is missed" on the kinds
  that ask it (a Daily only once it has a time), with its four answers.
  The words of the short-while answer come back to Patrick with the
  other page words.
- Time zone becomes one button, "Keep this zone".
- Holidays is rebuilt: a "Day after" button; the federal list with
  Select all and tick boxes; the state picker, then that state's list
  with Select all and tick boxes; customary; religious, where a ticked
  moon holiday asks for its date; and the three custom days. A moon
  date entered here is the app's one date for that holiday.
- The sheet gets its Guide button. Each case gets its link to its own
  explanation. The words are Patrick's to approve, and are gathered in
  `docs/guide-changes.md` first.
- The Holidays explanation must make clear (Patrick, 176-new): the six
  moon holidays need their dates typed in by the person; a date is typed
  once and every reminder with that holiday ticked uses it; a notice
  comes up at the start of each year to ask for the new dates; and until
  a date is in, that holiday moves no reminder.

## Step 4 — Add and Edit

**Built at 180-new.**

- Take `TimingChoices` and `WhenMissedChoices` off the form and out of
  the "Before Saving" pop-up. The AM or PM check stays.
- Take away the option list at the bottom of Add.
- On Edit, show the chosen options as one quick list, with an edit button
  by it that opens the sheet.

## Step 5 — Scheduled Reminders details

- In `app/reminders.tsx`, the details pop-up loads the saved reminder by
  `itemId` and shows the same quick list.

## Step 6 — The beginning-of-year notice

**Built at 182-new.** The rule is `scheduler/newyear.ts`, tested in
`newyear.test.ts`; the pop-up is `modules/new-year-notice.ts`, third in the
opening after the health notice; the page of date boxes is
`app/holiday-dates.tsx`, which runs the scheduler after each date is saved.

**Corrected at 181-new, where `docs/options.md` wins:** the notice first
comes at the first opening in January, and "Later" puts it off until the
first opening on the following day, not the next opening, so something is
stored to say when Later was tapped. The test of "a date entered ahead for
next year" goes, since the Holidays page takes this year's dates only.
Before it, one piece builds Daily's 3-day short while and the Holidays
page's this-year-only (Patrick, 181-new).

**Added at 182-new (Patrick):** a reminder cannot be saved while a ticked
holiday shows question marks for this year. So the notice only ever has
something to say from January. Built first, as its own piece: the check is
`tickedHolidaysWithoutDate` in `scheduler/holidays.ts`, used by Save in
`app/item-edit.tsx`; its warning offers to open the Holidays page.

- At opening, after the health notice, the New Year notice as decided
  above: shown while any ticked holiday shows question marks for the
  current year, moon holiday or not, naming only those, from
  `tickedHolidaysWithoutDate`; "Enter dates" opens the short page of date
  boxes. "Later" stores the day it was tapped, and the notice waits until
  the first opening on a later day.
- Tests: `opening.test.ts` gains the order, and a new test checks the
  condition: nothing ticked, ticked with this year's date, ticked
  without it, and Later tapped today and then tomorrow.

## Step 7 — The User's Guide

**Moved out of Options (Patrick, 181-new):** it is done with the User's
Guide rewrite, a separate project.

- The brief Options description and which options work for which kinds,
  through `docs/guide-changes.md` with the rest of the guide rewrite.
