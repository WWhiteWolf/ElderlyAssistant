# Build sheet — Options made plug-in (185-new)

Self-contained. It carries the aim, the proposed shape, where the code
stands, and the steps in order, so a sitting builds from it without the
full reads. The steps go in order, one go each. Everything is built and
checked on the Mac; nothing goes on the phone for it. The Options design
itself is `docs/options.md`; this sheet changes where the code lives, not
what Options does.

**Its three open questions are settled** (185-new); they are at the end.
Patrick agreed the whole sheet in detail at 185-new. Steps 1 and 2 are
built (186-new), and Step 3 (187-new); what the build settled that the
sheet did not say is under each of those steps, as "Built". Step 4 was
re-split into three parts before any of it was built; the reason is under
Step 4. All three of its parts are built, each with its own "Built" note.
Step 5 is built (190-new), with its own.

## The aim

From What's Next 5 on `docs/pending.txt`, and the modularity survey at
185-new.

**An option goes in or comes out whole.** Today each option is written
into six to nine files, and into about seven separate blocks inside
`modules/option-cases.ts`. Adding or removing one is a careful pass
through all of them. The aim is that each option lives in its own folder,
and adding or removing one is that folder plus a few lines elsewhere.

**Nothing the person sees changes.** The Options sheet, the quick list on
Edit, Scheduled Reminders' details, the alerts, and the words all stay
exactly as they are.

**Nothing saved changes.** The field names on a saved reminder stay
exactly as they are, so the reminders already on the phone and every
backup file read the same before and after. No backup version bump.

**Why now.** Patrick has one solid new option in mind and one possible
one. The solid one is a second kind of log that does not clear as easily,
for things such as medicines taken. Its shape is not decided, and it is
not part of this sheet. It may not fit the option shape at all; see "Not
in this sheet". Making Options plug-in is worth doing either way.

## What the survey found

How many files each option touches today, the app's own code only, not
the tests:

- Holidays: 9
- Time zone: 6
- Flexible: 9
- If it is missed: 9
- Same Day Nth Week: 8
- Day of First Full Week: 6

Three things make it so.

1. **The main file is arranged by job, not by option.** In
   `modules/option-cases.ts`, each job is a block that names every option
   by hand: the words, the summary line, reading from a saved reminder,
   writing back, and clearing out what a kind does not allow.
2. **Two roads.** Flexible and If it is missed are kept apart from the
   other four. They have their own two pieces of state on the Edit page,
   their own handling in the form, and their own two yes-or-no marks on
   the kinds' table. The other four ride together in one bundle of
   settings.
3. **The Monthly pair is bound by name.** Same Day Nth Week and Day of
   First Full Week cannot both be on. That rule is written out by name in
   several places rather than said once.

The engine is already modular, and this sheet barely touches it. Each
option acts there in one or two spots, listed below.

## The proposed shape

**Each option is a folder of its own, holding two files (settled,
Patrick, 185-new).** The folders sit in `modules/options/`, one per
option, such as `modules/options/holidays/`. Each holds:

- `meaning.ts` — what the option means, which the Mac tests can reach;
- `page.tsx` — its page on the Options sheet.

Two files, because the tests run on the Mac in Node, which cannot load
the phone's screen parts. One folder, so the two halves sit side by side
and an option goes in or comes out as one folder and one line in each of
the two lists below. **A test guards it:** the folders and both lists
must all agree. Every folder has both its files, every option on one list
is on the other, and every option on the lists has its folder. A folder
missing a half, or an option missing from either list, fails the test on
the Mac.

Every `meaning.ts` fills in the same shape, so every option answers the
same questions:

- **Its words:** the icon, the name, the short line, and the More about
  text.
- **Its saved fields:** the names of the fields it owns on a saved
  reminder.
- **Read:** its value, from a saved reminder.
- **Write:** its value, back onto a reminder being saved.
- **Clear:** take its fields off a reminder whose kind does not offer it.
- **Keep valid:** drop a saved value of the wrong shape rather than guess.
- **Summary line:** the one line for Edit's quick list and Scheduled
  Reminders' details, or nothing when it is not on.
- **Offered when:** any condition beyond the kind's list. If it is missed
  is offered only once a reminder has a time.
- **Shuts out:** the options it cannot be on with. Same Day Nth Week shuts
  out Day of First Full Week, and the other way round. The general rule,
  said once: when one becomes complete, the ones it shuts out are cleared.
- **Changes the schedule:** whether a change to it counts as a new
  schedule on Save, as the weekday patterns and Flexible do today.
- **To the engine:** what it hands the translator, the part today written
  in `withSavedOptions` in `scheduler/translators/translate.ts`.

