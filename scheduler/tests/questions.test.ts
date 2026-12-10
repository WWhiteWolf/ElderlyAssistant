// Tests for pieces 4 and 4b of the decision tree: "If it is missed"
// (#160-new, in place of #157-new's "If missed, does it still need doing?"),
// Fixed or flexible (#157-new), and a flexible Weekly's timing.

import { assembleFormItem, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionSettings } from '../../modules/option-cases.ts';
import { emptyOptionValues } from '../../modules/options/all-options.ts';
import { WHEN_MISSED_ANSWERS } from '../../modules/options/when-missed/meaning.ts';
import type { WeeklyTimingCode, WhenMissedCode } from '../inputshape.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import { clearSpentTicks } from '../dailyreset.ts';
import { fireAfter } from '../leadmoments.ts';
import { reminderFactsOf, tickLasts, warningLasts } from '../tree.ts';
import {
    allowedOptionCaseCodesOf,
    sanitizeCurrentReminderItems,
    translateReminderItem,
} from '../translators/translate.ts';

/** A leftover yes or no of the old question, which is not carried over. */
type OldAnswer = { stillNeedsDoing?: unknown };
import { assert, assertSame, test } from './runner.ts';

/** A moment in September 2026. The 1st is a Tuesday and the 3rd a Thursday. */
function at(day: number, hour = 8, minute = 0): number {
    return new Date(2026, 8, day, hour, minute, 0, 0).getTime();
}

/** A Thursday Weekly at eight, saved on Tuesday the 1st. */
function weekly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'w', label: 'Laundry', kind: 'weekly', day: 4, hour: 8, minute: 0, timeSetAt: at(1, 7), ...changes };
}

