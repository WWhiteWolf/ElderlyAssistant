// Flexible in its own folder (Options made plug-in, Step 2), saved as a
// switch since 190-new. Each check began as the answer the code gave before
// the move: read, write, clear, keep valid, the summary line, changing the
// schedule, and what goes to the engine. The last three show that an older
// save, which holds the old word, fixed or flexible, reads as it always did,
// and that Restore and Save put the switch in the word's place without
// starting the schedule again.

import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import {
    emptyOptionValues,
    optionCasesFor,
    optionValuesFromItem,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

/** A moment in September 2026: the 1st is a Tuesday. */
const T = (day: number, hour = 12) => new Date(2026, 8, day, hour, 0, 0, 0).getTime();

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Laundry', kind: 'weekly', day: 3, hour: 8, minute: 0, timeSetAt: T(1, 7), ...changes };
}

function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, ...changes };
}

/** A saved word the old field never held. */
const NOT_A_WORD = 'sometimes' as unknown as 'fixed';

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
        intervalMonths: 3,
        quarterlyStep: 'none',
        optionValues: { ...emptyOptionValues(), flexible },
        note: '',
        nowMs: T(2, 12),
    });
}

/** What Restore keeps of Flexible: the switch, the kept Done, and whether the old word is left. */
function restored(item: ReminderItem): unknown[] {
    const out = sanitizeCurrentReminderItem(item, 0);
    if (out === null) return ['not restored'];
    return [out.flexible, out.flexibleFrom, 'weeklyTiming' in out];
}

export function runFlexibleOptionTests(): void {
    test('Flexible\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesFor(['flexible']);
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
        assertSame(restored(daily), [undefined, undefined, false], 'Daily');
        assertSame(restored(monthly({ flexible: true })), [undefined, undefined, false], 'Monthly');
    });

    test('Flexible keep valid: on only when truly on, and a kept Done only then', () => {
        assertSame(restored(weekly({ flexible: true, flexibleFrom: T(1, 9) })), [true, T(1, 9), false], 'on keeps it');
        assertSame(restored(weekly({ flexibleFrom: T(1, 9) })), [undefined, undefined, false], 'off does not');
        assertSame(restored(weekly({ flexible: false })), [undefined, undefined, false], 'saved off is left off');
        const badStamp = weekly({ flexible: true, flexibleFrom: 'x' as unknown as number });
        assertSame(restored(badStamp), [true, undefined, false], 'a Done of the wrong shape goes');
        const odd = weekly({ flexible: 'yes' as unknown as boolean });
        assertSame(restored(odd), [undefined, undefined, false], 'not a real switch');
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
        assertSame(counted.repeatWeekdayList, [{ weekdayNumber: 2 }], 'it counts from its kept Done, a Tuesday');
    });

    // ---- an older save, holding the old word ----

    test('An older save\'s word reads as it always did', () => {
        assertSame(optionValuesFromItem(weekly({ weeklyTiming: 'flexible' })).flexible, true, 'flexible is on');
        assertSame(optionValuesFromItem(weekly({ weeklyTiming: 'fixed' })).flexible, false, 'fixed is off');
        assertSame(optionValuesFromItem(weekly({ weeklyTiming: NOT_A_WORD })).flexible, false, 'not a real word is off');
        assertSame(chosenOptionLinesOfItem(weekly({ weeklyTiming: 'flexible' })), ['Flexible'], 'the quick list');
        const counts = (item: ReminderItem) => translateReminderItem(item).countsFromDoneBit;
        assertSame(counts(weekly({ weeklyTiming: 'flexible' })), true, 'the engine: flexible');
        assertSame(counts(weekly({ weeklyTiming: 'fixed' })), false, 'the engine: fixed');
        const counted = translateReminderItem(weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) }));
        assertSame(counted.repeatWeekdayList, [{ weekdayNumber: 2 }], 'it counts from its kept Done, a Tuesday');
    });

    test('Restore puts the switch in the old word\'s place', () => {
        assertSame(restored(weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) })), [true, T(1, 9), false], 'flexible becomes on');
        assertSame(restored(weekly({ weeklyTiming: 'fixed', flexibleFrom: T(1, 9) })), [undefined, undefined, false], 'fixed becomes left off');
        assertSame(restored(weekly({ weeklyTiming: NOT_A_WORD })), [undefined, undefined, false], 'not a real word goes');
        const daily = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, weeklyTiming: 'flexible' } as ReminderItem;
        assertSame(restored(daily), [undefined, undefined, false], 'a kind without Flexible loses the word');
    });

    test('Save puts the switch in the old word\'s place, and that is no change of schedule', () => {
        const wasFlexible = saveWeekly(true, weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) }));
        assertSame(
            [wasFlexible.flexible, 'weeklyTiming' in wasFlexible, wasFlexible.timeSetAt, wasFlexible.flexibleFrom],
            [true, false, T(1, 7), T(1, 9)],
            'flexible: the switch on, its Done kept',
        );
        const wasFixed = saveWeekly(false, weekly({ weeklyTiming: 'fixed' }));
        assertSame(
            ['flexible' in wasFixed, 'weeklyTiming' in wasFixed, wasFixed.timeSetAt],
            [false, false, T(1, 7)],
            'fixed: left off',
        );
    });
}
