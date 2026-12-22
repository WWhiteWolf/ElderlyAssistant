# Options — the redesign

This file holds the Options redesign while it is worked out: what is
decided, what is a plan, and what is open. The design is built,
and the Options in the app now are described in
`docs/designed-implementation.md`, under Options.

## Why

Simplify normal use (Patrick, 174-new). A person can go in, do the
basics, and use the app that way without touching anything fancy. The
extra features stay, but away from the everyday work: in Options,
explained there, for whoever goes looking. This is the test for every
Options decision.

## Decided

- **Nothing is on by default** (Patrick, 176-new). A new reminder has no
  option on. Every option is opted into by the person, one reminder at a
  time.
- **Each option shows only the side a person opts into** (Patrick,
  176-new). Weekly shows only "Flexible"; left alone, it
  is Fixed. Holidays shows only "Day after"; left alone, it is Day before.
- **Options is reached only through the Options button on Add and Edit**
  (Patrick, 174-new). It is not a page of its own and has no Home badge.
  Opened from a kind's own Add or Edit, it knows which kind it serves,
  so each kind's options are easy to enable and disable.
- **Day before is the default; Day after stays a choice on each
  reminder** (Patrick, 174-new). A reminder that lands on a holiday comes
  before it, so the person can plan ahead. The person sees only a Day
  after button, to switch a reminder to the day after, for things like
  trash pickup that really do happen after the holiday.
- **If the chosen move lands on another holiday the person selected, the
  reminder goes the other way instead** (Patrick, 174-new). A Christmas
  reminder on Day before, with Christmas Eve also selected, goes to
  December 26. Nothing more elaborate: the person brings their own
  judgment to anything odder.
- **Holidays lasting several days** (Hanukkah, Passover, Ramadan) stay on
  the list as their first day only. Any extra days are the person's own
  custom days (Patrick, 174-new).
- **A new Weekly starts as Fixed**, staying on its set day the way a
  person expects. Flexible is turned on in Options (Patrick, 174-new).
- **An option that does not work for a kind is not shown** (Patrick,
  174-new).
- **Where Options is explained** (Patrick, 174-new). The User's Guide
  gives Options only a brief description and does not explain it. The
  Options modal has its own Guide button, which explains Options in
  general and does not go into any one option. Each option has its own
  link or button to a detailed explanation of that option.
- **State holidays: the person picks their state first**, then that
  state's holidays are shown (Patrick, 174-new).
- **Holidays are chosen per reminder** (Patrick, 176-new): the state, the
  holidays ticked, and the three custom days. Every holiday starts
  unticked, the 11 federal ones included.
- **A state's own day follows that state** (Patrick, 176-new). When a
  set-date day falls on a weekend, the reminder treats it as the state
  does, in one of three ways (looked up at 177-new; each place's answer
  is its Weekend line in `docs/holidays.md`):
  - Friday or Monday: Saturday is kept on the Friday before, Sunday on
    the Monday after, as the federal days are;
  - Monday only: Sunday is kept on the Monday after, and Saturday stays;
  - not moved: the day stays where it falls.
- **The six moon holidays stay on the list, and the person fills in their
  dates** (Patrick, 176-new): Ramadan, Eid al-Fitr, Eid al-Adha, Diwali,
  Holi, and Lunar New Year. The app does not look them up. A date is
  typed once for the whole app, and every reminder with that holiday
  ticked uses it. Until a year's date is in, that holiday moves no
  reminder that year. The Holidays explanation makes all of this clear.
