# Standing rulings — Daily Reminders

Rulings Patrick has made that still govern, but are needed only when
their subject comes up. They are not part of the opening read. Before
working on a subject, check its heading here. A new ruling goes under
its subject here; a ruling needed every session goes in `handoff.md`
instead.

## The reminders and the engine

- **Reminders being rock solid is the top goal — but not the only one,
  and consistency is another high priority.**
- **"Rock solid is for when you use it."**
- **When something has to give, the old reminder is thrown away and the
  new one kept.**
- **The reminders should follow established practice** rather than a
  private arrangement that happens to work.
- **Older reminders restored from a backup are to be usable.** A reminder
  with no saved "time set" mark can come in through Restore, so that path
  is not covered by "do not worry about past saves". With no mark there is
  one schedule and everything the reminder carries counts, so it continues
  as saved; the first Save that changes its schedule writes the mark. The
  rule is `belongsToThisSchedule` in `scheduler/inputshape.ts`, pinned by
  a test in `scheduler/tests/donemarks.test.ts`.
- **A rule that has to be remembered at every place that might need it
  is the wrong shape.** Build it into the machinery instead.
- **Engine facts belong in the one description of each kind.** What the
  add screen shows stays on the form. A special extra rule for one type
  of item is the other thing.
- **Exclusive groups cannot both be true.** Turning one on turns the
  others off. There is no both-true case for the translator to handle.
- **A snooze does not carry a missed reminder past its day.** On Daily,
  once the new day begins, the missed one's Snooze button goes; its line
  stays, hanging from the day before and showing it was snoozed, because
  the next day's reminder takes its place. On the other kinds, a snooze to
  another day goes to that day as a whole reminder, and a snooze of
  minutes, late in the day, disappears the next day. A snooze set on
  purpose to a later day is a move, not a miss, and it stands. What
  counts is the length, whatever the button is called: minutes end at
  midnight, and a Delay by a day, a week or a month keeps its button on a
  missed line as long as the line lasts. Each push-back is named by its
  word, Snooze for minutes and Delay for days, on the alerts and in the
  pop-up, which shows the Snoozes on their lines and the Delays on theirs.
  This replaces the earlier ruling that a Snooze button hangs on as long
  as its missed line would. Built on the Mac.
- **An Appointment has no Snooze.** By its own time it is too late to
  snooze; the early reminders are the ones that matter. The alert at its
  own time offers only OK, to make it go away, as the early reminders do.
  Done does not delete an Appointment, only Delete does, so the alert
  needs nothing else. This replaces the earlier ruling that an Appointment
  can be snoozed from its alert and its row. Built on the Mac.
- **A new day or time saved while a snooze waits replaces the snooze.**
  Taking the time off takes the snooze away too. In his words: "Have the
  new time replace the snooze," and "The snooze should go away also."
- **A change to Holidays on Edit starts the schedule again, as a new day
  or time does.** Asked of a Skip, he said: "the Skip no longer counts."
  Holidays counting as part of the schedule, so that a waiting snooze and
  an early reminder's OK from before belong to the old schedule too, was
  Claude's recommendation, and Patrick agreed. What counts as a change is
  under `timeSetAt` in `docs/designed-implementation.md`.
- **Do not connect `floatDay`** unless Patrick says otherwise.
- **"Hold it until the next one comes" stays as it works.** Missed lines
  pile up beside the new one, and all go together once the new one is
  done or snoozed. He first said it was not working right; once the
  piling up was laid beside "Hold it until I delete it", he said: "leave
  it as is." Its help words, which say the line goes when the next one is
  due, are a separate matter and are not settled by this.
- **Each closed-app notice has its own thread name.** This Expo does not yet
  hand that name to the phone. Do not poke the notification library to make
  it work early.
- **The two exceptions to "do not worry about past saves" are the One Time
  turn and Birthdays saved by version 1.0** (his decisions). A One Time saved
  on a phone, or in a backup, still becomes an Appointment, on opening and on
  Restore; build 128, on the App Store, still has One Time. A Birthday saved
  by version 1.0, its year of birth still in its saved year, still has it
  split off, on opening and on Restore. Version 1.0 was on the App Store
  before the year of birth had its own place, and build 128 does not split it.