**One direction only: the option files never ask the kinds' table or the
translator anything.** The translator and the table ask the options; the
options answer from what they are handed. If both asked each other, each
file would wait on the other as the app starts, and one would be found
empty. The code already keeps this rule quietly:
`modules/chosen-options.ts` sits apart from `option-cases.ts` for exactly
this reason, as its own opening comment says. Which options a kind offers
is the table's to say, never the option's.

**Two short lists, both in `modules/options/` (settled, Patrick,
185-new).**

- **`all-options.ts`, the meanings.** The quick list, Save and the
  translator go through it instead of naming options, and the tests read
  it.
- **`all-option-pages.ts`, the pages.** The Options sheet asks it for the
  open option's page.

They are two because the tests cannot open a page: if the one list held
the pages, the tests could not open the list. The guard test reads the
page list as plain text rather than opening it. Adding an option is one
line in each.

**Weighed and set aside** (185-new). Two were tried on the Mac, in a
scratch folder outside the project, so these rest on what was seen, not
guessed:

- **One file per option, with the tests reading only the part that is
  not the screen** (Patrick's idea). Tried: the Mac's test program, Node
  24.14.1, refuses a screen file outright ("Unknown file extension
  .tsx"), before reading a line of it. A file is read from the top, all
  of it, so a test cannot take only one part. It could be made to work
  only with a different test program and a screen written unlike every
  other screen in the app, or by cutting the text apart, which breaks
  easily. It costs more than it saves.
- **The meaning file points to its own screen, fetched only when the
  option is tapped,** so there is one list. Tried: the Mac test loads such
  a meaning file without touching the screen, and the TypeScript check
  catches a misspelled screen name. Not proven: this app has never fetched
  a screen that way, the first opening of each option may show a brief
  blank, and only a phone build would show it. Set aside for the two
  lists, which rest on nothing unproven (Patrick, 185-new).
- **A much bigger test tool that imitates the phone,** so tests could
  open screens: slower tests and a big change to how they run, for little
  gain.
- **No lists, with the app finding the option folders by itself.** Expo
  can do this, and the setting is on, since Expo finds its own pages that
  way. But it hides which options the app has, and no name is written
  down to be checked. Lists that can be read are plainer.

**One value store for the sheet.** The Edit page holds one set of option
values instead of the bundle plus two separate pieces of state. Flexible
and If it is missed ride the same road as the other four.

**One option list per kind.** On the kinds' table in `translate.ts`, each
kind says which options it offers in one list. The separate marks for If
it is missed, for Flexible, and for the Monthly pair fold into it.
Quarterly's step by days keeps its own shorter list, as today.

**The engine keeps its spots, each marked.** Where an option acts inside
the engine, the spot gets a comment naming it as that option's one entry,
so a removal knows exactly where to look. No engine logic moves.

**What adding an option will mean, once this is done:**

1. its folder, with its two files;
2. one line in each of the two lists;
3. its saved fields described in `modules/reminder-types.ts`, the file
   that describes everything a saved reminder can hold. The aim is one
   line there: the option's `meaning.ts` describes its own fields, and
   `reminder-types.ts` names that description. Step 1 settles whether one
   line is reachable;
4. its name on the kinds that offer it;
5. and, if it does something new, its one entry in the engine.

## Where the code stands (read 185-new)

Line numbers are as read at 185-new and will drift as steps are built.

**`modules/option-cases.ts`** (603 lines) — the main file.
- `OptionSettings`: the bundle of four options' values. Flexible and If it
  is missed are not in it.
- `OPTION_CASES`: the words of all six.
- `whenMissedWordsOf`, `whenMissedAnswersOf`, `WHEN_MISSED_LABEL`: If it
  is missed's own words.
- `appliedOptionRows` and `chosenOptionLines`: the summary lines, by hand
  for each option.
- `optionsFromItem`: read from a saved reminder.
- `applyConnectedOptions`: write back.
- `keepOptionsForCodes` and `keepHolidayChoices`: clear and keep valid.
- `withExclusiveGroup`, `applyExclusiveGroupToItem`,
  `clearExclusiveGroupFields`, and the three "named bit" helpers: the
  Monthly pair, by name.
- `tickedHolidayIds` and `withHolidayChange`: Holidays' own.

**`modules/chosen-options.ts`** (96 lines) — which options the sheet shows
for a reminder, and its quick list. It joins the two roads by hand.

**`components/OptionCaseBody.tsx`** — the open option's page. One block
per option, chosen by the option's id, lines 62 to 150. Holidays hands
off to `components/HolidaysCaseBody.tsx`.

**`components/ScreenOptionsSheet.tsx`** — the sheet itself. It already
goes through a list and names no option, apart from the Guide's text.

**`app/item-edit.tsx`** (918 lines) — Edit and Add.
- Option state, lines 205 to 212: the bundle, plus `whenMissed` and
  `weeklyTiming` held apart.
- Loading a saved reminder, around line 272 and lines 313 to 321.
- Handing values to Save, lines 410 to 413 and 438 to 440.
- Holidays' missing-date check, line 473, and its jump into the sheet,
  line 492.
- The Monthly pair against the date picker, lines 629 to 659.
- The sheet, lines 748 to 760.

**`modules/assemble-form-item.ts`** — Save.
- `SCHEDULE_FIELDS`, line 56, names the Monthly pair's fields; line 69
  compares Flexible by hand.
- Lines 202 to 221: the bundle written and cleared, the pair, then If it
  is missed and Flexible each by hand.

**`scheduler/translators/translate.ts`** — the translator and the kinds'
table.
- The table's option fields are `allowedOptionCaseCodes`,
  `allowedOptionCaseCodesWhenDayStep`, `exclusiveGroupBits`,
  `asksWhenMissedBit`, and `asksWeeklyTimingBit`, set per kind from line
  750.
- `withSavedOptions`, about line 842: Time zone and Holidays handed to the
  engine.
- `withMonthlyRepeat`, about line 898: the Monthly pair handed to the
  engine.
- From about line 1017: If it is missed's choices and keeping, and
  Flexible's timing, `flexibleCountsFrom`, and `keepAnswersForKind`.

**`scheduler/inputshape.ts`** — the engine's names.
- `OptionCaseCode`, lines 60 to 63, lists four options; Flexible and If
  it is missed are outside it.
- `MONTHLY_WEEKDAY_EXCLUSIVE_GROUP`, line 213.
- The engine fields each option fills, lines 390 to 427 and 494.

**`modules/reminder-types.ts`** — the saved fields of every option, on
`ReminderItem`.

**The engine's spots, which stay where they are:**
- Holidays: `applyHolidayMove` and `carriedHolidayFire` in
  `scheduler/leadmoments.ts`, lines 139 and 173.
- Time zone: `calendarFor` in `scheduler/leadmoments.ts`, line 620.
- The Monthly pair: `nextMonthlyByWeekday` in `scheduler/leadmoments.ts`,
  line 488.
- If it is missed: `scheduler/tree.ts`, lines 342, 402 and 481.
- Flexible: `scheduler/tree.ts`, line 864.

**All of Holidays, file by file** (read 185-new). Besides its option
parts above, Holidays is these files:
- `scheduler/holidays.ts` — the lists, and how each year's dates are
  worked out.
- `modules/holiday-places.ts` — the states and territories to pick from.
- `modules/holiday-dates.ts` — keeping the typed moon-holiday dates, once
  for the whole app.
- `app/holiday-dates.tsx` — the screen for typing those dates.
- `scheduler/newyear.ts` and `modules/new-year-notice.ts` — the New Year
  notice.
- `components/HolidaysCaseBody.tsx` — its page on the Options sheet.

**Where the rest of the app calls into Holidays** (read 185-new):
- `app/_layout.tsx` — loads the typed dates at start, line 143; hands the
  New Year notice to the opening, lines 175 and 186; lists the
  typed-dates screen by name, line 338.
- `app/backup.tsx` — reloads the typed dates after a restore, line 75.
- `modules/backup-settings.ts` — the typed dates' key,
  `holiday_entered_dates`.
- `app/item-edit.tsx` — stops Save while a ticked holiday has no date,
  line 473.
- `scheduler/leadmoments.ts` — the move, through `chosenDaysOn`.
- `scheduler/translators/translate.ts` — hands the ticked days and the
  typed dates to the engine.
- `modules/option-cases.ts` — the federal list and the lookup by name.

**The tests that touch options**, in `scheduler/tests/`: `optionsheet`,
`assembleform`, `translatorcadence`, `leadmoments`, `holidays`,
`newyear`, `tree`, `questions`, `wait`, `miss-candidates`, `missedlines`,
`comingup`, `dailyreset`, `donemarks`, `advancedated`, `newonewins`, and
`onetimeturn`.

## The Mac checks, after every step

From the project folder:

    npx tsc --noEmit
    node --experimental-strip-types scheduler/tests/run-all.ts

TypeScript is silent, and every test passes. The count at 185-new is 652
of 652. A step may add tests; it never loses one.

## The order of the steps (185-new)

Patrick left the order to Claude. Time zone first, as the simplest, to
prove the folder shape, the two lists and the guard test. Flexible and If
it is missed second, because they fit the shape least well today; doing
them early tests the shape against its hardest case while it is still
cheap to adjust. The Monthly pair third, for the rule that both cannot be
on. Holidays fourth, the biggest, onto a shape already proven by five
options. Clearing up and the proof last.

## Step 1 — The shape, the list, and Time zone

Time zone goes first because it is the simplest: one value, one page
button, no partner.

- Write the shape every option fills, `modules/options/option-shape.ts`.
- Write Time zone's folder, `modules/options/time-zone/`, with its
  `meaning.ts` and its `page.tsx`.
- Write the two lists, `modules/options/all-options.ts` and
  `modules/options/all-option-pages.ts`, with Time zone alone on each.
- Write the guard test: the folders and both lists all agree. It is added
  to `run-all.ts` and fails on a folder missing a half, or an option
  missing from either list.
- Each block in `option-cases.ts` asks the list first, then keeps its old
  lines for the options not yet moved. Time zone's old lines come out.
- `OptionCaseBody.tsx` asks the list for the open option's page, and keeps
  its old blocks for the rest.
- Begin the one value store on the Edit page, with Time zone's value in
  it. The bundle keeps the others until their own steps.
- The translator hands Time zone to the engine through its file.
- The engine spot in `calendarFor` gets its comment.
- New tests: Time zone's read, write, clear, keep valid and summary line,
  each against the old answer.

**Built (186-new).** Where it went past the sheet:
- Time zone has a second engine spot, `nextBase` in
  `scheduler/leadmoments.ts`, a one-off reminder's road. Both spots carry
  the comment.
- Clearing an option is written once, in `all-options.ts`, from the saved
  fields each option names. No option writes its own clearing.
- `ReminderItem` takes each option's saved fields by extending its
  SavedFields type, one import and one name per option.
- An option's id must be one of the engine's option names
  (`OptionCaseCode` in `scheduler/inputshape.ts`), so TypeScript refuses a
  misspelling.
- The shared page buttons, `OneButton` and `ChipRow`, are in
  `components/OptionPageParts.tsx`.
- The guard test reads folders on the Mac with Node's real descriptions,
  `@types/node` for Node 24, a declared development package.
- Patrick's decision: Time zone has one rule for "holds a zone", for saving
  and for the engine alike, so a damaged saved zone follows the phone.

## Step 2 — Flexible and If it is missed join the road

- Their two folders, each with its `meaning.ts` and `page.tsx`. If it is
  missed's words move out of `option-cases.ts` into its `meaning.ts`.
- The Edit page's two separate pieces of state, for these two, join the
  one value store that Step 1 began. The bundle for the options not yet
  moved stays until their own steps; once Holidays is in, the Edit page
  holds one store only.
- Save writes them through the list; the by-hand lines in
  `assemble-form-item.ts` come out.
- `chosen-options.ts` stops joining two roads.
- On the kinds' table, `asksWhenMissedBit` and `asksWeeklyTimingBit` fold
  into each kind's one option list. `keepAnswersForKind` keeps doing
  what it does for the saved Done stamp Flexible counts from.
- The engine spots in the tree get their comments.

**Built (186-new).** Where it went past the sheet:
- `flexibleFrom`, the Done stamp Flexible counts from, is Flexible's own
  saved field, kept or dropped by Flexible's "keep valid".
  `keepAnswersForKind` is gone; `dropRetiredAnswer` in the translator only
  drops the old retired yes or no.
- "Changes the schedule" is a question each option answers itself,
  `changesSchedule(before, after)`, not a list of fields. Save asks it of
  every listed option after `SCHEDULE_FIELDS`.
- An option says when it is offered, `offeredWhen`: If it is missed only on
  a reminder with a time. `offeredOf` in `all-options.ts` applies it, and
  `optionsOfferedFor` in the translator gives a saved reminder's offered
  options.
- The kinds' option lists now name `flexible` and `whenMissed` where they
  are offered; `asksWhenMissedBit` and `asksWeeklyTimingBit` are gone.
- If it is missed's four answers and their words are in its folder.
- The sheet's page gets the option's kind as a prop, in place of the old
  answers bundle. The pages list is looked up as a fixed table,
  `OPTION_PAGE_BY_ID`, so the code checker's rule against making a page
  while drawing is met.
- Old and new compared: the old code's answers for the sheet, the engine,
  Restore, the quick lists and Save were recorded first, and the new code
  gave the same 953 lines.

**For Step 3:** "changes the schedule" is the method above, so the pair's
fields come out of `SCHEDULE_FIELDS` and into their own `changesSchedule`.

## Step 3 — The Monthly pair

Same Day Nth Week and Day of First Full Week move together, because the
rule between them moves with them.

- Their two folders, each with its `meaning.ts` and `page.tsx`.
- "Shuts out" says the rule once. `withExclusiveGroup`,
  `applyExclusiveGroupToItem`, `clearExclusiveGroupFields` and the three
  named-bit helpers give way to the one general rule.
- `SCHEDULE_FIELDS` in Save takes their fields from "changes the
  schedule".
- `withMonthlyRepeat` in the translator asks the pair through their
  files.
- Edit's date-picker lines, 629 to 659, ask whether any weekday pattern
  is complete through the list, not by name.
- New tests: the pair's rule, with each side completed in turn, and both
  complete writing neither, as today.

**Built (187-new).** Where it went past the sheet:
- The shape gained one part, `completion`: whether the option is complete,
  with "shuts out" and "picks the day" inside it, so TypeScript refuses
  either without the question.
- The rule is said once, in `all-options.ts`: `withOptionChange` on the
  sheet; inside `keepListedOptionsForCodes`, so Save, Restore, Edit's
  opening and the quick list agree; and the engine hand-off skips both when
  both are complete. `dayPickedByOption` and `clearDayPickers` answer Edit's
  date picker.
- Gone: the table's `exclusiveGroupBits`, `exclusiveGroupBitsOf`,
  `MONTHLY_WEEKDAY_EXCLUSIVE_GROUP`, and `withMonthlyRepeat`. The pair hands
  the engine its weekday entry alone, on the month repeat the kind already
  has.
- The engine hand-off takes the kind's list with a Quarterly's step by days
  counted (`allowedOptionCaseCodesOf`), in place of the pair's own check.
- The weekday short names have one home, `constants/day-names.ts`.
- Patrick's decision: "keep valid" follows the shape's rule, one rule for
  the sheet, Save, Restore, the quick list and the engine, as with Time
  zone. A week other than 1st to 4th or Last, or a weekday other than Sunday
  to Saturday, drops the option; a day-after that is not a whole number from
  1 to 28 is dropped and reads as the 6th.
- Old and new compared: 658 recorded answers. Only two kinds changed, both
  on purpose: a saved reminder with both complete shows neither on the quick
  list, and the damaged values above are dropped.
- The guard test also checks that "shuts out" is mutual. 692 of 692.

## Step 4 — All of Holidays in one folder

**All of Holidays stands by itself, in one folder (Patrick, 185-new).**
Not only the option, but everything that is Holidays: the lists, how the
dates are worked out, the states to pick from, the typed moon-holiday
dates and their screen, the New Year notice, the move, and the option's
two files. The folder is `modules/options/holidays/`, so it is found
where the other options are. It holds more than the two files every
option has; the guard test asks only that those two are there.

The biggest step, so it goes in three parts, each its own go and each
one kind of work: Holidays joins the lists; the rest of Holidays moves in;
the move gets its control bits. The Mac checks pass after each part, and
no part mixes moving files with changing them.

**Why three, and in this order.** The sheet first had two parts:
everything moved in, then Holidays joining the lists along with the
control bits. That order cannot pass the Mac checks between its parts. The
guard test takes every folder in `modules/options/` as an option, so a
`holidays` folder holding its page but no `meaning.ts`, and on neither
list, fails it three ways until the second part is done. Letting the guard
skip Holidays would be patchwork, and loosening it to check only listed
folders would let a forgotten option folder through, which is what it is
there to catch. So Holidays joins the lists first.

**Part 1 — Holidays joins the lists.**
- Its folder, `modules/options/holidays/`, with its `meaning.ts` and its
  `page.tsx`. `components/HolidaysCaseBody.tsx` becomes the `page.tsx`,
  taking the props every option's page takes.
- Its `meaning.ts` takes `tickedHolidayIds`, `withHolidayChange`,
  `keepHolidayChoices`, and its parts of the blocks in `option-cases.ts`.
  The rule "no list means the 11 federal" is written there once, and the
  limit of three own days once, instead of twice each today.
- Holidays goes on both lists, so the Edit page holds the one value store
  only.
- The translator hands Holidays to the engine through its `meaning.ts`,
  the typed dates included.
- Edit's Save check, line 473, becomes a question any option can answer:
  whether anything stops Save, and the words to show. Holidays is the only
  option that answers it today. Edit then names no option.
- The rest of Holidays stays where it is for this part: the lists and how
  the dates are worked out, the states to pick from, the typed dates and
  their screen, and the New Year notice. The two new files reach them
  where they are.
- Old and new compared, as in Steps 2 and 3: the old code's answers are
  recorded first, and the new code gives the same.

**Built.** Where it went past the sheet:
- The shape gained one part, `stopsSave`: what stops Save, its words, and
  the label of the button that opens the option's page. `saveStopOf` in
  `all-options.ts` asks each offered option, so Edit names no option.
- The old bundle, `OptionSettings`, is gone, with `applyConnectedOptions`,
  `optionsFromItem` and the rest: it held only Holidays and a
  calendar-shading value that nothing read. The saved `shadeCalendar` field
  stays. Edit, Save, the sheet and the quick list carry the one value store.
  What is left in `option-cases.ts` is for Step 5: the sheet's rows, the
  Guide's words, the quick list, and taking off the fields no page writes.
- Holidays' read is its "keep valid": one rule for the sheet, Save,
  Restore, the quick list and the engine. `holidaysAreOn` and
  `tickedHolidayIds` say once when Holidays is on and that no list means
  the 11 federal. The New Year notice asks them too; its words are
  unchanged, because the federal days always have a date, which a test
  checks for 1990 to 2100.
- `SavedCustomHoliday` and the four saved fields moved into the meaning;
  `ReminderItem` takes them. Holidays is first on both lists, in the order
  the kinds name it.
- The engine spots `applyHolidayMove` and `carriedHolidayFire` carry the
  comment.
- Found and mended: Edit and Scheduled Reminders' details stopped with an
  error on a reminder whose own days were not a list. Save and Restore
  never write one, so it was never seen in use.
- Decided: "keep valid" follows one rule for Holidays, as with Time zone
  and the Monthly pair, so the engine reads a damaged choice as Restore
  does: no repeated holiday, only real days of the person's own, at most
  three.
- Old and new compared: 6,272 recorded answers. 76 changed, all on saved
  values of the wrong shape: the engine reading them as Restore does, and
  the error above gone. 703 of 703.
- Reopened later, to check the work for easier routes taken where a better
  one existed. Four were, and are fixed. The page decided "own days come
  once" by naming Appointments; the kinds' table now answers it,
  `comesOnceOf`, from a kind having no unit to repeat in, and the sheet
  hands every page `comesOnce`. The New Year notice counted ticked
  holidays on the raw saved reminder; `tickedHolidayIdsOfSaved` reads it
  through Holidays first, and `tickedHolidayIds` no longer repeats the
  cleaning. `holidaysAreOn` tells TypeScript the move is there, so the
  engine hand-off uses it rather than checking by hand. Write asks the move
  as it asks the other three. 1,192 answers compared; the one that changed
  is a repeated holiday no longer counted twice in the notice's own list.
  737 of 737.

**For Part 2:** the files in the folder that reach outside it today, and
point inside once the rest moves in: `meaning.ts` to
`scheduler/holidays.ts`; `page.tsx` to `modules/holiday-dates.ts`,
`modules/holiday-places.ts` and `scheduler/holidays.ts`. And
`scheduler/newyear.ts` now asks the meaning.

**Part 2 — the rest of Holidays moves in, nothing else changes.**
- The other files listed under "All of Holidays, file by file" move into
  the folder: `scheduler/holidays.ts`, `modules/holiday-places.ts`,
  `modules/holiday-dates.ts`, `app/holiday-dates.tsx`,
  `scheduler/newyear.ts`, and `modules/new-year-notice.ts`.
- `app/holiday-dates.tsx` stays as a five-line stand-in that hands off to
  the screen in the folder, because the app keeps its screens in `app/`.
  The reminder pages already work this way.
- Every file that called into Holidays now points into the folder. No
  behaviour changes; the tests change only where they find the files.

**Built.** Where it went past the sheet:
- The names in the folder. `scheduler/holidays.ts` is `holiday-lists.ts`,
  since `holidays/holidays.ts` would say nothing beside `meaning.ts`.
  `scheduler/newyear.ts` is `new-year.ts`, beside its pop-up,
  `new-year-notice.ts`. The date screen is `holiday-dates-screen.tsx`.
  `holiday-places.ts` and `holiday-dates.ts` keep their names.
- `app/holiday-dates.tsx` is the stand-in, so the screen's address, its
  line in `app/_layout.tsx`, and the New Year notice's jump to it are
  unchanged. The screen's opening comment names the stand-in.
- `new-year.ts` says in its opening comment why it alone in the folder may
  ask the kinds' table. The shape's opening comment, in `option-shape.ts`,
  says a folder may hold more than its two files.
- The engine reaches the folder once, for `chosenDaysOn`, from
  `scheduler/leadmoments.ts`. Nothing in the folder but `new-year.ts`
  reaches the translator.
- The test files keep their names and their place in `scheduler/tests/`.
- The old paths were also written in `docs/designed-implementation.md` and
  `docs/reminder-shape.md`; both name the new one.
- TypeScript silent, 703 of 703, and the code checker gives the same
  findings as before the move, none in Holidays' files.

**Part 3 — the move gets its control bits.**
- **The move gets its own file, with control bits (Patrick, 185-new).**
  Today about nine yes-or-no facts decide the move, spread over
  `applyHolidayMove`, `carriedHolidayFire` and `fireOfSetMoment` in
  `scheduler/leadmoments.ts`, with the final pick in `baseMoment`. They
  move into one file in Holidays' folder, `holiday-move.ts`: the facts
  are gathered first as plain yes-or-no bits, then the moment is read off
  them. A control-bits shape, not a tree, because it is "gather the
  facts, then pick", not a long branching path. It becomes Holidays' one
  entry in the engine.
  - The bits: Holidays is on; the day was already shifted for a short
    month; it falls on a ticked day; before or after; the moved day lands
    on another ticked day; and, for Day after, the holiday's own time has
    passed while its moved alert is still ahead and earlier than the next
    one.
  - No change in behaviour. Every existing holiday test passes unchanged.
  - New tests read the bits alone, the Day after carried case among them.
  - `leadmoments.ts` calls the new file where it called the three
    functions.

**Built.** Where it went past the sheet:
- `modules/options/holidays/holiday-move.ts` has two ways in, one for each
  place the engine called the old functions: `nextHolidayFire`, from
  `baseMoment`, and `movedOccurrence`, from the Weekly Done road.
  `applyHolidayMove`, `carriedHolidayFire` and `fireOfSetMoment` are gone
  from `leadmoments.ts`; `baseMoment` keeps only its repeat-until check.
- Two sets of bits. `MoveBits`, for one occurrence: Holidays on, shifted for
  a short month, on a chosen day, Day before, lands on another chosen day;
  `moveStepOf` reads the day's step off them. `CarriedBits`, for the Day
  after alert carried over: Day after, repeats, the occurrence before has
  passed, it moved, its moved alert is still ahead, and it is earlier than
  the next one; `carriedIsNextBit` reads them.
- The engine hands the move what it needs, so the move never asks the
  engine: its calendar arithmetic, as `MoveCalendar`, and the step back to
  the occurrence before, as a function the move calls only for Day after on
  a reminder that repeats.
- A fact that cannot apply is a plain no and is not worked out, so the phone
  does the same work as before.
- New tests, `scheduler/tests/holidaymove.test.ts`: the bits alone, the
  facts gathered from real days, and three cases the engine's tests did not
  cover — a short-month day on a chosen day, Day after going the other way,
  and a carried alert no earlier than the next. All three passed on the old
  engine first. 715 of 715.
- Old and new compared: 3,439,914 recorded answers, every one the same.
  The record took 48 reminders of every kind, each with Holidays off, on
  for the federal days, for neighbouring days, for every holiday, and for
  days of the person's own on the last days of short months, Day before and
  Day after, asked across fourteen months and at the edges of each answer.

**Once all three parts are in:**
- **One direction, inside the folder.** The files the engine and the
  translator use — `meaning.ts`, the lists, and the move — never ask the
  kinds' table or the translator. The New Year notice does ask the table
  which kinds offer Holidays, which is safe because nothing the engine
  uses reaches the notice.
- **What stays outside, as one-line hook-ups:** the stand-in screen in
  `app/`; the screen's name in `app/_layout.tsx`; loading the typed dates
  at start and the New Year notice at the opening, both in
  `app/_layout.tsx`; reloading the typed dates after a restore, in
  `app/backup.tsx`; the backup's key; the engine's two calls to the move,
  in `baseMoment` and the Weekly Done road; and Holidays' line in each of
  the two lists.

## Step 5 — Clearing up, and the proof

- `option-cases.ts` is left with nothing that names an option. What is
  left either moves into the list's file or the file is retired.
- `OptionCaseBody.tsx` has no option ids left in it.
- `OptionCaseCode` in `inputshape.ts` covers all six, or gives way to the
  list's own ids.
- **The proof:** a test that puts a pretend seventh option on the list,
  and shows the sheet offers it, Save writes it, the quick list shows
  it, and a kind that does not offer it has it cleared, with no other
  file touched.
- Count the files each option touches again, and write the counts into
  the handoff.

**Built (190-new).** Where it went past the sheet:
- Two of its parts were already done by earlier steps: `OptionCaseBody.tsx`
  named no option, and `OptionCaseCode` covered all six.
- `modules/option-cases.ts` is retired. The sheet's rows, the quick list and
  the Guide moved into `all-options.ts`. The three saved fields no page
  writes any more, `floatDay`, `shiftedChoice` and `afterSetDay`, are dropped
  in the translator's `dropRetiredFields`, which was `dropRetiredAnswer`; both
  places that kept the options already called it next. `floatDay` and
  `shiftedChoice` came off `ReminderItem` too, so nothing can start using
  them again; the four retired fields are described only in
  `dropRetiredFields`.
- The Guide (Patrick, 190-new): each option's words carry its own line,
  `guide`, and the sheet's Guide is built from them in the list's order,
  between its opening and closing words in `all-options.ts`. The Monthly
  pair's shared line became two; every other word is unchanged, which a test
  checks. Each line names its kinds by hand, so a second test reads the
  kinds each line names, through the names in `constants/page-names.ts`, and
  checks them against the kinds' table: every list a kind has, under every
  Quarterly step, so a kind that offers an option under some steps only is
  named as a problem the line cannot express. It is handed the table, and
  is also run on made-up lines and a made-up table, to show it fails where
  it should. The sheet's rows carry their own words, `OptionRowWords`, and
  not the Guide line. A note in brackets, such as "(once it has a
  time)", is the option's own condition, in the same file as the line, and is
  not checked.
- `OptionCaseCode` gave way to the list's own names, `OptionId`. An option
  owns its name; the kinds' table and the pages list take only names on the
  list, so a misspelling there is refused. "Shuts out" takes any name, and
  the guard test already checks each one named is listed.
- Named for the list's own word (Patrick, 190-new, after a review of the
  step). The options were "case codes" in names and "ids" in the type, so
  the names took the list's word, and two took clearer ones:
  - `allowedOptionCaseCodes`, `allowedOptionCaseCodesWhenDayStep` and
    `allowedOptionCaseCodesOf` on the kinds' table are `allowedOptionIds`,
    `allowedOptionIdsWhenDayStep` and `allowedOptionIdsOf`;
  - `keepListedOptionsForCodes` and `keepOptionValuesForCodes` are
    `keepOfferedOptions` and `keepOfferedOptionValues`, since what they
    are handed is what is offered;
  - `optionCasesForCodes` is `optionCasesFor`, and the sheet's
    `offeredCodes` is `offeredIds`.
  "Case", the sheet's word for an option's row, stays.
