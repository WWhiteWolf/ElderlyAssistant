// Time zone: what it means (Options made plug-in, Step 1).
//
// Left alone, a reminder follows the phone. Keep this zone holds it to the
// zone it was set in. Its one entry in the engine is `calendarFor` in
// `scheduler/leadmoments.ts`, with a one-off's moment in `nextBase` there.
//
// The zone's name says everything, so it is saved alone: a zone named means
// held, and no zone means it follows the phone (190-new). Before that a held
// reminder also saved `floatsWithPhone: false` beside the zone. An older save
// or backup may still hold that field, so it is read here, and the next Save
// or Restore takes it off.

import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

/** The fields Time zone owns on a saved reminder. `ReminderItem` takes them from here. */
export type TimeZoneSavedFields = {
    /** The zone a held reminder keeps, as an IANA name, for example `America/New_York`. */
    dueTimeZoneText?: string;
    /**
     * The old field saved beside the zone, from before the zone was saved
     * alone (to 190-new): false when held. Nothing writes it now. It is read
     * only so an older save or backup keeps its answer, and Save and Restore
     * take it off.
     */
    floatsWithPhone?: boolean;
};

/** What the Edit page holds: the zone the reminder is held to, or none. */
export type TimeZoneValue = {
    heldZone?: string;
};

/** The zone the phone is in now. */
export function phoneTimeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * True when a saved reminder holds a zone that can be read: a zone named,
 * and no old field beside it saying anything but held. An older save that
 * named a zone with the old field on, or with anything but off, followed the
 * phone, and still does.
 */
function holdsAZone(item: ReminderItem): boolean {
    return typeof item.dueTimeZoneText === 'string'
        && item.dueTimeZoneText.length > 0
        && (item.floatsWithPhone === undefined || item.floatsWithPhone === false);
}

const WORDS: OptionWords = {
    icon: '🌐',
    name: 'Time zone',
    body: 'Keeps this reminder on the time zone it was set in. Left alone, it follows the phone.',
    more: [
        'When you travel, a reminder normally follows the phone: 8 in the morning stays 8 in the morning wherever you are.',
        'Keep this zone holds the reminder to the zone shown. A call set for 3 o\'clock New York time still comes at 3 o\'clock New York time when you are in Chicago, which is 2 o\'clock there.',
    ].join('\n\n'),
    guide: 'every kind except Bucket List.',
};

export const timeZoneOption: OptionMeaning<'timezone', TimeZoneValue> = {
    id: 'timezone',
    words: WORDS,
    savedFields: ['dueTimeZoneText', 'floatsWithPhone'],

    empty() {
        return {};
    },

    read(item) {
        return holdsAZone(item) ? { heldZone: item.dueTimeZoneText } : {};
    },

    write(item, value) {
        const out = { ...item };
        delete out.floatsWithPhone;
        if (value.heldZone !== undefined) out.dueTimeZoneText = value.heldZone;
        else delete out.dueTimeZoneText;
        return out;
    },

    // A held zone is kept, and the old field beside it taken off; anything
    // else follows the phone, so both fields go.
    keepValid(item) {
        const out = { ...item };
        delete out.floatsWithPhone;
        if (!holdsAZone(item)) delete out.dueTimeZoneText;
        return out;
    },

    summary(value) {
        return value.heldZone !== undefined
            ? `${WORDS.name}: Keep this zone · ${value.heldZone}`
            : undefined;
    },

    // A named zone goes across only when it is held, by the same rule as
    // saving. Anything else leaves the reminder following the phone rather
    // than silently producing no reminder.
    toEngine(saved, shaped): ShapedItem {
        if (holdsAZone(saved)) {
            return { ...shaped, floatsWithPhoneBit: false, dueTimeZoneText: saved.dueTimeZoneText };
        }
        return shaped;
    },
};