function monthly(changes: Partial<ReminderItem> = {}): ReminderItem {
    return { id: 'm', label: 'Pay the rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, ...changes };
}

/** The two answers as the Options sheet holds them, in the one value store. */
function answered(whenMissed?: WhenMissedCode, weeklyTiming?: WeeklyTimingCode): Partial<AssembleFormParts> {
    return { optionValues: { ...emptyOptionValues(), whenMissed, flexible: weeklyTiming } };
}

function weeklyParts(changes: Partial<AssembleFormParts> = {}): AssembleFormParts {
    return {
        existing: null,
        id: 'w',
        name: 'Laundry',
        editKind: 'weekly',
        pendingDay: 4,
        pendingTime: new Date(2026, 8, 1, 8, 0, 0, 0),
        pendingDate: new Date(2026, 8, 1, 12, 0, 0, 0),
        timeSet: true,
        reminders: [],
        intervalMonths: 3,
        quarterlyStep: 'none',
        optionSettings: emptyOptionSettings(),
        optionValues: emptyOptionValues(),
        note: '',
        nowMs: at(2, 12),
        ...changes,
    };
}

export function runQuestionTests(): void {
    test('The fixed moments fall on the weekdays the checks rest on', () => {
        assert(new Date(at(1)).getDay() === 2, 'the 1st is a Tuesday');
        assert(new Date(at(3)).getDay() === 4, 'the 3rd is a Thursday');
    });

    // ---- who asks ----

    test('Every kind that repeats asks if it is missed; Appointments and Bucket List do not', () => {
        const all: ReminderKind[] = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays', 'bucketlist'];
        const four = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'];
        const offers = (kind: ReminderKind, id: 'whenMissed' | 'flexible') => allowedOptionCaseCodesOf(kind).includes(id);
        assertSame(all.map((kind) => (offers(kind, 'whenMissed') ? [...WHEN_MISSED_ANSWERS] : [])), [
            four, four, four, four, four, [], four, [],
        ], 'the answers each kind offers, longest first (179-new)');
        assertSame(all.filter((kind) => offers(kind, 'flexible')), ['weekly'], 'only Weekly asks Fixed or flexible');
    });

    // ---- if it is missed, to the tree ----

    test('An answer reaches the tree, and the tick stays by its kind', () => {
        const facts = reminderFactsOf(translateReminderItem(monthly({ whenMissed: 'holdUntilNext' })));
        assertSame(facts.whenMissed, 'holdUntilNext', 'the tree reads the answer');
        assertSame(tickLasts(facts), 'aWeek', 'a Monthly tick is a week, whatever the answer');
        const daily: ReminderItem = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, whenMissed: 'holdUntilDeleted' };
        assertSame(reminderFactsOf(translateReminderItem(daily)).whenMissed, 'holdUntilDeleted', 'Daily asks now');
    });

    test('Daily\'s short while reaches the tree as 3 days; the others keep their own (Patrick, 181-new)', () => {
        const daily: ReminderItem = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, whenMissed: 'holdAWhile' };
        const facts = reminderFactsOf(translateReminderItem(daily));
        assertSame(warningLasts(facts), 'threeDaysPastTheNext', 'Daily: 3 days, past the next one');
        assertSame(warningLasts(reminderFactsOf(translateReminderItem(weekly({ whenMissed: 'holdAWhile' })))), 'threeDays', 'Weekly');
        assertSame(warningLasts(reminderFactsOf(translateReminderItem(monthly({ whenMissed: 'holdAWhile' })))), 'aWeek', 'Monthly');
    });

    test('Nothing chosen reads as Drop it (Patrick, 176-new and 179-new)', () => {
        const facts = reminderFactsOf(translateReminderItem(monthly()));
        assertSame(facts.whenMissed, 'drop', 'nothing chosen');
        assertSame(reminderFactsOf(translateReminderItem(weekly())).whenMissed, 'drop', 'a Weekly too');
        assertSame(tickLasts(facts), 'aWeek', 'a Monthly is a week');
        assertSame(tickLasts(reminderFactsOf(translateReminderItem(weekly()))), 'threeDays', 'a Weekly is three days');
    });

    test('An old yes or no is not carried over; it reads as Drop it', () => {
        for (const old of [true, false]) {
            const saved = { ...monthly(), stillNeedsDoing: old } as ReminderItem;
            assertSame(reminderFactsOf(translateReminderItem(saved)).whenMissed, 'drop', `old ${old}`);
        }
    });

    test('An answer where it is not asked is not carried', () => {
        const noTime: ReminderItem = { id: 'd', label: 'Stretch', kind: 'daily', whenMissed: 'drop' };
        assertSame(translateReminderItem(noTime).whenMissedCode, undefined, 'a Daily with no time is not asked');
        const bucket: ReminderItem = { id: 'b', label: 'Paris', kind: 'bucketlist', whenMissed: 'drop' };
        assertSame(translateReminderItem(bucket).whenMissedCode, undefined, 'Bucket List is not asked');
        const appointment: ReminderItem = {
            id: 'a', label: 'Call', kind: 'appointments', year: 2026, month: 8, day: 3, hour: 9, minute: 0,
        };
        for (const whenMissed of ['holdUntilDeleted', 'holdUntilNext', 'drop'] as const) {
            assertSame(translateReminderItem({ ...appointment, whenMissed }).whenMissedCode, undefined, `Appointments: ${whenMissed}`);
        }
    });

    // ---- fixed or flexible ----

    test('Weekly carries fixed or flexible, and an unanswered one reads fixed', () => {
        assertSame(translateReminderItem(weekly()).weeklyTimingCode, 'fixed', 'unanswered is fixed');
        assertSame(translateReminderItem(weekly({ weeklyTiming: 'flexible' })).weeklyTimingCode, 'flexible', 'flexible carried');
        assertSame(translateReminderItem(monthly()).weeklyTimingCode, undefined, 'Monthly has none');
    });

    test('A new flexible Weekly starts on the weekday picked, as a fixed one does', () => {
        const flexible = translateReminderItem(weekly({ weeklyTiming: 'flexible' }));
        const fixed = translateReminderItem(weekly({ weeklyTiming: 'fixed' }));
        assertSame(fireAfter(flexible, at(1, 9)), at(3), 'flexible: Thursday the 3rd');
        assertSame(fireAfter(fixed, at(1, 9)), at(3), 'fixed: Thursday the 3rd');
    });

    test('A flexible Weekly done on a Tuesday comes a week after that Done', () => {
        const done = { completed: true, doneAt: at(8, 10) };
        const flexible = translateReminderItem(weekly({ weeklyTiming: 'flexible', ...done }));
        assertSame(fireAfter(flexible, at(8, 10)), at(15), 'the Tuesday a week on');
        assertSame(fireAfter(flexible, at(15, 9)), at(22), 'not done, a week after the one it missed');
        const fixed = translateReminderItem(weekly({ weeklyTiming: 'fixed', ...done }));
        assertSame(fireAfter(fixed, at(8, 10)), at(10), 'a fixed one stays on Thursday');
    });

    test('A Done from before the day or time was last set is not counted', () => {
        const older = translateReminderItem(weekly({ weeklyTiming: 'flexible', doneAt: at(8, 10), timeSetAt: at(9) }));
        assertSame(fireAfter(older, at(9, 9)), at(10), 'back on the Thursday picked');
    });

    test('Clearing a flexible Weekly\'s tick keeps its Done to count from', () => {
        const done = { completed: true, doneAt: at(8, 10) };
        const [flexible, fixed] = clearSpentTicks([
            weekly({ weeklyTiming: 'flexible', ...done }),
            weekly({ id: 'f', weeklyTiming: 'fixed', ...done }),
        ], at(20, 9));
        assert(flexible.completed === undefined && flexible.doneAt === undefined, 'the tick and its time are cleared');
        assertSame(flexible.flexibleFrom, at(8, 10), 'the Done is kept to count from');
        assertSame(fireAfter(translateReminderItem(flexible), at(20, 9)), at(22), 'still on Tuesdays');
        assertSame(fixed.flexibleFrom, undefined, 'a fixed one keeps nothing');
    });

    test('Undo puts a flexible Weekly back on the Done before it', () => {
        const undone = weekly({ weeklyTiming: 'flexible', flexibleFrom: at(8, 10), completed: false, doneAt: undefined });
        assertSame(fireAfter(translateReminderItem(undone), at(20, 9)), at(22), 'counts from the kept Done');
    });

    // ---- restore ----

    test('Restore keeps real answers and drops the rest', () => {
        const restored = sanitizeCurrentReminderItems([
            { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, whenMissed: 'holdUntilDeleted' },
            weekly({ id: 'w1', weeklyTiming: 'sometimes' as unknown as 'fixed', whenMissed: 'often' as unknown as 'drop' }),
            monthly({ weeklyTiming: 'flexible', whenMissed: 'holdUntilNext' }),
            weekly({ id: 'w2', weeklyTiming: 'fixed', flexibleFrom: at(8) }),
            weekly({ id: 'w3', weeklyTiming: 'flexible', flexibleFrom: at(8), holidayMove: 'after' }),
            { ...monthly({ id: 'm2' }), stillNeedsDoing: true } as ReminderItem,
            { id: 'd2', label: 'Stretch', kind: 'daily', whenMissed: 'drop' },
        ]);
        assert(restored !== null, 'the list loads');
        const [daily, odd, rent, fixed, flexible, oldYes, noTime] = restored!;
        assertSame(daily.whenMissed, 'holdUntilDeleted', 'Daily keeps its answer');
        assertSame([odd.weeklyTiming, odd.whenMissed], [undefined, undefined], 'not real answers');
        assertSame([rent.weeklyTiming, rent.whenMissed], [undefined, 'holdUntilNext'], 'Monthly keeps only its own questions');
        assertSame([(oldYes as OldAnswer).stillNeedsDoing, oldYes.whenMissed], [undefined, undefined], 'an old yes is dropped, not carried');
        assertSame(noTime.whenMissed, undefined, 'a Daily with no time keeps no answer');
        assertSame(fixed.flexibleFrom, undefined, 'a fixed Weekly keeps no Done to count from');
        assertSame(flexible.flexibleFrom, at(8), 'a flexible one does');
        assertSame(flexible.holidayMove, undefined, 'Weekly has no Holidays');
    });

    // ---- save ----

    test('Save writes both answers on a Weekly, and on a Daily only if it is missed', () => {
        const saved = assembleFormItem(weeklyParts(answered('drop', 'flexible')));
        assertSame([saved.whenMissed, saved.weeklyTiming], ['drop', 'flexible'], 'both written');
        const daily = assembleFormItem(weeklyParts({
            editKind: 'daily',
            ...answered('holdUntilNext', 'flexible'),
        }));
        assertSame([daily.whenMissed, daily.weeklyTiming], ['holdUntilNext', undefined], 'Daily asks only if it is missed');
        const noTime = assembleFormItem(weeklyParts({ editKind: 'daily', pendingTime: null, ...answered('drop') }));
        assertSame(noTime.whenMissed, undefined, 'a Daily with no time is not asked');
    });

    test('Save drops an old yes or no', () => {
        const existing = { ...monthly(), stillNeedsDoing: true } as ReminderItem;
        const saved = assembleFormItem(weeklyParts({ existing, ...answered('drop', 'fixed') }));
        assertSame((saved as OldAnswer).stillNeedsDoing, undefined, 'the old answer is gone');
    });

    test('Changing fixed to flexible starts the schedule again', () => {
        const existing = weekly({ weeklyTiming: 'fixed', whenMissed: 'drop', flexibleFrom: at(1, 9) });
        const saved = assembleFormItem(weeklyParts({ existing, ...answered('drop', 'flexible') }));
        assertSame(saved.timeSetAt, at(2, 12), 'the set time is now');
        assertSame(saved.flexibleFrom, undefined, 'no older Done to count from');
    });

    test('An older Weekly answered fixed is not a change of schedule', () => {
        const existing = weekly();
        const saved = assembleFormItem(weeklyParts({ existing, ...answered('holdUntilNext', 'fixed') }));
        assertSame(saved.timeSetAt, at(1, 7), 'it already read as fixed');
        assertSame([saved.whenMissed, saved.weeklyTiming], ['holdUntilNext', 'fixed'], 'the answers are saved');
    });
}
