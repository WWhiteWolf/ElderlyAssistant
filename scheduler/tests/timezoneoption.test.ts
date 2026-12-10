// Time zone in its own folder (Options made plug-in, Step 1), saved as the
// zone alone since 190-new. Each check began as the answer the code gave
// before the move, recorded from the old lines in `modules/option-cases.ts`
// and the translator just before they came out: read, write, clear, keep
// valid, the summary line, and what goes to the engine. The older saves
// those answers were recorded for, which hold `floatsWithPhone` beside the
// zone, still read as they did, and Save and Restore take the old field off.
//
// Two answers were changed on purpose. A saved zone of the wrong shape now
// follows the phone, by the same rule as saving, where the translator used
// to hand it to the engine as it was (Patrick, 186-new). And a zone named
// with no old field beside it, which nothing used to write and which read as
// following the phone, is now the held reminder itself (190-new).

import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import {
    emptyOptionValues,
    keepOfferedOptions,
    keepOfferedOptionValues,
    optionCasesFor,
    optionValuesFromItem,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import { timeZoneOption } from '../../modules/options/time-zone/meaning.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

const base: ReminderItem = { id: 'x', kind: 'daily', label: 'L', hour: 8, minute: 0 };

/** As Save writes it now. */
const HELD: ReminderItem = { ...base, dueTimeZoneText: 'America/New_York' };

/** The older saves the first answers were recorded for. */
const OLDER: Record<string, ReminderItem> = {
    heldPair: { ...base, floatsWithPhone: false, dueTimeZoneText: 'America/New_York' },
    followsWithZone: { ...base, floatsWithPhone: true, dueTimeZoneText: 'America/Chicago' },
    emptyZone: { ...base, floatsWithPhone: false, dueTimeZoneText: '' },
    noZone: { ...base, floatsWithPhone: false },
    numberZone: { ...base, floatsWithPhone: false, dueTimeZoneText: 42 } as unknown as ReminderItem,
    oddOldField: { ...base, floatsWithPhone: null, dueTimeZoneText: 'America/Chicago' } as unknown as ReminderItem,
};

/** Everything that follows the phone: nothing chosen, and each broken save, older or new. */
const FOLLOWS: Record<string, ReminderItem> = {
    nothing: { ...base },
    followsWithZone: OLDER.followsWithZone,
    emptyZone: OLDER.emptyZone,
    noZone: OLDER.noZone,
    numberZone: OLDER.numberZone,
    oddOldField: OLDER.oddOldField,
    emptyZoneAlone: { ...base, dueTimeZoneText: '' },
    numberZoneAlone: { ...base, dueTimeZoneText: 42 } as unknown as ReminderItem,
};

function zoneFields(item: ReminderItem | null | undefined): unknown[] {
    return [item?.floatsWithPhone, item?.dueTimeZoneText];
}

export function runTimeZoneOptionTests(): void {
    test('Time zone\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesFor(['timezone']);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['timezone', '🌐', 'Time zone', 'Keeps this reminder on the time zone it was set in. Left alone, it follows the phone.'],
            'the row and the page\'s short line',
        );
    });

    test('Time zone read: a held zone, and nothing for anything else', () => {
        assertSame(
            keepOfferedOptionValues(optionValuesFromItem(HELD), ['timezone']).timezone,
            { heldZone: 'America/New_York' },
            'held',
        );
        assertSame(optionValuesFromItem(OLDER.heldPair).timezone, { heldZone: 'America/New_York' }, 'an older held save');
        assertSame(emptyOptionValues().timezone, {}, 'a new reminder follows the phone');
        for (const [name, item] of Object.entries(FOLLOWS)) {
            assertSame(optionValuesFromItem(item).timezone, {}, `${name} follows the phone`);
        }
    });

    test('Time zone write: a held zone saves the zone alone; following the phone saves nothing', () => {
        const held = writeOptionValues(base, { ...emptyOptionValues(), timezone: { heldZone: 'America/New_York' } });
        assertSame(zoneFields(held), [undefined, 'America/New_York'], 'held');
        assert(!('floatsWithPhone' in held), 'the old field is not written, not even empty');
        const heldAgain = writeOptionValues(OLDER.heldPair, { ...emptyOptionValues(), timezone: { heldZone: 'Europe/Paris' } });
        assertSame(zoneFields(heldAgain), [undefined, 'Europe/Paris'], 'over an older save, the old field comes off');
        for (const wasHeld of [HELD, OLDER.heldPair]) {
            const follows = writeOptionValues(wasHeld, emptyOptionValues());
            assertSame(Object.keys(follows), ['id', 'kind', 'label', 'hour', 'minute'], 'both fields are gone, not left empty');
        }
    });

    test('Time zone clear: a kind that does not offer it has both fields taken off', () => {
        for (const [name, item] of Object.entries({ HELD, ...OLDER, ...FOLLOWS })) {
            assertSame(zoneFields(keepOfferedOptions(item, [])), [undefined, undefined], name);
        }
        for (const held of [HELD, OLDER.heldPair]) {
            const bucket = { ...held, id: 'b', kind: 'bucketlist' } as ReminderItem;
            assertSame(zoneFields(sanitizeCurrentReminderItem(bucket)), [undefined, undefined], 'a restored Bucket List');
        }
    });

    test('Time zone keep valid: a held zone is kept alone; anything else is taken off', () => {
        for (const held of [HELD, OLDER.heldPair]) {
            assertSame(zoneFields(keepOfferedOptions(held, ['timezone'])), [undefined, 'America/New_York'], 'held');
            assertSame(zoneFields(timeZoneOption.keepValid(held)), [undefined, 'America/New_York'], 'held, by itself');
        }
        for (const [name, item] of Object.entries(FOLLOWS)) {
            assertSame(zoneFields(keepOfferedOptions(item, ['timezone'])), [undefined, undefined], name);
        }
    });

    test('Time zone\'s summary line, in its place in the quick list', () => {
        assertSame(chosenOptionLinesOfItem(HELD), ['Time zone: Keep this zone · America/New_York'], 'held');
        assertSame(chosenOptionLinesOfItem(OLDER.heldPair), ['Time zone: Keep this zone · America/New_York'], 'an older held save');
        for (const [name, item] of Object.entries(FOLLOWS)) {
            assertSame(chosenOptionLinesOfItem(item), [], `${name} shows nothing`);
        }
        const monthly: ReminderItem = {
            id: 'm', kind: 'monthly', label: 'M', year: 2026, month: 0, day: 5, hour: 9, minute: 0,
            dueTimeZoneText: 'America/New_York',
            holidayMove: 'after', holidayIds: ['federal-christmas'],
        };
        assertSame(
            chosenOptionLinesOfItem(monthly),
            ['Holidays: Day after · 1 day', 'Time zone: Keep this zone · America/New_York'],
            'after Holidays, as before',
        );
    });

    test('Time zone to the engine: as the translator handed it before', () => {
        const engine = (item: ReminderItem) => {
            const shaped = translateReminderItem(item);
            return [shaped.floatsWithPhoneBit, shaped.dueTimeZoneText];
        };
        assertSame(engine(HELD), [false, 'America/New_York'], 'held');
        assertSame(engine(OLDER.heldPair), [false, 'America/New_York'], 'an older held save');
        for (const [name, item] of Object.entries(FOLLOWS)) {
            assertSame(engine(item), [true, undefined], `${name} follows the phone`);
        }
        const bucket = { ...HELD, id: 'b', kind: 'bucketlist' } as ReminderItem;
        assertSame(engine(bucket), [true, undefined], 'a kind without Time zone');
    });

    test('An older held save: Restore takes the old field off and the answer stays', () => {
        const restored = sanitizeCurrentReminderItem(OLDER.heldPair);
        assertSame(zoneFields(restored), [undefined, 'America/New_York'], 'the zone alone');
        if (!restored) throw new Error('a Daily is a current backup item');
        assertSame(chosenOptionLinesOfItem(restored), chosenOptionLinesOfItem(OLDER.heldPair), 'the same line');
        const shaped = translateReminderItem(restored);
        assertSame([shaped.floatsWithPhoneBit, shaped.dueTimeZoneText], [false, 'America/New_York'], 'the same engine answer');
    });
}
