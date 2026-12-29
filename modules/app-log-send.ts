// Sending the App's log to Patrick from Feedback: the phone's side.
//
// It gathers the log, the reminders and the Settings as they stand, and the
// app's and the phone's details, has `modules/app-log-file.ts` make the file
// with what the person typed X-ed out, writes it into the app's own storage,
// and opens a letter in the phone's own Mail with the file attached. The
// person sends the letter, or does not; nothing goes by itself. The words of
// the letter are the Feedback form's, handed in.

import * as Device from 'expo-device';
import * as MailComposer from 'expo-mail-composer';
import * as Notifications from 'expo-notifications';
import { appLog, problemText } from './app-log';
import { logFileText } from './app-log-file';
import { readBackupSettings } from './backup-settings';
import { writeCacheFile } from './cache-file';
import { phoneStorage } from './phone-storage';
import { readSavedReminderItems } from './reminder-list-storage';
import { appNow } from '../constants/app-clock';
import { APP_VERSION, BUILD_NUMBER } from '../constants/build-variant';
import { appFileName } from '../constants/page-names';

/**
 * How the sending went. `noMail`: the phone's own Mail is not set up, so no
 * letter was opened. `left`: the letter left the form, sent or kept as a
 * draft. `cancelled`: the person closed the letter without sending it.
 * `failed`: the file or the letter could not be made; why is written in the
 * App's log, so the next log that is sent carries it.
 */
export type LogSending = 'noMail' | 'left' | 'cancelled' | 'failed';

/**
 * Open a letter with the App's log attached. The log's own line for the
 * sending is written first, so the file carries it, as Export's is.
 */
export async function sendAppLog(letter: { to: string; subject: string; body: string }): Promise<LogSending> {
    try {
        if (!(await MailComposer.isAvailableAsync())) return 'noMail';
        const now = appNow();
        await appLog.appLine({ at: now, what: 'send' });
        const [log, saved, settings, notifications] = await Promise.all([
            appLog.lines(now),
            readSavedReminderItems(),
            // What cannot be read is left out, and the file says so by its
            // empty place: the log is still worth sending without it.
            readBackupSettings(phoneStorage).catch(() => null),
            Notifications.getPermissionsAsync().catch(() => null),
        ]);
        const text = logFileText({
            log,
            reminders: saved.failed ? null : saved.items,
            settings,
            details: {
                appVersion: APP_VERSION,
                buildNumber: BUILD_NUMBER,
                phoneModel: Device.modelName,
                systemName: Device.osName,
                systemVersion: Device.osVersion,
                minutesFromUtc: -new Date(now).getTimezoneOffset(),
                notifications,
            },
        }, now);
        // Named like Daily-Reminders-App-Log-2026-12-10-0905.json.
        const file = await writeCacheFile(appFileName('App-Log', now), text);
        const sent = await MailComposer.composeAsync({
            recipients: [letter.to],
            subject: letter.subject,
            body: letter.body,
            attachments: [file.uri],
        });
        return sent.status === MailComposer.MailComposerStatus.CANCELLED ? 'cancelled' : 'left';
    } catch (problem) {
        await appLog.appLine({ at: appNow(), what: 'send-failed', problem: problemText(problem) });
        return 'failed';
    }
}
