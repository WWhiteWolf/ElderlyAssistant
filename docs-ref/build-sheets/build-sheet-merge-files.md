# Build sheet — the Merge files

I am in no hurry. I work alone. Be thorough. No shortcuts. Do not use an
easier way over the better or best way. If there is any question, check
the options or bring it to me. Do not put the same thing in more than
one place unless it is absolutely necessary. Do not make any edits
without an explicit Go.

In: the three Merge files — the decisions, what each file holds and why,
the test-set script rewritten whole, the Mac check whole, the index
lines, and what Patrick does on the phone with each file. Out: the
session building them starts here and reads nothing else. The code
quoted as "today" was checked against the working tree on 2026-12-23,
after the commit that followed build 151; if a quoted passage no longer
matches, stop and compare before applying.

## What this is

Three backup files of test reminders that Patrick brings onto his phone
with Merge from Backup, on the Backup page of the real app. Merge adds
only the reminders that are not already on the phone and leaves his own
reminders, his Settings, his Home arrangement and his notes alone, so his
phone is never emptied and restored. Each test reminder carries its
instructions in its own note. When he is done with one he deletes it;
merging the file again brings it back, fresh.

They are for the same-evening tests of Built & To Be Tested 1 to 22, the
ones that need an alert to arrive. The long-run and mid-run tests, which
wait on the calendar, are the test clock build's, in
`build-sheet-test-clock.md`.

## The decisions

- The same-evening tests are tried with test reminders brought in by
  Merge, with his real reminders kept on the phone; over time everything
  can be tested, and a failure gives a clearer picture of the fault
  (Patrick).
- The testing is done once; what the test on the evening of 2026-12-22
  proved is not tried again (Patrick). The lines it proved are named under
  **Left out**.
- Claude proposed, and Patrick let stand with his go: three files, so no
  evening is overloaded — two evening files, whose alerts all fall within
  about three hours of the Merge, and one coming-days file, whose
  reminders play out over the following week.
- Claude's, made in this sheet: the one script that makes the Replace set
  makes the Merge files too, by a set name on the command line, so there
  is one way of building a test reminder; each file is made shortly before
  it is merged, as the Replace set was, so no alert time has gone by; the
  reminders are named by file letter and number, "A1" to "C8", so a row on
  the phone and a line on his list say the same thing; and no Merge file
  carries a Bucket List line, since Merge naming one was proved on
  2026-12-22.

## What each file holds

Minutes count from the moment typed on the Mac, which is the moment he
taps Merge.

**File A, `merge-evening-one.json` — seven Dailies, ten minutes apart.**

| Name | When | For | What he does |
| --- | --- | --- | --- |
| A1 Edit page open | +15 min | item 2 | New or Edit open when it comes: it sounds and does not drop down; it is in the list when he swipes down |
| A2 Log page open | +25 min | item 4 | Daily's Log open when it comes; Done on the alert; the line is there, timed "7:25 PM" |
| A3 Over Calendar | +35 min | item 7 | Calendar open; the alert drops over it and the page changes; a tap on its words opens Daily with it outlined |
| A4 Snooze Done un-check | +45 min | item 9 | Snooze 15 min on the alert, Done on the row, un-check: snoozed again, and the snoozed alert still comes |
| A5 Snooze then new time | +55 min | item 1 | Snooze on the alert, then a new time ten minutes later on Edit: the snooze goes; it sounds once, at the new time |
| A6 Leave me alone | +65 min | items 1, 4 | Hold it until I delete it; left alone. Tomorrow: a note on its Missed line on Daily's Log. The day after: the opening notice names the day. Then Done: both lines on its log |
| A7 Skip from the alert | +75 min | item 3 | Skip on the alert: Daily says Skipped, with its log line |

**File B, `merge-evening-two.json` — Appointments, two Monthlies and a Birthday.**

| Name | When | For | What he does |
| --- | --- | --- | --- |
| B1 Two early reminders | +180 min, early at +60 and +120 | item 9 | OK on the newer early alert, then on the older: Coming up goes and stays gone |
| B2 Early reminder added late | +180 min, no early | item 10 | An hour after the Merge, 2 hours before is put on at Edit: Coming up shows, as the only warning |
| B3 Moved later | +150 min, early at +90 | item 9 | When the early one comes, the appointment is moved two hours later on Edit, OK on the old alert; the new early one brings Coming up |
| B4 Night before | tomorrow 10:00 AM, early the evening before | item 10 | Merged before his evening time; that time is then changed in Settings to one already gone by: Coming up shows and stays until the appointment |
| B5 Done on the alert | +100 min | item 8 | Done on the alert: the tick shows; not called missed next morning |
| B6 Delay 1 Month | +110 min | item 1 | Delay 1 Month on the alert: the row moves 30 days ahead |
| Mabel Test | +130 min | item 1 | The alert says Birthday Mabel, with no age |

The Birthday is named Mabel Test because the alert takes the first word
of the name: `firstNameOf` in `modules/birth-year.ts`.

**File C, `merge-coming-days.json` — nothing sounds tonight.**

| Name | When | For | What he does |
| --- | --- | --- | --- |
| C1 Skip then Done | Weekly, tomorrow's weekday, 10:00 AM | item 3 | Tomorrow: Skip on the alert, then Done on the row: the tick replaces Skipped; next week's alert still comes |
| C2 Done twice | Weekly, the weekday after tomorrow, 10:00 AM | item 3 | Done twice, quickly, on the row today: one tick; next week's alert still comes |
| C3 Flexible | Weekly, three weekdays ahead, 10:00 AM, Flexible on | items 16, 1 | Done on the row today: the line under its name names today. A new time while the tick shows: next week it is due, not done |
| C4 Set by weekday | Monthly, Same Day Nth Week on yesterday's weekday and week, 9:00 AM | item 8 | Done on the row: the tick shows and stays. Un-check: it goes. Un-check on a Daily and a Weekly too |
| C5 Dated the 31st | Monthly, the next 31st, 9:00 AM | item 22 | Only the note changed and saved: still the 31st. Its date set to April 30: the row says Apr 30, and May on Calendar shades the 30th |
| C6 Holiday moved | Appointment on the next listed holiday, 10:00 AM, Day before | item 11 | The row says the day before; on Daily that day; not called missed on the holiday |
| C7 Holiday Monthly | Monthly on the same holiday, 10:00 AM, Day before | item 11 | The row says the day before; Done moves it to the same date next month |
| C8 Holidays changed | Monthly on the same holiday, 10:00 AM, Day before | item 12 | Skipped on the day before; Day before changed to Day after on Edit: it sounds the day after the holiday. Skipped again and saved unchanged: still skipped |