- **Any date that is not set, or that the sources cannot pin down, is
  the person's to edit** (Patrick, 178-new). This takes in the worked-out
  days, such as Easter and the Jewish holidays, as well as the unsettled
  ones. Where the app knows the date, it fills it in, and the person can
  change it. Where it does not, the date shows question marks until the
  person types one, and until then that holiday moves no reminder. As
  with the moon holidays, a date is typed once for the whole app.
  **Every missing date shows question marks, the moon holidays included,
  so a missing date looks the same wherever it is** (Patrick, 178-new:
  be consistent). The cases known now:
  - South Carolina's Confederate Memorial Day: May 10 in 2026 and 2027,
    when May 10 and the second Monday in May agree; question marks from
    2028, when they part.
  - Election Day, on the customary list: the federal date in even years;
    question marks in odd years.
  - Indiana's and West Virginia's primary election days, Louisiana's
    Lundi Gras, and Virginia's half day before Thanksgiving: question
    marks.
  - Arizona's Native American Day, Navajo Code Talkers Day, and
    Constitution Commemoration Day: their set date in a year it falls on
    a weekday; question marks in a weekend year, since when the day is
    then kept is not known (Patrick, 180-new). American Family Day is
    always the first Sunday in August.
  - Delaware's Return Day: question marks in even years. In odd years
    there is no Return Day, so it has no date, shows no question marks,
    and never comes up in the New Year notice (Patrick, 180-new).
- **The New Year notice** (Patrick, 176-new). It comes up at an opening
  whenever a holiday showing question marks for the current year is
  ticked on some reminder, naming only those: the moon holidays and the
  question-mark days alike (Patrick, 178-new, for consistency). It first
  comes up at the first opening in January. "Enter dates" opens a short
  page of date boxes; "Later" puts it off until the first opening on the
  following day, not the next opening (Patrick, 181-new). It stops once
  every ticked one has this year's date.
- **A typed date works the same wherever it is typed** (Patrick, 188-new
  reopened). The Holidays page and the page of date boxes show each
  holiday in the one date row. Saving a date, or taking a typed one away,
  runs the scheduler again at once, so every reminder with that holiday
  moves for it. The button that takes a typed date away shows once one is
  typed, on both: "Use the app's date" where the app has its own date for
  that year, and "Clear this date", which brings the question marks back,
  where it has none.
- **A typed date that is not a real one is never saved** (Patrick,
  finding 73). Save date hands nothing over until the date is a real one
  the person has set: a holiday still showing question marks opens with no
  date set, and tapping Save date before one is set, or with the box
  outlined red, brings words instead of saving.
- **A day of one's own is a row, and its draft has its own Save** (Patrick:
  the three typed-date places work one way, as the Edit page does). The row
  shows its name and date, the year added when it is not this year's;
  tapping the date opens its draft, and Save closes the draft back into the
  row. Its name and date change nothing until its Save. One box is open on
  the Holidays page at a time, so opening another, or leaving, drops a
  draft left unsaved. "Add a day of your own" opens an empty draft, and the
  day joins the list as a row at its Save. A day with no name is not
  saved, since its row would be blank; Save gives the Edit page's own
  message. Every Save beside a typed date closes the keyboard first, and
  with the box outlined red it saves nothing and gives the one warning the
  Edit page gives. Those Save messages live in
  `components/save-messages.ts`; Save date's words for a holiday with no
  date yet live in `modules/options/holidays/holiday-date-row.tsx`.
- **A ticked holiday needs its date before Save** (Patrick, 182-new). A
  reminder with a holiday ticked that shows question marks for this year
  cannot be saved. A warning names the holiday and says to pick its date
  or untick it, and offers to open the Holidays page. This holds even when
  the holiday has already gone by this year, since typing this year's date
  is harmless, and on every Save, an Edit included. So the date is there
  from the moment of ticking, and the New Year notice is what asks for the
  next year's dates in January.
- **The Holidays page shows this year's dates only** (Patrick, 181-new),
  not a choice of this year or next.
