import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
    Alert,
    AppState,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { HeaderButton, PageFrame } from './PageFrame';
import { Cover } from './Cover';
import { ReminderItemRow } from './ReminderItemRow';
import SnoozeSelector from './SnoozeSelector';
import { PAGE_LABELS, pageLabelFor } from '../constants/page-names';
import { Theme, useTheme } from '../constants/Themes';
import { dayListLine } from '../modules/birth-year';
import { DAILY_SHORT_SNOOZE_MINUTES, dailyListSnoozeChoices } from '../modules/daily-snooze';
import { dailyRowSubtitleOf } from '../modules/daily-row';
import { placeInList, rowUnderPlace } from '../modules/list-place';
import {
    dragKindTo,
    dragVisibleTo,
    format12Hour,
    formatItemWhen,
    FROM_PAGE,
    applyReminderChange,
    canSnoozeNow,
    doneToday,
    historyKeyFor,
    itemNameOf,
    markReminderDone,
    doneActionCodeOf,
    readReminderItems,
    snoozeChoicesOf,
    snoozeLineOf,
    snoozeReminder,
    sortDailyVisible,
    tickShowsOnRow,
    type ReminderItem,
    type ReminderKind,
} from '../modules/reminder-items';

type SnoozeLook = Record<string, { canSnooze: boolean; line: string | null; ticked: boolean }>;

function visibleFor(kind: ReminderKind, items: ReminderItem[]): ReminderItem[] {
    if (kind === 'daily') return sortDailyVisible(items);
    return items.filter((one) => one.kind === kind);
}

/** A reminder from another page, shown on Daily without buttons. */
function isVisitor(item: ReminderItem): boolean {
    return item.kind !== 'daily' && item.kind !== 'oneTime';
}

function neighborShift(index: number, from: number, to: number, height: number): number {
    if (from < to && index > from && index <= to) return -height;
    if (from > to && index >= to && index < from) return height;
    return 0;
}

function MeasuredRow({
    id,
    onSlot,
    children,
}: {
    id: string;
    onSlot: (id: string, y: number, h: number) => void;
    children: ReactNode;
}) {
    return (
        <View
            collapsable={false}
            onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout;
                onSlot(id, y, height);
            }}
        >
            {children}
        </View>
    );
}

function dailyRowLabel(item: ReminderItem): string {
    const time =
        typeof item.hour === 'number' && typeof item.minute === 'number'
            ? `${format12Hour(item.hour, item.minute)} `
            : '';
    if (typeof item.birthYear === 'number') {
        return `${time}${dayListLine(item, new Date().getFullYear())}`;
    }
    const from =
        item.kind !== 'daily' && item.kind !== 'oneTime' && item.kind !== 'bucketlist'
            ? ` ${FROM_PAGE[item.kind]}`
            : '';
    return `${time}${item.label}${from}`;
}