- The proof needed the list's work written once for any list:
  `optionListOf(list)`, with the app's list handed in at the bottom of
  `all-options.ts` and its parts exported as before. The proof,
  `scheduler/tests/optionproof.test.ts`, hands in the app's list with three
  pretend options added, using every part of the shape. A seventh, a note:
  the sheet offers it, with its row and Guide line, only once the reminder
  has a time; Save writes it and Edit reads it back; the quick list shows
  it; it stops Save when too long; a change to it starts the schedule
  again; the engine is handed it only where it is offered; a damaged value
  is dropped; and a kind that does not offer it has it cleared. An eighth
  and a ninth, a pair that shut each other out and pick the day: completing
  one clears the other on the sheet, both complete on a saved reminder keeps
  neither and hands the engine neither, and a new date clears the one that
  picks the day. The app's list never sees them. Its saved field is named with a cast and the kind's list handed in,
  since a real option's would mean touching `reminder-types.ts` and the
  kinds' table; the pages list is left to the folder guard and the
  TypeScript check, since the Mac tests cannot open a page. What the proof
  covers: the list's own work. It does not run
  Save's, the sheet's or the quick list's own functions with the pretend
  option, because those ask the kinds' table for a reminder's options. They
  name no option themselves and go through the list's work, which is why the
  proof is made there.
