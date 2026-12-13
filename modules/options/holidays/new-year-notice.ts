// The New Year notice's pop-up (Options build sheet, Step 6).
//
// The thin phone half of `new-year.ts`, where every rule about when
// it speaks and what it says lives and is tested. This file only reads,
// shows, and writes down.

import { router, type Href } from 'expo-router';
import { Alert } from 'react-native';

import { phoneStorage } from '../../phone-storage';
import { enteredHolidayDates } from './holiday-lists';
import {
    newYearNoticeHolidays,
    newYearNoticeText,
} from './new-year';
import { dayKeyOf } from '../../../constants/dates';
import { SAVED } from '../../../constants/saved-names';
import { sharePresentation } from '../../../scheduler/opening';
import { readReminderItems } from '../../reminder-items';

/**
 * Show the notice when a ticked holiday lacks this year's date. "Later"
 * writes today down; "Enter dates" lets the opening finish and then opens the
 * page of date boxes. A notice closed any other way, as by the app being
 * closed on it, comes back at the next opening.
 */
async function presentNewYearNotice(): Promise<void> {
    try {
        const saved = await readReminderItems();
        // Not known, so there is nothing to ask. The health notice speaks of a
        // list that cannot be read, and this one comes again at the next opening.
        if (saved.failed) return;

        const now = new Date();
        const todayKey = dayKeyOf(now);
        const holidays = newYearNoticeHolidays({
            items: saved.items,
            year: now.getFullYear(),
            enteredList: enteredHolidayDates(),
            todayKey,
            laterDayKey: await phoneStorage.getItem(SAVED.newYearLater.name),
        });
        if (holidays.length === 0) return;

        const choice = await new Promise<'enter' | 'later'>((resolve) => {
            Alert.alert(
                'New Year',
                newYearNoticeText(holidays.map((one) => one.nameText)),
                [
                    {
                        text: 'Later',
                        style: 'cancel',
                        onPress: () => {
                            // If the write fails the notice simply comes again,
                            // which is the safe way round.
                            phoneStorage.setItem(SAVED.newYearLater.name, todayKey).then(
                                () => resolve('later'),
                                () => resolve('later'),
                            );
                        },
                    },
                    { text: 'Enter dates', onPress: () => resolve('enter') },
                ],
                { cancelable: false },
            );
        });

        if (choice === 'enter') {
            // After the opening has finished, so the page is not opened in the
            // middle of it.
            setTimeout(() => router.push('/holiday-dates' as Href), 0);
        }
    } catch {
        // The notice failing is not worth a notice of its own.
    }
}

/** One shared pop-up, resolved once it has nothing to say or a button is tapped. */
export const showNewYearNotice = sharePresentation(presentNewYearNotice);