The holiday is the first of New Year's Day and Christmas Day that falls
at least two days after the day the file is made, found from the app's
own holiday list, so the file is right whenever in the year it is made.
Made on 2026-12-23, that is Christmas Day; made on 2026-12-24 or later,
New Year's Day. C4's weekday and week are yesterday's, so its day has
gone by this month; on the first of a month, when yesterday is last
month, it is today's weekday in the first week, and the file says so.

## Step 1 — `constants/dates.ts`: a moment's clock time, once

The script needs a moment's hour and minute as the time wheels hold
them. `twelveHourTimeOf` already makes that sum on its way to the words.
**If `timeOfDayAt` is already in `constants/dates.ts`, from Step 7 of the
test clock sheet, skip this step.**

Today:

    /** A moment's time of day as the app writes it: "2:05 PM". */
    export function twelveHourTimeOf(stamp: number): string {
        const when = new Date(stamp);
        return twelveHourTime(when.getHours(), when.getMinutes());
    }

New:

    /** A moment's clock time, as the time wheels hold one. */
    export function timeOfDayAt(stamp: number): TimeOfDay {
        const when = new Date(stamp);
        return { hour: when.getHours(), minute: when.getMinutes() };
    }

    /** A moment's time of day as the app writes it: "2:05 PM". */
    export function twelveHourTimeOf(stamp: number): string {
        const at = timeOfDayAt(stamp);
        return twelveHourTime(at.hour, at.minute);
    }

## Step 2 — `docs-ref/make-test-set.ts`, whole

