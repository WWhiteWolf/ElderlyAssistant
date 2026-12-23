// The test set Patrick loads through Replace, docs-ref/make-test-set.ts: the
// file is taken whole, it carries the reminder list alone, and the engine
// reads each reminder as speaking when the set means it to.

import { readBackup } from '../../modules/backup-restore.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { minutesLater, timeOn } from '../../constants/dates.ts';
import {
    BUCKET_LIST_LINE,
    MINUTES,
    WEEKLY_DAYS_AHEAD,
    WEEKLY_TIME,
    speaksAt,
    testSetFileText,
    testSetReminders,
} from '../../docs-ref/make-test-set.ts';
import { assert, assertSame, test } from './runner.ts';

/** A load on a Tuesday evening, with the evening ahead of it. */
const LOAD = new Date(2026, 11, 22, 21, 0).getTime();

function kept() {
    const backup = readBackup(testSetFileText(LOAD, LOAD), LOAD);
    if (typeof backup === 'string') throw new Error(`the test set was refused: ${backup}`);
    return backup;
}

export function runTestSetTests(): void {
    test('The file is taken whole, carries the list alone, and names the Bucket List line as left out', () => {
        const backup = kept();
        assertSame(Object.keys(backup.data), [SAVED.reminderList.name], 'no settings, no logs, no home order');
        assertSame(
            backup.reminderItems.map((one) => one.id),
            testSetReminders(LOAD).map((one) => one.id),
            'every reminder of the set is kept, in its order',
        );
        assertSame(backup.leftOutNames, [BUCKET_LIST_LINE.label], 'the Bucket List line is named before Replace');
        assert(backup.reminderItems.every((one) => one.timeSetAt === LOAD), 'each was set at the load');
    });

    test('Each reminder speaks when the set means it to, by the engine’s own reading', () => {
        const at = (minutes: number) => minutesLater(LOAD, minutes);
        const byId = Object.fromEntries(kept().reminderItems.map((one) => [one.id, speaksAt(one, LOAD)]));
        assertSame(byId['test-1'], [at(MINUTES.snoozeThenDone)], 'the Snooze test');
        assertSame(byId['test-2'], [at(MINUTES.doneWithAppClosed)], 'the closed-app test');
        assertSame(byId['test-3'], [at(MINUTES.birthdayEarly), at(MINUTES.birthday)], 'the Birthday, early then itself');
        assertSame(byId['test-4'], [at(MINUTES.leaveMeAlone)], 'the one left alone');
        assertSame(
            byId['test-5'],
            [at(MINUTES.appointmentEarlyHour), at(MINUTES.appointmentEarlyHalfHour), at(MINUTES.appointment)],
            'the Appointment, two early reminders then itself',
        );
        assertSame(byId['test-6'], [at(MINUTES.monthlyMovedOffOwnDay)], 'the Monthly, moved to tonight');
        assertSame(
            byId['test-7'],
            [timeOn({ year: 2026, month: 11, day: 22 + WEEKLY_DAYS_AHEAD }, WEEKLY_TIME.hour, WEEKLY_TIME.minute)],
            'the Weekly, days ahead',
        );
    });

    test('The Monthly is dated tomorrow and moves off a day of his own; the one left alone holds its missed line', () => {
        const byId = Object.fromEntries(kept().reminderItems.map((one) => [one.id, one]));
        const monthly = byId['test-6'];
        assertSame([monthly.year, monthly.month, monthly.day], [2026, 11, 23], 'dated tomorrow');
        assertSame(monthly.holidayMove, 'before', 'moved to the day before');
        assertSame(monthly.customHolidays, [{ name: 'Test day', month: 11, day: 23 }], 'a day of his own on its date');
        assertSame(byId['test-4'].whenMissed, 'holdUntilDeleted', 'the missed line holds');
        assertSame(byId['test-1'].whenMissed, undefined, 'the others answer nothing');
        assertSame(byId['test-3'].birthYear, 1950, 'the Birthday keeps its year of birth');
    });

    test('A load too late for the evening is refused', () => {
        let refused = false;
        try {
            testSetFileText(new Date(2026, 11, 22, 22, 30).getTime(), LOAD);
        } catch {
            refused = true;
        }
        assert(refused, 'an alert after midnight refuses the set');
    });
}
