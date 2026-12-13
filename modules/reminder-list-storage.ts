// The one saved reminder list, read and changed through its one queue.

import { phoneStorage, type ReadingStorage, type SavingStorage } from './phone-storage.ts';
import type { ReminderItem } from './reminder-types.ts';
import {
    createSavedListStore,
    listInText,
    type SavedListChange,
    type SavedListRead,
    type SavedListStore,
} from './saved-list-store.ts';
import type { TakeTurn } from './turns.ts';
import { SAVED } from '../constants/saved-names.ts';

export type SavedReminderListRead = SavedListRead<ReminderItem>;

/** The store over any storage, so the tests can hand it a stand-in. */
export function createSavedReminderListStore(storage: ReadingStorage & SavingStorage): SavedListStore<ReminderItem> {
    return createSavedListStore(storage, SAVED.reminderList.name, (raw) => listInText(raw) as ReminderItem[]);
}

const savedReminderListStore = createSavedReminderListStore(phoneStorage);

/** Read the list after every transaction that was already waiting. */
export function readSavedReminderItems(): Promise<SavedReminderListRead> {
    return savedReminderListStore.read();
}

/** Apply one distinct change to the latest list inside the physical queue. */
export function changeSavedReminderItems(
    patch: SavedListChange<ReminderItem>,
): Promise<ReminderItem[]> {
    return savedReminderListStore.change(patch);
}

/** Hear of every change to the list, as a saved list tells it. Gives back the way to stop. */
export const onSavedReminderItemsChange: SavedListStore<ReminderItem>['onChange'] = savedReminderListStore.onChange;

/** Do other work on the saved list in its own turn, with no change under way. */
export const takeReminderListTurn: TakeTurn = savedReminderListStore.takeTurn;
