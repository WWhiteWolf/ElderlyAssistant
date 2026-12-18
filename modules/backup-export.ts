import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { appLog } from './app-log';
import { phoneStorage } from './phone-storage';
import { backupFileText, type BackupData } from './backup-file';
import { readBackupSettings } from './backup-settings';
import { homeOrderText, readHomeArrangement } from './home-badges';
import { readSavedReminderItems } from './reminder-list-storage';
import { dayKeyOf, twentyFourHourTime } from '../constants/dates';
import { APP_NAME } from '../constants/page-names';
import { ownWayByName } from '../constants/saved-names';

/** The file's name, such as Daily-Reminders-Backup-2026-12-10-0905.json. */
function backupFileName(now: Date): string {
    const time = twentyFourHourTime(now.getHours(), now.getMinutes()).replace(':', '');
    return `Daily-Reminders-Backup-${dayKeyOf(now.getTime())}-${time}.json`;
}

function pickerWasCancelled(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error);
    return message.toLowerCase().includes('cancel');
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
    file.write(json);
    Alert.alert('Backup saved', `Your backup was saved as ${fileName}.`);
}

async function shareBackup(data: BackupData): Promise<void> {
    try {
        const now = new Date();
        const json = backupFileText(data, now);
        const fileName = backupFileName(now);

        if (Platform.OS === 'android') {
            await saveBackupIntoChosenFolder(json, fileName);
            return;
        }

        const file = new File(Paths.cache, fileName);
        if (file.exists) file.delete();
        file.create();
        file.write(json);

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
    } catch {
        Alert.alert(
            'Export failed',
            'The backup file could not be created. No file was saved.',
        );
    }
}

/** Use the same export process from Backup & Restore and after a new item. */
export async function exportBackup(): Promise<void> {
    try {
        const [saved, settings, arrangement] = await Promise.all([
            readSavedReminderItems(),
            readBackupSettings(phoneStorage),
            readHomeArrangement(phoneStorage),
        ]);
        const now = Date.now();
        await appLog.appLine({ at: now, what: 'export' });
        // When the reminders cannot be read their entry is left out, so the
        // file still carries the settings and the log for fault-finding, and
        // Restore refuses to put it on a phone (Patrick).
        const ownWay = ownWayByName<string | null | undefined>({
            reminderList: saved.failed ? undefined : saved.raw,
            homeOrder: homeOrderText(arrangement),
            appLog: await appLog.gathered(now),
        });
        const data: BackupData = { ...settings };
        for (const [name, value] of Object.entries(ownWay)) {
            if (value !== undefined) data[name] = value;
        }
        await shareBackup(data);
        if (saved.failed) {
            Alert.alert(
                'Backup made without your reminders',
                'Your reminders on this phone could not be read, so they are not '
                    + 'in this backup. The file still carries your settings and the '
                    + "app's own record, so it can help find the fault — but Restore "
                    + 'cannot use it.',
            );
        }
    } catch {
        Alert.alert(
            'Export failed',
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
