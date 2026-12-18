// The proof for Options made plug-in (Step 5): an option goes in whole.
//
// Pretend options are put on the app's list here, in this file alone, and
// go everywhere a real option goes, using every part of the shape:
//
// - a sixth, a note: the sheet offers it, with its row and its Guide line,
//   only once the reminder has a time, which is its own condition; Save
//   writes it and Edit reads it back; the quick list shows it; it stops Save
//   when the note is too long; a change to it starts the schedule again; the
//   engine is handed it only where it is offered, and so is the daily roll's
//   question of what it keeps when a tick is cleared; a saved value of the
//   wrong shape is dropped; and a kind that does not offer it has it cleared;
// - a seventh and an eighth, a pair that shut each other out and each pick
//   the day, as the Monthly pair does: completing one clears the other on
//   the sheet, a saved reminder with both complete keeps neither and the
//   engine is handed neither, and a new date clears whichever picks the day.
//
// No other file is touched for them, and the app's own list never sees them.
//
// What a real option has that these cannot have without touching other
// files: its saved fields described in `modules/reminder-types.ts`, its name
// on the kinds that offer it, on the kinds' table in the translator, and its
// page on the pages list. So their fields are named here with a cast, the
// kind's list is handed in, as the table hands it in for a real option, and
// the pages list is left to the folder guard and the TypeScript check, since
// the Mac tests cannot open a page.

import type { ReminderItem } from '../../modules/reminder-types.ts';
import type { OfferingKind, OptionMeaning } from '../../modules/options/option-shape.ts';
import {
    ALL_OPTIONS,
    emptyOptionValues as appEmptyOptionValues,
    optionListOf,
} from '../../modules/options/all-options.ts';
import { kindFactsOf, translateReminderItem } from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

/** No kind offers a pretend option, so none is named in its More about. */
const noKinds = (): OfferingKind[] => [];

/** The pretend options' saved fields. */
type PretendField = 'pretendNote' | 'pretendDayA' | 'pretendDayB';

/** A saved reminder that may carry the pretend fields. */
type WithPretendFields = ReminderItem & { [Field in PretendField]?: unknown };

function savedOf(item: ReminderItem, field: PretendField): unknown {
    return (item as WithPretendFields)[field];
}

function withSaved(item: ReminderItem, field: PretendField, value: unknown): ReminderItem {
    const out: WithPretendFields = { ...item };
    if (value === undefined || value === '') delete out[field];
    else out[field] = value;
    return out;
}

/** A pretend field, named as a real option names its own. */
function asSavedField(field: PretendField): keyof ReminderItem {
    return field as keyof ReminderItem;
}

/** The options the pretend ones handed the engine, in the order handed. */
const handedToEngine: string[] = [];

/** The options the daily roll asked what they keep, in the order asked. */
const askedByRoll: string[] = [];

/** The longest note the pretend option lets Save keep. */
const NOTE_LIMIT = 20;

/**
 * The pretend sixth option: a note, on when it is not empty. It is offered
 * only once the reminder has a time, a note longer than the limit stops
 * Save, and a changed note starts the schedule again.
 */
const pretendOption: OptionMeaning<'pretend', string> = {
    id: 'pretend',
    words: {
        icon: '🧪',
        name: 'Pretend',
        body: 'A pretend option, for the proof.',
        more: () => 'Only the tests know it.',
        guide: 'Monthly.',
    },
    savedFields: [asSavedField('pretendNote')],
    empty() {
        return '';
    },
    read(item) {
        const note = savedOf(item, 'pretendNote');
        return typeof note === 'string' ? note : '';
    },
    write(item, value) {
        return withSaved(item, 'pretendNote', value);
    },
    keepValid(item) {
        const note = savedOf(item, 'pretendNote');
        return typeof note === 'string' && note !== '' ? item : withSaved(item, 'pretendNote', undefined);
    },
    summary(value) {
        return value ? `Pretend: ${value}` : undefined;
    },
    offeredWhen({ hasTime }) {
        return hasTime;
    },
    changesSchedule(before, after) {
        return before !== after;
    },
    stopsSave(value) {
        return value.length > NOTE_LIMIT
            ? { title: 'The note is too long', message: `Keep it to ${NOTE_LIMIT} letters.`, fixLabel: 'Open Pretend' }
            : undefined;
    },
    toEngine(saved, shaped) {
        // Like a real option, it hands something across only when it is on.
        const note = savedOf(saved, 'pretendNote');
        if (typeof note === 'string' && note !== '') handedToEngine.push('pretend');
        return shaped;
    },
    keptWhenTickCleared(before, cleared) {
        // Like a real option, it keeps something only when it is on: here,
        // its note, which clearing the tick never touches.
        const note = savedOf(before, 'pretendNote');
        if (typeof note === 'string' && note !== '') askedByRoll.push('pretend');
        return cleared;
    },
};

