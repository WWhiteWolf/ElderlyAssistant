import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { readBackupSettings } from './backup-settings';
import { homeOrderText, readHomeArrangement } from './home-badges';
import { readSavedReminderItems } from './reminder-list-storage';
import { dayKeyOf, twentyFourHourTime } from '../constants/dates';
import { readLastRolledDay } from '../scheduler/last-rolled-day';
import { SAVED, type CarriedOwnWay } from '../constants/saved-names';

// Bump this only when the backup shape changes, so Restore can reject a file
// whose shape this version does not understand.
export const BACKUP_VERSION = 3;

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

async function shareBackup(data: Record<string, string | null>): Promise<void> {
    try {
        const backup = {
            app: 'Daily Reminders',
            type: 'remember-backup',
            version: BACKUP_VERSION,
            exportedAt: new Date().toISOString(),
            data,
        };
        const json = JSON.stringify(backup, null, 2);
        const fileName = backupFileName(new Date());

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
        const [saved, lastDate, settings, arrangement] = await Promise.all([
            readSavedReminderItems(),
            readLastRolledDay(),
            readBackupSettings(AsyncStorage),
            readHomeArrangement(AsyncStorage),
        ]);
        if (saved.failed) {
            throw new Error('The saved reminder list could not be read.');
        }
        // Every entry the backup carries its own way, each under its saved name.
        const ownWay: Record<CarriedOwnWay, string | null> = {
            reminderList: saved.raw,
            lastRolledDay: lastDate,
            homeOrder: homeOrderText(arrangement),
        };
        const data: Record<string, string | null> = {};
        for (const key of Object.keys(ownWay) as CarriedOwnWay[]) {
            data[SAVED[key].name] = ownWay[key];
        }
        Object.assign(data, settings);
        await shareBackup(data);
    } catch {
        Alert.alert(
            'Export failed',
            'Something went wrong while preparing your backup. No file was created.',
        );
    }
}
