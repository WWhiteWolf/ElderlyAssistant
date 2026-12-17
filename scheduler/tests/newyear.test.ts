// Tests for when the New Year notice speaks, and what it names.

import type { ReminderItem } from '../../modules/reminder-types.ts';
import {
    LOST_DATES_TEXT,
    lostDatesAskText,
    newYearNoticeStep,
    newYearNoticeText,
} from '../../modules/options/holidays/new-year.ts';
import { assertSame, test } from './runner.ts';

function reminder(id: string, parts: Partial<ReminderItem>): ReminderItem {
    return { id, kind: 'yearly', label: id, ...parts } as ReminderItem;
}

const TODAY = '2027-01-01';
const typed2026 = [{ holidayIdText: 'ramadan', year: 2026, month: 1, day: 18 }];

function stepOf(items: ReminderItem[], extra: Partial<Parameters<typeof newYearNoticeStep>[0]> = {}) {
    return newYearNoticeStep({
        items,
        year: 2027,
        enteredList: typed2026,
        lostMark: null,
        todayKey: TODAY,
        laterDayKey: null,
        ...extra,
    });
}

function named(items: ReminderItem[], extra: Partial<Parameters<typeof newYearNoticeStep>[0]> = {}): string[] {
    const step = stepOf(items, extra);
    return step.stepCode === 'ask' ? step.holidays.map((one) => one.holidayIdText) : [];
}

export function runNewYearTests(): void {
    test('Nothing ticked, nothing to say', () => {
        assertSame(named([reminder('a', {})]), [], 'a reminder without Holidays');
        assertSame(
            named([reminder('a', { holidayMove: 'before' })]),
            [],
            'one saved before the redesign moves for the federal days, whose dates are set',
        );
    });

    test('A ticked holiday without this year\'s date is named once', () => {
        const items = [
            reminder('a', { holidayMove: 'before', holidayIds: ['ramadan', 'federal-christmas'] }),
            reminder('b', { kind: 'monthly', holidayMove: 'after', holidayIds: ['ramadan', 'la-lundi-gras'] }),
        ];
        assertSame(named(items), ['la-lundi-gras', 'ramadan'], 'in the lists\' order, each once, last year\'s date not carried');
    });

    test('A ticked holiday with this year\'s date is not named', () => {
        const items = [reminder('a', { holidayMove: 'before', holidayIds: ['ramadan'] })];
        const typed = [...typed2026, { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }];
        assertSame(named(items, { enteredList: typed }), [], 'this year\'s date is in');
    });

    test('Holidays switched off, or on a kind without Holidays, asks nothing', () => {
        assertSame(named([reminder('a', { holidayIds: ['ramadan'] })]), [], 'the list kept but Holidays off');
        assertSame(
            named([reminder('a', { kind: 'birthdays', holidayMove: 'before', holidayIds: ['ramadan'] })]),
            [],
            'Birthdays has no Holidays',
        );
    });

    test('Later waits until the first opening on a later day', () => {
        const items = [reminder('a', { holidayMove: 'before', holidayIds: ['ramadan'] })];
        assertSame(named(items, { laterDayKey: TODAY }), [], 'Later tapped today');
        assertSame(named(items, { laterDayKey: TODAY, todayKey: '2027-01-02' }), ['ramadan'], 'the next day it comes back');
    });

    test('The words name each one', () => {
        assertSame(
            newYearNoticeText(['Start of Ramadan', 'Lundi Gras']),
            'It\'s a new year. Please enter this year\'s dates for: Start of Ramadan, Lundi Gras.',
            'the notice\'s words',
        );
        assertSame(
            lostDatesAskText(['Start of Ramadan', 'Lundi Gras']),
            'Some holiday dates you typed could not be read. Please enter the dates again for: Start of Ramadan, Lundi Gras.',
            'the words when some could not be read',
        );
    });

    test('Dates that could not be read are said, the log\'s way', () => {
        const ticked = [reminder('a', { holidayMove: 'before', holidayIds: ['ramadan'] })];
        const unsaid = { lostBit: true as const, saidBit: false };
        const said = { lostBit: true as const, saidBit: true };

        const asked = stepOf(ticked, { lostMark: unsaid });
        assertSame(
            asked.stepCode === 'ask' ? [asked.title, asked.text, asked.markAfter] : asked.stepCode,
            ['Holiday Dates', lostDatesAskText(['Start of Ramadan']), said],
            'a ticked holiday left without a date is asked for in those words, and the mark is then marked said',
        );
        const askedAgain = stepOf(ticked, { lostMark: said });
        assertSame(
            askedAgain.stepCode === 'ask' ? [askedAgain.text, askedAgain.markAfter] : askedAgain.stepCode,
            [lostDatesAskText(['Start of Ramadan']), undefined],
            'asked again in the same words while one is left, with nothing to write',
        );
        assertSame(stepOf(ticked, { lostMark: unsaid, laterDayKey: TODAY }), { stepCode: 'quiet' }, 'Later tapped today keeps it quiet');

        const noneLeft = { enteredList: [...typed2026, { holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }] };
        assertSame(
            stepOf(ticked, { ...noneLeft, lostMark: unsaid }),
            { stepCode: 'tell', title: 'Holiday Dates', text: LOST_DATES_TEXT, markAfter: null },
            'with none left and never said, it says only that, once, and the mark comes off',
        );
        assertSame(
            stepOf(ticked, { ...noneLeft, lostMark: said }),
            { stepCode: 'quiet', markAfter: null },
            'once said and with none left, the mark comes off quietly',
        );
    });
}
