// The one saved reminder list, read and changed through its one queue.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReminderItem } from './reminder-types.ts';
import {
    createSavedListStore,
    listInText,
    type SavedListChange,
    type SavedListRead,
    type SavedListStorage,
    type SavedListStore,
    type TakeTurn,
} from './saved-list-store.ts';
import { SAVED } from '../constants/saved-names.ts';

export type SavedReminderListRead = SavedListRead<ReminderItem>;

/** The store over any storage, so the tests can hand it a stand-in. */
export function createSavedReminderListStore(storage: SavedListStorage): SavedListStore<ReminderItem> {
    return createSavedListStore(storage, SAVED.reminderList.name, (raw) => listInText(raw) as ReminderItem[]);
}

const savedReminderListStore = createSavedReminderListStore(AsyncStorage);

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

/** Do other work on the saved list in its own turn, with no change under way. */
export const takeReminderListTurn: TakeTurn = savedReminderListStore.takeTurn;