export default function CadenceListPage({
    kind,
    returnTo,
}: {
    kind: ReminderKind;
    returnTo: string;
}) {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const insets = useSafeAreaInsets();
    const [items, setItems] = useState<ReminderItem[]>([]);
    const [listReadFailed, setListReadFailed] = useState(false);
    const [showAddPopup, setShowAddPopup] = useState(false);
    const [highlightId, setHighlightId] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
    const [dragHoverIndex, setDragHoverIndex] = useState<number | null>(null);
    const [snoozeItemId, setSnoozeItemId] = useState<string | null>(null);
    const historyKey = historyKeyFor(kind);

    const itemsRef = useRef(items);
    itemsRef.current = items;
    const visible = visibleFor(kind, items);
    const snoozeTarget = snoozeItemId ? items.find((one) => one.id === snoozeItemId) : undefined;
    const snoozeRest = snoozeTarget ? snoozeChoicesOf(snoozeTarget) : [];
    const asksShortMinutes = snoozeTarget?.kind === 'daily' || snoozeTarget?.kind === 'oneTime';
    const snoozeChoices = asksShortMinutes ? dailyListSnoozeChoices(snoozeRest) : snoozeRest;
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const rowHeights = useRef<Record<string, number>>({});
    const rowSlots = useRef<Record<string, { y: number; h: number }>>({});
    const listFrame = useRef<View>(null);
    const listTop = useRef(0);
    const scrolled = useRef(0);
    const sectionY = useRef(0);
    const dragMeta = useRef<{
        id: string;
        startY: number;
        startIndex: number;
        snapshot: ReminderItem[];
    } | null>(null);
    const dragToIndex = useRef(0);
    const draggingIdRef = useRef<string | null>(null);
    const dragCells = useRef<{ y: number; h: number }[] | null>(null);

    const { highlight } = useLocalSearchParams<{ highlight?: string }>();
    useEffect(() => {
        if (typeof highlight === 'string' && highlight) setHighlightId(highlight);
    }, [highlight]);

    const refreshFromStorage = useCallback(async () => {
        const saved = await readReminderItems();
        if (saved.failed) {
            setListReadFailed(true);
            return;
        }
        setItems(saved.items);
        setListReadFailed(false);
    }, []);

    useFocusEffect(
        useCallback(() => {
            void refreshFromStorage();
            const sub = AppState.addEventListener('change', (state) => {
                if (state === 'active') void refreshFromStorage();
            });
            return () => sub.remove();
        }, [refreshFromStorage]),
    );

    // The Snooze button comes when the alert does, and that can happen while
    // this page is open; a tick's time can run out while it is open too. The
    // rows are handed the answers, and the page draws again only when one of
    // them changes.
    const [snoozeLook, setSnoozeLook] = useState<SnoozeLook>({});
    useFocusEffect(
        useCallback(() => {
            const look = () => {
                const next: SnoozeLook = {};
                for (const one of visibleFor(kind, items)) {
                    // A visitor has no tick on Daily, so Done is a word on its row.
                    const visitorDone = kind === 'daily' && isVisitor(one) && doneToday(one);
                    next[one.id] = {
                        canSnooze: canSnoozeNow(one),
                        line: visitorDone ? 'Done' : snoozeLineOf(one),
                        ticked: tickShowsOnRow(one),
                    };
                }
                setSnoozeLook((before) =>
                    JSON.stringify(before) === JSON.stringify(next) ? before : next
                );
            };
            look();
            const timer = setInterval(look, 2000);
            return () => clearInterval(timer);
        }, [items, kind]),
    );

    const writeItems = (patch: (list: ReminderItem[]) => ReminderItem[]) => {
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            void applyReminderChange(patch).then(setItems);
        });
    };

    const markDone = (id: string) => {
        const now = new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
            hour12: false,
        });
        void markReminderDone(id, historyKey, now).then(() => refreshFromStorage());
    };

    const undoDone = (id: string) => {
        const item = items.find((one) => one.id === id);
        if (!item) return;
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            confirmUndo(item);
        });
    };

    const confirmUndo = (item: ReminderItem) => {
        Alert.alert('Un-check Item', `Mark "${item.label}" as not done?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Mark not done',
                onPress: () => {
                    writeItems((list) => list.map((one) => {
                        if (one.id !== item.id) return one;
                        if (
                            doneActionCodeOf(one.kind) === 'advanceDate'
                            && typeof one.priorYear === 'number'
                            && typeof one.priorMonth === 'number'
                            && typeof one.priorDay === 'number'
                        ) {
                            const {
                                completed: _completed,
                                doneAt: _doneAt,
                                priorYear,
                                priorMonth,
                                priorDay,
                                ...rest
                            } = one;
                            void _completed;
                            void _doneAt;
                            return {
                                ...rest,
                                year: priorYear,
                                month: priorMonth,
                                day: priorDay,
                                completed: false,
                            };
                        }
                        return { ...one, completed: false, doneAt: undefined };
                    }));
                },
            },
        ]);
    };

    const chooseSnooze = (stampAt: (from: number) => number) => {
        if (!snoozeItemId) return;
        const item = items.find((one) => one.id === snoozeItemId);
        if (!item) { setSnoozeItemId(null); return; }
        const startedAt = Date.now();
        setSnoozeItemId(null);
        void snoozeReminder(item.id, stampAt, startedAt).then((result) => {
            if (result === null) {
                void refreshFromStorage();
                return;
            }
            setItems(result.items);
            const line = snoozeLineOf(result.item);
            Alert.alert(
                'Snoozed',
                line === null ? result.item.label : `${result.item.label}\n${line}`,
            );
        });
    };

    const beginDrag = useCallback((id: string, y: number) => {
        const vis = visibleRef.current;
        const startIndex = vis.findIndex((one) => one.id === id);
        if (startIndex < 0) return;
        dragMeta.current = {
            id,
            startY: y,
            startIndex,
            snapshot: itemsRef.current,
        };
        dragToIndex.current = startIndex;
        draggingIdRef.current = id;
        const top = sectionY.current;
        dragCells.current = vis.map((one) => {
            const slot = rowSlots.current[one.id];
            if (!slot) return null;
            return { y: top + slot.y, h: slot.h };
        }).filter((slot): slot is { y: number; h: number } => slot != null);
        if (dragCells.current.length !== vis.length) dragCells.current = null;
        setDraggingId(id);
        setDragFromIndex(startIndex);
        setDragHoverIndex(startIndex);
    }, []);

    const moveDrag = useCallback((y: number) => {
        const meta = dragMeta.current;
        if (!meta) return;
        const cells = dragCells.current;
        let nextIndex: number;
        if (cells) {
            nextIndex = rowUnderPlace(placeInList(y, listTop.current, scrolled.current), cells);
        } else {
            const vis = visibleFor(kind, meta.snapshot);
            if (vis.length === 0) return;
            const avg =
                vis.reduce((sum, one) => sum + (rowHeights.current[one.id] ?? 40), 0) / vis.length;
            nextIndex = Math.max(
                0,
                Math.min(vis.length - 1, meta.startIndex + Math.round((y - meta.startY) / avg)),
            );
        }
        dragToIndex.current = nextIndex;
        setDragHoverIndex((current) => current === nextIndex ? current : nextIndex);
    }, [kind]);

    const endDrag = useCallback(() => {
        const meta = dragMeta.current;
        if (!meta && !draggingIdRef.current) return;
        if (meta) {
            const held = meta;
            const place = dragToIndex.current;
            void addingAndChangingWaits().then((waits) => {
                if (waits) return;
                void applyReminderChange((list) =>
                    kind === 'daily'
                        ? dragVisibleTo(list, held.id, place)
                        : dragKindTo(list, kind, held.id, place)
                ).then((next) => {
                    itemsRef.current = next;
                    setItems(next);
                });
            });
        }
        dragMeta.current = null;
        draggingIdRef.current = null;
        dragCells.current = null;
        setDraggingId(null);
        setDragFromIndex(null);
        setDragHoverIndex(null);
    }, [kind]);

    const deleteEntry = (id: string) => {
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            confirmDelete(id);
        });
    };

    const confirmDelete = (id: string) => {
        Alert.alert('Delete', 'Remove this entry?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => writeItems((list) => list.filter((one) => one.id !== id)),
            },
        ]);
    };

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <View style={styles.header}>
                        <HeaderButton
                            onPress={() => {
                                if (router.canDismiss()) router.dismissAll();
                                router.replace('/home');
                            }}
                        >
                            <Text style={styles.headerBtnText}>Home</Text>
                        </HeaderButton>
                        <Text style={styles.title}>{pageLabelFor(kind)}</Text>
                        <View style={styles.headerRight}>
                            <HeaderButton
                                onPress={() => {
                                    router.push({ pathname: '/log', params: { kind, returnTo } } as Href);
                                }}
                            >
                                <Text style={styles.headerBtnText}>{PAGE_LABELS.log}</Text>
                            </HeaderButton>
                            <HeaderButton
                                onPress={() => {
                                    void addingAndChangingWaits().then((waits) => {
                                        if (waits) return;
                                        if (kind === 'daily') {
                                            setShowAddPopup(true);
                                            return;
                                        }
                                        router.push({ pathname: '/item-edit', params: { kind, returnTo } } as Href);
                                    });
                                }}
                            >
                                <Text style={styles.headerBtnText}>+ Add</Text>
                            </HeaderButton>
                        </View>
                    </View>
                }
            >
            <View
                ref={listFrame}
                style={styles.scroll}
                onLayout={() => {
                    listFrame.current?.measureInWindow((_x, y) => {
                        listTop.current = y;
                    });
                }}
            >
            <ScrollView
                style={[styles.scroll, Platform.OS === 'android' ? null : { marginBottom: insets.bottom }]}
                contentContainerStyle={{ paddingBottom: 56 }}
                scrollEnabled={!draggingId}
                scrollEventThrottle={16}
                directionalLockEnabled
                onScroll={(event) => {
                    scrolled.current = event.nativeEvent.contentOffset.y;
                }}
            >
                <View
                    style={styles.section}
                    onLayout={(event) => {
                        sectionY.current = event.nativeEvent.layout.y;
                    }}
                >
                    {listReadFailed ? (
                        <View style={styles.readFailure}>
                            <Text style={styles.readFailureTitle}>Daily Reminders could not read your saved reminders.</Text>
                            <Text style={styles.readFailureText}>
                                Your reminders already on this phone were left alone. Close Daily Reminders and reopen it.
                                If this warning is still here, tap Feedback.
                            </Text>
                            <TouchableOpacity
                                style={styles.readFailureButton}
                                onPress={() => {
                                    router.push({
                                        pathname: '/settings',
                                        params: { openFeedback: '1' },
                                    } as Href);
                                }}
                            >
                                <Text style={styles.readFailureButtonText}>Feedback</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <>
                            <Text style={styles.hintText}>Hold and slide to reorder · Tap to edit · Swipe to delete</Text>
                            {visible.map((item, index) => (
                                <MeasuredRow
                                    key={item.id}
                                    id={item.id}
                                    onSlot={(id, y, h) => {
                                        rowSlots.current[id] = { y, h };
                                        rowHeights.current[id] = h;
                                    }}
                                >
                                    <ReminderItemRow
                                        item={item}
                                        highlighted={highlightId === item.id}
                                        dragging={draggingId === item.id}
                                        slotShift={
                                            draggingId != null
                                            && item.id !== draggingId
                                            && dragFromIndex != null
                                            && dragHoverIndex != null
                                                ? neighborShift(
                                                    index,
                                                    dragFromIndex,
                                                    dragHoverIndex,
                                                    rowHeights.current[draggingId] ?? 40,
                                                )
                                                : 0
                                        }
                                        label={kind === 'daily' ? dailyRowLabel(item) : itemNameOf(item)}
                                        subtitle={
                                            kind === 'daily'
                                                ? dailyRowSubtitleOf(item)
                                                : formatItemWhen(item)
                                        }
                                        canSnooze={snoozeLook[item.id]?.canSnooze ?? false}
                                        snoozeLine={snoozeLook[item.id]?.line ?? null}
                                        ticked={snoozeLook[item.id]?.ticked ?? false}
                                        withButtons={
                                            kind !== 'daily'
                                            || item.kind === 'daily'
                                            || item.kind === 'oneTime'
                                        }
                                        onTap={() => {
                                            if (highlightId === item.id) {
                                                setHighlightId(null);
                                                return;
                                            }
                                            if (
                                                kind === 'daily'
                                                && item.kind !== 'daily'
                                                && item.kind !== 'oneTime'
                                            ) {
                                                router.push({ pathname: `/${item.kind}` } as Href);
                                                return;
                                            }
                                            void addingAndChangingWaits().then((waits) => {
                                                if (waits) return;
                                                router.push({ pathname: '/item-edit', params: { id: item.id, kind: item.kind, returnTo } } as Href);
                                            });
                                        }}
                                        onDragStart={beginDrag}
                                        onDragMove={moveDrag}
                                        onDragEnd={endDrag}
                                        onSnooze={() => setSnoozeItemId(item.id)}
                                        onDone={() => snoozeLook[item.id]?.ticked ? undoDone(item.id) : markDone(item.id)}
                                        onDelete={() => deleteEntry(item.id)}
                                    />
                                </MeasuredRow>
                            ))}
                        </>
                    )}
                </View>
            </ScrollView>
            </View>
            </PageFrame>

            {showAddPopup && (
                <Cover visible={showAddPopup}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.pickerModal}>
                            <Text style={styles.modalTitle}>New</Text>
                            <TouchableOpacity
                                style={styles.choiceBtn}
                                onPress={() => {
                                    void addingAndChangingWaits().then((waits) => {
                                        if (waits) {
                                            setShowAddPopup(false);
                                            return;
                                        }
                                        setShowAddPopup(false);
                                        router.push({ pathname: '/item-edit', params: { kind: 'daily', returnTo } } as Href);
                                    });
                                }}
                            >
                                <Text style={styles.choiceBtnText}>Every day</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.choiceBtn}
                                onPress={() => {
                                    void addingAndChangingWaits().then((waits) => {
                                        if (waits) {
                                            setShowAddPopup(false);
                                            return;
                                        }
                                        setShowAddPopup(false);
                                        router.push({ pathname: '/item-edit', params: { kind: 'oneTime', returnTo } } as Href);
                                    });
                                }}
                            >
                                <Text style={styles.choiceBtnText}>One Time for today</Text>
                            </TouchableOpacity>
                            <View style={styles.modalBtns}>
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddPopup(false)}>
                                    <Text style={styles.cancelBtnText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Cover>
            )}
            <SnoozeSelector
                visible={snoozeItemId !== null}
                itemLabel={snoozeTarget?.label ?? ''}
                choices={snoozeChoices}
                firstRowCount={asksShortMinutes ? DAILY_SHORT_SNOOZE_MINUTES.length : undefined}
                onChoose={(choice) => chooseSnooze(choice.stampAt)}
                onCancel={() => setSnoozeItemId(null)}
            />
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
        headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        scroll: { flex: 1 },
        section: {
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 10,
            margin: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        hintText: { fontSize: 11, color: t.mutedText, marginTop: 2, marginBottom: 8 },
        readFailure: {
            paddingHorizontal: 6,
            paddingVertical: 8,
        },
        readFailureTitle: {
            color: t.cardTitle,
            fontSize: 18,
            fontWeight: '600',
            textAlign: 'center',
        },
        readFailureText: {
            color: t.bodyText,
            fontSize: 15,
            lineHeight: 21,
            marginTop: 10,
            textAlign: 'center',
        },
        readFailureButton: {
            alignItems: 'center',
            backgroundColor: t.buttonPrimary,
            borderRadius: 8,
            marginTop: 14,
            paddingVertical: 12,
        },
        readFailureButtonText: {
            color: t.buttonPrimaryText,
            fontSize: 16,
            fontWeight: '600',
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
        choiceBtn: {
            backgroundColor: t.buttonPrimary,
            paddingVertical: 14,
            borderRadius: 8,
            alignItems: 'center',
            marginBottom: 8,
        },
        choiceBtnText: { color: t.buttonPrimaryText, fontWeight: '600', fontSize: 16 },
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
    });