- **Typed dates that cannot be read** (Patrick, finding 120). They are kept
  as the reminders and the logs are, and a read that failed is not known,
  never empty.
  - **Damaged, the log's way** (Patrick): every date that can still be read
    is kept, and the app says so. The New Year notice, under its own title,
    says some typed dates could not be read and asks for the ticked
    holidays left without a date, naming them. With none left without a
    date, it says only that some could not be read, once. A mark kept with
    the typed dates carries this until nothing is left to ask for. A typed
    date that can be read and no longer counts, as for a holiday the lists
    no longer hold, is passed over without a word. The title and the words
    are in `modules/options/holidays/new-year.ts`.
  - **The phone failing to hand them over**: the app reads them again at
    each opening until it can, and the alerts are set again then. Until
    then Save does not stop for a date, the New Year notice is quiet, and
    the Holidays page and the page of date boxes say the typed dates could
    not be read just now and to close and reopen the app, where the typed
    dates would show. A set date still shows. The words are
    `TypedDatesUnread` in `modules/options/holidays/holiday-date-row.tsx`.
- **Reminders saved before the redesign** that move for holidays get the
  11 federal holidays ticked, so they keep behaving the same (Patrick,
  176-new).
- **What the state list holds** (Patrick, 174-new and 175-new). Federal
  holidays are always in the federal list, so a state's list never
  repeats them. A common day shows up only as common: a day on the
  customary or religious list, such as the day after Thanksgiving or
  Christmas Eve, is never repeated in a state's list. Washington, D.C.
  and the five inhabited territories are picked like states. Inside the
  state selection, shown only once a state is picked, are that state's
  own holidays that are not federal, such as Lincoln's Birthday where a
  state keeps it. Which holidays each state has comes from looking them up and
  using what is found.
- **Select all on the state and federal lists**, with a tick box on each
  holiday so any one can still be unticked (Patrick, 174-new).
- **No separate cap on how many holidays are selected** (Patrick,
  174-new). The list itself is the maximum, about 40 for any one person.
  A holiday move shifts the reminder's own alert to another day and adds
  none, so the number selected does not use the phone's places.
- **Three custom days**, for a day that is not a holiday anywhere but
  matters to the person (Patrick, 174-new). Each has a name and a date.
  They go wherever Holidays is, and the page decides the kind of day,
  with nobody asked: every year on Monthly, Quarterly, and Yearly; once
  on an Appointment.
- **Holidays comes off Birthdays** (Patrick, 174-new). A birthday stays
  on its date.
- **How a choice is stored** is a whole-engine rule, written in
  `docs/designed-implementation.md` under "What a person chooses in
  Options": a bit where it fits, otherwise whatever suits the engine,
  settled when it is coded.

## Add, Edit, and what moves into Options — decided

All decided by Patrick, 174-new.

- Add and Edit get simpler: one Options button, and the questions now on
  the form move into Options, which has its own pop-ups.
- **"Fixed or flexible"** (Weekly) moves into Options.
- **"If it is missed"** moves into Options. Its three answers are Hold it
  until I delete it, Hold it until the next one comes, then let it go,
  and Drop it. With nothing chosen, a missed reminder is dropped; the two
  Hold answers are opted into (Patrick, 176-new, in place of the
  middle-answer default decided at 174-new). Saved reminders with no
  answer are dropped too. This undoes #157-new and #160-new, where both
  questions start with nothing picked and Save asks for whichever is
  unanswered.
- **What each answer does, and a fourth answer** (Patrick, 179-new).
  Longest first:
  - Hold it until I delete it: the missed line stays until the reminder
    is done or deleted.
  - Hold it until the next one comes, then let it go: as built.
  - The missed line stays a short while: 3 days on Weekly, a week on
    Monthly, Quarterly, Yearly, and Birthdays, and 3 days on Daily
    (Patrick, 181-new). These are the lengths a reminder with no answer used to keep. The words on
    the Options page come back to Patrick with the other page words.
  - Drop it: the opening message names it, as it does today, and then it
    is gone. No missed line on any kind, and so no late Snooze from one.
    Nothing chosen reads as this. Before 179-new the engine kept a
    dropped reminder's line until the next one came due; that was wrong.