The file is replaced whole. The Replace set in it is unchanged in what it
makes: the same seven reminders, the same ids, the same Bucket List line,
the same file name and the same refusal, so `scheduler/tests/testset.test.ts`
passes as it does today. What is new is the three Merge sets, the set name
on the command line, and the helpers they share.

    // The test sets: the reminders Patrick loads onto his phone, built by the
    // same code the Save button uses, so each one's shape is exactly what Save
    // writes. Each reminder's note says what to do with it, and rides with it
    // onto the phone.
    //
    // There are four sets. The Replace set is loaded through Replace from Backup
    // and was proved on the evening of 2026-12-22; it is kept as it was. The three
    // Merge sets are brought in through Merge from Backup, which adds what is not
    // already on the phone and leaves his own reminders, Settings and notes alone:
    //
    //     evening-one   seven Dailies, ten minutes apart, for the alerts that
    //                   arrive while a page is open and the taps on them
    //     evening-two   the Appointments and their "Coming up" line, two
    //                   Monthlies answered from the alert, and a Birthday
    //     coming-days   the Weeklies, the Monthlies and the holiday moves that
    //                   play out over the following week; nothing sounds tonight
    //
    // The times are counted from the moment he will load the file, so each file
    // is made shortly before, from the project folder:
    //
    //     node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-22 21:00"
    //     node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-23 19:00" evening-one
    //
    // With no set name it writes the Replace set, docs-ref/test-set.json. With one
    // it writes docs-ref/merge-<name>.json. Either way it prints each reminder with
    // the times the engine says it will speak. For the Replace set and the two
    // evening sets every alert falls before midnight on the load day, so the roll
    // comes after them all; a load moment too late for that is refused. The Mac
    // checks are scheduler/tests/testset.test.ts and scheduler/tests/mergesets.test.ts.

    import { writeFileSync } from 'node:fs';
    import { resolve, dirname, join } from 'node:path';
    import { fileURLToPath } from 'node:url';
    import { assembleFormItem, type AssembleFormParts } from '../modules/assemble-form-item.ts';
    import { backupFileText } from '../modules/backup-file.ts';
    import { emptyOptionValues, type OptionValues } from '../modules/options/all-options.ts';
    import { holidayById, holidayDateIn } from '../modules/options/holidays/holiday-lists.ts';
    import type { LeadReminder, ReminderItem, ReminderKind, StoredReminderItem } from '../modules/reminder-types.ts';
    import { textOfList } from '../modules/saved-list-store.ts';
    import { DEFAULT_CLOCK_TIMES } from '../scheduler/clocktimes.ts';
    import { fireAfter, leadMomentsOf } from '../scheduler/leadmoments.ts';
    import { translateReminderItem } from '../scheduler/translators/translate.ts';
    import { civilDayAhead, civilDayOf, daysInMonth, minutesLater, sameCalendarDay, sameCivilDay, savedDayOf, timeOfDayAt, timeOn, weekdayOf, type CivilDay, type TimeOfDay } from '../constants/dates.ts';
    import { SAVED } from '../constants/saved-names.ts';

    // ---------------------------------------------------------------------------
    // The Replace set, as proved on 2026-12-22
    // ---------------------------------------------------------------------------

    /** The minutes after the load at which each thing of the Replace set speaks. */
    export const MINUTES = {
        snoozeThenDone: 20,
        doneWithAppClosed: 30,
        birthdayEarly: 45,
        leaveMeAlone: 50,
        appointmentEarlyHour: 60,
        monthlyMovedOffOwnDay: 70,
        appointmentEarlyHalfHour: 90,
        birthday: 105,
        appointment: 120,
    } as const;

    /** How many days after the load day the Replace set's Weekly comes. */
    export const WEEKLY_DAYS_AHEAD = 4;
    /** The time of day of every test Weekly, in the Replace set and in file C. */
    export const WEEKLY_TIME: TimeOfDay = { hour: 10, minute: 0 };

    /** The year the test Birthdays were born. */
    export const BIRTH_YEAR = 1950;

    /** The Bucket List line Replace names and leaves out. */
    export const BUCKET_LIST_LINE: StoredReminderItem = { id: 'test-bucket-list', kind: 'bucketlist', label: 'Hawaii' };

    // ---------------------------------------------------------------------------
    // Building one reminder as Save would
    // ---------------------------------------------------------------------------

    /** A calendar day as a Date, for the form's date picker; the clock time on it means nothing. */
    function dateOf(day: CivilDay, year: number = day.year): Date {
        return new Date(year, day.month, day.day, 12, 0, 0, 0);
    }

    /** An early reminder as the form's chip puts it on: so many minutes or hours before. */
    function earlyBy(id: string, amount: number, unit: LeadReminder['unit']): LeadReminder {
        return { id, amount, unit, kind: 'offset' };
    }

    /** An early reminder at one of the Settings times, so many days before, as the form's chip puts it on. */
    function earlyAt(id: string, daysBefore: number, timeOfDay: LeadReminder['timeOfDay']): LeadReminder {
        return { id, amount: 0, unit: 'days', kind: 'clock', daysBefore, timeOfDay };
    }

    /** The form filled in as Save would see it, with the parts every reminder shares. */
    function saved(
        loadAt: number,
        id: string,
        kind: ReminderKind,
        name: string,
        note: string,
        form: Partial<AssembleFormParts>,
    ): ReminderItem {
        const parts: AssembleFormParts = {
            existing: null,
            id,
            editKind: kind,
            name,
            pendingDay: 0,
            pendingTime: null,
            pendingDate: dateOf(civilDayOf(loadAt)),
            timeSet: true,
            reminders: [],
            quarterlyStep: 'none',
            optionValues: emptyOptionValues(),
            note,
            nowMs: loadAt,
            ...form,
        };
        return assembleFormItem(parts);
    }

    /** The Options as the Edit page would hold them, with the ones named changed. */
    function options(changes: Partial<OptionValues>): OptionValues {
        return { ...emptyOptionValues(), ...changes };
    }

    /** The Holidays option with one listed holiday ticked and the reminder moved to the day before it. */
    function movedBefore(holidayIdText: string): Partial<OptionValues> {
        return { holidays: { holidayMove: 'before', holidayIds: [holidayIdText], customHolidays: [] } };
    }

    // ---------------------------------------------------------------------------
    // The Replace set
    // ---------------------------------------------------------------------------

    /**
     * The Replace set, built for a load at `loadAt`, in the order its alerts come.
     */
    export function testSetReminders(loadAt: number): ReminderItem[] {
        const today = civilDayOf(loadAt);
        const tomorrow = civilDayAhead(today, 1);
        const at = (minutes: number) => timeOfDayAt(minutesLater(loadAt, minutes));
        return [
            saved(loadAt, 'test-1', 'daily', 'Test 1 Snooze then Done',
                'Tap a Snooze on this alert. When it comes back, tap Done on it.',
                { pendingTime: at(MINUTES.snoozeThenDone) }),
            saved(loadAt, 'test-2', 'daily', 'Test 2 Done with the app closed',
                'Close the app fully before this comes, and tap Done on the alert.',
                { pendingTime: at(MINUTES.doneWithAppClosed) }),
            saved(loadAt, 'test-3', 'birthdays', 'Test Three',
                'The early reminder comes an hour before. Tap OK on it. Then the birthday itself.',
                {
                    pendingDate: dateOf(today, BIRTH_YEAR),
                    pendingTime: at(MINUTES.birthday),
                    reminders: [earlyBy('test-3-early', 1, 'hours')],
                }),
            saved(loadAt, 'test-4', 'daily', 'Test 4 Leave me alone',
                'Do nothing with this one. Tomorrow it should say it was missed.',
                { pendingTime: at(MINUTES.leaveMeAlone), optionValues: options({ whenMissed: 'holdUntilDeleted' }) }),
            saved(loadAt, 'test-5', 'appointments', 'Test 5 Appointment',
                'Early reminders an hour and half an hour before. Tap OK on each. The appointment itself offers only OK.',
                {
                    pendingDate: dateOf(civilDayOf(minutesLater(loadAt, MINUTES.appointment))),
                    pendingTime: at(MINUTES.appointment),
                    datePicked: true,
                    reminders: [earlyBy('test-5-early-hour', 1, 'hours'), earlyBy('test-5-early-half', 30, 'minutes')],
                }),
            saved(loadAt, 'test-6', 'monthly', 'Test 6 Moved off my own day',
                'Dated tomorrow, but tomorrow is a day of your own, so it comes tonight. Tap Done on its alert.',
                {
                    pendingDate: dateOf(tomorrow),
                    pendingTime: at(MINUTES.monthlyMovedOffOwnDay),
                    datePicked: true,
                    optionValues: options({
                        holidays: {
                            holidayMove: 'before',
                            holidayIds: [],
                            customHolidays: [{ name: 'Test day', month: tomorrow.month, day: tomorrow.day }],
                        },
                    }),
                }),
            saved(loadAt, 'test-7', 'weekly', 'Test 7 Done days ahead',
                'Tap Done on its row tonight. The tick should show and stay.',
                { pendingDay: weekdayOf(civilDayAhead(today, WEEKLY_DAYS_AHEAD)), pendingTime: WEEKLY_TIME }),
        ];
    }

    // ---------------------------------------------------------------------------
    // The Merge sets
    // ---------------------------------------------------------------------------

    /** The minutes after the Merge at which each thing of file A speaks. */
    export const A_MINUTES = {
        editPageOpen: 15,
        logPageOpen: 25,
        overCalendar: 35,
        snoozeDoneUncheck: 45,
        snoozeThenNewTime: 55,
        leaveMeAlone: 65,
        skipFromAlert: 75,
    } as const;

    /** File A: seven Dailies, for the alerts that arrive while a page is open and the taps on them. */
    export function eveningOneReminders(loadAt: number): ReminderItem[] {
        const at = (minutes: number) => timeOfDayAt(minutesLater(loadAt, minutes));
        return [
            saved(loadAt, 'merge-a1', 'daily', 'A1 Edit page open',
                'Open New or Edit before this comes, and keep it open. It should sound and not drop down. Swipe down from the top of the screen: it should be in the list, with its buttons.',
                { pendingTime: at(A_MINUTES.editPageOpen) }),
            saved(loadAt, 'merge-a2', 'daily', 'A2 Log page open',
                'Open the Daily page\'s Log before this comes, and keep it open. Tap Done on the alert. Its line should be on the Log when you look, and the time should read like "7:25 PM".',
                { pendingTime: at(A_MINUTES.logPageOpen) }),
            saved(loadAt, 'merge-a3', 'daily', 'A3 Over Calendar',
                'Leave Calendar open. This should drop down over it, and the page should change at once. Tap the alert\'s own words: Daily should open with this one outlined.',
                { pendingTime: at(A_MINUTES.overCalendar) }),
            saved(loadAt, 'merge-a4', 'daily', 'A4 Snooze Done un-check',
                'Tap Snooze 15 min on this alert. Then tap Done on its row, then un-check it. The row should say it is snoozed again, and the snoozed alert should still come.',
                { pendingTime: at(A_MINUTES.snoozeDoneUncheck) }),
            saved(loadAt, 'merge-a5', 'daily', 'A5 Snooze then new time',
                'Tap Snooze 15 min on this alert. Then open it on Edit, set its time ten minutes later, and Save. The snooze should go, and it should sound once more, at the new time.',
                { pendingTime: at(A_MINUTES.snoozeThenNewTime) }),
            saved(loadAt, 'merge-a6', 'daily', 'A6 Leave me alone',
                'Do nothing with this one tonight. Tomorrow, open Daily\'s Log and tap its Missed line, add a note, and Save; the word Missed should stay, with your note. The day after, the opening notice should name the day it was missed. Then tap Done on it: both lines should be on its log.',
                { pendingTime: at(A_MINUTES.leaveMeAlone), optionValues: options({ whenMissed: 'holdUntilDeleted' }) }),
            saved(loadAt, 'merge-a7', 'daily', 'A7 Skip from the alert',
                'Tap Skip on this alert. Daily should say Skipped, and the Log should have its line.',
                { pendingTime: at(A_MINUTES.skipFromAlert) }),
        ];
    }

    /** The minutes after the Merge at which each thing of file B speaks. */
    export const B_MINUTES = {
        appointmentTwoEarly: 180,
        appointmentEarlyAddedLate: 180,
        appointmentMovedLater: 150,
        monthlyDoneOnAlert: 100,
        monthlyDelayMonth: 110,
        birthday: 130,
    } as const;

    /** The appointment of file B that is due tomorrow, with an early reminder the evening before. */
    export const B_TOMORROW_TIME: TimeOfDay = { hour: 10, minute: 0 };

    /** File B: the Appointments and their "Coming up" line, two Monthlies answered from the alert, and a Birthday. */
    export function eveningTwoReminders(loadAt: number): ReminderItem[] {
        const today = civilDayOf(loadAt);
        const tomorrow = civilDayAhead(today, 1);
        const at = (minutes: number) => timeOfDayAt(minutesLater(loadAt, minutes));
        const dayAt = (minutes: number) => dateOf(civilDayOf(minutesLater(loadAt, minutes)));
        return [
            saved(loadAt, 'merge-b1', 'appointments', 'B1 Two early reminders',
                'Early reminders two hours and one hour before. When both have come, tap OK on the newer one, then on the older one. The red Coming up line should go, and stay gone.',
                {
                    pendingDate: dayAt(B_MINUTES.appointmentTwoEarly),
                    pendingTime: at(B_MINUTES.appointmentTwoEarly),
                    datePicked: true,
                    reminders: [earlyBy('merge-b1-early-two', 2, 'hours'), earlyBy('merge-b1-early-one', 1, 'hours')],
                }),
            saved(loadAt, 'merge-b2', 'appointments', 'B2 Early reminder added late',
                'A little over an hour after the Merge, open this on Edit, put on 2 hours before, and Save. The red Coming up line should show on Daily, as the only warning.',
                {
                    pendingDate: dayAt(B_MINUTES.appointmentEarlyAddedLate),
                    pendingTime: at(B_MINUTES.appointmentEarlyAddedLate),
                    datePicked: true,
                }),
            saved(loadAt, 'merge-b3', 'appointments', 'B3 Moved later',
                'When its early reminder comes, open this on Edit, move it two hours later, and Save. Tap OK on the old alert. When the new early reminder comes, Coming up should show.',
                {
                    pendingDate: dayAt(B_MINUTES.appointmentMovedLater),
                    pendingTime: at(B_MINUTES.appointmentMovedLater),
                    datePicked: true,
                    reminders: [earlyBy('merge-b3-early', 1, 'hours')],
                }),
            saved(loadAt, 'merge-b4', 'appointments', 'B4 Night before',
                'Merge before your evening time for this one. Before that time comes, change the evening time in Settings to a time already gone by, but after the Merge. The red Coming up line should show on Daily, and stay until the appointment comes.',
                {
                    pendingDate: dateOf(tomorrow),
                    pendingTime: B_TOMORROW_TIME,
                    datePicked: true,
                    reminders: [earlyAt('merge-b4-night-before', 1, 'evening')],
                }),
            saved(loadAt, 'merge-b5', 'monthly', 'B5 Done on the alert',
                'Tap Done on this alert. The tick should show, and tomorrow morning it should not be called missed.',
                { pendingDate: dateOf(today), pendingTime: at(B_MINUTES.monthlyDoneOnAlert), datePicked: true }),
            saved(loadAt, 'merge-b6', 'monthly', 'B6 Delay 1 Month',
                'Tap Delay 1 Month on this alert. Its row should move 30 days ahead.',
                { pendingDate: dateOf(today), pendingTime: at(B_MINUTES.monthlyDelayMonth), datePicked: true }),
            saved(loadAt, 'merge-b7', 'birthdays', 'Mabel Test',
                'The alert should say Birthday Mabel, with no age.',
                { pendingDate: dateOf(today, BIRTH_YEAR), pendingTime: at(B_MINUTES.birthday) }),
        ];
    }

    /** The time of day of file C's two Monthlies set by weekday and date, and of its three on the holiday. */
    export const C_MONTHLY_TIME: TimeOfDay = { hour: 9, minute: 0 };
    export const C_HOLIDAY_TIME: TimeOfDay = { hour: 10, minute: 0 };

    /** The listed holidays file C may use, in the order tried within a year. */
    export const C_HOLIDAY_IDS = ['federal-new-years-day', 'federal-christmas'] as const;

    /**
     * The first of New Year's Day and Christmas Day that falls at least two days
     * after `today`, by the app's own holiday list: the holiday's id and its date.
     */
    export function holidayAhead(today: CivilDay): { holidayIdText: string; on: CivilDay } {
        const earliest = timeOn(civilDayAhead(today, 2), 0, 0);
        const found: { holidayIdText: string; on: CivilDay }[] = [];
        for (const year of [today.year, today.year + 1]) {
            for (const holidayIdText of C_HOLIDAY_IDS) {
                const holiday = holidayById(holidayIdText);
                if (holiday === undefined) throw new Error(`The holiday list has no ${holidayIdText}.`);
                const on = holidayDateIn(holiday, year);
                if (on !== null && timeOn(on, 0, 0) >= earliest) found.push({ holidayIdText, on });
            }
        }
        found.sort((a, b) => timeOn(a.on, 0, 0) - timeOn(b.on, 0, 0));
        const first = found[0];
        if (first === undefined) throw new Error('No listed holiday lies ahead.');
        return first;
    }

    /**
     * The weekday and week of yesterday, for a Monthly set by weekday whose day
     * has already gone by this month. On the first of a month yesterday is last
     * month, so it is today's weekday in the first week instead. The fifth week
     * is saved as the last.
     */
    export function weekdayGoneBy(today: CivilDay): { weekdayOrdinal: number; ordinalWeekday: number } {
        const on = today.day === 1 ? today : civilDayAhead(today, -1);
        const week = Math.ceil(on.day / 7);
        return { weekdayOrdinal: week > 4 ? -1 : week, ordinalWeekday: weekdayOf(on) };
    }

    /** The next 31st on or after tomorrow. */
    export function next31st(today: CivilDay): CivilDay {
        let year = today.year;
        let month = today.month;
        if (today.day >= 31 || daysInMonth(year, month) < 31) {
            do {
                month += 1;
                if (month > 11) { month = 0; year += 1; }
            } while (daysInMonth(year, month) < 31);
        }
        return { year, month, day: 31 };
    }

    /** File C: the Weeklies, the Monthlies and the holiday moves that play out over the following week. */
    export function comingDaysReminders(loadAt: number): ReminderItem[] {
        const today = civilDayOf(loadAt);
        const holiday = holidayAhead(today);
        const byWeekday = weekdayGoneBy(today);
        const the31st = next31st(today);
        return [
            saved(loadAt, 'merge-c1', 'weekly', 'C1 Skip then Done',
                'Tomorrow, when this comes, tap Skip on the alert. Then tap Done on its row the same day. The tick should take the place of Skipped, and next week\'s alert should still come.',
                { pendingDay: weekdayOf(civilDayAhead(today, 1)), pendingTime: WEEKLY_TIME }),
            saved(loadAt, 'merge-c2', 'weekly', 'C2 Done twice',
                'Tap Done twice, quickly, on its row today. One tick should show, and next week\'s alert should still come.',
                { pendingDay: weekdayOf(civilDayAhead(today, 2)), pendingTime: WEEKLY_TIME }),
            saved(loadAt, 'merge-c3', 'weekly', 'C3 Flexible',
                'Tap Done on its row today: the line under its name should name today. While the tick shows, open it on Edit, change its time, and Save: when that time comes next week, it should be due, not done.',
                { pendingDay: weekdayOf(civilDayAhead(today, 3)), pendingTime: WEEKLY_TIME, optionValues: options({ flexible: true }) }),
            saved(loadAt, 'merge-c4', 'monthly', 'C4 Set by weekday',
                'Set by weekday, on a day already gone by this month. Tap Done on its row: the tick should show. Leave the page and come back: it should stay. Un-check it: the tick should go. Try un-check on a Daily and a Weekly too.',
                { pendingTime: C_MONTHLY_TIME, optionValues: options({ sameDayNthWeek: byWeekday }) }),
            saved(loadAt, 'merge-c5', 'monthly', 'C5 Dated the 31st',
                'Open it on Edit, change only its note, and Save: it should stay on the 31st, and Calendar should shade the 31st of the long months ahead. Then set its date to April 30 and Save: the row should say Apr 30, and May on Calendar should shade the 30th.',
                { pendingDate: dateOf(the31st), pendingTime: C_MONTHLY_TIME, datePicked: true }),
            saved(loadAt, 'merge-c6', 'appointments', 'C6 Holiday moved',
                'Its row should say the day before the holiday. On that day it should be on Daily. On the holiday itself it should not be called missed.',
                { pendingDate: dateOf(holiday.on), pendingTime: C_HOLIDAY_TIME, datePicked: true, optionValues: options(movedBefore(holiday.holidayIdText)) }),
            saved(loadAt, 'merge-c7', 'monthly', 'C7 Holiday Monthly',
                'Its row should say the day before the holiday. Tap Done on its row: the row should say the same date next month.',
                { pendingDate: dateOf(holiday.on), pendingTime: C_HOLIDAY_TIME, datePicked: true, optionValues: options(movedBefore(holiday.holidayIdText)) }),
            saved(loadAt, 'merge-c8', 'monthly', 'C8 Holidays changed',
                'On the day before the holiday, tap Skip on its row. Then on Edit change Day before to Day after, and Save: it should sound on the day after the holiday. Skip it again, open it on Edit, and Save without changing anything: it should stay skipped.',
                { pendingDate: dateOf(holiday.on), pendingTime: C_HOLIDAY_TIME, datePicked: true, optionValues: options(movedBefore(holiday.holidayIdText)) }),
        ];
    }

    /** The Merge sets by the name typed on the command line. */
    export const MERGE_SETS = {
        'evening-one': { reminders: eveningOneReminders, evening: true },
        'evening-two': { reminders: eveningTwoReminders, evening: true },
        'coming-days': { reminders: comingDaysReminders, evening: false },
    } as const;

    export type MergeSetName = keyof typeof MERGE_SETS;

    export function isMergeSetName(text: string): text is MergeSetName {
        return Object.hasOwn(MERGE_SETS, text);
    }

    // ---------------------------------------------------------------------------
    // The file, and when its reminders speak
    // ---------------------------------------------------------------------------

    /**
     * The moments one reminder speaks after the load: its early reminders and
     * the alert itself, which the engine lists among the lead times of its next
     * fire. An early reminder at a Settings time is counted at the app's own
     * default for that time; on the phone it comes at Patrick's.
     */
    export function speaksAt(item: ReminderItem, loadAt: number): number[] {
        const shaped = translateReminderItem(item);
        const fire = fireAfter(shaped, loadAt);
        if (fire === null) return [];
        return leadMomentsOf(shaped, fire, DEFAULT_CLOCK_TIMES)
            .map((one) => one.at)
            .filter((at) => at > loadAt)
            .sort((a, b) => a - b);
    }

    /**
     * Refuse a set when any of tonight's alerts would fall after midnight on the
     * load day, since the roll is meant to come after them all. A Weekly is days
     * ahead and is not an alert of the night, and a moment on a later day that the
     * set itself means to be on a later day is not one either.
     */
    function refuseIfPastMidnight(set: ReminderItem[], loadAt: number, tonight: (item: ReminderItem) => boolean): void {
        const late = set
            .filter(tonight)
            .flatMap((item) => speaksAt(item, loadAt))
            .filter((moment) => !sameCalendarDay(moment, loadAt));
        if (late.length > 0) {
            throw new Error('The last alert would come after midnight. Make the set for an earlier load.');
        }
    }

    /** The text of a backup file carrying these reminders and nothing else, made at `madeAt`. */
    function fileTextOf(items: StoredReminderItem[], madeAt: number): string {
        return backupFileText({ [SAVED.reminderList.name]: textOfList(items) }, new Date(madeAt));
    }

    /**
     * The text of the Replace set's file for a load at `loadAt`, made at `madeAt`.
     * Every reminder but the Weekly is an alert of the night.
     */
    export function testSetFileText(loadAt: number, madeAt: number): string {
        const set = testSetReminders(loadAt);
        refuseIfPastMidnight(set, loadAt, (item) => item.kind !== 'weekly');
        return fileTextOf([...set, BUCKET_LIST_LINE], madeAt);
    }

    /**
     * The text of one Merge set's file for a Merge at `loadAt`, made at `madeAt`.
     * In an evening set, a reminder with no date or dated the load day is an alert
     * of the night; one dated a later day, as B4 is, is meant for that day, and
     * speaks tonight only through its early reminder. The coming-days set is
     * never refused.
     */
    export function mergeSetFileText(name: MergeSetName, loadAt: number, madeAt: number): string {
        const set = MERGE_SETS[name].reminders(loadAt);
        if (MERGE_SETS[name].evening) {
            const today = civilDayOf(loadAt);
            refuseIfPastMidnight(set, loadAt, (item) => {
                const on = savedDayOf(item);
                return on === null || sameCivilDay(on, today);
            });
        }
        return fileTextOf(set, madeAt);
    }

    // ---------------------------------------------------------------------------
    // The command line
    // ---------------------------------------------------------------------------

    /** The load moment typed on the command line: "2026-12-22 21:00", local time. */
    function loadMomentIn(text: string | undefined): number {
        const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})$/.exec(text ?? '');
        if (!match) {
            throw new Error('Say when the set will be loaded, as "2026-12-22 21:00".');
        }
        const [, year, month, day, hour, minute] = match.map(Number);
        return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
    }

    /** The set named on the command line, or the Replace set when none is. */
    function setNameIn(text: string | undefined): MergeSetName | null {
        if (text === undefined) return null;
        if (!isMergeSetName(text)) {
            throw new Error(`No set is called ${text}. The Merge sets are ${Object.keys(MERGE_SETS).join(', ')}.`);
        }
        return text;
    }

    function clockText(moment: number): string {
        return new Date(moment).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }

    function dayText(moment: number): string {
        return new Date(moment).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }

    function main(): void {
        const loadAt = loadMomentIn(process.argv[2]);
        const name = setNameIn(process.argv[3]);
        const text = name === null ? testSetFileText(loadAt, Date.now()) : mergeSetFileText(name, loadAt, Date.now());
        const file = join(dirname(fileURLToPath(import.meta.url)), name === null ? 'test-set.json' : `merge-${name}.json`);
        writeFileSync(file, text);
        console.log(`Written: ${file}`);
        console.log(`For a load at ${clockText(loadAt)} on ${dayText(loadAt)}.\n`);
        const set = name === null ? testSetReminders(loadAt) : MERGE_SETS[name].reminders(loadAt);
        for (const item of set) {
            const when = speaksAt(item, loadAt)
                .map((moment) => (sameCalendarDay(moment, loadAt) ? clockText(moment) : `${clockText(moment)} ${dayText(moment)}`));
            console.log(`${item.label} (${item.kind}): ${when.join(', ')}`);
            console.log(`    ${item.notes}`);
        }
        if (name === null) console.log(`${BUCKET_LIST_LINE.label} (Bucket List): named and left out before Replace.`);
    }

    if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
        main();
    }

