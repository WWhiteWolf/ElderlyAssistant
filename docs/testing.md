# What testing has covered and will cover

Written at #124-new. This is the record Pending 1 asked for
(Patrick, #52-new).

A during-build sitting is thrown away. A run is not kept. The
checks below are what those two do not leave behind. This file
does not copy the checks, and it does not keep a run.

## The Mac checks that stay

They live in `scheduler/tests`. There are 1104 of them, in 67
files, one file to a subject. Each one fixes the moment it is about,
so the day it is run does not change the answer. On Expo 58 all 1104
pass, and the type check, `npx tsc`, is silent. They run with
`node --experimental-strip-types scheduler/tests/run-all.ts`. The
count is kept here and only here, and it is the run's own number.

What they are about:

- Rolling a dated item forward, and keeping a 31st.
- A held row or badge: the place under the finger, and the neighbours making room until it is let go.
- Creating the replacement before the old reminder is removed.
- Arming one occurrence, and not a second copy.
- Save writing from the table.
- Backup reading the Settings keys, and Replace writing them.
- Restoring from a backup: a file that cannot be used, Replace over a damaged list, the alerts set once from the restored times, an older backup calling nothing missed, a save that fails, and Merge.
- A save that fails: what was there is put back, the person is told in the right words, Try Again does it again, two messages take turns, no save anywhere in the app says nothing without a reason on the list, and each try writes its line in the App's log.
- Banner buttons and the list's Snooze choices sharing one catalog. One Time has no Skip.
- Birthday lines, the age, and the next year.
- A new day taking the Daily tick off.
- What the opening pop-up says, and what it stays quiet about.
- A lead time becoming a moment, including holidays, the 31st, and Weekly Done holding until the next real fire.
- Which items were due on the days that rolled, and so which misses get written.
- The one ordered path when Memory opens, and what waits until the app is in front of the person.
- Banners already on the phone coming down when Done is saved.
- The words on Scheduled Reminders.
- A wanted list against a pretended phone queue, including the ceiling and an unreadable list.
- A saved item becoming the one reminder the phone would be told to hold, with only the soonest lead armed.
- A second day-roll waiting, and a second run waiting.
- One saved-list change waiting for another.
- Done, Skip, and a push-back, and an item with no time not being wanted.
- Each kind reaching the common shape, and an unknown backup kind changing nothing.
- The Weekly tick staying until that cycle has come round.
- The Birthday Snooze, the OK-only early alert, and the Coming up line.
- Daily's short Snooze of 1, 5, or 10 minutes.
- A Snooze, from the tap to the day it shows and the alert it arms.
- Which time Done, Skip, and the alert work on.
- The new one winning over a snooze still waiting from before.
- The missed lines a page draws, and deleting one.
- The decision tree, with every possible answer run through it.
- "If it is missed", fixed or flexible, and a flexible Weekly's timing.
- Every saved One Time becoming an Appointment.
- The Options sheet's choices, and Holidays turned on and off from the Holidays page.
- The holiday lists, and how each date is found.
- When the New Year notice speaks, and what it names.
- The home page's arrangement, and what a backup carries of it.
- A held row on a long list landing under the finger after a scroll.
- The free trial's end date, and adding and changing waiting once it is over and unpaid.
- The test set loaded through Replace: taken whole, the list alone, and each reminder speaking when the set means it to.
- The three Merge sets: each file taken whole, the list alone, nothing left out, each reminder speaking when its set means it to, the holiday ahead, the weekday gone by and the next 31st on other days, and an evening set too late for the evening refused.
- The app's clock: the phone's when nothing has moved it, ahead by the offset and back, and no file but the clock's own two asking the phone's clock.

These checks do not prove the phone. A sitting does that, and
the sitting is what gets thrown away.

## Sittings that were thrown away

The automated load was built so a person could watch banners
arrive close together. It was four pieces: a scenario, a loader,
a checker, and a cleanup. It was tried on the simulator first,
then on the phone. At #45-new that phone run had 23 passed and
0 failed, after two engine faults from the sitting before had
been mended. The four pieces then left the app. They were for
what the Mac checks cannot prove: a saved item reaching the
engine, the phone queue receiving the notice, the banner words
and buttons, Done, Delay, Skip, and reopening, and recovery
after the app has been closed.

The Sit set at #52-new brought longer-term items near, so they
would fire in a day or two. Wednesday morning all seven fired,
on the simulator and on the phone. Nothing fired at 9:20. That
was his decision: One Time has no reminder at the set time. The
restore file for that set is not kept.

## What his iPhone has shown

The live handoff says the phone proof it carries is complete.
On the load it calls build 98:

- The lists end above the bottom of the screen, so a swipe to delete does not move the page.
- After 24 hours on the build 97 load, no reminder already marked Done fired again. The one reminder that did arrive was for something actually missing.
- A reminder whose set day is a holiday stays on the moved day. Thanksgiving 2026 shows Friday 27 November, including on the calendar.
- Weekly Done puts the next real speaking time on the phone, holiday move included, and the mark comes off when that time arrives.
- A holiday elsewhere in the week does not push the set day.
- Home badges change order while one is sliding.
- Birthday and its backup, the day-roll lock, Settings backup and the back-drag, the Settings Guide tile names, and the designed-machine jobs are verified on the phone.

Testers are on TestFlight External. His phone has the list change, and it verifies.

#134-new. Birthday list reorder, Backup, and Daily Snooze work on the
iPhone and on the Galaxy.

## What his Galaxy has shown

Android number 5 (1.0.0) is the internal test on the Galaxy, and it
is working. The Play account is open. The bottom of the screen is
fixed, and that is verified. Android does not turn, and that is
verified. Backup works on this load. On the older load, Restore only
opened a backup that had already been downloaded, and Export would
not save a file.

## The phone test

The building is finished, and the testing is done once, on the finished
app; he does not want to keep retesting. It was done on his phone with
build 151, on the evening of 2026-12-22 and the morning after, with the
test set loaded through Replace from Backup and the App's log exported
afterwards and read. The set is `docs-ref/test-set.json`, made by
`docs-ref/make-test-set.ts` for the moment it is loaded, so its times are
counted from then: seven reminders built by the Save form's own code, one
for each thing no Mac check covers, and one Bucket List line for Replace to
name and leave out. The file carries nothing but the reminders, so the
phone's own name, times, look, Home arrangement and logs stay.

What it covered, and what the App's log showed:

- Every alert came at its set time.
- A Snooze and then Done on a Daily: snoozed from the Daily page, Done from
  the snoozed alert.
- Done on an alert with the app closed: the app woke, saved the Done and
  its log line.
- A Birthday's early reminder an hour before, OK'd from the alert, then
  Done on the birthday itself, which moved it to the next year.
- A Daily left alone: the morning roll wrote its missed line, held until
  deleted, and nothing else on Daily was called missed.
- An Appointment's two early reminders, OK'd from the alerts, and OK on the
  appointment itself. The roll called the Appointment missed, which is the
  design: only Done finishes an Appointment, and OK does not. The script
  had said nothing else would be called missed; the script was wrong.
- A Monthly dated on a day of his own, moved to the day before: it came
  that evening, and Done moved it to the next month.
- Done tapped days ahead on a Weekly's row: the tick showed, the Weekly log
  took its line, and the next alert moved to the week after. Whether the
  tick stays through the next morning was still to be looked at.
- Replace from his real backup onto a phone holding reminders, then Merge
  from an export onto it: each question named the Bucket List lines as left
  out; Replace brought the reminders, the Settings and the Home order; Merge
  added only the reminders and log lines not already there and left the
  Settings alone. A Merge from a file whose reminders were all already on
  the phone added nothing and said Merge complete.

What it did not cover: a move off one of the listed holidays other than New
Year's and Christmas, and the pages, which his daily use carries.

File A of the Merge files was run in the same build on the evening of
2026-12-26. He merged it at 8:40 PM, its seven Dailies came ten minutes
apart from 9:00 PM, and the App's log was exported at 10:04 PM and read.
What it showed, on the phone and in the log:

- An alert coming with the Edit page open sounded and did not drop down.
- Done on a Daily's row; and, after it was un-checked and given a new time,
  its alert at the new time and Done from that alert.
- An alert dropping down over Calendar, and a tap on its words opening
  Daily with the reminder outlined.
- Snooze from an alert, Done on the row, then un-check: the Done took the
  snoozed alert off, the un-check set it again for the same moment, and it
  came.
- Snooze from an alert, then a new time on Edit: the snoozed alert and the
  next day's were taken off, one was set at the new time, and it sounded
  once.
- Skip from an alert, with its Skipped line on Daily's Log.

What it did not show: Done on an alert while Daily's Log is open, and
whether a new time alone makes a Daily already marked Done sound again the
same evening. How an alert is shown is not in the App's log, so the first
and third lines rest on what he saw. A6, the Daily left alone, goes on into
the mornings of 2026-12-27 and 2026-12-28.

## What is still to be tried, and how

Built & To Be Tested in `docs/pending.txt` holds what the phone has not yet
shown. The lines that need an alert to arrive use three Merge files of test
reminders brought in with Merge from Backup, his real reminders kept;
`docs-ref/build-sheets/build-sheet-merge-files.md` says what each file holds
and covers. File A is run but for A6, and files B and C are still to run.
The long-run and mid-run lines, the leap year, the spring clock change, a
month away, a week-old backup, were the Clock tests in the test clock build,
run on 2026-12-26 from `docs/clock-tests.md`, every one matching.