/** A day of the month the pretend pair can pick. */
function isPickedDay(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 28;
}

/**
 * One of the pretend pair: a day of the month, complete once it is a whole
 * number from 1 to 28. It picks the day, and it shuts out the other.
 */
function pretendDayOption<Id extends 'pretendDayA' | 'pretendDayB'>(
    id: Id,
    other: 'pretendDayA' | 'pretendDayB',
    name: string,
): OptionMeaning<Id, number | undefined> {
    return {
        id,
        words: { icon: '🧪', name, body: 'A pretend day, for the proof.', more: () => 'Only the tests know it.', guide: 'Monthly.' },
        savedFields: [asSavedField(id)],
        empty() {
            return undefined;
        },
        read(item) {
            const day = savedOf(item, id);
            return isPickedDay(day) ? day : undefined;
        },
        write(item, value) {
            return withSaved(item, id, value);
        },
        keepValid(item) {
            return isPickedDay(savedOf(item, id)) ? item : withSaved(item, id, undefined);
        },
        summary(value) {
            return value === undefined ? undefined : `${name}: the ${value}`;
        },
        completion: {
            isComplete(value) {
                return isPickedDay(value);
            },
            shutsOut: [other],
            picksTheDay: {
                dayText(value) {
                    return isPickedDay(value) ? `the ${value}` : undefined;
                },
            },
        },
        toEngine(saved, shaped) {
            if (isPickedDay(savedOf(saved, id))) handedToEngine.push(id);
            return shaped;
        },
    };
}

const pretendDayA = pretendDayOption('pretendDayA', 'pretendDayB', 'Pretend day A');
const pretendDayB = pretendDayOption('pretendDayB', 'pretendDayA', 'Pretend day B');

/** The app's list with the three pretend options added at the end. */
const withPretend = optionListOf([...ALL_OPTIONS, pretendOption, pretendDayA, pretendDayB] as const);

/** A Monthly whose kind offers Holidays, If it is missed, and the pretend options. */
const MONTHLY_OFFERS = ['holidays', 'whenMissed', 'pretend', 'pretendDayA', 'pretendDayB'] as const;
/** A kind that offers none of the pretend options. */
const OTHER_OFFERS = ['whenMissed'] as const;

const MONTHLY: ReminderItem = {
    id: 'm1', kind: 'monthly', label: 'Pay the water bill', year: 2026, month: 11, day: 15, hour: 9, minute: 0,
} as ReminderItem;

/** What the sheet offers a Monthly, with or without a time. */
function offeredForMonthly(hasTime: boolean) {
    return withPretend.offeredOf(MONTHLY_OFFERS, { hasTime });
}

