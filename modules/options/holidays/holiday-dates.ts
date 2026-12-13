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
import { savedOrSaid } from '../../not-saved.ts';
import type { ReadingStorage, SavingStorage } from '../../phone-storage.ts';

/** Read the typed dates from storage into the app's in-memory copy. */
export async function loadEnteredHolidayDates(storage: ReadingStorage): Promise<void> {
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
async function storedList(storage: ReadingStorage): Promise<EnteredHolidayDate[]> {
    const raw = await storage.getItem(SAVED.holidayDates.name);
    if (!raw) return [];
    try {
        return sanitizeEnteredHolidayDates(JSON.parse(raw));
    } catch {
        return [];
    }
}

async function writeAll(storage: SavingStorage, list: EnteredHolidayDate[]): Promise<void> {
    await storage.setItem(SAVED.holidayDates.name, JSON.stringify(list));
    setEnteredHolidayDates(list);
}

/**
 * Save one holiday's date for one year, in storage and in memory together. The
 * answer is whether it was saved.
 */
export function saveEnteredHolidayDate(
    storage: ReadingStorage & SavingStorage,
    entered: EnteredHolidayDate,
): Promise<boolean> {
    return savedOrSaid(async () =>
        writeAll(storage, withEnteredHolidayDate(await storedList(storage), entered)));
}

/**
 * Take one holiday's typed date for one year away, in storage and in memory
 * together. The answer is whether that was saved.
 */
export function clearEnteredHolidayDate(
    storage: ReadingStorage & SavingStorage,
    holidayIdText: string,
    year: number,
): Promise<boolean> {
    return savedOrSaid(async () =>
        writeAll(storage, withoutEnteredHolidayDate(await storedList(storage), holidayIdText, year)));
}
