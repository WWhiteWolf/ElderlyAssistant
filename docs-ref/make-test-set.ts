// The test set: the reminders Patrick loads onto his phone through Replace
// from Backup, for the test no Mac check can run (What's Next 1 in
// docs/pending.txt). He exports his real backup first, loads this file, uses
// the phone through the evening and the midnight roll, exports the App's log
// to be read, and loads his real backup back.
//
// The file carries the reminder list and nothing else, so Replace leaves his
// name, his three times, his look, his Home arrangement and his page logs as
// they are. Each reminder is built by the same code the Save button uses, so
// its shape is exactly what Save writes. The one line Save could not write,
// a Bucket List line, is there so Replace is seen to name it and leave it out.
//
// The times are counted from the moment he will load it, so the file is made
// shortly before, from the project folder:
//
//     node --experimental-strip-types docs-ref/make-test-set.ts "2026-12-22 21:00"
//
// It writes docs-ref/test-set.json for a load at that moment and prints each
// reminder with the times the engine says it will speak. Every alert falls
// before midnight on the load day, so the roll comes after them all; a load
// moment too late for that is refused. The Mac check is
// scheduler/tests/testset.test.ts.

import { writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleFormItem, type AssembleFormParts } from '../modules/assemble-form-item.ts';
import { backupFileText } from '../modules/backup-file.ts';
import { emptyOptionValues, type OptionValues } from '../modules/options/all-options.ts';
import type { LeadReminder, ReminderItem, ReminderKind, StoredReminderItem } from '../modules/reminder-types.ts';
import { textOfList } from '../modules/saved-list-store.ts';
import { DEFAULT_CLOCK_TIMES } from '../scheduler/clocktimes.ts';
import { fireAfter, leadMomentsOf } from '../scheduler/leadmoments.ts';
import { translateReminderItem } from '../scheduler/translators/translate.ts';
import { civilDayAhead, civilDayOf, minutesLater, sameCalendarDay, weekdayOf, type CivilDay, type TimeOfDay } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';

/** The minutes after the load at which each thing speaks. */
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

/** How many days after the load day the Weekly comes, and at what time. */
export const WEEKLY_DAYS_AHEAD = 4;
export const WEEKLY_TIME: TimeOfDay = { hour: 10, minute: 0 };

/** The year the test Birthday was born. */
export const BIRTH_YEAR = 1950;

/** The Bucket List line Replace names and leaves out. */
export const BUCKET_LIST_LINE: StoredReminderItem = { id: 'test-bucket-list', kind: 'bucketlist', label: 'Hawaii' };

/** The time of day of a moment, as the form's picker holds one. */
function timeOfMoment(moment: number): TimeOfDay {
    const at = new Date(moment);
    return { hour: at.getHours(), minute: at.getMinutes() };
}

/** A calendar day as a Date, for the form's date picker; the clock time on it means nothing. */
function dateOf(day: CivilDay, year: number = day.year): Date {
    return new Date(year, day.month, day.day, 12, 0, 0, 0);
}

/** An early reminder as the form's chip puts it on. */
function earlyBy(id: string, amount: number, unit: LeadReminder['unit']): LeadReminder {
    return { id, amount, unit, kind: 'offset' };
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

/**
 * The set, built for a load at `loadAt`, in the order its alerts come. Each
 * reminder's note says what to do with it, and rides with it onto the phone.
 */
export function testSetReminders(loadAt: number): ReminderItem[] {
    const today = civilDayOf(loadAt);
    const tomorrow = civilDayAhead(today, 1);
    const at = (minutes: number) => timeOfMoment(minutesLater(loadAt, minutes));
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

/**
 * The moments one reminder of the set speaks after the load: its early
 * reminders and the alert itself, which the engine lists among the lead
 * times of its next fire. The set has no clock leads, so the Settings times
 * the engine is handed do not matter; the defaults stand in.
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
 * The text of the backup file for a load at `loadAt`, made at `madeAt`.
 * Refused when any alert would fall after midnight on the load day, since the
 * roll is meant to come after them all; the Weekly, days ahead, is not an
 * alert of the night.
 */
export function testSetFileText(loadAt: number, madeAt: number): string {
    const set = testSetReminders(loadAt);
    const late = set
        .filter((item) => item.kind !== 'weekly')
        .flatMap((item) => speaksAt(item, loadAt))
        .filter((moment) => !sameCalendarDay(moment, loadAt));
    if (late.length > 0) {
        throw new Error('The last alert would come after midnight. Make the set for an earlier load.');
    }
    const items = [...set, BUCKET_LIST_LINE];
    return backupFileText({ [SAVED.reminderList.name]: textOfList(items) }, new Date(madeAt));
}

/** The load moment typed on the command line: "2026-12-22 21:00", local time. */
function loadMomentIn(text: string | undefined): number {
    const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2})$/.exec(text ?? '');
    if (!match) {
        throw new Error('Say when the set will be loaded, as "2026-12-22 21:00".');
    }
    const [, year, month, day, hour, minute] = match.map(Number);
    return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

function clockText(moment: number): string {
    return new Date(moment).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function dayText(moment: number): string {
    return new Date(moment).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function main(): void {
    const loadAt = loadMomentIn(process.argv[2]);
    const text = testSetFileText(loadAt, Date.now());
    const file = join(dirname(fileURLToPath(import.meta.url)), 'test-set.json');
    writeFileSync(file, text);
    console.log(`Written: ${file}`);
    console.log(`For a load at ${clockText(loadAt)} on ${dayText(loadAt)}.\n`);
    for (const item of testSetReminders(loadAt)) {
        const when = speaksAt(item, loadAt)
            .map((moment) => (sameCalendarDay(moment, loadAt) ? clockText(moment) : `${clockText(moment)} ${dayText(moment)}`));
        console.log(`${item.label} (${item.kind}): ${when.join(', ')}`);
        console.log(`    ${item.notes}`);
    }
    console.log(`${BUCKET_LIST_LINE.label} (Bucket List): named and left out before Replace.`);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main();
}
