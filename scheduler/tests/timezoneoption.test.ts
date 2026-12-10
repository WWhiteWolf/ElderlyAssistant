// Time zone in its own folder (Options made plug-in, Step 1). Each check is
// against the answer the code gave before the move, recorded from the old
// lines in `modules/option-cases.ts` and the translator just before they
// came out: read, write, clear, keep valid, the summary line, and what goes
// to the engine. One answer was changed on purpose (Patrick, 186-new): a
// saved zone of the wrong shape now follows the phone, by the same rule as
// saving, where the translator used to hand it to the engine as it was.

import { chosenOptionLinesOfItem } from '../../modules/chosen-options.ts';
import { keepOptionsForCodes, optionCasesForCodes } from '../../modules/option-cases.ts';
import {
    emptyOptionValues,
    keepOptionValuesForCodes,
    optionValuesFromItem,
    writeOptionValues,
} from '../../modules/options/all-options.ts';
import { timeZoneOption } from '../../modules/options/time-zone/meaning.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { sanitizeCurrentReminderItem, translateReminderItem } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

const base: ReminderItem = { id: 'x', kind: 'daily', label: 'L', hour: 8, minute: 0 };

/** The saved shapes the old answers were recorded for. */
const SAVED: Record<string, ReminderItem> = {
    heldPair: { ...base, floatsWithPhone: false, dueTimeZoneText: 'America/New_York' },
    nothing: { ...base },
    followsWithZone: { ...base, floatsWithPhone: true, dueTimeZoneText: 'America/Chicago' },
    emptyZone: { ...base, floatsWithPhone: false, dueTimeZoneText: '' },
    noZone: { ...base, floatsWithPhone: false },
    numberZone: { ...base, floatsWithPhone: false, dueTimeZoneText: 42 } as unknown as ReminderItem,
};

const BROKEN = ['followsWithZone', 'emptyZone', 'noZone', 'numberZone'] as const;

function zoneFields(item: ReminderItem | null | undefined): unknown[] {
    return [item?.floatsWithPhone, item?.dueTimeZoneText];
}

export function runTimeZoneOptionTests(): void {
    test('Time zone\'s words are the ones the sheet showed', () => {
        const [one] = optionCasesForCodes(['timezone']);
        assertSame(
            [one.id, one.icon, one.name, one.body],
            ['timezone', '🌐', 'Time zone', 'Keeps this reminder on the time zone it was set in. Left alone, it follows the phone.'],
            'the row and the page\'s short line',
        );
    });

    test('Time zone read: a held zone, and nothing for anything else', () => {
        assertSame(
            keepOptionValuesForCodes(optionValuesFromItem(SAVED.heldPair), ['timezone']).timezone,
            { heldZone: 'America/New_York' },
            'held',
        );
        assertSame(emptyOptionValues().timezone, {}, 'a new reminder follows the phone');
        for (const name of ['nothing', ...BROKEN]) {
            assertSame(optionValuesFromItem(SAVED[name]).timezone, {}, `${name} follows the phone`);
        }
    });

    test('Time zone write: a held zone saves the pair; following the phone saves neither', () => {
        const held = writeOptionValues(base, { ...emptyOptionValues(), timezone: { heldZone: 'America/New_York' } });
        assertSame(zoneFields(held), [false, 'America/New_York'], 'held');
        const wasHeld: ReminderItem = { ...base, floatsWithPhone: false, dueTimeZoneText: 'Europe/Paris' };
        const follows = writeOptionValues(wasHeld, emptyOptionValues());
        assertSame(Object.keys(follows), ['id', 'kind', 'label', 'hour', 'minute'], 'both fields are gone, not left empty');
    });

    test('Time zone clear: a kind that does not offer it has both fields taken off', () => {
        for (const [name, item] of Object.entries(SAVED)) {
            assertSame(zoneFields(keepOptionsForCodes(item, [])), [undefined, undefined], name);
        }
        const bucket = { ...SAVED.heldPair, id: 'b', kind: 'bucketlist' } as ReminderItem;
        assertSame(zoneFields(sanitizeCurrentReminderItem(bucket)), [undefined, undefined], 'a restored Bucket List');
    });

    test('Time zone keep valid: only a whole pair is kept', () => {
        assertSame(zoneFields(keepOptionsForCodes(SAVED.heldPair, ['timezone'])), [false, 'America/New_York'], 'the pair');
        assertSame(zoneFields(timeZoneOption.keepValid(SAVED.heldPair)), [false, 'America/New_York'], 'the pair, by itself');
        for (const name of ['nothing', ...BROKEN]) {
            assertSame(zoneFields(keepOptionsForCodes(SAVED[name], ['timezone'])), [undefined, undefined], name);
        }
    });

    test('Time zone\'s summary line, in its place in the quick list', () => {
        assertSame(chosenOptionLinesOfItem(SAVED.heldPair), ['Time zone: Keep this zone · America/New_York'], 'held');
        for (const name of ['nothing', ...BROKEN]) {
            assertSame(chosenOptionLinesOfItem(SAVED[name]), [], `${name} shows nothing`);
        }
        const monthly: ReminderItem = {
            id: 'm', kind: 'monthly', label: 'M', year: 2026, month: 0, day: 5, hour: 9, minute: 0,
            floatsWithPhone: false, dueTimeZoneText: 'America/New_York',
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
        assertSame(engine(SAVED.heldPair), [false, 'America/New_York'], 'held');
        assertSame(engine(SAVED.nothing), [true, undefined], 'follows the phone');
        assertSame(engine(SAVED.emptyZone), [true, undefined], 'an empty zone follows the phone');
        assertSame(engine(SAVED.numberZone), [true, undefined], 'a zone of the wrong shape follows the phone');
        const bucket = { ...SAVED.heldPair, id: 'b', kind: 'bucketlist' } as ReminderItem;
        assertSame(engine(bucket), [true, undefined], 'a kind without Time zone');
    });
}
