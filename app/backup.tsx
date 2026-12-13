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
import { HeaderButton, PageFrame } from '../components/PageFrame';
import { Theme, useTheme, useThemeControls } from '../constants/Themes';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { exportBackup } from '../modules/backup-export';
import {
    REPLACE_IS_THE_WAY_BACK,
    readBackup,
    type BackupProblem,
    type CheckedBackup,
} from '../modules/backup-restore';
import { mergeFromBackup, replaceFromBackup } from '../modules/reminder-items';

/** What is said of a file that cannot be used. */
const FILE_PROBLEMS: Record<BackupProblem, { title: string; message: string }> = {
    unreadable: {
        title: 'Not a valid backup',
        message: 'That file could not be read as a backup. Nothing was changed.',
    },
    notOurs: {
        title: 'Not a backup from this app',
        message: 'That file is not a backup made by Daily Reminders. Nothing was changed.',
    },
    otherVersion: {
        title: 'Not a current backup',
        message: 'That file was made by a different version of Daily Reminders. Nothing was changed.',
    },
    unknownReminders: {
        title: 'Not a current backup',
        message: 'That file contains reminders this version of Daily Reminders does not recognize. Nothing was changed.',
    },
};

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
            { text: 'OK', onPress: () => router.replace('/home') },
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
        const outcome = await mergeFromBackup(backup);
        if (outcome === 'merged') {
            sayDone('Merge complete', 'Your backup has been merged.');
        } else {
            Alert.alert(
                'Merge failed',
                outcome === 'unread'
                    ? `Your reminders on this phone could not be read, so nothing was changed. ${REPLACE_IS_THE_WAY_BACK}`
                    : 'The merged list could not be saved. Nothing was changed.',
            );
        }
    };

    const pickBackupFile = async (): Promise<CheckedBackup | null> => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/json',
                copyToCacheDirectory: true,
            });
            if (result.canceled || !result.assets || !result.assets[0]) return null;

            const backup = readBackup(await new File(result.assets[0].uri).text(), Date.now());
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
    };

    const handleReplace = async () => {
        if (await addingAndChangingWaits()) return;
        const backup = await pickBackupFile();
        if (!backup) return;
        Alert.alert(
            'Replace reminders?',
            'This will replace the reminders currently in the app with the contents of this backup. The name, the app look, the home arrangement, and the reminder times come from the backup when the file has them. The notes about missed reminders and whether reminders ran will come off. This cannot be undone.',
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
            'Merge reminders?',
            'This will keep the reminders already in the app, and add from the backup only those that are not already here. Settings on this phone stay. The notes about missed reminders stay. This cannot be undone.',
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
                    <View style={styles.header}>
                        <HeaderButton onPress={() => router.back()}>
                            <Text style={styles.headerBtnText}>Back</Text>
                        </HeaderButton>
                        <Text style={styles.title}>Backup & Restore</Text>
                        <View style={styles.headerSpacer} />
                    </View>
                }
            >

            <ScrollView contentContainerStyle={styles.body}>
                <Text style={styles.intro}>
                    {Platform.OS === 'android'
                        ? 'Save your reminders into a folder you choose on the phone. '
                        : 'Save your reminders to a file you can keep in Files, iCloud, or Google Drive. '}
                    Choose, replace, or merge to pick a file. Replace puts
                    the backup's reminders in place of what is here, and writes the
                    name, the app look, the home arrangement, and the reminder times
                    when the file has them. Merge keeps what is here and adds from the backup only
                    what is not already here. Merge leaves Settings, and the
                    home arrangement, as they are on this phone.
                </Text>

                <TouchableOpacity style={styles.bigBtn} onPress={handleExport}>
                    <Text style={styles.bigBtnIcon}>⬆️</Text>
                    <Text style={styles.bigBtnText}>Export Backup</Text>
                    <Text style={styles.bigBtnSub}>Save a backup file</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.bigBtn} onPress={handleReplace}>
                    <Text style={styles.bigBtnIcon}>⬇️</Text>
                    <Text style={styles.bigBtnText}>Replace from Backup</Text>
                    <Text style={styles.bigBtnSub}>Put the backup's reminders in place of these</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.bigBtn} onPress={handleMerge}>
                    <Text style={styles.bigBtnIcon}>⬇️</Text>
                    <Text style={styles.bigBtnText}>Merge from Backup</Text>
                    <Text style={styles.bigBtnSub}>Keep these reminders and add what is missing</Text>
                </TouchableOpacity>
            </ScrollView>
            </PageFrame>
        </View>
    );
}

// Styles are built from the active theme when the page draws — the
// makeStyles(theme) pattern from home.tsx (#45).
const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        header: {
            backgroundColor: t.header,
            paddingTop: 20,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            paddingBottom: 8,
        },
        title: {
            fontSize: 24,
            fontWeight: '500',
            color: t.titleText,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            flex: 1,
            textAlign: 'center',
        },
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
            ...(t.iconShadow
                ? {
                      textShadowColor: 'rgba(0,0,0,0.5)',
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 3,
                  }
                : null),
        },
        bigBtnText: { fontSize: 22, fontWeight: '600', color: t.cardTitle },
        bigBtnSub: { fontSize: 15, color: t.mutedText, marginTop: 4 },
        headerBtnText: { color: t.headerButton, fontSize: 13, fontWeight: '600' },
        headerSpacer: { width: 54 },
    });
