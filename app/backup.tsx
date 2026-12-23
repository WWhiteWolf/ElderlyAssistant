import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useRouter } from 'expo-router';
import {
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { goHome, HeaderButton, PageFrame, PageHeader } from '../components/PageFrame';
import { appNow } from '../constants/app-clock';
import { APP_NAME, PAGE_LABELS, pageLabelFor } from '../constants/page-names';
import { useTheme, useThemeControls } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { namesInWords } from '../constants/words';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { exportBackup } from '../modules/backup-export';
import {
    readBackup,
    type BackupProblem,
    type CheckedBackup,
} from '../modules/backup-restore';
import { REMINDERS_UNREAD } from '../modules/not-saved';
import { mergeFromBackup, replaceFromBackup } from '../modules/reminder-items';
import type { ReminderKind } from '../modules/reminder-types';

/** What is said of a file that cannot be used. */
const FILE_PROBLEMS: Record<BackupProblem, { title: string; message: string }> = {
    unreadable: {
        title: 'Not a valid backup',
        message: 'That file could not be read as a backup. Nothing was changed.',
    },
    notOurs: {
        title: 'Not a backup from this app',
        message: `That file is not a backup made by ${APP_NAME}. Nothing was changed.`,
    },
    otherVersion: {
        title: 'Not a current backup',
        message: `That file was made by a different version of ${APP_NAME}. Nothing was changed.`,
    },
    unreadableReminders: {
        title: 'Reminders could not be read',
        message: 'The reminders in that file could not be read. Nothing was changed.',
    },
};

/**
 * The words added to Replace's and Merge's question when the file holds
 * reminders this version does not know, naming each one; nothing when there
 * are none. They are said before the tap, since Replace cannot be undone.
 */
function leftOutWords(names: (string | null)[]): string {
    if (names.length === 0) return '';
    const named = names.filter((one): one is string => one !== null);
    const unnamed = names.length - named.length;
    const listed = unnamed === 0 ? named
        : [...named, unnamed === 1 ? 'one with no name' : `${unnamed} with no name`];
    const count = names.length === 1 ? '1 reminder' : `${names.length} reminders`;
    const them = names.length === 1 ? 'it' : 'them';
    return `\n\n${count} in this backup will be left out, because this version of ${APP_NAME} does not know ${them}: ${listed.join(', ')}.`;
}

/**
 * The words added to Merge's answer when a page's log could not take the
 * backup's lines, naming each page; nothing when every log did.
 */
function logsNotTakenWords(kinds: ReminderKind[]): string {
    if (kinds.length === 0) return '';
    const one = kinds.length === 1;
    return ` ${one ? 'The log' : 'The logs'} on ${namesInWords(kinds.map(pageLabelFor), 'and')} could not be changed, `
        + `so the backup's lines were not added ${one ? 'to it' : 'to them'}.`;
}

/**
 * The backup the person picks, read and checked, or nothing: they backed
 * out, or the file cannot be used, which is said here.
 */
async function pickBackupFile(): Promise<CheckedBackup | null> {
    try {
        const result = await DocumentPicker.getDocumentAsync({
            type: 'application/json',
            copyToCacheDirectory: true,
        });
        if (result.canceled || !result.assets || !result.assets[0]) return null;

        const backup = readBackup(await new File(result.assets[0].uri).text(), appNow());
        if (typeof backup !== 'string') return backup;
        Alert.alert(FILE_PROBLEMS[backup].title, FILE_PROBLEMS[backup].message);
        return null;
    } catch {
        Alert.alert(
            'Import failed',
            'Something went wrong while reading the file. Nothing was changed.',
        );
        return null;
    }
}

export default function BackupScreen() {
    const router = useRouter();
    const theme = useTheme();
    const { reloadPreferences } = useThemeControls();
    const styles = makeStyles(theme);

    const handleExport = () => {
        void exportBackup();
    };

    const sayDone = (title: string, message: string) => {
        Alert.alert(title, message, [
            { text: 'OK', onPress: goHome },
        ]);
    };

    const applyReplace = async (backup: CheckedBackup) => {
        const allIn = await replaceFromBackup(backup);
        await reloadPreferences();
        if (allIn) {
            sayDone('Replace complete', 'Your backup has been restored.');
        } else {
            Alert.alert(
                'Restore failed',
                'Some of your backup may not be in place. Tap Replace from Backup to try again.',
            );
        }
    };

    const applyMerge = async (backup: CheckedBackup) => {
        const merge = await mergeFromBackup(backup);
        if (merge.outcome === 'merged') {
            sayDone('Merge complete', `Your backup has been merged.${logsNotTakenWords(merge.logsNotTaken)}`);
        } else {
            Alert.alert(
                'Merge failed',
                merge.outcome === 'unread'
                    ? REMINDERS_UNREAD
                    : 'The merged list could not be saved. Nothing was changed.',
            );
        }
    };

    const handleReplace = async () => {
        if (await addingAndChangingWaits()) return;
        const backup = await pickBackupFile();
        if (!backup) return;
        Alert.alert(
            'Replace everything?',
            'Replace is for a fresh start. Everything in the app now comes off, and the backup takes its place: the reminders, each page\'s log, and the name, the app look, the home arrangement, the reminder times and the holiday dates you typed, when the file has them. The notes about missed reminders and whether reminders ran will come off. This cannot be undone.'
                + leftOutWords(backup.leftOutNames),
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Replace',
                    style: 'destructive',
                    onPress: () => applyReplace(backup),
                },
            ],
        );
    };

    const handleMerge = async () => {
        if (await addingAndChangingWaits()) return;
        const backup = await pickBackupFile();
        if (!backup) return;
        Alert.alert(
            'Merge from this backup?',
            'Merge is for a phone that already has reminders. Everything in the app now stays, and the backup adds only what is not already here: its reminders, and the lines on each page\'s log. Settings and the home arrangement on this phone stay. The notes about missed reminders stay. This cannot be undone.'
                + leftOutWords(backup.leftOutNames),
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Merge',
                    onPress: () => applyMerge(backup),
                },
            ],
        );
    };

    return (
        <View style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={<HeaderButton label="Back" onPress={() => router.back()} />}
                        title={PAGE_LABELS.backup}
                    />
                }
            >

            <ScrollView contentContainerStyle={styles.body}>
                <Text style={styles.intro}>
                    {Platform.OS === 'android'
                        ? 'Save your reminders, your settings and your logs into a folder you choose on the phone. '
                        : 'Save your reminders, your settings and your logs to a file you can keep in Files, iCloud, or Google Drive. '}
                    {'To bring them back, tap Replace or Merge, then pick the '
                        + 'file you saved with Export Backup. Replace is for a fresh '
                        + 'start: it puts the whole backup in place of what is here. '
                        + 'Merge is for a phone that already has reminders: it keeps '
                        + 'what is here and adds from the backup only what is not '
                        + 'already here, reminders and log lines alike. Merge leaves '
                        + 'Settings, and the home arrangement, as they are on this phone.'}
                </Text>

                <TouchableOpacity style={styles.bigBtn} onPress={handleExport}>
                    <Text style={styles.bigBtnIcon}>⬆️</Text>
                    <Text style={styles.bigBtnText}>Export Backup</Text>
                    <Text style={styles.bigBtnSub}>Save a backup file</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.bigBtn} onPress={handleReplace}>
                    <Text style={styles.bigBtnIcon}>⬇️</Text>
                    <Text style={styles.bigBtnText}>Replace from Backup</Text>
                    <Text style={styles.bigBtnSub}>For a fresh start: put the whole backup in place of what is here</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.bigBtn} onPress={handleMerge}>
                    <Text style={styles.bigBtnIcon}>⬇️</Text>
                    <Text style={styles.bigBtnText}>Merge from Backup</Text>
                    <Text style={styles.bigBtnSub}>Keep what is here and add what is missing</Text>
                </TouchableOpacity>
            </ScrollView>
            </PageFrame>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        body: { padding: 20 },
        intro: {
            fontSize: 17,
            color: t.bodyText,
            lineHeight: 24,
            marginBottom: 28,
            textAlign: 'center',
        },
        bigBtn: {
            backgroundColor: t.card,
            borderRadius: 14,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            paddingVertical: 24,
            paddingHorizontal: 16,
            alignItems: 'center',
            marginBottom: 18,
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
        },
        bigBtnIcon: {
            fontSize: 34,
            marginBottom: 8,
            ...(t.iconShadow ?? {}),
        },
        bigBtnText: { fontSize: 22, fontWeight: '600', color: t.cardTitle },
        bigBtnSub: { fontSize: 15, color: t.mutedText, marginTop: 4 },
    });
