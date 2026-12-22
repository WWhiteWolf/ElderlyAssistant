// The holiday dates the person typed, kept once for the whole app
// (Options redesign, 176-new and 178-new).
//
// The phone's storage is the record. They are kept as the reminders and the
// logs are, through the one queue of `saved-list-store.ts`, so a change waits
// its turn and a read that failed is not known, never empty. Saving a date
// writes the storage and the app's in-memory copy together, so the translator
// sees it at once. The in-memory copy is read from storage when the app opens,
// and again at each opening while it could not be read. A backup carries the
// saved text with the other settings, and Replace puts that text in place
// through this file, in the dates' own turn, with the in-memory copy set from
// what was written.
//
// Damaged dates are kept the log's way (Patrick): every date that can still be
// read is kept, and one mark stands where the rest were until the New Year
// notice has said so (`new-year.ts`). The mark is saved among the dates, so
// it is said whether or not anything else changes first.

import type { EnteredHolidayDate } from '../../../scheduler/inputshape.ts';
import {
    enteredHolidayDates,
    readableTypedDate,
    sanitizeEnteredHolidayDates,
    setEnteredHolidayDates,
    setEnteredHolidayDatesUnknown,
    withEnteredHolidayDate,
    withoutEnteredHolidayDate,
} from './holiday-lists.ts';
import { SAVED } from '../../../constants/saved-names.ts';
import { savedOrSaid } from '../../not-saved.ts';
import { phoneStorage, type KeyValueStorage } from '../../phone-storage.ts';
import {
    createSavedListStore,
    listInText,
    type SavedListRead,
    type SavedListStore,
} from '../../saved-list-store.ts';

/**
 * The mark that some typed dates could not be read, and whether the New Year
 * notice has said so yet.
 */
export interface LostDatesMark {
    lostBit: true;
    saidBit: boolean;
}

/** One entry of the saved text: a typed date, or the mark. */
export type SavedTypedDate = EnteredHolidayDate | LostDatesMark;

function isLostDatesMark(one: unknown): one is LostDatesMark {
    return !!one && typeof one === 'object' && (one as Partial<LostDatesMark>).lostBit === true;
}

/** The typed dates among the saved entries, without the mark. */
export function datesOf(saved: readonly SavedTypedDate[]): EnteredHolidayDate[] {
    return saved.filter((one): one is EnteredHolidayDate => !isLostDatesMark(one));
}

/** The mark among the saved entries, or nothing when every date could be read. */
export function lostDatesMarkOf(saved: readonly SavedTypedDate[]): LostDatesMark | null {
    return saved.find(isLostDatesMark) ?? null;
}

/** The saved entries: the dates, then the mark when there is one. */
function withMark(dates: readonly EnteredHolidayDate[], mark: LostDatesMark | null): SavedTypedDate[] {
    return mark === null ? [...dates] : [...dates, mark];
}

/**
 * The entries in the saved text. Every date that can be read is kept. When
 * the text is damaged, or one entry in it cannot be read, a new mark stands
 * where they were; a mark already saved is kept as it is. A date that can be
 * read and no longer counts is passed over without a mark.
 */
export function savedTypedDatesIn(raw: string): SavedTypedDate[] {
    let saved: unknown[];
    try {
        saved = listInText(raw);
    } catch {
        return [{ lostBit: true, saidBit: false }];
    }
    let kept: LostDatesMark | null = null;
    let unreadableBit = false;
    const readable: EnteredHolidayDate[] = [];
    for (const one of saved) {
        if (isLostDatesMark(one)) {
            kept = { lostBit: true, saidBit: one.saidBit === true };
            continue;
        }
        const typed = readableTypedDate(one);
        if (typed === undefined) unreadableBit = true;
        else readable.push(typed);
    }
    const mark = unreadableBit ? { lostBit: true as const, saidBit: false } : kept;
    return withMark(sanitizeEnteredHolidayDates(readable), mark);
}

/**
 * Change the typed dates, keeping the mark as it is, and write the app's copy
 * with the storage. Save and Clear each say so when it fails.
 */
async function changeDates(
    store: SavedListStore<SavedTypedDate>,
    patch: (dates: EnteredHolidayDate[]) => EnteredHolidayDate[],
): Promise<void> {
    const next = await store.change((saved) => withMark(patch(datesOf(saved)), lostDatesMarkOf(saved)));
    setEnteredHolidayDates(datesOf(next));
}

/** The typed dates' saving, on one storage. */
export interface TypedDateStore {
    /** Read the saved entries, and the app's copy with them: the dates, or not known. */
    read(): Promise<SavedListRead<SavedTypedDate>>;
    /** Read again only while the app's copy is not known. */
    readWhileUnread(): Promise<void>;
    /** Save one holiday's date for one year. The answer is whether it was saved. */
    save(entered: EnteredHolidayDate): Promise<boolean>;
    /** Take one holiday's typed date for one year away. The answer is whether that was saved. */
    clear(holidayIdText: string, year: number): Promise<boolean>;
    /**
     * Put the mark in its new state, or take it off. A failure is handed to the
     * one who asked, the New Year notice, which then simply comes again.
     */
    setLostDatesMark(mark: LostDatesMark | null): Promise<void>;
    /**
     * Put a backup's saved text in place of the dates here, in their own turn,
     * and the app's copy with it; null takes them off the phone. It never asks
     * for the dates that are there, so it can mend damaged ones. A failure is
     * handed to Replace, whose page says what happened.
     */
    replaceDates(text: string | null): Promise<void>;
}

/** The typed dates' saving on this storage. The phone's is `typedDateStore`; the tests hand in a stand-in. */
export function createTypedDateStore(storage: KeyValueStorage): TypedDateStore {
    const store = createSavedListStore(storage, SAVED.holidayDates.name, savedTypedDatesIn);

    const read = async () => {
        const got = await store.read();
        if (got.failed) setEnteredHolidayDatesUnknown();
        else setEnteredHolidayDates(datesOf(got.items));
        return got;
    };

    return {
        read,

        async readWhileUnread() {
            if (!enteredHolidayDates().knownBit) await read();
        },

        save: (entered) => savedOrSaid(() =>
            changeDates(store, (dates) => withEnteredHolidayDate(dates, entered)), SAVED.holidayDates.name),

        clear: (holidayIdText, year) => savedOrSaid(() =>
            changeDates(store, (dates) => withoutEnteredHolidayDate(dates, holidayIdText, year)), SAVED.holidayDates.name),

        async setLostDatesMark(mark) {
            await store.change((saved) => withMark(datesOf(saved), mark));
        },

        async replaceDates(text) {
            await store.takeTurn(() =>
                text === null ? storage.removeItem(SAVED.holidayDates.name) : storage.setItem(SAVED.holidayDates.name, text));
            setEnteredHolidayDates(datesOf(text === null ? [] : savedTypedDatesIn(text)));
        },
    };
}

/** The typed dates' saving, on this phone. */
export const typedDateStore = createTypedDateStore(phoneStorage);
