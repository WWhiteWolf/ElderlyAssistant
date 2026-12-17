// Flexible in its own folder (Options made plug-in, Step 2), saved as a
// switch since 190-new. Each check began as the answer the code gave before
// the move: read, write, clear, keep valid, the summary line, changing the
// schedule, and what goes to the engine. The last two show that a Done from
// before the day or time was last set belongs to the old schedule: a
// flexible Weekly moved while its tick shows, and a new one never done.

import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { chosenOptionLinesOfItem, offeringKindsOf } from '../../modules/chosen-options.ts';
import {
    emptyOptionValues,
    optionCasesFor,
    optionValuesFromItem,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { remindersFor } from '../remindersfor.ts';
import { doneOnDate, onDailyToday, rowFireOfItem } from '../shown-on-date.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { CLOCK } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

/** A moment in September 2026: the 1st is a Tuesday. */
const T = (day: number, hour = 12) => new Date(2026, 8, day, hour, 0, 0, 0).getTime();

/** A moment in December 2026: the 1st is a Tuesday, the 4th a Friday. */
const dec = (day: number, hour = 12) => new Date(2026, 11, day, hour, 0, 0, 0).getTime();

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Laundry', kind: 'weekly', day: 3, hour: 8, minute: 0, timeSetAt: T(1, 7), ...changes };
}

function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, ...changes };
}

/** Save a Weekly on the same day and time, with Flexible on or off on the sheet. */
function saveWeekly(flexible: boolean, existing: ReminderItem | null): ReminderItem {
    return assembleFormItem({
        existing,
        id: existing?.id ?? 'n1',
        name: 'Laundry',
        editKind: 'weekly',
        pendingDay: 3,
        pendingTime: new Date(2026, 8, 1, 8, 0, 0, 0),
        pendingDate: new Date(2026, 8, 10, 9, 0, 0, 0),
        timeSet: true,
        reminders: [],
        quarterlyStep: 'none',
        optionValues: { ...emptyOptionValues(), flexible },
        note: '',
        nowMs: T(2, 12),
    });
}

/** What Restore keeps of Flexible: the switch and the kept Done. */
function restored(item: ReminderItem): unknown[] {
    const out = sanitizeCurrentReminderItem(item, 0);
    if (out === null) return ['not restored'];
    return [out.flexible, out.flexibleFrom];
}