Two things the script leans on were checked in the code: `daysInMonth`
in `constants/dates.ts` takes `(year, month)` in that order, and
`holidayDateIn` of a dated holiday such as New Year's Day or Christmas
Day answers its calendar date, `{ year, month, day }`, from
`workOutAppDate` in the holiday lists; the observed-day rule is applied
elsewhere, when a holiday moves a reminder. The app's own evening time,
which `speaksAt` counts an evening-before early reminder at, is five
o'clock, from `DEFAULT_CLOCK_TIMES` in `scheduler/clocktimes.ts`; on the
phone it comes at Patrick's.

## Step 3 — the Mac check: `scheduler/tests/mergesets.test.ts`, whole, new

`scheduler/tests/testset.test.ts` stays as it is and keeps proving the
Replace set. This file proves the three Merge sets.

    // The Merge sets of docs-ref/make-test-set.ts: each file is taken whole by
    // Merge, carries the reminder list alone, names nothing as left out, and the
    // engine reads each reminder as speaking when the set means it to.

    import { readBackup } from '../../modules/backup-restore.ts';
    import { SAVED } from '../../constants/saved-names.ts';
    import { civilDayOf, minutesLater, timeOn, weekdayOf, civilDayAhead } from '../../constants/dates.ts';
    import {
        A_MINUTES,
        B_MINUTES,
        B_TOMORROW_TIME,
        BIRTH_YEAR,
        C_HOLIDAY_TIME,
        C_MONTHLY_TIME,
        MERGE_SETS,
        holidayAhead,
        mergeSetFileText,
        next31st,
        speaksAt,
        testSetReminders,
        weekdayGoneBy,
        WEEKLY_TIME,
        type MergeSetName,
    } from '../../docs-ref/make-test-set.ts';
    import { assert, assertSame, test } from './runner.ts';

    /**
     * A Merge on a Tuesday afternoon, 2026-12-22 at 4:00 PM, with the evening
     * ahead of it and the app's own evening time, five o'clock, still to come,
     * so B4's early reminder is counted among tonight's.
     */
    const MERGE = new Date(2026, 11, 22, 16, 0).getTime();

    function kept(name: MergeSetName, at: number = MERGE) {
        const backup = readBackup(mergeSetFileText(name, at, at), at);
        if (typeof backup === 'string') throw new Error(`${name} was refused: ${backup}`);
        return backup;
    }

    export function runMergeSetTests(): void {
        test('Each Merge file is taken whole, carries the list alone, and names nothing as left out', () => {
            for (const name of Object.keys(MERGE_SETS) as MergeSetName[]) {
                const backup = kept(name);
                assertSame(Object.keys(backup.data), [SAVED.reminderList.name], `${name}: no settings, no logs, no home order`);
                assertSame(
                    backup.reminderItems.map((one) => one.id),
                    MERGE_SETS[name].reminders(MERGE).map((one) => one.id),
                    `${name}: every reminder is kept, in its order`,
                );
                assertSame(backup.leftOutNames, [], `${name}: nothing is left out`);
                assert(backup.reminderItems.every((one) => one.timeSetAt === MERGE), `${name}: each was set at the Merge`);
            }
        });

        test('No two reminders of the four sets share an id', () => {
            const ids = [
                ...testSetReminders(MERGE),
                ...(Object.keys(MERGE_SETS) as MergeSetName[]).flatMap((name) => MERGE_SETS[name].reminders(MERGE)),
            ].map((one) => one.id);
            assertSame(ids.length, new Set(ids).size, 'every id is its own');
        });

        test('File A: each Daily speaks at its minute', () => {
            const at = (minutes: number) => minutesLater(MERGE, minutes);
            const byId = Object.fromEntries(kept('evening-one').reminderItems.map((one) => [one.id, speaksAt(one, MERGE)]));
            assertSame(byId['merge-a1'], [at(A_MINUTES.editPageOpen)], 'A1');
            assertSame(byId['merge-a2'], [at(A_MINUTES.logPageOpen)], 'A2');
            assertSame(byId['merge-a3'], [at(A_MINUTES.overCalendar)], 'A3');
            assertSame(byId['merge-a4'], [at(A_MINUTES.snoozeDoneUncheck)], 'A4');
            assertSame(byId['merge-a5'], [at(A_MINUTES.snoozeThenNewTime)], 'A5');
            assertSame(byId['merge-a6'], [at(A_MINUTES.leaveMeAlone)], 'A6');
            assertSame(byId['merge-a7'], [at(A_MINUTES.skipFromAlert)], 'A7');
            const items = Object.fromEntries(kept('evening-one').reminderItems.map((one) => [one.id, one]));
            assertSame(items['merge-a6'].whenMissed, 'holdUntilDeleted', 'A6 holds its missed line');
            assertSame(items['merge-a1'].whenMissed, undefined, 'the others answer nothing');
        });

        test('File B: the Appointments, the Monthlies and the Birthday speak when meant', () => {
            const at = (minutes: number) => minutesLater(MERGE, minutes);
            const byId = Object.fromEntries(kept('evening-two').reminderItems.map((one) => [one.id, speaksAt(one, MERGE)]));
            assertSame(
                byId['merge-b1'],
                [at(B_MINUTES.appointmentTwoEarly - 120), at(B_MINUTES.appointmentTwoEarly - 60), at(B_MINUTES.appointmentTwoEarly)],
                'B1: two early reminders, then itself',
            );
            assertSame(byId['merge-b2'], [at(B_MINUTES.appointmentEarlyAddedLate)], 'B2: itself alone');
            assertSame(byId['merge-b3'], [at(B_MINUTES.appointmentMovedLater - 60), at(B_MINUTES.appointmentMovedLater)], 'B3: one early reminder, then itself');
            assertSame(byId['merge-b5'], [at(B_MINUTES.monthlyDoneOnAlert)], 'B5');
            assertSame(byId['merge-b6'], [at(B_MINUTES.monthlyDelayMonth)], 'B6');
            assertSame(byId['merge-b7'], [at(B_MINUTES.birthday)], 'the Birthday');
            const tomorrow = civilDayAhead(civilDayOf(MERGE), 1);
            const b4 = byId['merge-b4'];
            assertSame(b4.length, 2, 'B4: the evening before, then itself');
            assert(b4[0] > MERGE && b4[0] < timeOn(civilDayOf(MERGE), 24, 0), 'B4 speaks tonight, at the evening time');
            assertSame(b4[1], timeOn(tomorrow, B_TOMORROW_TIME.hour, B_TOMORROW_TIME.minute), 'B4 is due tomorrow morning');
            const items = Object.fromEntries(kept('evening-two').reminderItems.map((one) => [one.id, one]));
            assertSame(items['merge-b7'].birthYear, BIRTH_YEAR, 'the Birthday keeps its year of birth');
            assertSame(items['merge-b7'].label, 'Mabel Test', 'the first word is the name the alert says');
        });

        test('File C: the Weeklies are on the coming days, the Monthlies as set, and the holiday ahead is Christmas', () => {
            const today = civilDayOf(MERGE);
            const items = Object.fromEntries(kept('coming-days').reminderItems.map((one) => [one.id, one]));
            assertSame(items['merge-c1'].day, weekdayOf(civilDayAhead(today, 1)), 'C1 is tomorrow\'s weekday');
            assertSame(items['merge-c2'].day, weekdayOf(civilDayAhead(today, 2)), 'C2 is the day after');
            assertSame(items['merge-c3'].day, weekdayOf(civilDayAhead(today, 3)), 'C3 is three days ahead');
            assertSame(items['merge-c3'].flexible, true, 'C3 is flexible');
            assertSame([items['merge-c1'].hour, items['merge-c1'].minute], [WEEKLY_TIME.hour, WEEKLY_TIME.minute], 'the Weeklies at ten');
            const gone = weekdayGoneBy(today);
            assertSame(gone, { weekdayOrdinal: 3, ordinalWeekday: 1 }, 'on Tuesday the 22nd, yesterday was the third Monday');
            assertSame([items['merge-c4'].weekdayOrdinal, items['merge-c4'].ordinalWeekday], [gone.weekdayOrdinal, gone.ordinalWeekday], 'C4 is set by that weekday');
            assertSame([items['merge-c4'].hour, items['merge-c4'].minute], [C_MONTHLY_TIME.hour, C_MONTHLY_TIME.minute], 'C4 at nine');
            assertSame(next31st(today), { year: 2026, month: 11, day: 31 }, 'the next 31st is this month\'s');
            assertSame([items['merge-c5'].year, items['merge-c5'].month, items['merge-c5'].day], [2026, 11, 31], 'C5 is dated the 31st');
            const holiday = holidayAhead(today);
            assertSame(holiday, { holidayIdText: 'federal-christmas', on: { year: 2026, month: 11, day: 25 } }, 'two days ahead of the 22nd, Christmas is the holiday');
            for (const id of ['merge-c6', 'merge-c7', 'merge-c8']) {
                assertSame([items[id].year, items[id].month, items[id].day], [2026, 11, 25], `${id} is dated on the holiday`);
                assertSame(items[id].holidayMove, 'before', `${id} moves to the day before`);
                assertSame(items[id].holidayIds, ['federal-christmas'], `${id} has the holiday ticked`);
                assertSame([items[id].hour, items[id].minute], [C_HOLIDAY_TIME.hour, C_HOLIDAY_TIME.minute], `${id} at ten`);
            }
            assertSame(items['merge-c6'].kind, 'appointments', 'C6 is an Appointment');
        });

        test('The holiday ahead, the weekday gone by and the next 31st on other days', () => {
            assertSame(holidayAhead({ year: 2026, month: 11, day: 24 }), { holidayIdText: 'federal-new-years-day', on: { year: 2027, month: 0, day: 1 } }, 'on Christmas Eve, Christmas is too near');
            assertSame(holidayAhead({ year: 2027, month: 0, day: 5 }), { holidayIdText: 'federal-christmas', on: { year: 2027, month: 11, day: 25 } }, 'in January, Christmas is the next');
            assertSame(weekdayGoneBy({ year: 2027, month: 0, day: 1 }), { weekdayOrdinal: 1, ordinalWeekday: 5 }, 'on the first, today\'s weekday in the first week');
            assertSame(weekdayGoneBy({ year: 2026, month: 11, day: 31 }), { weekdayOrdinal: -1, ordinalWeekday: 3 }, 'yesterday the 30th was in the fifth week, saved as the last');
            assertSame(next31st({ year: 2026, month: 11, day: 31 }), { year: 2027, month: 0, day: 31 }, 'on the 31st, the next is next month\'s');
            assertSame(next31st({ year: 2027, month: 1, day: 10 }), { year: 2027, month: 2, day: 31 }, 'in February, March has the next');
        });

        test('An evening set too late for the evening is refused; the coming-days set never is', () => {
            // At eleven, file A's last Daily and file B's appointments fall after midnight.
            const late = new Date(2026, 11, 22, 23, 0).getTime();
            for (const name of ['evening-one', 'evening-two'] as const) {
                let refused = false;
                try {
                    mergeSetFileText(name, late, late);
                } catch {
                    refused = true;
                }
                assert(refused, `${name}: an alert after midnight refuses the set`);
            }
            assert(kept('coming-days', late).reminderItems.length === 8, 'coming-days is made for any evening');
        });
    }