- **Daily offers all four answers** (Patrick, 181-new). On Daily, Hold
  it until the next one comes is much the same as Drop it, and both stay
  rather than make it more complicated.
- The User's Guide and the Options page itself say clearly which options
  work for which kinds.
- **Add shows only the Options button.** The list of the kind's options
  at the bottom of Add, each with a short description, goes away. This
  undoes #133-new.
- **Edit shows the options already chosen as one quick list**, not the
  separate rows it shows now. To change one, there is an edit button by
  the list, or the Options button.
- **Scheduled Reminders**, opened from Settings, shows the same quick
  list in a reminder's details when it is tapped. That details view is
  not yet read in the code.

## How it was before the redesign (read in the code, 174-new)

What the app does now is in `docs/designed-implementation.md`, under
Options.

- `app/item-edit.tsx` has an Options button at the top of Add and Edit,
  shown only when the kind has options. It opens the Options sheet.
- On Add, the bottom of the form lists every option the kind may carry,
  each with a short description; tapping one opens the sheet at it. On
  Edit, the bottom lists only the options already set.
- Each kind sees only its own options, from its row on the translator's
  table. The ones that do not apply are left out, not greyed. Bucket
  List has no Options button.
- "Fixed or flexible" and "If it is missed" sit on the form itself, start
  with nothing picked, and Save asks for whichever is unanswered.

## Holidays

**Now.** Holidays is on Monthly, Quarterly, Yearly, and Appointments. It
came off Birthdays (174-new) and is not on Weekly (#157-new). Nothing is
ticked until the person opts in. Each reminder ticks its own holidays from
the federal, state, customary, and religious lists in `docs/holidays.md`,
and may add up to three days of its own. A reminder saved before the
redesign, with Holidays on and no list, has the 11 federal holidays
ticked. A set-date holiday that falls on a weekend keeps the Friday or
Monday where its place observes one. A date the app cannot work out, such
as a moon holiday's, is typed by the person once for the whole app, and
Save stops while a ticked holiday has no date this year. All of it is in
`modules/options/holidays/`: the lists and their dates in
`holiday-lists.ts`, the date row both pages share in
`holiday-date-row.tsx`, and the move, its one entry in the engine, in
`holiday-move.ts`. Which holidays count only changes which days are due
days, so it sits outside the decision tree.

**The idea (Patrick, 174-new).** Each reminder with Holidays gets a list
to choose from. Every holiday starts unticked, the 11 federal ones
included (Patrick, 176-new). Other holidays are listed for the person to select, grouped
so they are easy to find. It is only a list to select from.

**Candidate list** (Patrick: a good starting place; nothing settled on
which go on it). Each is marked by how the app finds its date: fixed (a
set date or set weekday), formula (moves each year but can be worked
out), or table (follows the moon; the person fills in its date each year,
176-new).

- Federal: the 11 now in the app, unticked until chosen.
- State, customary, and religious: in `docs/holidays.md`, each state
  with its own holidays (175-new).

## Open

The weekend lookup was done at 177-new. No listed holiday falls on February 29. A day of
the person's own on February 29 follows the February 29 ruling in
`docs/designed-implementation.md`; how a February 29 birthday is handled belongs to Birthdays.

Patrick settled the two small questions at 181-new. Both differ from what
is built, so the code changes:
- Daily offers all four answers, the short while being 3 days. It was
  built leaving the short while out, since on Daily the app keeps no
  missed line. Found in the code (181-new): the 3-day length also ends
  when the next one comes due, which on Daily is the next day, so Daily's
  3 days must not stop there. Several missed lines on one reminder are
  already handled: recent days keep a line each and older ones fold into
  one line.
- The Holidays page shows this year's dates only. It was built as a
  choice of the two.
- The New Year notice's "Later" puts it off until the first opening on
  the following day. Read at 182-new: the notice was not built, so this
  is built with it.
