// How a page reads the saved reminders, and what it shows when they cannot be
// read. A list that could not be read is unknown, not empty, so each of these
// says which it was.

import { APP_NAME } from '../constants/page-names';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { REPLACE_IS_THE_WAY_BACK } from '../modules/not-saved';
import { onRemindersChange, readReminderItems, type SavedReminderListRead } from '../modules/reminder-items';
import type { ReminderItem } from '../modules/reminder-types';
import { ReadFailure } from './ReadFailure';

/**
 * Read when the page comes into view, and again when the app comes back to the
 * front with the page in view. `read` is kept the same between drawings, with
 * `useCallback`.
 */
export function useReadWhenSeen(read: () => Promise<void>): void {
    useFocusEffect(
        useCallback(() => {
            void read();
            const sub = AppState.addEventListener('change', (state) => {
                if (state === 'active') void read();
            });
            return () => sub.remove();
        }, [read]),
    );
}

/** True when the two reads gave the same list, or neither could be read. */
function sameRead(one: SavedReminderListRead, other: SavedReminderListRead): boolean {
    if (one.failed || other.failed) return one.failed && other.failed;
    return one.raw === other.raw;
}

/**
 * The saved reminders, for a page that shows them. Null until they are first
 * read. They are read when the page is seen, and again whenever the list
 * changes with the page in view: from the page, from an alert, or from the
 * morning roll.
 */
export function useSavedReminders(): SavedReminderListRead | null {
    const [saved, setSaved] = useState<SavedReminderListRead | null>(null);
    // Always drawn again, the same list or not: what shows can turn on the day.
    useReadWhenSeen(useCallback(async () => setSaved(await readReminderItems()), []));
    // The clean-up saves the list each time, changed or not, so this draws again
    // only for a different one.
    useFocusEffect(
        useCallback(() => onRemindersChange((next) =>
            setSaved((before) => (before !== null && sameRead(before, next) ? before : next))), []),
    );
    return saved;
}

/**
 * The saved reminders, for a page the person fills in. They are handed to
 * `onRead` once, so what is being filled in does not change underneath, and
 * they are read again only until they can be read. Null reads nothing.
 * `onRead` is kept the same between drawings, with `useCallback`.
 */
export function useSavedRemindersOnce(
    onRead: ((items: ReminderItem[]) => void) | null,
): 'reading' | 'unread' | 'read' {
    const [reading, setReading] = useState<'reading' | 'unread' | 'read'>('reading');
    const handedOver = useRef(false);
    useReadWhenSeen(useCallback(async () => {
        if (onRead === null || handedOver.current) return;
        const saved = await readReminderItems();
        // Two reads can be under way together, and the first has it.
        if (handedOver.current) return;
        if (saved.failed) {
            setReading('unread');
            return;
        }
        handedOver.current = true;
        onRead(saved.items);
        setReading('read');
    }, [onRead]));
    return reading;
}

/** What a page shows in place of the reminders when they could not be read. */
export function RemindersUnread() {
    return (
        <ReadFailure
            title={`${APP_NAME} could not read your saved reminders.`}
            leftAlone="Your reminders already on this phone were left alone."
            wayBack={REPLACE_IS_THE_WAY_BACK}
        />
    );
}
