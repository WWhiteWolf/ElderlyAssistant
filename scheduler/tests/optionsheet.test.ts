// Tests for the Options sheet's choices (Options build sheet, Step 3):
// which cases a reminder sees, the answers to "If it is missed", and how a
// tap on the Holidays page turns Holidays on and off. Also the sheet's Guide
// (Options made plug-in, Step 5): that it is built from each option's own
// line, and that each line names the kinds the kinds' table offers it on.

import { chosenOptionLinesFor, chosenOptionLinesOfItem, sheetCasesOfReminder } from '../../modules/chosen-options.ts';
import {
    ALL_OPTIONS,
    chosenOptionLines,
    emptyOptionValues,
    optionCasesFor,
    OPTIONS_GUIDE_TEXT,
    shutOutSentence,
} from '../../modules/options/all-options.ts';
import { PAGE_LABELS } from '../../constants/page-names.ts';
import { allowedOptionIdsOf, isCurrentSavedKind } from '../translators/translate.ts';
import { holidaysOption, tickedHolidayIds, withHolidayChange } from '../../modules/options/holidays/meaning.ts';
import { WHEN_MISSED_ANSWERS, whenMissedWordsOf } from '../../modules/options/when-missed/meaning.ts';
import type { ReminderItem, ReminderKind } from '../../modules/reminder-types.ts';
import type { WhenMissedCode } from '../inputshape.ts';
import { FEDERAL_HOLIDAY_IDS } from '../../modules/options/holidays/holiday-lists.ts';
import { assert, assertSame, test } from './runner.ts';

const ALL_ANSWERS = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile', 'drop'] as const;

/** The options the sheet shows for a reminder of this kind. */
function sheetIds(kind: ReminderKind, hasTime = true): string[] {
    return sheetCasesOfReminder({ kind, hasTime }).cases.map((one) => one.id);
}

/** The two answers as the sheet holds them, in the one value store. */
function answered(flexible: boolean, whenMissed?: WhenMissedCode) {
    return { ...emptyOptionValues(), flexible, whenMissed };
}

/** Every kind, each with the name a person sees in `PAGE_LABELS`. */
const KINDS: ReminderKind[] = Object.keys(PAGE_LABELS).filter(isCurrentSavedKind);

/**
 * The kinds one Guide line names, read through the names a person sees, and
 * any name that is not a kind's. A note in brackets, such as "(once it has a
 * time)", is the option's own condition, written in its own file beside the
 * line, so it is not read here.
 */
function kindsNamedIn(line: string): { kinds: ReminderKind[]; notKinds: string[] } {
    const text = line.replace(/\s*\([^)]*\)/g, '').replace(/\.$/, '').trim();
    const except = /^every kind except (.+)$/.exec(text);
    const names = (except ? except[1] : text)
        .split(/,\s*(?:and\s+)?|\s+and\s+/)
        .map((name) => name.trim())
        .filter((name) => name !== '');
    const kindOfName = new Map<string, ReminderKind>(KINDS.map((kind) => [PAGE_LABELS[kind], kind]));
    const named = names.flatMap((name) => kindOfName.get(name) ?? []);
    return {
        kinds: except ? KINDS.filter((kind) => !named.includes(kind)) : named,
        notKinds: names.filter((name) => !kindOfName.has(name)),
    };
}

/** A kind's options, as the kinds' table gives them: one list for each kind. */
type KindLists = (kind: ReminderKind) => readonly string[];

/**
 * Everything wrong between the options' Guide lines and the kinds' table.
 * Each line must name exactly the kinds that offer the option. `listsOf` is
 * the kinds' table, handed in, so the check can also be run on a made-up one.
 */
function guideTableProblems(
    options: readonly { id: string; words: { guide: string } }[],
    listsOf: KindLists,
): string[] {
    const problems: string[] = [];
    for (const one of options) {
        const { kinds, notKinds } = kindsNamedIn(one.words.guide);
        const offering = KINDS.filter((kind) => listsOf(kind).includes(one.id));
        for (const name of notKinds) problems.push(`the Guide line for ${one.id} names ${name}, which is not a kind`);
        for (const kind of offering) {
            if (!kinds.includes(kind)) problems.push(`the Guide line for ${one.id} leaves out ${PAGE_LABELS[kind]}`);
        }
        for (const kind of kinds) {
            if (!offering.includes(kind)) {
                problems.push(`the Guide line for ${one.id} names ${PAGE_LABELS[kind]}, which does not offer it`);
            }
        }
    }
    return problems;
}