`scheduler/tests/run-all.ts`: `import { runMergeSetTests } from './mergesets.test.ts';`
goes with the other imports, and `runMergeSetTests();` with the other
calls, in the same shape as `runTestSetTests`.

The check on `weekdayGoneBy` for 2026-12-31 rests on December 30, 2026
being a Wednesday, weekday 3, in the fifth week; and the check for
2027-01-01 on that day being a Friday, weekday 5. The check on the
holiday ahead for 2027-01-05 rests on `holidayAhead` looking in the
current year before the next. If any of these fails on the Mac, the sum
in the script is what is checked first, then the test's own arithmetic.

## Step 4 — `docs/index.md`: the test-set lines

Today, under **The test set — in `docs-ref`**:

    - **`make-test-set.ts`** — In: the moment the set will be loaded, typed on the command line. Out: `test-set.json`, and a printed line per reminder with the times the engine says it speaks. Run `node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-22 21:00"`.
    - **`test-set.json`** — In: made by `make-test-set.ts`, never hand-edited. Out: the backup file Patrick loads on his phone with Replace from Backup, for the test no Mac check covers.

New, the heading becoming **The test sets — in `docs-ref`**:

    - **`make-test-set.ts`** — In: the moment the set will be loaded, typed on the command line, and the name of a Merge set, or none for the Replace set. Out: that set's file, and a printed line per reminder with the times the engine says it speaks. Run `node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-22 21:00"` or `… "2026-12-23 19:00" evening-one`.
    - **`test-set.json`** — In: made by `make-test-set.ts`, never hand-edited. Out: the backup file Patrick loads on his phone with Replace from Backup, for the test no Mac check covers.
    - **`merge-evening-one.json`**, **`merge-evening-two.json`**, **`merge-coming-days.json`** — In: made by `make-test-set.ts`, never hand-edited. Out: the files Patrick brings onto his phone with Merge from Backup, for the same-evening tests of Built & To Be Tested 1 to 22, his real reminders kept.