export function runFlexibleOptionTests(): void {
    test('Flexible\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesFor(['flexible'], offeringKindsOf);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['flexible', '🔄', 'Flexible', 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.'],
            'the row and the page\'s short line',
        );
    });

    test('Flexible read: on when the switch is on, and off otherwise', () => {
        assertSame(optionValuesFromItem(weekly({ flexible: true })).flexible, true, 'on');
        assertSame(optionValuesFromItem(weekly()).flexible, false, 'left off');
        assertSame(optionValuesFromItem(weekly({ flexible: false })).flexible, false, 'saved off');
        const odd = weekly({ flexible: 'yes' as unknown as boolean });
        assertSame(optionValuesFromItem(odd).flexible, false, 'not a real switch');
    });

    test('Flexible write: on is saved, off is left off, and the kept Done is left alone', () => {
        assertSame(writeOptionValues(weekly(), { ...emptyOptionValues(), flexible: true }).flexible, true, 'on');
        const stamped = weekly({ flexible: true, flexibleFrom: T(1, 9) });
        const off = writeOptionValues(stamped, { ...emptyOptionValues(), flexible: false });
        assertSame(['flexible' in off, off.flexibleFrom], [false, T(1, 9)], 'off is left off; Save and keeping decide the Done');
    });

    test('Flexible clear: a kind that does not offer it has its fields taken off', () => {
        const daily = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, flexible: true, flexibleFrom: T(1) } as ReminderItem;
        assertSame(restored(daily), [undefined, undefined], 'Daily');
        assertSame(restored(monthly({ flexible: true })), [undefined, undefined], 'Monthly');
    });

    test('Flexible keep valid: on only when truly on, and a kept Done only then', () => {
        assertSame(restored(weekly({ flexible: true, flexibleFrom: T(1, 9) })), [true, T(1, 9)], 'on keeps it');
        assertSame(restored(weekly({ flexibleFrom: T(1, 9) })), [undefined, undefined], 'off does not');
        assertSame(restored(weekly({ flexible: false })), [undefined, undefined], 'saved off is left off');
        const badStamp = weekly({ flexible: true, flexibleFrom: 'x' as unknown as number });
        assertSame(restored(badStamp), [true, undefined], 'a Done of the wrong shape goes');
        const odd = weekly({ flexible: 'yes' as unknown as boolean });
        assertSame(restored(odd), [undefined, undefined], 'not a real switch');
        const older = weekly({ flexible: true, flexibleFrom: T(1, 6) });
        assertSame(restored(older), [true, undefined], 'a kept Done from before the schedule was set goes');
    });

    test('Flexible\'s summary line shows only when it is on and offered', () => {
        assertSame(chosenOptionLinesOfItem(weekly({ flexible: true })), ['Flexible'], 'on');
        assertSame(chosenOptionLinesOfItem(weekly()), [], 'off shows nothing');
        assertSame(chosenOptionLinesOfItem(monthly({ flexible: true })), [], 'not on Monthly');
    });

    test('Flexible changes the schedule; saving it unchanged does not', () => {
        const toOn = saveWeekly(true, weekly({ flexibleFrom: T(1, 9) }));
        assertSame([toOn.timeSetAt, toOn.flexibleFrom], [T(2, 12), undefined], 'off to on starts again');
        const toOff = saveWeekly(false, weekly({ flexible: true, flexibleFrom: T(1, 9) }));
        assertSame([toOff.timeSetAt, toOff.flexibleFrom], [T(2, 12), undefined], 'on to off starts again');
        const kept = saveWeekly(true, weekly({ flexible: true, flexibleFrom: T(1, 9) }));
        assertSame([kept.timeSetAt, kept.flexibleFrom], [T(1, 7), T(1, 9)], 'on kept keeps its Done');
        const stillOff = saveWeekly(false, weekly());
        assertSame([stillOff.timeSetAt, 'flexible' in stillOff], [T(1, 7), false], 'off kept is no change');
    });

    test('Flexible to the engine: a switch the tree reads', () => {
        const counts = (item: ReminderItem) => translateReminderItem(item).countsFromDoneBit;
        assertSame(counts(weekly()), false, 'left off is Fixed');
        assertSame(counts(weekly({ flexible: true })), true, 'on');
        assertSame(counts(monthly({ flexible: true })), undefined, 'a kind without Flexible');
        const counted = translateReminderItem(weekly({ flexible: true, flexibleFrom: T(1, 9) }));
        assertSame(
            [counted.countsFromDoneStamp, counted.repeatWeekdayList],
            [T(1, 9), [{ weekdayNumber: 2 }]],
            'it counts from its kept Done, a Tuesday',
        );
        const ticked = translateReminderItem(weekly({ flexible: true, flexibleFrom: T(1, 9), doneAt: T(4, 10) }));
        assertSame(
            [ticked.countsFromDoneStamp, ticked.repeatWeekdayList],
            [T(4, 10), [{ weekdayNumber: 5 }]],
            'the later Done wins: the tick\'s, a Friday',
        );
        const older = translateReminderItem(weekly({ flexible: true, doneAt: T(1, 6) }));
        assertSame(
            [older.countsFromDoneStamp, older.repeatWeekdayList],
            [undefined, [{ weekdayNumber: 3 }]],
            'a Done from before the schedule was set is not counted: the Wednesday picked',
        );
        const fixed = translateReminderItem(weekly({ flexibleFrom: T(1, 9), doneAt: T(4, 10) }));
        assertSame(
            [fixed.countsFromDoneStamp, fixed.repeatWeekdayList],
            [undefined, [{ weekdayNumber: 3 }]],
            'a fixed one counts from nothing',
        );
    });

    // ---- the schedule set again, and a new one never done ----

    test('A flexible Weekly moved while its Done tick shows starts on its new day, not done', () => {
        // Picked Thursday at 9 AM, done Thursday December 3 at 10 for that
        // morning's time, then changed at 11 to Friday at 9 AM.
        const item = weekly({
            flexible: true, day: 5, hour: 9, minute: 0, timeSetAt: dec(3, 11),
            completed: true, doneAt: dec(3, 10), doneFor: dec(3, 9),
        });
        assert(!doneOnDate(item, new Date(dec(4, 9))), 'Friday December 4 is not done');
        const alerts = remindersFor([item], dec(3, 12), CLOCK).filter((one) => one.source === 'weekly');
        assertSame(
            alerts.map((one) => (one.trigger as { at: number }).at),
            [dec(4, 9)],
            'its alert is set for Friday December 4 at 9',
        );
        assert(onDailyToday(item, dec(4, 8)), 'it is on Daily that Friday');
        assertSame(rowFireOfItem(item, dec(3, 12)), dec(4, 9), 'the row shows Friday December 4 at 9');
    });

    test('A new flexible Weekly never done shows its first time on its row, not one before it was made', () => {
        // Made Tuesday December 1 at 10 for Fridays at 9 AM.
        const item = weekly({ flexible: true, day: 5, hour: 9, minute: 0, timeSetAt: dec(1, 10) });
        assertSame(rowFireOfItem(item, dec(3, 12)), dec(4, 9), 'Friday December 4, not November 27');
    });
}