- **The day the Edit page shows is the day it still comes on after Save** (Patrick). A
  flexible Weekly's Edit page shows the day it now comes on, and after Save
  it still comes on that day, so after a new time it comes on the day the
  page showed, not on the weekday first set. It is the same answer as finding 118: April 30
  picked for a reminder on the 31st is the 30th. He has answered this kind
  of question several times; a like case is covered here and is not asked
  again. What counts as a new day is under `timeSetAt` in
  `docs/designed-implementation.md`.

- **Do not go looking for more rare "Coming up" cases** (Patrick: "We're
  going backwards instead of forwards").

## The app's design

- **Build modular.** Each piece goes in or comes out whole, with no
  patchwork spread across the code.
- **Every page opens with the one header, at one height and in one band**
  (Patrick). The title sits at the same height on every page, in a band of
  the same size and look. A page that differs is brought to the others; the
  pages that match are the pattern.
- **Dates and times have one home, `constants/dates.ts`.** The date words,
  the fixed form a day is saved in, whether a day exists, a month's last
  day, noon, the start of a day, "so many days later", and the 30-day
  delay and 31-day free month are each written there once, with their
  tests in `scheduler/tests/dates.test.ts`. A new date or time sum goes
  there, not into the file that needs it.
- **A saved option value of the wrong shape is dropped, by one rule.** The
  same rule for the Options sheet, Save, Restore, the quick list and the
  engine; nothing is guessed. Decided for Time zone, the Monthly pair and
  Holidays in turn, so it governs every option.
- **Approved words live in the code only; the design points to them**
  (Patrick). A design document says what a message says and names the file
  that holds its exact words, rather than quoting them, so a change to the
  words cannot leave a second copy behind.
- **What a backup carries, and what Replace and Merge do with each thing,
  the Settings and the home arrangement included,** is in
  `docs/designed-implementation.md` under **Backup**, and only there.
- **The App's log is a plain record of who did what and when, for the
  oddballs, and is never shown** (Patrick). It is called the App's log, his
  name, in the chat and in the documents. It is separate from every other
  function: it takes nothing over, and it is not compared with, trimmed
  against or fed from the Log pages. No decision in the app rests on it; each
  reminder carries its own facts. One thing looks in it: Claude, when Patrick
  sends the backup file to have a fault found. Replace does not read it, and
  leaves the phone's as it is (Patrick). What it holds, for how long, and how
  it reaches the Mac are Claude's to work out (Patrick). Built; the design is
  in `docs/designed-implementation.md` under **The App's log**.
- **A person can send the App's log to Patrick from Feedback** (Patrick,
  2026-12-27), so he can have a fault diagnosed and fixed. A button on
  Feedback sends it. What is sent is the whole App's log, by itself, with the
  names X-ed out. The person does not have to say what went wrong: "That
  should be observable from the log." So the log's data holds "the whole of
  the reminder(s); Kinds, settings, options". The app and phone details "do
  not need to be added until it needs to be sent, done by the sender".
  The app's settings are added then too (Patrick, 2026-12-29: "The app's
  settings wait for the sending").
  His further decisions of 2026-12-29: "The notes are X-ed out with the
  names." A person's own words are tied to a reminder by its kind and its
  time, the User's Guide tells the person so in detail, and the Feedback
  pop-up points to the Guide for the details, by a link that opens the Guide
  at that section. When Mail is not set up on the phone: "Say so plainly and
  point them to the Guide".
  Four suggestions of Claude's, and he agreed to each (2026-12-29): one
  letter carries what the person typed on the form and the log as a file,
  and Send Feedback stays as it is for a letter without the log; the new
  code is two files beside the backup's two, split the same way; the phone's
  model is read through Expo's own device part, added in the same new build
  as the mail part; and the words on Feedback, in the message when Mail is
  not set up, in the letter and in the Guide's new section are as Claude
  drafted them. Two more, agreed the same day: the file adds the reminders
  as they stand at the sending, X-ed out the same way, since a reminder not
  made or changed since the log began holding reminders whole is nowhere in
  it whole; and a third new file holds the writing of a file into the app's
  own storage, for Export and the sending alike.
  A Replace does not keep how the earlier reminders were set, and writes no
  line for the reminders it takes off the phone (Patrick, 2026-12-29: "This
  is NO").
  Written; how it is met, and what is still open, are in
  `docs/designed-implementation.md` under **The App's log**.
- **Replace is for a fresh start, and Merge is for a phone that already has
  things** (Patrick). Replace puts the whole backup in place of what is on the
  phone, the page logs included, and keeps nothing done on the phone since the
  backup was made. Merge keeps everything on the phone and adds the backup's
  reminders and log lines that are not already there; it leaves the Settings
  and the home arrangement. Replace stays available on a phone that holds
  reminders, since the test reminders are loaded through it; its question says
  what it is for. The detail is in `docs/designed-implementation.md` under
  **Backup**.
- **Landscape is an optional view.** The allowed turns are 0°, 90°
  counter-clockwise, and 270° counter-clockwise. 180° upside-down is
  out.
- **Android stays upright** (Patrick, #122-new). The phone does not
  turn. That is verified on the Galaxy. The landscape ruling above is
  the iPhone.
- **There is no Siri.** It is out of the app entirely.
- **There is no password to open the app.** The phone being open is
  enough. Do not add another.
- **Anything deleted for good asks first** (Patrick, #148-new).
- **The old-page scrub preserves nothing for backward compatibility.**
  An old-named identifier still used by the current build is changed
  through its whole live path. There is no old page data to clean up.
- **The design description of the app is the designed implementation.**
  A specific task that is already done belongs there, or in history,
  not in this live handoff.
- **The build sheets are the pattern for a new page** — each
  self-contained, carrying the answers themselves rather than pointing
  at other documents.
- **The morning, midday and evening times are set once in Settings and
  apply to every reminder.** A single reminder has no times of its own;
  Patrick weighed that for Appointments and chose the one set.

- **A new code file is brought to Patrick before it is made** (Patrick). The
  index covers only the documents, so where a new code file goes is his to
  agree first.

## The User's Guide

- **The User's Guide gets a whole rewrite later** (Patrick, 170-new).
  Every change it needs is handled then, not piecemeal. The gathered
  changes wait in `docs/guide-changes.md`. It still describes One Time,
  and may still give Weekly Holidays.
- **The saved-list read warning stays out of the User's Guide.** It is on
  both phones.

## Publishing and the App Store

- **App Store release is manual.** The journey is `docs/connect-submit.md`.
  What is already in App Store Connect stays there.
- **Do not file a trademark on the name** (Patrick, #123-new). Use it.
  The copyright line is his name and the year. File later only if
  someone else starts using the same name on a similar app, or if he
  asks. Apple would not take My Reminders (#139-new). The store name
  is Daily Reminders.
- **Do not take up Xcode Cloud** (Patrick, #123-new). Stay with the Expo
  build steps.
- **Do not re-enter banking or tax, and do not make a second in-app
  purchase.** Apple's confirmation email lists them. They were already
  done. There is one developer account. The free agreement and the
  paid agreement are that same account.
- **Each Expo step is installed fresh, with every npm check on.** Delete
  `node_modules` and `package-lock.json`, then install. Installing over the
  old set stopped on a false conflict that a clean install does not have: the
  date picker's optional peer on react-native-windows, which wants an older
  React Native. Do
  not turn the checks off with `legacy-peer-deps` or `--force`. Expo goes up
  one version at a time, in a session of its own, and he tries each on his
  phone before the next; the text-size patch may need fitting again. A fresh
  install reports advisories inside Expo's own build tools, none in code that
  goes on the phone; npm's offered fixes are downgrades and are not taken.

## Android and Google Play

- **The Android name is `com.molliedog.ElderlyAssistant`.** It is the
  same id as the iPhone (Patrick, #121-new).
- **The Android path is Google Play** (Patrick, 2026-10-01). The
  account is open (#128-new).
- **Play Console and the phone use two different sign-ins** (Patrick,
  #134-new). Play Console on the Mac is the Comcast account. The
  Galaxy's Play Store is the iCloud account. The internal-test link
  is opened on the phone only after the Play Store is on the iCloud
  account.
- **An internal tester is added by the Google email in the Play Store
  on that Android phone** (Patrick, #134-new). A mailbox that receives
  mail is not enough, and Play Console says that address does not
  exist. The join-on-the-web link is emailed to them, or sent in a
  text (Patrick, #135-new). Up to 100 can
  join. Do not use the closed test.
- **The Galaxy and Android items are on the back burner** (Patrick,
  172-new). Do not offer them as open until he brings them up.
- **Do not raise the closed-test count** (Patrick, #122-new).

## Scrapped, not to be raised

- **The Timer, Memory Test, Vault and Shopping are gone from this app for
  good.** Nothing of them is kept, moved or carried over; Shopping is an
  app of its own.
- **Birthdays do not show the person's age. The feature is dropped.** The app
  does not work out an age; the person works it out from the birthdate. The
  age is out of the code: the reminder, the Calendar day's list and a Birthday
  on Daily say Birthday and the first name. Do not raise it again.
- **Protection for a Replace cut off partway is not to be built.** It was
  built and taken out: a restore is over before anyone could leave it, and
  tapping Replace again puts a failed one right (Claude's recommendation,
  Patrick agreed).
- **Scrapped, decided not to happen (Patrick, #156-new):** whole-file
  backup encryption, the Watch List overhaul, and helping a user check
  why a reminder is not working — the run record on Scheduled
  Reminders, Check My Reminders, and the background task that tops the
  queue. They are not considered for any part of the build, and not
  raised.
- **The Time zone option is dropped** (Patrick). Nobody used it; every
  reminder follows the phone. No reminder on any phone has a saved zone,
  so nothing is needed to take one off, and the two old zone fields do not
  go on the list of retired fields. Not raised again.

## The record

- **`pending.txt` is Claude's, and is kept up to date as things happen.
  `pending.docx` is Patrick's, made from it at the close** (Patrick,
  #152-new, in place of #149-new).
- **Missing history is not rebuilt** (Patrick, #152-new). Sessions
  #129, #131, #133, #135, #140, #143 to #146, #158, 228 and 264 have no
  entry in `handoff-history.md`, and they stay that way. `check-docs.py`
  no longer reports them.
- **What testing has covered and will cover lives in `docs/testing.md`**
  (Patrick, #52-new; written #124-new). A during-build sitting is
  thrown away. A run is not kept.
- **Commit names and the session number are not one series.** Do not
  try to line them up.
- **A finding handed to other work is counted with the finished and is
  carried on that work's list. It is not listed separately** (Patrick).
  Finding 67 went to the Guide rewrite's list this way. One whose
  remainder stands by his decision is finished too, not open in the count.
- **This file and the design documents have separate jobs.** A ruling
  here is looked up when its subject comes up; the design documents are
  what the code is built from. A ruling that also appears in a design
  document is not a copy to merge, and the two are not compared.
- **The separate Reminder Engine folder is history at Reminder Engine
  4.** Students-Assistant is going away, so Memory's own documents are
  the one live engine design. Do not maintain a second current copy in
  that folder.
- **The documents in `docs` other than `pending.txt` are Claude's working
  files** (Patrick: "whatever you recommend. these files are for you").
  Their shape, and where a fact lives, are decided by `docs/index.md` and the
  writing rules, not asked of him; the one thing brought to him is a fact
  the index gives no home. `pending.txt` stays his list, in his plain words.

- **A design document found behind the app is brought in line, not only
  listed** (Patrick: "I am getting concerned that nothings is getting done to
  bring the design doc current"). What follows from his words is Claude's
  shaping: where the app is as he decided, the document follows the app; what
  goes beyond a plain correction is told to him in one message before the go;
  and only what is truly his is asked.
- **Git is not read from a sitting.** His leave to read it for the tracing of
  where the faults came from ended with the tracing; a later sitting that
  needs it asks again (Patrick).
- **Every finding of the code analysis is to be done, not only the faults**
  (Patrick: the app code is to meet what he asked of it, "unless there's
  absolutely no way around it"). One that cannot be goes to him with the
  reason. The fixes go part by part, the engine first, then Options, then
  each of the other parts and pages, a part finished before the next is
  opened. The analysis is finished; its record is `docs/code-analysis.md`.
- **A finding's own account of the code is checked before it is built on.**
  Finding 45 said the engine already asked `optionsOfferedFor`, and it did
  not. Each claim is read against the file before it is written or acted on.
