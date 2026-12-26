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
            'Do nothing with this one tonight. Tomorrow, open Daily\'s Log and tap its Missed line, add a note, and Save; the word Missed should stay, with your note. Leave it alone that night too. The day after, the opening notice should say "from yesterday" again. Then tap Done on it: its log should have three lines, the two Missed and the Done.',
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
