import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { backupFileText, type BackupData } from './backup-file';
import { readBackupSettings } from './backup-settings';
import { homeOrderText, readHomeArrangement } from './home-badges';
import { readSavedReminderItems } from './reminder-list-storage';
import { dayKeyOf, twentyFourHourTime } from '../constants/dates';
import { ownWayByName } from '../constants/saved-names';

/** The file's name, such as Daily-Reminders-Backup-2026-12-10-0905.json. */
function backupFileName(now: Date): string {
    const time = twentyFourHourTime(now.getHours(), now.getMinutes()).replace(':', '');
    return `Daily-Reminders-Backup-${dayKeyOf(now)}-${time}.json`;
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
            dialogTitle: 'Save your Daily Reminders backup',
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
            readBackupSettings(AsyncStorage),
            readHomeArrangement(AsyncStorage),
        ]);
        if (saved.failed) {
            throw new Error('The saved reminder list could not be read.');
        }
        const data: BackupData = {
            ...ownWayByName({
                reminderList: saved.raw,
                homeOrder: homeOrderText(arrangement),
            }),
            ...settings,
        };
        await shareBackup(data);
    } catch {
        Alert.alert(
            'Export failed',
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