The build sheets list gets this sheet's line, if it is not already there.

## What Patrick does with each file

**Making a file**, on the Mac, from the project folder, a few minutes
before the Merge, with the moment he will tap Merge:

    node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-23 19:00" evening-one

The file lands in `docs-ref`, and the printed lines say when each
reminder will speak. The file goes to the phone the way the Replace set
did, and on the Backup page he taps Merge from Backup and picks it.

**File A, an evening of about an hour and a half.** Merge it, then follow
each reminder's note in order: A1 at 15 minutes with New or Edit open, A2
at 25 with Daily's Log open, A3 at 35 with Calendar open, A4 at 45, A5 at
55, A6 at 65 left alone, A7 at 75. A6 goes on into the next two days.

**File B, an evening of about three hours.** Merge it before his evening
time, for B4. The early reminders of B1 and B3 come at 60 and 90 minutes;
B5, B6 and the Birthday between 100 and 130; B1's second early reminder
at 120; the appointments at 150 and 180. B2 wants a visit to Edit a little
after the hour.

**File C, the following week.** Merge it any evening. Tonight: C2 Done
twice, C3 Done and a new time, C4 Done and un-check, C5 at Edit and on
Calendar. Tomorrow at ten: C1. The day before the holiday: C6 on Daily, C7
Done, C8 Skip and the change at Edit. The holiday and the day after: C6
not called missed, C8 sounding.

