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
