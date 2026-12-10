// Flexible in its own folder (Options made plug-in, Step 2). Each check is
// against the answer the code gave before the move, recorded from the old
// lines in the translator, Save and the quick list just before they came
// out: read, write, clear, keep valid, the summary line, changing the
// schedule, and what goes to the engine.

import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import { emptyOptionSettings, optionCasesForCodes } from '../../modules/option-cases.ts';
import { emptyOptionValues, optionValuesFromItem, writeOptionValues } from '../../modules/options/all-options.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import type { WeeklyTimingCode } from '../inputshape.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

/** A moment in September 2026: the 1st is a Tuesday. */
const T = (day: number, hour = 12) => new Date(2026, 8, day, hour, 0, 0, 0).getTime();

function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Laundry', kind: 'weekly', day: 3, hour: 8, minute: 0, timeSetAt: T(1, 7), ...changes };
}

/** Save a Weekly on the same day and time, with this answer on the sheet. */
function saveWeekly(weeklyTiming: WeeklyTimingCode | undefined, existing: ReminderItem | null): ReminderItem {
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
        optionSettings: emptyOptionSettings(),
        optionValues: { ...emptyOptionValues(), flexible: weeklyTiming },
        note: '',
        nowMs: T(2, 12),
    });
}

function restored(item: ReminderItem): unknown[] {
    const out = sanitizeCurrentReminderItem(item, 0);
    return [out?.weeklyTiming, out?.flexibleFrom];
}

export function runFlexibleOptionTests(): void {
    test('Flexible\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesForCodes(['flexible']);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['flexible', '🔄', 'Flexible', 'Counts the next one from when this one is marked done, like laundry. Left alone, it stays on its day, like trash day.'],
            'the row and the page\'s short line',
        );
    });

    test('Flexible read: the answer, or nothing while unanswered or of the wrong shape', () => {
        assertSame(optionValuesFromItem(weekly({ weeklyTiming: 'flexible' })).flexible, 'flexible', 'flexible');
        assertSame(optionValuesFromItem(weekly({ weeklyTiming: 'fixed' })).flexible, 'fixed', 'fixed');
        assertSame(optionValuesFromItem(weekly()).flexible, undefined, 'unanswered');
        const odd = weekly({ weeklyTiming: 'sometimes' as unknown as WeeklyTimingCode });
        assertSame(optionValuesFromItem(odd).flexible, undefined, 'not a real answer');
    });

    test('Flexible write: the answer is saved, and the kept Done is left alone', () => {
        const stamped = weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) });
        const fixed = writeOptionValues(stamped, { ...emptyOptionValues(), flexible: 'fixed' });
        assertSame([fixed.weeklyTiming, fixed.flexibleFrom], ['fixed', T(1, 9)], 'written; Save and keeping decide the Done');
        assertSame('weeklyTiming' in writeOptionValues(stamped, emptyOptionValues()), false, 'unanswered is gone, not left empty');
    });

    test('Flexible clear: a kind that does not offer it has both fields taken off', () => {
        const daily = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, weeklyTiming: 'flexible', flexibleFrom: T(1) } as ReminderItem;
        assertSame(restored(daily), [undefined, undefined], 'Daily');
        const monthly = { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, weeklyTiming: 'flexible' } as ReminderItem;
        assertSame(restored(monthly), [undefined, undefined], 'Monthly');
    });

    test('Flexible keep valid: a kept Done only on a flexible Weekly', () => {
        assertSame(restored(weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) })), ['flexible', T(1, 9)], 'flexible keeps it');
        assertSame(restored(weekly({ weeklyTiming: 'fixed', flexibleFrom: T(1, 9) })), ['fixed', undefined], 'fixed does not');
        const badStamp = weekly({ weeklyTiming: 'flexible', flexibleFrom: 'x' as unknown as number });
        assertSame(restored(badStamp), ['flexible', undefined], 'a Done of the wrong shape goes');
        const odd = weekly({ weeklyTiming: 'sometimes' as unknown as WeeklyTimingCode });
        assertSame(restored(odd), [undefined, undefined], 'not a real answer');
    });

    test('Flexible\'s summary line shows only when it is flexible and offered', () => {
        assertSame(chosenOptionLinesOfItem(weekly({ weeklyTiming: 'flexible' })), ['Flexible'], 'flexible');
        assertSame(chosenOptionLinesOfItem(weekly({ weeklyTiming: 'fixed' })), [], 'fixed shows nothing');
        const monthly = { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, weeklyTiming: 'flexible' } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(monthly), [], 'not on Monthly');
    });

    test('Flexible changes the schedule; an older unanswered Weekly saved as fixed does not', () => {
        const toFlexible = saveWeekly('flexible', weekly({ weeklyTiming: 'fixed', flexibleFrom: T(1, 9) }));
        assertSame([toFlexible.timeSetAt, toFlexible.flexibleFrom], [T(2, 12), undefined], 'fixed to flexible starts again');
        const toFixed = saveWeekly('fixed', weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) }));
        assertSame([toFixed.timeSetAt, toFixed.flexibleFrom], [T(2, 12), undefined], 'flexible to fixed starts again');
        const kept = saveWeekly('flexible', weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) }));
        assertSame([kept.timeSetAt, kept.flexibleFrom], [T(1, 7), T(1, 9)], 'flexible kept keeps its Done');
        const older = saveWeekly('fixed', weekly());
        assertSame([older.timeSetAt, older.weeklyTiming], [T(1, 7), 'fixed'], 'it already read as fixed (#157-new)');
    });

    test('Flexible to the engine: as the translator handed it before', () => {
        const timing = (item: ReminderItem) => translateReminderItem(item).weeklyTimingCode;
        assertSame(timing(weekly()), 'fixed', 'unanswered reads as fixed');
        assertSame(timing(weekly({ weeklyTiming: 'flexible' })), 'flexible', 'flexible');
        const monthly = { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, weeklyTiming: 'flexible' } as ReminderItem;
        assertSame(timing(monthly), undefined, 'a kind without Flexible');
        const counted = translateReminderItem(weekly({ weeklyTiming: 'flexible', flexibleFrom: T(1, 9) }));
        assertSame(counted.repeatWeekdayList, [{ weekdayNumber: 2 }], 'it counts from its kept Done, a Tuesday');
    });
}
