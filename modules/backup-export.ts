import { Directory } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { appLog, problemText, type AppLine } from './app-log';
import { phoneStorage } from './phone-storage';
import { backupFileText, type BackupData } from './backup-file';
import { writeCacheFile } from './cache-file';
import { readBackupSettings } from './backup-settings';
import { reminderLogs } from './history-log';
import { homeOrderText, readHomeArrangement } from './home-badges';
import { readSavedReminderItems } from './reminder-list-storage';
import { appNow } from '../constants/app-clock';
import { APP_NAME, appFileName, pageLabelFor } from '../constants/page-names';
import { ownWayByName } from '../constants/saved-names';
import { namesInWords } from '../constants/words';

/** Said under Export failed when the file itself could not be made. */
const FILE_NOT_MADE = 'The backup file could not be created. No file was saved.';

/**
 * Export failed: why goes in the App's log, so the log shows it the next time
 * it is sent or exported, and the person is told. `why` is the line's own
 * field for what went wrong.
 */
async function exportFailed(why: Pick<AppLine, 'problem' | 'folderProblem'>, said: string): Promise<void> {
    await appLog.appLine({ at: appNow(), what: 'export-failed', ...why });
    Alert.alert('Export failed', said);
}

function pickerWasCancelled(error: unknown): boolean {
    return problemText(error).toLowerCase().includes('cancel');
}

async function saveBackupIntoChosenFolder(json: string, fileName: string): Promise<void> {
    let directory;
    try {
        directory = await Directory.pickDirectoryAsync();
    } catch (error) {
        if (pickerWasCancelled(error)) return;
        throw error;
    }
    const file = directory.createFile(fileName, 'application/json');
    await file.write(json);
    Alert.alert('Backup saved', `Your backup was saved as ${fileName}.`);
}

async function shareBackup(data: BackupData): Promise<void> {
    try {
        const now = appNow();
        const json = backupFileText(data, new Date(now));
        const fileName = appFileName('Backup', now);

        if (Platform.OS === 'android') {
            // What goes wrong here may name the folder the person chose, so
            // its words go in the line's own field for that.
            await saveBackupIntoChosenFolder(json, fileName)
                .catch((problem) => exportFailed({ folderProblem: problemText(problem) }, FILE_NOT_MADE));
            return;
        }

        const file = await writeCacheFile(fileName, json);

        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
            Alert.alert(
                'Sharing unavailable',
                `Your backup was saved as ${fileName}, but this device can't open the share screen.`,
            );
            return;
        }

        await Sharing.shareAsync(file.uri, {
            mimeType: 'application/json',
            UTI: 'public.json',
            dialogTitle: `Save your ${APP_NAME} backup`,
        });
    } catch (problem) {
        await exportFailed({ problem: problemText(problem) }, FILE_NOT_MADE);
    }
}

/** Use the same export process from Backup & Restore and after a new item. */
export async function exportBackup(): Promise<void> {
    try {
        const [saved, settings, arrangement, logs] = await Promise.all([
            readSavedReminderItems(),
            readBackupSettings(phoneStorage),
            readHomeArrangement(phoneStorage),
            reminderLogs.forBackup(),
        ]);
        const now = appNow();
        await appLog.appLine({ at: now, what: 'export' });
        // When the reminders cannot be read their entry is left out, so the
        // file still carries the settings, the logs and the app's own record
        // for fault-finding, and Restore refuses to put it on a phone
        // (Patrick). A log the phone would not hand over is left out the
        // same way, and said below.
        const ownWay = ownWayByName<string | null | undefined>({
            reminderList: saved.failed ? undefined : saved.raw,
            homeOrder: homeOrderText(arrangement),
            appLog: await appLog.gathered(now),
        });
        const data: BackupData = { ...settings, ...logs.texts };
        for (const [name, value] of Object.entries(ownWay)) {
            if (value !== undefined) data[name] = value;
        }
        await shareBackup(data);
        if (saved.failed) {
            Alert.alert(
                'Backup made without your reminders',
                'Your reminders on this phone could not be read, so they are not '
                    + 'in this backup. The file still carries your settings, your logs and the '
                    + "app's own record, so it can help find the fault — but Restore "
                    + 'cannot use it.',
            );
        }
        if (logs.unread.length > 0) {
            const one = logs.unread.length === 1;
            Alert.alert(
                one ? 'Backup made without one log' : 'Backup made without some logs',
                `${one ? 'The log' : 'The logs'} on ${namesInWords(logs.unread.map(pageLabelFor), 'and')} could not be read on this phone, so `
                    + `${one ? 'it is' : 'they are'} not in this backup. Everything else is.`,
            );
        }
    } catch (problem) {
        await exportFailed(
            { problem: problemText(problem) },
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
