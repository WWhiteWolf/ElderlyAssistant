// Time zone: what it means (Options made plug-in, Step 1).
//
// Left alone, a reminder follows the phone. Keep this zone holds it to the
// zone it was set in. Its one entry in the engine is `calendarFor` in
// `scheduler/leadmoments.ts`, with a one-off's moment in `nextBase` there.

import type { ReminderItem } from '../../reminder-types.ts';
import type { ShapedItem } from '../../../scheduler/inputshape.ts';
import type { OptionMeaning, OptionWords } from '../option-shape.ts';

/**
 * The fields Time zone owns on a saved reminder. `ReminderItem` takes them
 * from here. A held reminder saves `floatsWithPhone: false` with the zone's
 * name; one that follows the phone saves neither.
 */
export type TimeZoneSavedFields = {
    floatsWithPhone?: boolean;
    /** An IANA zone name, for example `America/New_York`. */
    dueTimeZoneText?: string;
};

/** What the Edit page holds: the zone the reminder is held to, or none. */
export type TimeZoneValue = {
    heldZone?: string;
};

/** The zone the phone is in now. */
export function phoneTimeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** True when a saved reminder holds a zone that can be read. */
function holdsAZone(item: ReminderItem): boolean {
    return item.floatsWithPhone === false
        && typeof item.dueTimeZoneText === 'string'
        && item.dueTimeZoneText.length > 0;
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
    savedFields: ['floatsWithPhone', 'dueTimeZoneText'],

    empty() {
        return {};
    },

    read(item) {
        return holdsAZone(item) ? { heldZone: item.dueTimeZoneText } : {};
    },

    write(item, value) {
        const out = { ...item };
        if (value.heldZone !== undefined) {
            out.floatsWithPhone = false;
            out.dueTimeZoneText = value.heldZone;
        } else {
            delete out.floatsWithPhone;
            delete out.dueTimeZoneText;
        }
        return out;
    },

    keepValid(item) {
        if (holdsAZone(item)) return item;
        const out = { ...item };
        delete out.floatsWithPhone;
        delete out.dueTimeZoneText;
        return out;
    },

    summary(value) {
        return value.heldZone !== undefined
            ? `${WORDS.name}: Keep this zone · ${value.heldZone}`
            : undefined;
    },

    // A named zone goes across only as a complete pair, by the same rule as
    // saving. Anything else leaves the reminder following the phone rather
    // than silently producing no reminder.
    toEngine(saved, shaped): ShapedItem {
        if (holdsAZone(saved)) {
            return { ...shaped, floatsWithPhoneBit: false, dueTimeZoneText: saved.dueTimeZoneText };
        }
        return shaped;
    },
};
