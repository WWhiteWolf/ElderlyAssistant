import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Cover } from './Cover';
import { EmptyListWords, InputLabel } from './lettering';
import { HeaderButton, PageFrame, PageHeader, useBottomEdgeRoom } from './PageFrame';
import { Popup } from './Popup';
import { ReadFailure } from './ReadFailure';
import { SwipeDelete } from './SwipeDelete';
import { APP_NAME, PAGE_LABELS } from '../constants/page-names';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { logLineText, reminderLogs, type LogLine } from '../modules/history-log';
import type { SavedListRead } from '../modules/saved-list-store';
import type { ReminderKind } from '../modules/reminder-types';

// The page only shows the log it is handed. Every change is made by the log's
// own file, to the log as it is then.
export default function ReminderLogPage({
    kind,
    returnTo,
}: {
    kind: ReminderKind;
    returnTo: string;
}) {
    const router = useRouter();
    const bottomEdgeRoom = useBottomEdgeRoom();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const [saved, setSaved] = useState<SavedListRead<LogLine> | null>(null);
    const lines = saved === null || saved.failed ? [] : saved.items;
    const [editLine, setEditLine] = useState<LogLine | null>(null);
    const [editNote, setEditNote] = useState('');

    const refresh = useCallback(async () => {
        setSaved(await reminderLogs.read(kind));
    }, [kind]);

    // Read when the page comes up, and again whenever the log changes: from
    // this page, from an alert, or from the morning roll.
    useFocusEffect(
        useCallback(() => {
            void refresh();
            return reminderLogs.onChange(kind, () => void refresh());
        }, [kind, refresh]),
    );

    // The page draws again when a change is saved. The note's box closes then
    // too, so a note that could not be saved is still there.
    const saveNote = async () => {
        if (!editLine) return;
        if (await reminderLogs.setNote(kind, editLine.id, editNote.trim())) setEditLine(null);
    };

    const goBack = () => {
        if (router.canGoBack()) {
            router.back();
            return;
        }
        router.replace(`/${returnTo}` as Href);
    };

    // A line goes for good, so it asks first, as a reminder row does
    // (Patrick, #148-new).
    const confirmDeleteEntry = (id: string) => {
        Alert.alert('Delete', 'Remove this log entry?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => void reminderLogs.deleteLine(kind, id),
            },
        ]);
    };

    const clearAll = () => {
        Alert.alert(
            'Clear All',
            'Delete all log entries? This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear All',
                    style: 'destructive',
                    onPress: () => void reminderLogs.clear(kind),
                },
            ],
        );
    };

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={<HeaderButton label="Back" onPress={goBack} />}
                        title={PAGE_LABELS.log}
                        right={lines.length > 0 ? <HeaderButton label="Clear All" onPress={clearAll} /> : undefined}
                    />
                }
            >
                <ScrollView
                    style={[styles.scroll, bottomEdgeRoom]}
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
                    {saved === null ? null : saved.failed ? (
                        <View style={styles.readFailure}>
                            <ReadFailure
                                title={`${APP_NAME} could not read this log.`}
                                leftAlone="Its entries were left alone."
                            />
                        </View>
                    ) : lines.length === 0 ? (
                        <EmptyListWords>No log entries yet.</EmptyListWords>
                    ) : (
                        <View style={styles.card}>
                            {lines.map((line) => (
                                <SwipeDelete key={line.id} onDelete={() => confirmDeleteEntry(line.id)}>
                                    <TouchableOpacity
                                        style={styles.logLine}
                                        onPress={() => {
                                            setEditLine(line);
                                            setEditNote(line.note);
                                        }}
                                    >
                                        <Text style={styles.logLineText}>{logLineText(line)}</Text>
                                    </TouchableOpacity>
                                </SwipeDelete>
                            ))}
                        </View>
                    )}
                </ScrollView>
            </PageFrame>
            <Cover visible={editLine != null}>
                <Popup
                    title="Edit Log Entry"
                    quiet="Cancel"
                    onQuiet={() => setEditLine(null)}
                    solid="Save"
                    onSolid={() => void saveNote()}
                >
                    <InputLabel>Notes (optional)</InputLabel>
                    <TextInput
                        style={styles.input}
                        value={editNote}
                        onChangeText={setEditNote}
                        placeholder="Add a note about this entry..."
                        placeholderTextColor={theme.mutedText}
                    />
                </Popup>
            </Cover>
        </GestureHandlerRootView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        scroll: { flex: 1 },
        readFailure: { paddingHorizontal: 24, paddingTop: 20 },
        card: {
            backgroundColor: t.card,
            borderRadius: 12,
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            overflow: 'hidden',
        },
        logLine: {
            borderBottomWidth: 0.5,
            borderBottomColor: t.logRowBorder,
            paddingVertical: 12,
            paddingHorizontal: 12,
            backgroundColor: t.card,
        },
        logLineText: { fontSize: 15, color: t.bodyText, lineHeight: 20 },
        input: {
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            borderRadius: 8,
            padding: 10,
            fontSize: 16,
            backgroundColor: t.pageBackground,
            marginBottom: 10,
            color: t.bodyText,
        },
    });
