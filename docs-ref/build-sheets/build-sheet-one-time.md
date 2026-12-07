# Build sheet — One Time comes out of Daily (#161-new)

Self-contained. It carries the decisions and where the code stands, so a
sitting builds from it without the full reads. Three steps, in order, one
go each. The guide wording is not here; it is in `docs/guide-changes.md`,
done together with other guide changes.

## The decisions (Patrick, #161-new)

- Daily means it repeats. Something that happens once is an Appointment.
  The Daily page no longer offers One Time.
- An Appointment must have a time; one cannot be saved without one.
- A new Appointment opens at 12 noon on today's date, the same as
  Monthly, Quarterly and Yearly, and Save asks AM or PM (Patrick,
  #162-new).
- One Times already saved become Appointments. Each keeps its own date
  and time. One with no time gets 12 noon and a warning saying the time
  was set to 12 noon, change it if needed. One with no date gets the day
  it comes in and a warning saying so, change it if needed. An
  Appointment already saved with no time gets the same noon and warning.
- When a One Time becomes an Appointment, its "Time of" reminder is
  dropped, because the Appointment's own alert at that time already does
  the job, with Done, OK and the Delays.
- A One Time already marked Done becomes a finished Appointment and
  behaves like any other Appointment; the one-day tick was only needed on
  Daily.
- The warning is a second line on the Appointment's row on the
  Appointments page: "Time set to 12 noon — change if needed" or "Date
  set to the day it came in — change if needed". If both were missing,
  it gets both lines. It comes off when that Appointment is opened and
  saved.
- On an Appointment, a before reminder's alert has only OK, which makes
  it go away. No Snooze, no Done.
- The alert at the Appointment's own time has Done, OK, Delay 15, Delay
  30 and Delay 60, the set One Time has today.
- An Appointment has Snooze on its own row on the Appointments page too.
  It offers 1, 5, 10, 15, 30 or 60 minutes, the list One Time has on
  Daily today.
- Helper: "Is this for today?" goes away. No to "Does this item repeat?"
  goes straight to the step offering Appointment or Bucket List. "Every
  day" in the how-often list becomes "Daily".
- Daily page: New opens the Daily form straight away, with no pop-up.

## Where the code stands (read #161-new)

- **The saved list** (`modules/reminder-list-storage.ts`) reads every item
  as it is stored; it drops nothing by kind.
- **Restore from a backup** (`app/backup.tsx`) passes the file through
  `sanitizeCurrentReminderItems` in `scheduler/translators/translate.ts`,
  which drops, without a word, any item whose kind is not in `rulesByKind`.
- **One Time's row** in `rulesByKind` is `oneTimeCadenceRules`: the
  Appointment rules plus button set `onetimeactions` (done, ok, snooze15,
  snooze30, snooze60), snooze source `oneTimesnooze`, Done of `thisCycle`,
  date written as today, time only if set, Options of time zone only.
- **Appointments' row** is `appointmentsCadenceRules`: button set
  `appointmentsok` (ok only), cannot be snoozed, Done ends the item
  (`completed`), date required, time only if set, and a missing time is
  read as 12:00 by `dueOf`.
- **An Appointment's alerts**: `leadTimesOf` is the moment itself plus each
  before-reminder chip. In `scheduler/remindersfor.ts`, `oneOffAlert` arms
  them; `baseReminder` keys the moment itself as part `base` and each chip
  by its own reminder id. Every one of them carries the same button set
  today, so the at-time alert and the before alerts cannot yet differ.
- **Alert sources** are listed in `scheduler/sources.ts`
  (`oneTime`, `oneTimesnooze`). The button sets are in
  `scheduler/banneractions.ts`.
- **Warnings in the app today** are in several places: a pop-up on save
  (`scheduler/warn.ts`, the phone-full warning, and the red-box Check Date
  & Time pop-up on the Add page), the pop-up at opening about reminders
  that did not arrive (`scheduler/notice.ts`), the saved-list read warning
  written on the list page (`components/CadenceListPage.tsx`), and the
  Options sheet's warning line (`components/ScreenOptionsSheet.tsx`).

## Step 1 — Appointments first

**Built #162-new.** The new set is `appointmentactions`; before alerts
read `beforeBannerButtonsCode`; the snooze source is `appointmentssnooze`;
the time is written as `alwaysPendingDate`.

- Time required: `app/item-edit.tsx` — the Appointment form's time is no
  longer optional (`optionalTime`, `formHasTimeSet`, and the save check).
- Two button sets for an Appointment: before-reminder alerts keep
  `appointmentsok`; the alert at its own time gets Done, OK, Delay 15, 30
  and 60. The rules need a before-alert button set beside
  `bannerButtonsCode`, and `baseReminder` picks by part (`base` is the
  moment itself).
- Snooze: Appointments become able to be snoozed, with their own snooze
  source in `scheduler/sources.ts` and `pushedBackStampOf` reading
  `snoozedUntil`. The alert handler in `app/_layout.tsx` and the tree's
  `hasSnoozeButton` give the Appointments row its Snooze.
- Mac checks: the alert sets, the snooze source, and the row's Snooze.

## Step 2 — Saved One Times become Appointments

**Built #162-new**, in `modules/one-time-to-appointment.ts`. It runs in
`runDailyReset` before the day roll, and on Restore. The fields are
`timeSetToNoon` and `dateSetToToday`. A filled-in time or date also
writes `timeSetAt`.

- One change of the saved list, on opening, before anything translates
  it: each `oneTime` becomes `appointments`, keeping id, label, notes,
  date, time and before-reminder chips, except the "Time of" chip (an
  offset of 0 minutes), which is dropped. No time: 12:00 and the warning.
  No date: today and the warning. An Appointment with no time: 12:00 and
  the warning. A One Time already marked Done is written as a finished
  Appointment. Every kind keeps Done in the same two fields of
  `ReminderItem` (`modules/reminder-types.ts`): `completed` and `doneAt`.
  The kind changes and those two stay; Appointments' `isDoneOf` reads
  `completed`. (See Open 5: a One Time done on an earlier day has already
  had both cleared.)
- The warning lines. Two new fields on `ReminderItem`, one for "time set
  to 12 noon" and one for "date set to the day it came in", written by
  the change above. `components/ReminderItemRow.tsx` shows today a
  subtitle line and a snooze line; it gains the warning lines, one per
  field set, and `components/CadenceListPage.tsx` passes them on the
  Appointments page. Save on the Add page clears both fields: the form
  item is built in `modules/assemble-form-item.ts`, which is where they
  are left off. Check that `sanitizeCurrentReminderItem` keeps the two
  fields on Restore.
- The same change on Restore, before `sanitizeCurrentReminderItems`, so a
  backup's One Times are turned, not dropped.
- Mac checks: each case, and a backup holding One Times.

## Step 3 — Remove One Time

**Built #162-new.** `oneTime` and `oneTimesnooze` stay as retired sources
the scheduler owns, so a waiting alert is cancelled.
`modules/daily-row.ts` and its check are removed.

- Daily page (`components/CadenceListPage.tsx`): New opens the Daily form
  directly; the pop-up, the "One Time for today" button, the One Time
  checks in `isVisitor`, `dailyRowLabel`, `withButtons`, the tap, and the
  short snooze list come out.
- Add page (`app/item-edit.tsx`): `oneTime` out of `KINDS`, the One Time
  set-up, and `DAILY_ONE_TIME_PRESETS`.
- Helper (`app/where.tsx`): the `today` stage goes; No goes to `kind`;
  Cancel from `kind` goes back to `repeat`; "Every day" becomes "Daily".
- The kind itself: `modules/reminder-types.ts`, `scheduler/inputshape.ts`
  (the kind and `onetimeactions`), `rulesByKind` in
  `scheduler/translators/translate.ts`, the tree's cases in
  `scheduler/tree.ts`, `modules/reminder-items.ts` (`FROM_PAGE`, the log
  key, `DAILY_KIND_RANK`, the date line), `modules/daily-row.ts` ("One
  Time only"), `constants/page-names.ts`, `scheduler/queueview.ts`,
  `app/_layout.tsx` (`pageForKind`), `app/log.tsx`, and comments in
  `shown-on-date.ts`, `miss-candidates.ts`, `scheduler.ts`,
  `option-cases.ts` and `daily-snooze.ts`.
- Alerts already waiting on a phone under `oneTime` or `oneTimesnooze`:
  the scheduler must still recognise and cancel them. Check how
  `scheduler/reconcile.ts` decides what it owns before taking those
  source names out.
- Mac checks: about a dozen test files under `scheduler/tests` use
  `oneTime`; each is changed or removed.

## Open — to settle with Patrick, one at a time

1. ~~Where the noon and date warning shows.~~ Settled: a line on the
   row, under the decisions above.
2. ~~Which delays the Snooze on the Appointments row offers.~~ Settled,
   under the decisions above.
3. ~~One Time's "Time of" chip.~~ Settled: dropped, under the decisions
   above.
4. ~~A One Time already marked Done.~~ Settled: a finished Appointment,
   under the decisions above.
5. ~~A One Time done on an earlier day.~~ Its Done tick lasts that day
   only; once the day is over, `clearSpentTicks` in
   `scheduler/dailyreset.ts` clears `completed` and `doneAt` with it.
   Settled: the change runs once, so it comes in like any other past
   Appointment. If it looks missed, the person deletes it. Nothing is
   deleted for them.