export function runOptionSheetTests(): void {
    test('The sheet shows the kind\'s cases, then Flexible and If it is missed where asked', () => {
        assertSame(sheetIds('weekly'), ['timezone', 'flexible', 'whenMissed'], 'Weekly');
        assertSame(sheetIds('appointments'), ['holidays', 'timezone'], 'Appointments');
        assertSame(sheetIds('bucketlist').length, 0, 'Bucket List has none');
        assertSame(sheetIds('daily', false), ['timezone'], 'a Daily with no time is not asked if it is missed');
    });

    test('If it is missed offers four answers, longest first, on Daily too (Patrick, 181-new)', () => {
        assertSame([...WHEN_MISSED_ANSWERS], [...ALL_ANSWERS], 'all four, longest first');
        assert(sheetIds('daily').includes('whenMissed'), 'Daily with a time is asked');
        assertSame(whenMissedWordsOf('holdAWhile', 'daily'), 'The missed line stays a short while: 3 days.', 'Daily\'s short while');
        assert(!sheetIds('appointments').includes('whenMissed'), 'not asked');
    });

    test('Holidays is off until something is ticked, and saves its list once used', () => {
        const start = holidaysOption.empty();
        assertSame(tickedHolidayIds(start), [], 'nothing ticked at the start');
        const on = withHolidayChange(start, { holidayIds: ['federal-christmas'] });
        assertSame(on.holidayMove, 'before', 'a tick turns it on, Day before');
        const off = withHolidayChange(on, { holidayIds: [] });
        assertSame(off.holidayMove, undefined, 'unticking the last one turns it off');
        assertSame(off.holidayIds, [], 'the empty list is saved');
    });

    test('Day after is the side a person opts into', () => {
        const after = withHolidayChange(holidaysOption.empty(), { holidayIds: ['federal-christmas'], dayAfter: true });
        assertSame(after.holidayMove, 'after', 'Day after');
        assertSame(withHolidayChange(after, { dayAfter: false }).holidayMove, 'before', 'back to Day before');
    });

    test('A day of the person\'s own turns Holidays on by itself', () => {
        const own = withHolidayChange(holidaysOption.empty(), { customHolidays: [{ name: 'Anniversary', month: 5, day: 14 }] });
        assertSame(own.holidayMove, 'before', 'on with no holiday ticked');
    });

    test('A reminder saved before the redesign shows the 11 federal days ticked', () => {
        const old = { holidayMove: 'before' as const };
        assertSame(tickedHolidayIds(old), [...FEDERAL_HOLIDAY_IDS], 'federal carry-over');
        const changed = withHolidayChange(old, { dayAfter: true });
        assertSame(changed.holidayIds, [...FEDERAL_HOLIDAY_IDS], 'the carried list is saved as its own');
    });

    test('A new state unticks the old state\'s own days and keeps the rest', () => {
        const texas = withHolidayChange(holidaysOption.empty(), {
            holidayState: 'TX',
        });
        const ticked = withHolidayChange(texas, { holidayIds: ['tx-san-jacinto-day', 'federal-christmas', 'easter'] });
        const moved = withHolidayChange(ticked, { holidayState: 'AZ' });
        assertSame(moved.holidayState, 'AZ', 'the new state');
        assertSame(moved.holidayIds, ['federal-christmas', 'easter'], 'Texas\'s day comes unticked');
        assert(moved.holidayMove === 'before', 'still on');
    });

    test('Edit\'s quick list names only what was opted into', () => {
        const cases = optionCasesFor(['timezone', 'flexible', 'whenMissed']);
        assertSame(chosenOptionLines({ values: emptyOptionValues(), cases, kind: 'weekly' }), [], 'nothing chosen');
        assertSame(
            chosenOptionLines({ values: answered(false, 'drop'), cases, kind: 'weekly' }),
            [],
            'Fixed and Drop it are what nothing chosen reads as',
        );
        assertSame(
            chosenOptionLines({ values: answered(true, 'holdAWhile'), cases, kind: 'weekly' }),
            ['Flexible', 'If it is missed: The missed line stays a short while: 3 days'],
            'Flexible and the short while',
        );
        const holidays = withHolidayChange(holidaysOption.empty(), { holidayIds: ['federal-christmas', 'easter'] });
        assertSame(
            chosenOptionLines({ values: { ...emptyOptionValues(), holidays }, cases: optionCasesFor(['holidays', 'timezone']), kind: 'appointments' }),
            ['Holidays: Day before · 2 days'],
            'Holidays with its count',
        );
    });

    test('Scheduled Reminders\' details show the same quick list as Edit', () => {
        const weekly: ReminderItem = {
            id: 'w', kind: 'weekly', label: 'Trash', hour: 7, minute: 0, day: 2,
            flexible: true, whenMissed: 'holdAWhile', dueTimeZoneText: 'America/New_York',
        } as ReminderItem;
        const fromItem = chosenOptionLinesOfItem(weekly);
        assertSame(
            fromItem,
            chosenOptionLinesFor({
                kind: 'weekly', hasTime: true,
                values: { ...answered(true, 'holdAWhile'), timezone: { heldZone: 'America/New_York' } },
            }),
            'the details and Edit agree',
        );
        assertSame(
            fromItem,
            ['Time zone: Keep this zone · America/New_York', 'Flexible', 'If it is missed: The missed line stays a short while: 3 days'],
            'a Weekly with three chosen',
        );
        const plain: ReminderItem = { id: 'p', kind: 'weekly', label: 'Laundry', hour: 9, minute: 0, day: 1 } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(plain), [], 'nothing chosen shows nothing');
        const noTime: ReminderItem = { id: 'd', kind: 'daily', label: 'Walk', whenMissed: 'holdUntilDeleted' } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(noTime), [], 'a Daily with no time is not asked if it is missed');
        const daily: ReminderItem = { ...noTime, hour: 8, minute: 0 } as ReminderItem;
        assertSame(chosenOptionLinesOfItem(daily), ['If it is missed: Hold it until I delete it'], 'a Daily with a time');
    });

    test('The Guide is built from each option\'s own line, in the list\'s order', () => {
        // The words as they were when the Guide was one block, but for the
        // Monthly pair, which now has a line each (Patrick, 190-new).
        assertSame(
            OPTIONS_GUIDE_TEXT,
            [
                'Options change how one reminder behaves. Nothing here is on until you turn it on, and what you choose belongs to this reminder only.',
                'Each kind of reminder shows only the options that work for it:',
                '• Holidays: Monthly, Quarterly, Yearly, and Appointments.',
                '• Time zone: every kind except Bucket List.',
                '• Flexible: Weekly.',
                '• If it is missed: Daily (once it has a time), Weekly, Monthly, Quarterly, Yearly, and Birthdays.',
                '• Same Day Nth Week: Monthly.',
                '• Day of First Full Week: Monthly.',
                'Tap an option to set it. Each one has its own "More about" link that explains it in full.',
            ].join('\n\n'),
            'the Guide',
        );
    });

    test('Each option\'s Guide line names the kinds the table offers it on', () => {
        assertSame(guideTableProblems(ALL_OPTIONS, allowedOptionIdsOf), [], 'nothing wrong');
    });

    test('The Guide check fails where it should', () => {
        assertSame(
            guideTableProblems([{ id: 'flexible', words: { guide: 'Weekly and Monthly.' } }], allowedOptionIdsOf),
            ['the Guide line for flexible names Monthly, which does not offer it'],
            'one kind too many',
        );
        assertSame(
            guideTableProblems([{ id: 'holidays', words: { guide: 'Monthly, Quarterly, and Yearly.' } }], allowedOptionIdsOf),
            ['the Guide line for holidays leaves out Appointments'],
            'one kind left out',
        );
        assertSame(
            guideTableProblems([{ id: 'timezone', words: { guide: 'every kind except Daily.' } }], allowedOptionIdsOf),
            [
                'the Guide line for timezone leaves out Daily',
                'the Guide line for timezone names Bucket List, which does not offer it',
            ],
            'the wrong exception',
        );
        assertSame(
            guideTableProblems([{ id: 'flexible', words: { guide: 'Weakly.' } }], allowedOptionIdsOf),
            [
                'the Guide line for flexible names Weakly, which is not a kind',
                'the Guide line for flexible leaves out Weekly',
            ],
            'a misspelt kind',
        );
    });

    test('The sheet\'s rows carry the words they show, and not the Guide line', () => {
        const [row] = optionCasesFor(['timezone']);
        assertSame(Object.keys(row).sort(), ['body', 'icon', 'id', 'more', 'name'], 'the row\'s words only');
    });

    test('More about names what an option shuts out, made from the link alone', () => {
        for (const one of ALL_OPTIONS) {
            const shown = optionCasesFor([one.id])[0].more;
            const shutsOut: readonly string[] = one.completion?.shutsOut ?? [];
            for (const other of ALL_OPTIONS) {
                if (other.id === one.id) continue;
                assert(
                    !one.words.more.includes(other.words.name),
                    `${one.words.name}'s own words do not name ${other.words.name}; the list adds that`,
                );
                assertSame(
                    shown.includes(other.words.name),
                    shutsOut.includes(other.id),
                    `${one.words.name}'s More about names ${other.words.name} only if it shuts it out`,
                );
            }
        }
        assertSame(
            optionCasesFor(['secondThursday', 'wednesdayAfter']).map((row) => row.more.split('. ').pop()),
            ['It cannot be used together with Day of First Full Week.', 'It cannot be used together with Same Day Nth Week.'],
            'the Monthly pair, each naming the other in its last sentence',
        );
        assertSame(
            [shutOutSentence(['A']), shutOutSentence(['A', 'B']), shutOutSentence(['A', 'B', 'C'])],
            [
                'It cannot be used together with A.',
                'It cannot be used together with A or B.',
                'It cannot be used together with A, B, or C.',
            ],
            'one, two, or three names, should an option ever shut out more than one',
        );
    });
}
