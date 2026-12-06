// Tests for piece 4 of the decision tree (#157-new): the two new questions,
// "If missed, does it still need doing?" and Fixed or flexible, and a
// flexible Weekly's timing.

import { assembleFormItem, type AssembleFormParts } from '../../modules/assemble-form-item.ts';
import { emptyOptionSettings } from '../../modules/option-cases.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import { clearSpentTicks } from '../dailyreset.ts';
import { fireAfter } from '../leadmoments.ts';
import { reminderFactsOf, tickLasts } from '../tree.ts';
import {
    asksStillNeedsDoingOf,
    asksWeeklyTimingOf,
    sanitizeCurrentReminderItems,
    translateReminderItem,
} from '../translators/translate.ts';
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

    test('Only Weekly, Monthly, Quarterly and Yearly ask whether it still needs doing', () => {
        const all: ReminderKind[] = ['daily', 'oneTime', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays', 'bucketlist'];
        assertSame(all.filter(asksStillNeedsDoingOf), ['weekly', 'monthly', 'quarterly', 'yearly'], 'the four that ask');
        assertSame(all.filter(asksWeeklyTimingOf), ['weekly'], 'only Weekly asks Fixed or flexible');
    });

    // ---- still needs doing, to the tree ----

    test('A yes reaches the tree, and the tick lasts until the next one comes due', () => {
        const facts = reminderFactsOf(translateReminderItem(monthly({ stillNeedsDoing: true })));
        assert(facts.stillNeedsDoing, 'the tree reads yes');
        assertSame(tickLasts(facts), 'untilNextComesDue', 'a yes holds until the next one');
    });

    test('A no, or no answer yet, reads no', () => {
        for (const saved of [monthly({ stillNeedsDoing: false }), monthly()]) {
            const facts = reminderFactsOf(translateReminderItem(saved));
            assert(!facts.stillNeedsDoing, 'the tree reads no');
            assertSame(tickLasts(facts), 'aWeek', 'a Monthly no is a week');
        }
        const weeklyFacts = reminderFactsOf(translateReminderItem(weekly()));
        assertSame(tickLasts(weeklyFacts), 'threeDays', 'a Weekly no is three days');
    });

    test('An answer on a kind that does not ask is not carried', () => {
        const daily: ReminderItem = { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, stillNeedsDoing: true };
        assertSame(translateReminderItem(daily).stillNeedsDoingBit, undefined, 'Daily does not ask');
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
            { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0, stillNeedsDoing: true },
            weekly({ id: 'w1', weeklyTiming: 'sometimes' as unknown as 'fixed', stillNeedsDoing: 'yes' as unknown as boolean }),
            monthly({ weeklyTiming: 'flexible', stillNeedsDoing: true }),
            weekly({ id: 'w2', weeklyTiming: 'fixed', flexibleFrom: at(8) }),
            weekly({ id: 'w3', weeklyTiming: 'flexible', flexibleFrom: at(8), holidayMove: 'after' }),
        ]);
        assert(restored !== null, 'the list loads');
        const [daily, odd, rent, fixed, flexible] = restored!;
        assertSame(daily.stillNeedsDoing, undefined, 'Daily does not ask');
        assertSame([odd.weeklyTiming, odd.stillNeedsDoing], [undefined, undefined], 'not real answers');
        assertSame([rent.weeklyTiming, rent.stillNeedsDoing], [undefined, true], 'Monthly keeps only its own question');
        assertSame(fixed.flexibleFrom, undefined, 'a fixed Weekly keeps no Done to count from');
        assertSame(flexible.flexibleFrom, at(8), 'a flexible one does');
        assertSame(flexible.holidayMove, undefined, 'Weekly has no Holidays');
    });

    // ---- save ----

    test('Save writes both answers on a Weekly, and none on a Daily', () => {
        const saved = assembleFormItem(weeklyParts({ stillNeedsDoing: false, weeklyTiming: 'flexible' }));
        assertSame([saved.stillNeedsDoing, saved.weeklyTiming], [false, 'flexible'], 'both written');
        const daily = assembleFormItem(weeklyParts({
            editKind: 'daily',
            stillNeedsDoing: true,
            weeklyTiming: 'flexible',
        }));
        assertSame([daily.stillNeedsDoing, daily.weeklyTiming], [undefined, undefined], 'Daily asks neither');
    });

    test('Changing fixed to flexible starts the schedule again', () => {
        const existing = weekly({ weeklyTiming: 'fixed', stillNeedsDoing: false, flexibleFrom: at(1, 9) });
        const saved = assembleFormItem(weeklyParts({ existing, stillNeedsDoing: false, weeklyTiming: 'flexible' }));
        assertSame(saved.timeSetAt, at(2, 12), 'the set time is now');
        assertSame(saved.flexibleFrom, undefined, 'no older Done to count from');
    });

    test('An older Weekly answered fixed is not a change of schedule', () => {
        const existing = weekly();
        const saved = assembleFormItem(weeklyParts({ existing, stillNeedsDoing: true, weeklyTiming: 'fixed' }));
        assertSame(saved.timeSetAt, at(1, 7), 'it already read as fixed');
        assertSame([saved.stillNeedsDoing, saved.weeklyTiming], [true, 'fixed'], 'the answers are saved');
    });
}
