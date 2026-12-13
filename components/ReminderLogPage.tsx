import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from './Cover';
import { HeaderButton, PageFrame } from './PageFrame';
import { ReadFailure } from './ReadFailure';
import { PAGE_LABELS } from '../constants/page-names';
import { Theme, useTheme } from '../constants/Themes';
import { logLineText, reminderLogs, type LogLine } from '../modules/history-log';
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
    const insets = useSafeAreaInsets();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const [lines, setLines] = useState<LogLine[]>([]);
    const [readFailed, setReadFailed] = useState(false);
    const [editLine, setEditLine] = useState<LogLine | null>(null);
    const [editNote, setEditNote] = useState('');

    const refresh = useCallback(async () => {
        const saved = await reminderLogs.read(kind);
        setLines(saved.items);
        setReadFailed(saved.failed);
    }, [kind]);

    // Read when the page comes up, and again whenever the log changes: from
    // this page, from an alert, or from the morning roll.
    useFocusEffect(
        useCallback(() => {
            void refresh();
            return reminderLogs.onChange(kind, () => void refresh());
        }, [kind, refresh]),
    );

    // The page draws again when the change is saved. One that could not be saved
    // leaves the log, and so the page, as it was.
    const change = (made: Promise<void>) => {
        made.catch(() => undefined);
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
                onPress: () => change(reminderLogs.deleteLine(kind, id)),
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
                    onPress: () => change(reminderLogs.clear(kind)),
                },
            ],
        );
    };

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <View style={styles.header}>
                        <HeaderButton onPress={goBack}>
                            <Text style={styles.headerBtnText}>Back</Text>
                        </HeaderButton>
                        <Text style={styles.title}>{PAGE_LABELS.log}</Text>
                        {lines.length > 0 ? (
                            <HeaderButton onPress={clearAll}>
                                <Text style={styles.headerBtnText} numberOfLines={1} adjustsFontSizeToFit>Clear All</Text>
                            </HeaderButton>
                        ) : (
                            <HeaderButton />
                        )}
                    </View>
                }
            >
                <ScrollView
                    style={[styles.scroll, Platform.OS === 'android' ? null : { marginBottom: insets.bottom }]}
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
                    {readFailed ? (
                        <View style={styles.readFailure}>
                            <ReadFailure
                                title="Daily Reminders could not read this log."
                                leftAlone="Its entries were left alone."
                            />
                        </View>
                    ) : lines.length === 0 ? (
                        <Text style={styles.empty}>No log entries yet.</Text>
                    ) : (
                        <View style={styles.card}>
                            {lines.map((line) => (
                                <Swipeable
                                    key={line.id}
                                    renderRightActions={() => (
                                        <TouchableOpacity
                                            style={styles.swipeDelete}
                                            onPress={() => confirmDeleteEntry(line.id)}
                                        >
                                            <Text style={styles.swipeDeleteText}>Delete</Text>
                                        </TouchableOpacity>
                                    )}
                                >
                                    <TouchableOpacity
                                        style={styles.logLine}
                                        onPress={() => {
                                            setEditLine(line);
                                            setEditNote(line.note);
                                        }}
                                    >
                                        <Text style={styles.logLineText}>{logLineText(line)}</Text>
                                    </TouchableOpacity>
                                </Swipeable>
                            ))}
                        </View>
                    )}
                </ScrollView>
            </PageFrame>
            <Cover visible={editLine != null}>
                <View style={styles.modalOverlay}>
                    <View style={styles.pickerModal}>
                        <Text style={styles.modalTitle}>Edit Log Entry</Text>
                        <Text style={styles.inputLabel}>Notes (optional)</Text>
                        <TextInput
                            style={styles.input}
                            value={editNote}
                            onChangeText={setEditNote}
                            placeholder="Add a note about this entry..."
                            placeholderTextColor={theme.mutedText}
                        />
                        <View style={styles.modalBtns}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditLine(null)}>
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.confirmBtn}
                                onPress={() => {
                                    if (!editLine) return;
                                    change(reminderLogs.setNote(kind, editLine.id, editNote.trim()));
                                    setEditLine(null);
                                }}
                            >
                                <Text style={styles.confirmBtnText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Cover>
        </GestureHandlerRootView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        header: {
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
        headerBtnText: { color: t.headerButton, fontSize: 13, fontWeight: '600' },
        scroll: { flex: 1 },
        empty: {
            fontSize: 16,
            color: t.mutedText,
            textAlign: 'center',
            paddingHorizontal: 24,
            paddingTop: 28,
            lineHeight: 22,
        },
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
            borderBottomColor: t.progressTrack,
            paddingVertical: 12,
            paddingHorizontal: 12,
            backgroundColor: t.card,
        },
        logLineText: { fontSize: 15, color: t.bodyText, lineHeight: 20 },
        swipeDelete: {
            backgroundColor: t.buttonDelete,
            justifyContent: 'center',
            alignItems: 'center',
            width: 80,
        },
        swipeDeleteText: {
            color: t.buttonDeleteText,
            fontWeight: '600',
            fontSize: 15,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        pickerModal: {
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 16,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            width: '100%',
        },
        modalTitle: { fontSize: 18, fontWeight: '600', color: t.cardTitle, marginBottom: 10 },
        inputLabel: { fontSize: 14, color: t.mutedText, marginBottom: 4 },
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
        modalBtns: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
        cancelBtn: {
            backgroundColor: t.buttonNeutral,
            borderWidth: 1,
            borderColor: t.buttonNeutralBorder,
            padding: 12,
            borderRadius: 8,
            flex: 1,
            alignItems: 'center',
            marginRight: 8,
        },
        cancelBtnText: { color: t.buttonNeutralText, fontWeight: '600' },
        confirmBtn: {
            backgroundColor: t.buttonPrimary,
            padding: 12,
            borderRadius: 8,
            flex: 1,
            alignItems: 'center',
        },
        confirmBtnText: { color: t.buttonPrimaryText, fontWeight: '600' },
    });
