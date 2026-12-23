// The New Year notice's pop-up (Options build sheet, Step 6).
//
// The thin phone half of `new-year.ts`, where every rule about when
// it speaks and what it says lives and is tested. This file only reads,
// shows, and writes down.

import { router } from 'expo-router';
import { Alert } from 'react-native';

import { phoneStorage } from '../../phone-storage';
import { datesOf, lostDatesMarkOf, typedDateStore } from './holiday-dates';
import { newYearNoticeStep } from './new-year';
import { appNow } from '../../../constants/app-clock';
import { civilDayOf, dayKeyOf } from '../../../constants/dates';
import { SAVED } from '../../../constants/saved-names';
import { sharePresentation } from '../../../scheduler/opening';
import { readReminderItems } from '../../reminder-items';

/**
 * Show the notice when a ticked holiday lacks this year's date, or when some
 * typed dates could not be read. "Later" writes today down; "Enter dates" lets
 * the opening finish and then opens the page of date boxes. A notice closed
 * any other way, as by the app being closed on it, comes back at the next
 * opening, and so does one whose mark could not be written down.
 */
async function presentNewYearNotice(): Promise<void> {
    try {
        const saved = await readReminderItems();
        // Not known, so there is nothing to ask. The health notice speaks of a
        // list that cannot be read, and this one comes again at the next opening.
        if (saved.failed) return;
        // The same for the typed dates: the pages say they cannot be read,
        // and the next opening reads them again.
        const typed = await typedDateStore.read();
        if (typed.failed) return;

        const now = appNow();
        const todayKey = dayKeyOf(now);
        const step = newYearNoticeStep({
            items: saved.items,
            year: civilDayOf(now).year,
            enteredList: datesOf(typed.items),
            lostMark: lostDatesMarkOf(typed.items),
            todayKey,
            laterDayKey: await phoneStorage.getItem(SAVED.newYearLater.name),
        });
        // Written down after the notice is answered, so one closed with the
        // app comes back.
        const markAfter = async () => {
            if (step.markAfter !== undefined) await typedDateStore.setLostDatesMark(step.markAfter);
        };

        if (step.stepCode === 'quiet') {
            await markAfter();
            return;
        }
        if (step.stepCode === 'tell') {
            await new Promise<void>((resolve) => {
                Alert.alert(step.title, step.text, [{ text: 'OK', onPress: () => resolve() }], { cancelable: false });
            });
            await markAfter();
            return;
        }

        const choice = await new Promise<'enter' | 'later'>((resolve) => {
            Alert.alert(
                step.title,
                step.text,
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
            setTimeout(() => router.push('/holiday-dates'), 0);
        }
        await markAfter();
    } catch {
        // The notice failing is not worth a notice of its own.
    }
}

/** One shared pop-up, resolved once it has nothing to say or a button is tapped. */
export const showNewYearNotice = sharePresentation(presentNewYearNotice);
