// If it is missed in its own folder (Options made plug-in, Step 2). Each
// check is against the answer the code gave before the move, recorded from
// the old lines in the translator, Save and the quick list just before they
// came out: read, write, clear, offered only with a time, keep valid, the
// summary line, and what goes to the engine.

import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import { emptyOptionSettings, optionCasesForCodes } from '../../modules/option-cases.ts';
import { emptyOptionValues, optionValuesFromItem, writeOptionValues } from '../../modules/options/all-options.ts';
import { WHEN_MISSED_ANSWERS, whenMissedWordsOf } from '../../modules/options/when-missed/meaning.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import type { WhenMissedCode } from '../inputshape.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

const SAVED: Record<string, ReminderItem> = {
    dailyTime: { id: 'd', label: 'Pill', kind: 'daily', hour: 8, minute: 0 },
    dailyNoTime: { id: 'd2', label: 'Stretch', kind: 'daily' },
    weekly: { id: 'w', label: 'Laundry', kind: 'weekly', day: 3, hour: 8, minute: 0 },
    monthly: { id: 'm', label: 'Rent', kind: 'monthly', year: 2026, month: 8, day: 10, hour: 9, minute: 0 },
    quarterlyByDays: { id: 'q', label: 'Filter', kind: 'quarterly', year: 2026, month: 8, day: 10, hour: 9, minute: 0, intervalDays: 30 },
    birthdayNoTime: { id: 'b', label: 'Ann', kind: 'birthdays', year: 2027, month: 2, day: 4, birthYear: 1950 },
    appointment: { id: 'a', label: 'Doctor', kind: 'appointments', year: 2026, month: 9, day: 1, hour: 10, minute: 0 },
    bucket: { id: 'k', label: 'Paris', kind: 'bucketlist' },
};

function answeredAs(name: string, whenMissed: unknown): ReminderItem {
    return { ...SAVED[name], whenMissed: whenMissed as WhenMissedCode };
}

function restoredAnswer(name: string, whenMissed: unknown): unknown {
    return sanitizeCurrentReminderItem(answeredAs(name, whenMissed), 0)?.whenMissed;
}

function engineAnswer(item: ReminderItem): unknown {
    return translateReminderItem(item).whenMissedCode;
}

/** Save a new reminder of this kind with this answer on the sheet. */
function saveNew(kind: ReminderKind, hasTime: boolean, whenMissed: WhenMissedCode): ReminderItem {
    return assembleFormItem({
        existing: null,
        id: 'n1',
        name: 'Thing',
        editKind: kind,
        pendingDay: 3,
        pendingTime: hasTime ? new Date(2026, 8, 1, 8, 0, 0, 0) : null,
        pendingDate: new Date(2026, 8, 10, 9, 0, 0, 0),
        timeSet: hasTime,
        reminders: [],
        intervalMonths: 3,
        quarterlyStep: 'none',
        optionSettings: emptyOptionSettings(),
        optionValues: { ...emptyOptionValues(), whenMissed },
        note: '',
        nowMs: 0,
    });
}

export function runWhenMissedOptionTests(): void {
    test('If it is missed\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesForCodes(['whenMissed']);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['whenMissed', '⏳', 'If it is missed', 'Choose how long a Missed & Done message should persist afterwards.'],
            'the row and the page\'s short line',
        );
        assertSame(WHEN_MISSED_ANSWERS.length, 4, 'four answers');
        assertSame(whenMissedWordsOf('holdAWhile', 'monthly'), 'The missed line stays a short while: a week.', 'Monthly\'s short while');
    });

    test('If it is missed read and write: the answer, or nothing', () => {
        assertSame(optionValuesFromItem(answeredAs('weekly', 'holdUntilNext')).whenMissed, 'holdUntilNext', 'an answer');
        assertSame(optionValuesFromItem(answeredAs('weekly', 'often')).whenMissed, undefined, 'not a real answer');
        const written = writeOptionValues(SAVED.weekly, { ...emptyOptionValues(), whenMissed: 'holdAWhile' });
        assertSame(written.whenMissed, 'holdAWhile', 'written');
        const unanswered = writeOptionValues(answeredAs('weekly', 'drop'), emptyOptionValues());
        assertSame('whenMissed' in unanswered, false, 'unanswered is gone, not left empty');
    });

    test('If it is missed clear: a kind that does not offer it has its answer taken off', () => {
        assertSame(restoredAnswer('appointment', 'holdUntilNext'), undefined, 'Appointments');
        assertSame(restoredAnswer('bucket', 'drop'), undefined, 'Bucket List');
    });

    test('If it is missed is offered only on a reminder that comes due at a time', () => {
        assertSame(restoredAnswer('dailyTime', 'holdUntilDeleted'), 'holdUntilDeleted', 'a Daily with a time keeps it');
        assertSame(restoredAnswer('dailyNoTime', 'drop'), undefined, 'a Daily with no time does not');
        assertSame(restoredAnswer('birthdayNoTime', 'holdUntilNext'), 'holdUntilNext', 'a Birthday with no time comes due at noon');
        assertSame(saveNew('daily', false, 'drop').whenMissed, undefined, 'Save, a Daily with no time');
        assertSame(saveNew('daily', true, 'holdUntilNext').whenMissed, 'holdUntilNext', 'Save, a Daily with a time');
        assertSame(saveNew('birthdays', false, 'holdUntilNext').whenMissed, 'holdUntilNext', 'Save, a Birthday with no time');
    });

    test('If it is missed keep valid: an answer of the wrong shape goes', () => {
        assertSame(restoredAnswer('weekly', 'often'), undefined, 'not a real answer');
        assertSame(restoredAnswer('monthly', 'holdUntilNext'), 'holdUntilNext', 'a real one stays');
    });

    test('If it is missed\'s summary line, in the kind\'s own words', () => {
        assertSame(chosenOptionLinesOfItem(answeredAs('dailyTime', 'holdAWhile')), ['If it is missed: The missed line stays a short while: 3 days'], 'Daily');
        assertSame(chosenOptionLinesOfItem(answeredAs('quarterlyByDays', 'holdAWhile')), ['If it is missed: The missed line stays a short while: a week'], 'Quarterly by days');
        assertSame(chosenOptionLinesOfItem(answeredAs('weekly', 'drop')), [], 'Drop it shows nothing');
        assertSame(chosenOptionLinesOfItem(answeredAs('dailyNoTime', 'holdUntilDeleted')), [], 'not asked with no time');
    });

    test('If it is missed to the engine: as the translator handed it before', () => {
        assertSame(engineAnswer(SAVED.dailyTime), 'drop', 'asked and unanswered reads as Drop it');
        assertSame(engineAnswer(answeredAs('monthly', 'holdUntilNext')), 'holdUntilNext', 'an answer');
        assertSame(engineAnswer(answeredAs('weekly', 'often')), 'drop', 'not a real answer reads as Drop it');
        assertSame(engineAnswer(SAVED.birthdayNoTime), 'drop', 'a Birthday with no time is asked');
        assertSame(engineAnswer(answeredAs('dailyNoTime', 'drop')), undefined, 'a Daily with no time is not');
        assertSame(engineAnswer(answeredAs('appointment', 'holdUntilNext')), undefined, 'Appointments keep their own length');
        assertSame(engineAnswer(answeredAs('bucket', 'drop')), undefined, 'Bucket List too');
    });
}
