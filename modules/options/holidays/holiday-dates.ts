// The holiday dates the person typed, kept once for the whole app
// (Options redesign, 176-new and 178-new).
//
// The phone's storage is the record. Saving a date writes the storage and
// the app's in-memory copy together, so the translator sees it at once. The
// in-memory copy is read from storage when the app opens, and again after a
// backup is restored. A backup carries it with the other settings.

import type { EnteredHolidayDate } from '../../../scheduler/inputshape.ts';
import {
    sanitizeEnteredHolidayDates,
    setEnteredHolidayDates,
    withEnteredHolidayDate,
    withoutEnteredHolidayDate,
} from './holiday-lists.ts';
import { SAVED } from '../../../constants/saved-names.ts';

export interface HolidayDateStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
}

/** Read the typed dates from storage into the app's in-memory copy. */
export async function loadEnteredHolidayDates(storage: HolidayDateStorage): Promise<void> {
    let list: EnteredHolidayDate[] = [];
    try {
        list = await storedList(storage);
    } catch {
        list = [];
    }
    setEnteredHolidayDates(list);
}

// A write starts from what storage holds, not from the copy in memory, so
// it can never lose a date the copy has not yet been read with.
async function storedList(storage: HolidayDateStorage): Promise<EnteredHolidayDate[]> {
    const raw = await storage.getItem(SAVED.holidayDates.name);
    if (!raw) return [];
    try {
        return sanitizeEnteredHolidayDates(JSON.parse(raw));
    } catch {
        return [];
    }
}

async function writeAll(storage: HolidayDateStorage, list: EnteredHolidayDate[]): Promise<void> {
    await storage.setItem(SAVED.holidayDates.name, JSON.stringify(list));
    setEnteredHolidayDates(list);
}

/** Save one holiday's date for one year, in storage and in memory together. */
export async function saveEnteredHolidayDate(
    storage: HolidayDateStorage,
    entered: EnteredHolidayDate,
): Promise<void> {
    await writeAll(storage, withEnteredHolidayDate(await storedList(storage), entered));
}

/** Take one holiday's typed date for one year away, in storage and in memory together. */
export async function clearEnteredHolidayDate(
    storage: HolidayDateStorage,
    holidayIdText: string,
    year: number,
): Promise<void> {
    await writeAll(storage, withoutEnteredHolidayDate(await storedList(storage), holidayIdText, year));
}