**When he is done**, he swipes each test reminder to Delete, which is
item 21's swipe tried on its way out. Merging a file again brings its
reminders back, fresh.

## The order of the steps, and the checks

1. Step 1, unless `timeOfDayAt` is already there. `npx tsc`.
2. Step 2: the script, whole. Then the Replace set's own check still
   passes: `node --experimental-strip-types scheduler/tests/run-all.ts`.
3. Step 3: the new check and its line in `run-all.ts`. The suite again.
4. Make each of the three files once for a moment this evening and read
   the printed lines against the tables above; then delete the three
   files, since each is made fresh before its Merge.
5. Step 4: the index lines.
6. The cleanup of Built & To Be Tested 1 to 22 follows, in its own piece:
   each item names the reminders it uses, A1 to C8, and what Patrick sees.

## Left out on purpose, so no one reopens it by accident

- **Proved on 2026-12-22, not tried again** (Patrick: the testing is done
  once): an Appointment's alert offering only OK and its "Due" words; the
  early reminders offering only OK; Snooze then Done; Done with the app
  closed; a Daily left alone being called missed; Merge adding only what
  is new and naming a Bucket List line; Replace bringing the reminders,
  the Settings and the Home order.
- **The long-run and mid-run lines**: the test clock build's, in its own
  sheet.
- **Item 9's OK on a Birthday's early reminder counting for next year**:
  needs next year; nowhere yet.
- **Items 5, 18, 19, 20, 21 and 22's own actions**: Replace from a
  week-old backup, the exported App's log, the looks, the price, the
  swipe, Save tapped twice, + Add on each page, the pop-ups at the biggest
  text size: his own hands, no test reminder needed.
- **Items 15, 17 and 20**: nothing to try.
- **The Replace set**: unchanged, and its check untouched.
- **A note on the phone is the instruction.** The tables above say the
  same in fewer words for the cleanup; the note is the one he reads on the
  phone, and it is written once, in the script.