- Counted again, outside each option's own folder: Holidays 11, Time zone 6,
  Flexible 8, If it is missed 6, Same Day Nth Week 7, Day of First Full Week
  7. What they are is in the handoff. Found in the count: Save still clears
  Flexible's `flexibleFrom` by name; left as a piece of its own.
- TypeScript silent, 731 of 731, and the code checker gives only the older
  finding in `ScreenOptionsSheet.tsx`.

## Sittings

Steps 1 and 2 took one sitting, and Step 3 another. Step 5 took one. Each
step, and each part of Step 4, is its own go.

## Not in this sheet

- **The lasting log for medicines.** Its shape is not decided, and this
  plan does not have to fit it (Patrick, 185-new: "not a showstopper").
  It may not suit the option shape: every option here changes when a
  reminder comes, and the lasting log changes what is kept afterward.
  Today each page keeps one log of up to fifty lines
  (`modules/history-log.ts`), cleared by Clear All or by older lines
  dropping off. The lines are written from the page buttons
  (`modules/reminder-items.ts`) and the morning check for missed
  reminders (`scheduler/scheduler.ts`). A lasting log needs its own
  keeping, its own clearing, and a place in the backup, mostly outside
  any option folder. If it does not fit, it becomes a feature of its own,
  with at most a switch in Options.
- **The User's Guide.** Nothing the person sees changes, so nothing in the
  guide changes.
- **The other survey findings** — the kinds' hand-written lists, and the
  backup's entries — are in the handoff, not built here.

## Open questions, for Patrick

1. **Settled (Patrick, 185-new): two files per option, together in the
   option's own folder, with a test that fails if either half is
   missing.** He agreed the options must be testable, so two files is
   fine, and asked for each option's own folder so the two halves are
   harder to miss. The first proposal had put the halves in two
   different folders. On a second look, two lists are needed, one of
   meanings and one of pages, and the guard checks that the folders and
   both lists agree; Patrick agreed.
2. **Settled (Patrick, 185-new): all of Holidays goes in one folder,**
   its app-wide parts included, rather than leaving those where they are.
   Asked whether the app-wide parts should stay put, he asked whether it
   made more sense to have all of Holidays by itself. It does. Only
   one-line hook-ups stay outside. The same shape suits the medicine log,
   if it turns out to be a feature of its own. See Step 4.
3. **Settled (185-new): the order in "The order of the steps".** Patrick
   left it to Claude: Time zone; Flexible and If it is missed; the Monthly
   pair; Holidays in two parts; clearing up and the proof.