export function runOptionProofTests(): void {
    test('The sheet offers the pretend option, with its row and its Guide line', () => {
        const offered = offeredForMonthly(true);
        assertSame(offered, ['holidays', 'whenMissed', 'pretend', 'pretendDayA', 'pretendDayB'], 'offered where the kind lists it');
        const rows = withPretend.optionCasesFor(offered, noKinds);
        assertSame(
            rows.map((one) => one.name),
            ['Holidays', 'If it is missed', 'Pretend', 'Pretend day A', 'Pretend day B'],
            'their rows, after the real ones',
        );
        assertSame(rows[2].body, 'A pretend option, for the proof.', 'its words');
        const guide = withPretend.guideText().split('\n\n');
        assertSame(
            guide.slice(-4, -1),
            ['• Pretend: Monthly.', '• Pretend day A: Monthly.', '• Pretend day B: Monthly.'],
            'their Guide lines, last of the options',
        );
    });

    test('The pretend option\'s own condition decides whether it is offered', () => {
        assertSame(
            offeredForMonthly(false),
            ['holidays', 'pretendDayA', 'pretendDayB'],
            'not without a time, as If it is missed, which has the same condition, is not',
        );
        const saved = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        assertSame(
            savedOf(withPretend.keepOfferedOptions(saved, offeredForMonthly(false)), 'pretendNote'),
            undefined,
            'Save takes it off a reminder without a time',
        );
    });

    test('Save writes the pretend option, and Edit reads it back', () => {
        const values = { ...withPretend.emptyOptionValues(), pretend: 'feed the fish' };
        const saved = withPretend.writeOptionValues(MONTHLY, values);
        assertSame(savedOf(saved, 'pretendNote'), 'feed the fish', 'written onto the reminder');
        assertSame(withPretend.optionValuesFromItem(saved).pretend, 'feed the fish', 'read back');
        assertSame(withPretend.emptyOptionValues().pretend, '', 'a new reminder starts with nothing chosen');
    });

    test('The pretend option can stop Save, and says why', () => {
        const offered = offeredForMonthly(true);
        const tooLong = { ...withPretend.emptyOptionValues(), pretend: 'feed the fish and the cat and the dog' };
        assertSame(
            withPretend.saveStopOf(tooLong, offered, { year: 2026 }),
            {
                id: 'pretend',
                stop: { title: 'The note is too long', message: `Keep it to ${NOTE_LIMIT} letters.`, fixLabel: 'Open Pretend' },
            },
            'a note too long stops Save',
        );
        const short = { ...withPretend.emptyOptionValues(), pretend: 'feed the fish' };
        assertSame(withPretend.saveStopOf(short, offered, { year: 2026 }), undefined, 'a short note does not');
        assertSame(withPretend.saveStopOf(tooLong, OTHER_OFFERS, { year: 2026 }), undefined, 'nor where it is not offered');
    });

    test('A change to the pretend option starts the schedule again', () => {
        const offered = offeredForMonthly(true);
        const on = (item: ReminderItem) => ({ item, offered });
        const before = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        assert(withPretend.listedScheduleChanged(on(before), on(withSaved(MONTHLY, 'pretendNote', 'feed the cat'))), 'a changed note');
        assert(!withPretend.listedScheduleChanged(on(before), on(before)), 'the same note does not');
    });

    test('The pretend option is compared as the engine reads it, not as its fields lie', () => {
        const offered = offeredForMonthly(true);
        const damaged = withSaved(MONTHLY, 'pretendNote', 42);
        assert(
            !withPretend.listedScheduleChanged({ item: damaged, offered }, { item: MONTHLY, offered }),
            'a note of the wrong shape was never on, so taking it off is no change',
        );
        const notOffered = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        assert(
            !withPretend.listedScheduleChanged(
                { item: notOffered, offered: OTHER_OFFERS },
                { item: MONTHLY, offered: OTHER_OFFERS },
            ),
            'a note where it is not offered was never on either',
        );
    });

    test('The quick list shows the pretend options among the real ones', () => {
        const values = {
            ...withPretend.emptyOptionValues(),
            whenMissed: 'holdUntilDeleted' as const,
            pretend: 'feed the fish',
            pretendDayA: 5,
        };
        const cases = withPretend.optionCasesFor(MONTHLY_OFFERS, noKinds);
        assertSame(
            withPretend.chosenOptionLines({ values, cases, kindFacts: kindFactsOf('monthly') }),
            ['If it is missed: Hold it until I delete it', 'Pretend: feed the fish', 'Pretend day A: the 5'],
            'each line, in the sheet\'s order',
        );
        assertSame(
            withPretend.chosenOptionLines({ values: withPretend.emptyOptionValues(), cases, kindFacts: kindFactsOf('monthly') }),
            [],
            'nothing chosen shows nothing',
        );
    });

    test('The engine is handed the pretend option only where it is offered', () => {
        const saved = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        const shaped = translateReminderItem(saved);
        handedToEngine.length = 0;
        withPretend.listedOptionsToEngine(saved, shaped, MONTHLY_OFFERS);
        assertSame(handedToEngine, ['pretend'], 'handed across');
        handedToEngine.length = 0;
        withPretend.listedOptionsToEngine(saved, shaped, OTHER_OFFERS);
        assertSame(handedToEngine, [], 'not handed across');
    });

    test('The daily roll asks the pretend option what it keeps only where it is offered', () => {
        const before = { ...withSaved(MONTHLY, 'pretendNote', 'feed the fish'), completed: true, doneAt: 1 };
        const cleared = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        askedByRoll.length = 0;
        assertSame(withPretend.keptWhenTickCleared(before, cleared, MONTHLY_OFFERS), cleared, 'it keeps its note');
        assertSame(askedByRoll, ['pretend'], 'asked');
        askedByRoll.length = 0;
        withPretend.keptWhenTickCleared(before, cleared, OTHER_OFFERS);
        assertSame(askedByRoll, [], 'not asked');
    });

    test('A kind that does not offer the pretend option has it cleared', () => {
        const saved = withSaved(MONTHLY, 'pretendNote', 'feed the fish');
        assertSame(savedOf(withPretend.keepOfferedOptions(saved, MONTHLY_OFFERS), 'pretendNote'), 'feed the fish', 'kept where offered');
        assertSame(savedOf(withPretend.keepOfferedOptions(saved, OTHER_OFFERS), 'pretendNote'), undefined, 'cleared where not');
        const damaged = withSaved(MONTHLY, 'pretendNote', 42);
        assertSame(savedOf(withPretend.keepOfferedOptions(damaged, MONTHLY_OFFERS), 'pretendNote'), undefined, 'the wrong shape is dropped');
    });

    test('On the sheet, completing one of the pretend pair clears the other', () => {
        const withA = withPretend.withOptionChange(withPretend.emptyOptionValues(), 'pretendDayA', 5);
        assertSame([withA.pretendDayA, withA.pretendDayB], [5, undefined], 'A picked');
        const thenB = withPretend.withOptionChange(withA, 'pretendDayB', 9);
        assertSame([thenB.pretendDayA, thenB.pretendDayB], [undefined, 9], 'B picked clears A');
        const halfB = withPretend.withOptionChange(withA, 'pretendDayB', 40);
        assertSame([halfB.pretendDayA, halfB.pretendDayB], [5, 40], 'a day B cannot pick clears nothing');
    });

    test('A pretend option that picks the day leaves the date control the time, and a new date clears it', () => {
        const withA = { ...withPretend.emptyOptionValues(), pretendDayA: 5 };
        assert(withPretend.dayPickedByOption(withA), 'the day is picked');
        assert(!withPretend.dayPickedByOption(withPretend.emptyOptionValues()), 'not with nothing chosen');
        const cleared = withPretend.clearDayPickers({ ...withA, pretend: 'feed the fish' });
        assertSame([cleared.pretendDayA, cleared.pretend], [undefined, 'feed the fish'], 'only the day picker goes');
    });

    test('A saved reminder with both of the pretend pair complete keeps neither, and the engine is handed neither', () => {
        const both = withSaved(withSaved(MONTHLY, 'pretendDayA', 5), 'pretendDayB', 9);
        const kept = withPretend.keepOfferedOptions(both, MONTHLY_OFFERS);
        assertSame([savedOf(kept, 'pretendDayA'), savedOf(kept, 'pretendDayB')], [undefined, undefined], 'neither kept');
        const shaped = translateReminderItem(both);
        handedToEngine.length = 0;
        withPretend.listedOptionsToEngine(both, shaped, MONTHLY_OFFERS);
        assertSame(handedToEngine, [], 'neither handed across');
        handedToEngine.length = 0;
        const one = withSaved(MONTHLY, 'pretendDayB', 9);
        withPretend.listedOptionsToEngine(one, translateReminderItem(one), MONTHLY_OFFERS);
        assertSame(handedToEngine, ['pretendDayB'], 'one alone is handed across');
    });

    test('The pretend pair\'s More about names the other, with nothing written by hand', () => {
        assertSame(
            withPretend.optionCasesFor(['pretendDayA', 'pretendDayB', 'pretend'], noKinds).map((row) => row.more),
            [
                'Only the tests know it. It cannot be used together with Pretend day B.',
                'Only the tests know it. It cannot be used together with Pretend day A.',
                'Only the tests know it.',
            ],
            'the sentence comes from what each shuts out; the note shuts out nothing',
        );
    });

    test('The app\'s own list never sees the pretend options', () => {
        assertSame(ALL_OPTIONS.length, 5, 'five options on the app\'s list');
        const appValues = appEmptyOptionValues();
        assert(!('pretend' in appValues) && !('pretendDayA' in appValues) && !('pretendDayB' in appValues), 'not in the app\'s value store');
    });
}
